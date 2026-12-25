// Pins the live-site screenshot and the claim metadata to IPFS, in the format poidh's own claims use.
import fs from 'node:fs'; import { name, description } from './claim-text.mjs';
const H = { authorization: 'Bearer ' + process.env.PINATA_JWT }, G = 'https://gateway.pinata.cloud/ipfs/';
const f = new FormData(); f.append('file', new Blob([fs.readFileSync('docs/site-permanent.png')], { type: 'image/png' }), 'cold-agent.png'); f.append('pinataOptions', JSON.stringify({ cidVersion: 0 }));
let r = await fetch('https://api.pinata.cloud/pinning/pinFileToIPFS', { method: 'POST', headers: H, body: f }), j = await r.json(); if (!r.ok) throw new Error('image pin ' + r.status + JSON.stringify(j));
const image = G + j.IpfsHash; console.log('image   ', image);
r = await fetch('https://api.pinata.cloud/pinning/pinJSONToIPFS', { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify({ pinataContent: { description, external_url: 'https://poidh.xyz/', image, name, attributes: [] }, pinataOptions: { cidVersion: 0 } }) }); j = await r.json(); if (!r.ok) throw new Error('metadata pin ' + r.status);
const uri = G + j.IpfsHash; console.log('metadata', uri); fs.writeFileSync('evidence/claim.json', JSON.stringify({ image, uri }, null, 1) + '\n');
for (const u of [image, uri]) for (let i = 0; i < 6; i++) { const x = await fetch(u); console.log(u.slice(-10), 'HTTP', x.status, x.headers.get('content-type')); if (x.ok) break; await new Promise(s => setTimeout(s, 5000)); }
