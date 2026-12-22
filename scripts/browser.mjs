// Shared Playwright helpers. Screenshots mask every input and any registered secret.
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';
import { EV, append } from './rec.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
export async function open() { return chromium.launch(); }
export async function page(browser, width) {
  const ctx = await browser.newContext({ viewport: { width, height: width < 500 ? 844 : 900 }, deviceScaleFactor: 2 });
  return ctx.newPage();
}
const secrets = () => fs.existsSync(path.join(EV, 'raw/secrets.json')) ? JSON.parse(fs.readFileSync(path.join(EV, 'raw/secrets.json'), 'utf8')) : [];
export async function shot(p, name, meta) {
  const mask = [p.locator('input:not([type=checkbox]):not([type=radio])'), ...secrets().map((s) => p.getByText(s))];
  const file = `shots/${name}.png`;
  const t = new Date().toISOString();
  await p.screenshot({ path: path.join(EV, file), mask, maskColor: '#1f2937' });
  const r = append({ kind: 'browser', started_at: t, artifacts: [file], ...meta });
  console.log(`${r.id} ${file}`);
  return r;
}
