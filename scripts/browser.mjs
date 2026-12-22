// One recorded browser action against a long-lived headless Chromium.
//   browser.mjs start                      launch it (default Playwright headless, no stealth or spoofing)
//   browser.mjs do <shot|-> '<js>'         run js with { page, ctx, S, log }, then take a screenshot
// Screenshots mask every element that holds a secret with a black box.
import fs from 'node:fs'; import { createRequire } from 'node:module'; import { redact } from './redact.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [op, shot, js] = process.argv.slice(2), PORT = 9333;
if (op === 'start') {
  const ctx = await chromium.launchPersistentContext(process.env.WORK + '/profile', { headless: true, viewport: { width: 1280, height: 860 }, args: ['--remote-debugging-port=' + PORT] });
  console.log('chromium', ctx.browser()?.version() ?? '', 'started'); await new Promise(() => {});
}
const S = JSON.parse(fs.readFileSync(process.env.SECRETS_FILE, 'utf8')), save = () => fs.writeFileSync(process.env.SECRETS_FILE, JSON.stringify(S, null, 1), { mode: 0o600 });
const b = await chromium.connectOverCDP('http://127.0.0.1:' + PORT), ctx = b.contexts()[0], page = ctx.pages().at(-1) || await ctx.newPage();
page.setDefaultTimeout(20000);
const log = (...a) => console.log(redact(a.map(x => typeof x === 'string' ? x : JSON.stringify(x)).join(' ')));
let code = 0;
try { await new (Object.getPrototypeOf(async () => {}).constructor)('page', 'ctx', 'S', 'save', 'log', js)(page, ctx, S, save, log); } catch (e) { log('ERROR', e.message.split('\n').slice(0, 4).join(' | ')); code = 1; }
const P = ctx.pages().at(-1); await P.waitForTimeout(800);
log('url', P.url().split('?')[0], '| title', await P.title());
log('text:', (await P.evaluate(() => document.body.innerText)).replace(/\n{2,}/g, '\n').slice(0, 1800));
if (shot !== '-') {
  const vals = [S.inbox, S.inbox_local, S.vercel_code].filter(Boolean);
  const mask = vals.flatMap(v => [P.getByText(v), P.locator(`input[value*="${v}"]`)]);
  await P.evaluate(vs => document.querySelectorAll('input').forEach(i => { if (vs.some(v => i.value.includes(v) || (v.length === 6 && i.value.length === 1 && v.includes(i.value)))) i.setAttribute('data-mask', '1'); }), vals);
  mask.push(P.locator('[data-mask]'));
  await P.screenshot({ path: shot, mask, maskColor: '#000' });
}
process.exit(code);
