#!/usr/bin/env node
// Rechecks evidence/steps.jsonl: ids, order, hash chain, and every referenced log and screenshot.
import fs from 'node:fs'; import path from 'node:path'; import { sha, hashStep, GENESIS } from './chain.mjs';
const ROOT = path.resolve(import.meta.dirname, '..');
const steps = fs.readFileSync(path.join(ROOT, 'evidence/steps.jsonl'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
let prev = GENESIS, bad = 0, files = 0; const fail = m => { bad++; console.error('FAIL ' + m); };
steps.forEach((s, i) => {
  if (s.id !== 'S' + String(i + 1).padStart(4, '0')) fail(`${s.id}: wrong position`);
  if (s.prev_hash !== prev) fail(`${s.id}: prev_hash does not match`);
  if (hashStep(s) !== s.hash) fail(`${s.id}: content does not match hash`);
  if (i && s.end < steps[i - 1].end) fail(`${s.id}: ends before the previous step`);
  for (const [f, h] of [[s.output_file, s.output_sha256], ...s.artifacts.map(a => [a.path, a.sha256])]) {
    if (!f) continue; files++;
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) fail(`${s.id}: missing ${f}`); else if (sha(fs.readFileSync(p)) !== h) fail(`${s.id}: ${f} was changed`);
  }
  prev = s.hash;
});
const a = path.join(ROOT, 'evidence/anchor.json');
if (fs.existsSync(a)) {
  const an = JSON.parse(fs.readFileSync(a, 'utf8')), s = steps.find(x => x.id === an.step);
  if (!s || s.hash !== an.hash) fail('anchor does not match the chain'); else console.log(`anchor: ${an.step} is in Base tx ${an.tx} (compare its input data yourself)`);
}
console.log(`${steps.length} steps, ${files} files checked, head ${prev}`);
console.log(bad ? `${bad} problem(s)` : 'OK: chain intact'); process.exit(bad ? 1 : 0);
