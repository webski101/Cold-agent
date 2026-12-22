// Layout and content checks at 390px and 1440px. Usage: check-site.mjs <url> <outdir>
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [url, out] = process.argv.slice(2), b = await chromium.launch(); let bad = 0; const t = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) bad++; };
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 } }), errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400) errs.push(r.status() + ' ' + r.url()); });
  const r = await p.goto(url, { waitUntil: 'networkidle' });
  t(r.status() === 200, `${w}px: HTTP ${r.status()}`);
  const over = await p.evaluate(() => { const d = document.documentElement; return [d.scrollWidth - d.clientWidth, [...document.querySelectorAll('main *')].filter(e => e.getBoundingClientRect().right > d.clientWidth + 1 && !e.closest('.term')).slice(0, 4).map(e => e.className || e.tagName)]; });
  t(over[0] <= 0 && !over[1].length, `${w}px: no sideways scroll ${over[1].join(',')}`);
  const og = await p.locator('meta[property="og:image"]').getAttribute('content'); t(!url.startsWith('https') || og === url + '/og.png', `${w}px: og:image is ${og}`);
  t(await p.locator('a[href*="basescan.org/tx/0x"]').count() === 1, `${w}px: anchor transaction linked`);
  t(await p.locator('a[href="https://poidh.xyz/base/bounty/1626"]').count() > 0, `${w}px: bounty link present`);
  await p.locator('.tabs button', { hasText: 'Walls' }).click(); t(await p.locator('.steps li').count() >= 4, `${w}px: wall filter works`);
  await p.locator('#walls .ref', { hasText: 'S0024' }).click(); await p.waitForTimeout(700); t(await p.locator('#S0024 details').getAttribute('open') !== null, `${w}px: citation opens its step`);
  await p.locator('.ctl button').first().click(); await p.waitForTimeout(2600); t(/^[1-3]\.\d s/.test(await p.locator('.ctl .num').innerText()), `${w}px: replay runs in real time (${await p.locator('.ctl .num').innerText()})`);
  t(!errs.length, `${w}px: no page errors ${errs.join(' | ')}`);
  await p.goto(url + '/?s=' + w, { waitUntil: 'networkidle' }); await p.screenshot({ path: `${out}/${w}-top.png` }); await p.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode().catch(() => {}); } }); await p.screenshot({ path: `${out}/${w}-full.png`, fullPage: true });
}
await b.close(); process.exit(bad ? 1 : 0);
