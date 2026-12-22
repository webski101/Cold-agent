// Lists inbox metadata only: sender, subject with digits masked, time. No bodies.
import fs from 'node:fs';
const b = JSON.parse(fs.readFileSync('evidence/raw/agentmail.json', 'utf8'));
const q = await fetch(`https://api.agentmail.to/v0/inboxes/${encodeURIComponent(b.inbox_id)}/messages`, { headers: { authorization: `Bearer ${b.api_key}` } });
const m = await q.json(); const list = m.messages ?? [];
console.log(`HTTP ${q.status}; messages: ${list.length}`);
for (const x of list) console.log(`${x.timestamp ?? x.created_at} from=${x.from} subject=${String(x.subject).replace(/\d/g, '#')}`);
