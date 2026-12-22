// AgentMail helper. Secrets are written to $SECRETS_FILE (outside the repo) and never printed.
import fs from 'node:fs'; import crypto from 'node:crypto';
const F = process.env.SECRETS_FILE, S = JSON.parse(fs.readFileSync(F, 'utf8')), save = () => fs.writeFileSync(F, JSON.stringify(S, null, 1), { mode: 0o600 });
const api = async (m, p, b) => { const r = await fetch('https://api.agentmail.to/v0' + p, { method: m, headers: { 'content-type': 'application/json', ...(S.agentmail_key ? { authorization: 'Bearer ' + S.agentmail_key } : {}) }, body: b && JSON.stringify(b) }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return [r.status, j]; };
const [op, arg] = process.argv.slice(2);
if (op === 'signup') {
  const username = 'ca' + crypto.randomBytes(6).toString('hex'); // random, so the address cannot be guessed from the site
  const [s, j] = await api('POST', '/agent/sign-up', { username, referrer: 'llms_txt' });
  if (s < 300) { S.agentmail_key = j.api_key; S.inbox = j.inbox_id; S.inbox_local = String(j.inbox_id).split('@')[0]; S.agentmail_org = j.organization_id; save(); }
  console.log('HTTP', s, '| fields returned:', Object.keys(j).join(', '), s < 300 ? '| inbox created (address withheld)' : JSON.stringify(j));
} else if (op === 'list') {
  const [s, j] = await api('GET', `/inboxes/${encodeURIComponent(S.inbox)}/messages?limit=20`);
  console.log('HTTP', s, '| messages:', j.count ?? j.messages?.length); for (const m of j.messages || []) console.log('-', m.timestamp || m.created_at, '|', String(m.from).replace(/<.*>/, '').trim(), '|', String(m.subject).replace(/\d{6}/g, '[code]'));
} else if (op === 'code') { // wait for a code newer than arg (ISO time); store it, do not print it
  const since = new Date(arg || 0), t0 = Date.now();
  while (Date.now() - t0 < 90000) {
    const [, j] = await api('GET', `/inboxes/${encodeURIComponent(S.inbox)}/messages?limit=10`);
    const m = (j.messages || []).find(m => new Date(m.timestamp || m.created_at) > since && /vercel/i.test(m.from + m.subject));
    if (m) { const [, f] = await api('GET', `/inboxes/${encodeURIComponent(S.inbox)}/messages/${encodeURIComponent(m.message_id)}`); const txt = [f.subject, f.text, f.html?.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')].join('\n'); const c = txt.match(/(?<![\w#])(\d{6})(?!\w)/); if (c) { S.vercel_code = c[1]; } fs.writeFileSync(F + '.mail.txt', txt, { mode: 0o600 }); save(); console.log('email received', m.timestamp, '| subject:', String(m.subject).replace(/\d{6}/g, '[code]'), '| 6-digit code found:', !!c, '| waited', ((Date.now() - t0) / 1000).toFixed(1) + 's'); process.exit(0); }
    await new Promise(r => setTimeout(r, 2500));
  }
  console.log('no email within 90s'); process.exit(1);
}
