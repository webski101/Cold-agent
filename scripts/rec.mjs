#!/usr/bin/env node
// Evidence recorder. Every command, browser step, decision, wall and score is
// appended to evidence/steps.jsonl as one hash-chained record.
//
//   node scripts/rec.mjs run  --phase X --intent "why" [--cwd D] [--timeout S] -- cmd args...
//   node scripts/rec.mjs note --kind decision|wall|score|check --phase X --intent "why" --action "what" [--data JSON]
//   node scripts/rec.mjs secret <literal>     (register a value to redact; stays in evidence/raw)
//
// output_sha256 covers the REDACTED output. Hashing the raw text would let
// anyone brute-force short secrets such as 6-digit codes.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const EV = path.join(ROOT, 'evidence');
const LOG = path.join(EV, 'steps.jsonl');
const SECRETS = path.join(EV, 'raw', 'secrets.json');
export const GENESIS = '0'.repeat(64);
export const sha = (s) => createHash('sha256').update(s).digest('hex');

export function canonical(v) {
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  if (v && typeof v === 'object')
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
  return JSON.stringify(v);
}

const literals = () => {
  const extra = fs.existsSync(SECRETS) ? JSON.parse(fs.readFileSync(SECRETS, 'utf8')) : [];
  const env = ['AGENT_WALLET_PK', 'PINATA_JWT', 'AGENTMAIL_API_KEY', 'SMS_RELAY_URL', 'BASE_RPC_URL']
    .map((k) => process.env[k]).filter((v) => v && v.length > 5);
  return [...extra, ...env, ...env.map((v) => v.replace(/^0x/, ''))].sort((a, b) => b.length - a.length);
};
export function addSecret(v) {
  fs.mkdirSync(path.dirname(SECRETS), { recursive: true });
  const cur = fs.existsSync(SECRETS) ? JSON.parse(fs.readFileSync(SECRETS, 'utf8')) : [];
  if (v && !cur.includes(v)) fs.writeFileSync(SECRETS, JSON.stringify([...cur, v]), { mode: 0o600 });
}
export const PATTERNS = [
  [/https?:\/\/(?!vercel\.com\/docs\/)[^\s"'<>)\\]*(?:claim|device|verify|confirm)[^\s"'<>)\\]*[?&][^\s"'<>)\\]+/gi, '[REDACTED:claim-or-auth-url]'],
  [/https?:\/\/[^\s"'<>)\\]*\/claim[-/][^\s"'<>)\\]{8,}/gi, '[REDACTED:claim-or-auth-url]'],
  [/([?&](?:user_code|device_code|code|token|email|state|login_hint)=)[^&\s"'<>)\\[\]]+/gi, '$1[REDACTED]'],
  [/((?:user_code|device_code)(?:=|%3D|%253D))[^&\s"'<>)\\[\]]+/gi, '$1[REDACTED:user-code]'],
  [/\b[A-Z0-9]{4}-[A-Z0-9]{4}\b(?!-)/g, '[REDACTED:user-code]'],
  [/\beyJ[\w-]{10,}\.[\w-]{10,}(?:\.[\w-]+)?/g, '[REDACTED:jwt]'],
  [/\b(?:vc[a-z]|am|sk|pk|gh[pousr])_[A-Za-z0-9_]{16,}/g, '[REDACTED:token]'],
  [/(authorization:?\s*bearer\s+)[^\s"']{12,}/gi, '$1[REDACTED:token]'],
  [/[\w.+-]+@(?:agentmail\.to|gmail\.com)\b/gi, '[REDACTED:email]'],
  [/(\b(?:otp|verification code|one-time code|code)\b\W{1,6}(?:is\W{1,3})?)\d{4,8}\b/gi, '$1[REDACTED:code]'],
];
export function redact(s) {
  let out = String(s);
  for (const l of literals()) out = out.split(l).join('[REDACTED:secret]');
  for (const [re, to] of PATTERNS) out = out.replace(re, to);
  return out;
}
const deep = (v) => typeof v === 'string' ? redact(v)
  : Array.isArray(v) ? v.map(deep)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v;

export const readSteps = () => fs.existsSync(LOG)
  ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];

// lines: [{t: msSinceStart, s: text}]
// Steps may run in parallel, so appends take a lock (mkdir is atomic).
const LOCK = path.join(EV, 'raw', '.lock');
export function append(step) {
  fs.mkdirSync(path.dirname(LOCK), { recursive: true });
  const until = Date.now() + 10_000;
  for (;;) {
    try { fs.mkdirSync(LOCK); break; } catch (e) {
      if (e.code !== 'EEXIST' || Date.now() > until) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20);
    }
  }
  try { return write(step); } finally { fs.rmdirSync(LOCK); }
}
function write({ kind, phase, intent, action, started_at, ended_at, exit_code = null, lines = null, artifacts = [], data = null }) {
  const steps = readSteps();
  const id = `S${String(steps.length + 1).padStart(3, '0')}`;
  const now = new Date().toISOString();
  const rec = {
    id, kind, phase, intent: redact(intent), action: redact(action),
    started_at: started_at ?? now, ended_at: ended_at ?? now, exit_code,
    output_file: null, output_sha256: null, artifacts: [], data: data ? deep(data) : null,
    prev_hash: steps.at(-1)?.hash ?? GENESIS,
  };
  rec.duration_ms = Date.parse(rec.ended_at) - Date.parse(rec.started_at);
  if (lines) {
    fs.mkdirSync(path.join(EV, 'raw'), { recursive: true });
    fs.mkdirSync(path.join(EV, 'redacted'), { recursive: true });
    fs.writeFileSync(path.join(EV, 'raw', `${id}.json`), JSON.stringify(lines), { mode: 0o600 });
    const body = lines.map((l) => JSON.stringify({ t: l.t, s: redact(l.s) })).join('\n') + '\n';
    rec.output_file = `redacted/${id}.jsonl`;
    fs.writeFileSync(path.join(EV, rec.output_file), body);
    rec.output_sha256 = sha(body);
  }
  rec.artifacts = artifacts.map((f) => ({ file: f, sha256: sha(fs.readFileSync(path.join(EV, f))) }));
  rec.hash = sha(rec.prev_hash + canonical(rec));
  fs.appendFileSync(LOG, JSON.stringify(rec) + '\n');
  return rec;
}

const strip = (s) => s.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, '').replace(/\x1b\][^\x07]*\x07/g, '');

export function run({ phase, intent, cmd, cwd = process.cwd(), timeout = 180, env = {}, quiet = false }) {
  return new Promise((resolve) => {
    const t0 = Date.now(); const lines = []; let buf = ''; let timedOut = false;
    const take = (d) => {
      buf += strip(d.toString()); const parts = buf.split(/\r?\n|\r/); buf = parts.pop();
      for (const s of parts) if (s.trim()) lines.push({ t: Date.now() - t0, s });
    };
    const p = spawn(cmd[0], cmd.slice(1), { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const timer = setTimeout(() => { timedOut = true; try { process.kill(-p.pid, 'SIGTERM'); } catch {} }, timeout * 1000);
    p.stdout.on('data', take); p.stderr.on('data', take);
    p.on('error', (e) => lines.push({ t: Date.now() - t0, s: `spawn error: ${e.message}` }));
    p.on('close', (code) => {
      clearTimeout(timer);
      if (buf.trim()) lines.push({ t: Date.now() - t0, s: buf });
      const rec = append({
        kind: 'command', phase, intent, action: cmd.join(' '),
        started_at: new Date(t0).toISOString(),
        exit_code: code, lines, data: timedOut ? { timed_out_after_s: timeout } : null,
      });
      if (!quiet) console.log(lines.map((l) => redact(l.s)).join('\n'));
      console.log(`-- ${rec.id} exit=${code} ${rec.duration_ms}ms${timedOut ? ' TIMEOUT' : ''}`);
      resolve({ rec, lines, code });
    });
  });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [mode, ...rest] = process.argv.slice(2);
  if (mode === 'secret') { addSecret(rest[0]); process.exit(0); }
  const cut = rest.indexOf('--'); const flags = cut < 0 ? rest : rest.slice(0, cut);
  const o = {}; for (let i = 0; i < flags.length; i += 2) o[flags[i].replace(/^--/, '')] = flags[i + 1];
  if (mode === 'run') {
    const { code } = await run({ ...o, timeout: Number(o.timeout ?? 180), cmd: rest.slice(cut + 1) });
    process.exit(code ?? 1);
  } else if (mode === 'note') {
    const r = append({ kind: o.kind ?? 'decision', phase: o.phase, intent: o.intent, action: o.action, data: o.data ? JSON.parse(o.data) : null });
    console.log(`-- ${r.id} ${r.kind}`);
  } else { console.error('usage: rec.mjs run|note|secret'); process.exit(2); }
}
