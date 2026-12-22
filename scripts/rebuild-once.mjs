// Used once, before the first commit of the evidence. Removes the model ID from
// S001 and recomputes every hash. The last steps of the log disclose this.
import fs from 'node:fs'; import path from 'node:path';
import { EV, GENESIS, canonical, readSteps, sha } from './rec.mjs';
let prev = GENESIS;
const out = readSteps().map(({ hash, ...s }) => {
  if (s.id === 'S001') { delete s.data.model_configured; s.data.model = 'named in the trailer of the commit that adds this file'; }
  s.prev_hash = prev; prev = sha(prev + canonical(s)); return { ...s, hash: prev };
});
fs.writeFileSync(path.join(EV, 'steps.jsonl'), out.map((x) => JSON.stringify(x)).join('\n') + '\n');
console.log(`rebuilt ${out.length} steps, head ${prev}`);
