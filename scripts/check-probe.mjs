import { open, page, shot } from './browser.mjs';
const [url, expires] = process.argv.slice(2);
console.log(`expiresAt ${new Date(Number(expires)).toISOString()}; now ${new Date().toISOString()}; ${((expires - Date.now()) / 60000).toFixed(1)} min left`);
const b = await open(); const p = await page(b, 390);
const r = await p.goto(url, { waitUntil: 'load', timeout: 30000 });
console.log(`HTTP ${r.status()} title="${await p.title()}" server=${r.headers().server} robots=${r.headers()['x-robots-tag'] ?? 'none'}`);
await shot(p, 'probe-390', { phase: 'probe', intent: 'Open the probe page logged out', action: `Opened ${url} in a clean browser: HTTP ${r.status()}` });
await b.close();
