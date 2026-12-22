// Creates a receive-only AgentMail inbox. Credentials go to evidence/raw only.
import fs from 'node:fs';
import { addSecret } from './rec.mjs';
const username = `cold-start-${Math.random().toString(36).slice(2, 8)}`;
const r = await fetch('https://api.agentmail.to/v0/agent/sign-up', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ username, referrer: 'llms_txt' }),
});
const b = await r.json();
console.log(`HTTP ${r.status}; fields: ${Object.keys(b).join(', ')}`);
if (!r.ok) { console.log(JSON.stringify(b)); process.exit(1); }
for (const v of [b.api_key, b.inbox_id, b.organization_id, username]) addSecret(v);
fs.writeFileSync('evidence/raw/agentmail.json', JSON.stringify(b), { mode: 0o600 });
const q = await fetch(`https://api.agentmail.to/v0/inboxes/${encodeURIComponent(b.inbox_id)}/messages`, { headers: { authorization: `Bearer ${b.api_key}` } });
const m = await q.json();
console.log(`inbox readable: HTTP ${q.status}; messages: ${m.count ?? m.messages?.length}`);
