#!/usr/bin/env node
// Evidence recorder. Every step is appended to evidence/steps.jsonl as a hash-chained line.
//   rec.mjs run    --phase P --intent "..." [--timeout s] [--kind command|browser] [--shot file]... -- cmd args
//   rec.mjs note   --phase P --kind decision|wall|disclosure --intent "..." --action "..."
//   rec.mjs score  --ref S0012 --friction 0-5 --retries n --why "..." [--title "..."]
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { redact } from './redact.mjs'; import { sha, hashStep, GENESIS } from './chain.mjs';
const ROOT = path.resolve(import.meta.dirname, '..'), EV = path.join(ROOT, 'evidence'), LOG = path.join(EV, 'steps.jsonl');
const [mode, ...rest] = process.argv.slice(2);
const cut = rest.indexOf('--'), flags = cut < 0 ? rest : rest.slice(0, cut), cmd = cut < 0 ? [] : rest.slice(cut + 1);
const o = { shot: [] };
for (let i = 0; i < flags.length; i += 2) { const k = flags[i].replace(/^--/, ''); k === 'shot' ? o.shot.push(flags[i + 1]) : (o[k] = flags[i + 1]); }
// Ids are assigned when a step finishes, so a long-running step can overlap others. The chain is ordered by end time.
let lines, prev, id;
const load = () => { lines = fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean) : []; prev = lines.length ? JSON.parse(lines.at(-1)) : null; id = 'S' + String(lines.length + 1).padStart(4, '0'); };
load();
const append = s => {
  const step = { id, ...s, prev_hash: prev ? prev.hash : GENESIS };
  step.hash = hashStep(step);
  fs.appendFileSync(LOG, JSON.stringify(step) + '\n');
  console.log(`\n[${id}] ${s.kind} exit=${s.exit_code ?? '-'} ${s.duration_ms ?? 0}ms ${step.hash.slice(0, 12)}`);
};
const now = () => new Date().toISOString();
if (mode === 'note') {
  const t = now();
  append({ start: t, end: t, duration_ms: 0, phase: o.phase, kind: o.kind, intent: redact(o.intent), action: redact(o.action), exit_code: null, output_sha256: null, output_file: null, artifacts: shots() });
} else if (mode === 'score') {
  if (!lines.some(l => JSON.parse(l).id === o.ref)) throw new Error('unknown ref ' + o.ref);
  const t = now();
  append({ start: t, end: t, duration_ms: 0, phase: 'score', kind: 'score', ref: o.ref, friction: Number(o.friction), retries: Number(o.retries || 0), title: o.title ? redact(o.title) : null, intent: 'Score step ' + o.ref, action: redact(o.why), exit_code: null, output_sha256: null, output_file: null, artifacts: [] });
} else if (mode === 'run') {
  const start = now(), t0 = performance.now(), chunks = [];
  const env = { ...process.env, ...(o.keepkeys ? {} : { AGENT_WALLET_PK: '', PINATA_JWT: '' }) };
  if (!o.keepkeys) { delete env.AGENT_WALLET_PK; delete env.PINATA_JWT; }
  const p = spawn(cmd[0], cmd.slice(1), { stdio: ['ignore', 'pipe', 'pipe'], env, cwd: o.cwd || process.cwd(), detached: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; try { process.kill(-p.pid, 'SIGTERM'); } catch {} }, Number(o.timeout || 300) * 1000);
  const on = s => d => { chunks.push([Math.round(performance.now() - t0), s, d.toString()]); if (o.live) fs.appendFileSync(o.live, d); };
  p.stdout.on('data', on('o')); p.stderr.on('data', on('e')); p.on('error', e => chunks.push([0, 'e', String(e)]));
  const code = await new Promise(r => { p.on('close', (c, sig) => r(c ?? sig)); p.on('error', () => r('spawn-error')); });
  clearTimeout(timer); load();
  const duration_ms = Math.round(performance.now() - t0);
  fs.mkdirSync(path.join(EV, 'raw'), { recursive: true }); fs.mkdirSync(path.join(EV, 'logs'), { recursive: true });
  fs.writeFileSync(path.join(EV, 'raw', id + '.json'), JSON.stringify({ cmd, chunks }));
  // Redact the joined text first, so a secret split across chunks is still caught; then group by time.
  const strip = s => s.replace(/\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07]*\x07|\x1b[78=>]/g, '');
  const joined = chunks.map(c => c[2]).join(''), clean = redact(strip(joined));
  const cap = 40000, text = clean.length > cap ? clean.slice(0, cap) + `\n[truncated in published copy: ${clean.length - cap} more characters]\n` : clean;
  const timed = []; let pend = '', at = 0;
  for (const [t, , d] of chunks) { if (!pend) at = t; pend += d; const nl = pend.lastIndexOf('\n'); if (nl >= 0) { timed.push([at, redact(strip(pend.slice(0, nl + 1)))]); pend = pend.slice(nl + 1); at = t; } }
  if (pend) timed.push([at, redact(strip(pend))]);
  let budget = cap; const tl = []; for (const [t, s] of timed) { if (budget <= 0) break; tl.push([t, s.slice(0, budget)]); budget -= s.length; }
  const body = JSON.stringify({ id, output: text, timed: tl }, null, 1) + '\n';
  const of = `evidence/logs/${id}.json`; fs.writeFileSync(path.join(ROOT, of), body);
  process.stdout.write(redact(joined).slice(0, Number(o.show || 6000)));
  append({ start, end: now(), duration_ms, phase: o.phase, kind: o.kind || 'command', intent: redact(o.intent), action: redact(o.label || cmd.map(c => /[\s"'$]/.test(c) ? `'${c}'` : c).join(' ')), exit_code: timedOut ? `timeout after ${o.timeout || 300}s` : code, output_sha256: sha(body), output_file: of, artifacts: shots() });
} else { console.error('usage: rec.mjs run|note|score'); process.exit(2); }
function shots() { return o.shot.filter(f => fs.existsSync(path.join(ROOT, f))).map(f => ({ path: f, sha256: sha(fs.readFileSync(path.join(ROOT, f))) })); }
