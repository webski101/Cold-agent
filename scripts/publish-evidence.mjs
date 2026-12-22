// Copies the redacted evidence into public/ so the live site serves it. evidence/raw is never copied.
import fs from 'node:fs';
fs.rmSync('public/evidence', { recursive: true, force: true }); fs.mkdirSync('public/evidence', { recursive: true });
for (const f of ['steps.jsonl', 'usage.json', 'anchor.json', 'site.json', 'logs', 'shots']) if (fs.existsSync('evidence/' + f)) fs.cpSync('evidence/' + f, 'public/evidence/' + f, { recursive: true });
