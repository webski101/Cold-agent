// Deploys, then measures how long the public URL keeps serving the old version after the CLI reports READY.
import fs from 'node:fs'; import { spawnSync } from 'node:child_process';
const url = JSON.parse(fs.readFileSync('evidence/site.json', 'utf8')).url, mark = 'ending at', head = JSON.parse(fs.readFileSync('evidence/steps.jsonl', 'utf8').trim().split('\n').at(-1)).id;
const r = spawnSync('vercel', ['deploy', '--temporary', '--yes'], { encoding: 'utf8' }), t0 = Date.now(); const m = r.stdout.match(/"url": "([^"]+)"|"readyState": "(\w+)"/g);
console.log('deploy exit', r.status, (m || []).join(' ')); if (r.status) { console.log(r.stderr.slice(-800)); process.exit(1); }
for (let n = 1; Date.now() - t0 < 45000; n++) { const h = await (await fetch(url, { cache: 'no-store' })).text(); if (h.includes(head)) { console.log(`new version (${mark} ${head}) served ${((Date.now() - t0) / 1000).toFixed(1)} s after READY, on request ${n}`); process.exit(0); } await new Promise(s => setTimeout(s, 400)); }
console.log('still serving the old version after 45 s'); process.exit(1);
