import fs from 'node:fs'; const { uri } = JSON.parse(fs.readFileSync('evidence/claim.json', 'utf8'));
for (let i = 0; i < 12; i++) { const j = await (await fetch('https://poidh.xyz/base/bounty/1626/data?t=' + Date.now(), { cache: 'no-store' })).json(), c = (j.claims || []).find(c => c.uri === uri); if (c) { console.log(`visible on the bounty after ${i * 5} s: claim ${c.claimId} "${c.title}" by ${c.issuerAddress}, accepted: ${c.isAccepted}`); process.exit(0); } await new Promise(s => setTimeout(s, 5000)); }
console.log('not visible after 60 s'); process.exit(1);
