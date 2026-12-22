#!/usr/bin/env node
// Rechecks evidence/steps.jsonl: hash chain, ids, time order, output and
// screenshot hashes, plus a scan for anything that still looks like a secret.
import fs from 'node:fs';
import path from 'node:path';
import { EV, GENESIS, PATTERNS, canonical, readSteps, sha } from './rec.mjs';

const errs = []; let prev = GENESIS; let lastEnd = 0; let files = 0;
const steps = readSteps();
const leak = (name, text) => {
  for (const [re] of PATTERNS) for (const m of text.matchAll(new RegExp(re.source, re.flags)))
    if (!m[0].includes('[REDACTED')) errs.push(`${name}: possible secret (${m[0].length} chars, starts "${m[0].slice(0, 6)}")`);
};
steps.forEach((s, i) => {
  const { hash, ...body } = s;
  if (s.id !== `S${String(i + 1).padStart(3, '0')}`) errs.push(`${s.id}: unexpected id at position ${i + 1}`);
  if (s.prev_hash !== prev) errs.push(`${s.id}: prev_hash does not match the previous step`);
  if (sha(s.prev_hash + canonical(body)) !== hash) errs.push(`${s.id}: hash mismatch`);
  if (Date.parse(s.ended_at) < lastEnd) errs.push(`${s.id}: ends before the previous step`);
  lastEnd = Date.parse(s.ended_at); prev = hash;
  leak(s.id, JSON.stringify(s));
  const check = (f, want) => {
    const p = path.join(EV, f); files++;
    if (!fs.existsSync(p)) return errs.push(`${s.id}: missing ${f}`);
    const b = fs.readFileSync(p); if (sha(b) !== want) errs.push(`${s.id}: ${f} was altered`);
    if (f.endsWith('.jsonl')) leak(f, b.toString());
  };
  if (s.output_file) check(s.output_file, s.output_sha256);
  s.artifacts.forEach((a) => check(a.file, a.sha256));
});
if (errs.length) { console.error(`FAIL\n${errs.join('\n')}`); process.exit(1); }
console.log(`OK: ${steps.length} steps, ${files} files, head ${prev}`);
