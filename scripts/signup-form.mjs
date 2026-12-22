// Runs `vercel signup`, opens the page it prints, records the form, submits nothing.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { addSecret, redact } from './rec.mjs';
import { open, page, shot } from './browser.mjs';
const inbox = JSON.parse(fs.readFileSync('evidence/raw/agentmail.json', 'utf8'));
const email = inbox.email ?? inbox.inbox_id;
const cli = spawn('vercel', ['signup', '--email', email], { stdio: ['ignore', 'pipe', 'pipe'], detached: true });
let out = '';
cli.stdout.on('data', (d) => { out += d; }); cli.stderr.on('data', (d) => { out += d; });
cli.on('close', (c) => console.log(`vercel signup exited: ${c}`));
const t0 = Date.now(); let url;
while (!url && Date.now() - t0 < 20000 && cli.exitCode === null) {
  await new Promise((r) => setTimeout(r, 200));
  url = out.match(/https:\/\/[^\s"'\x1b]+/)?.[0];
}
await new Promise((r) => setTimeout(r, 500));
console.log(`CLI output after ${Date.now() - t0} ms:\n${redact(out.replace(/\x1b\[[0-9;?]*[ -/]*[@-~]/g, ''))}`);
try {
  if (!url) throw new Error('no URL printed');
  const u = new URL(url); console.log(`sign-up page: ${u.origin}${u.pathname}; query keys: ${[...u.searchParams.keys()].join(', ')}`);
  for (const v of u.searchParams.values()) if (v.length > 5 && !v.startsWith('http')) addSecret(v);
  // The CLI's link carries autoSubmit=1, which posts the form on load. Drop it so
  // submitting stays a deliberate act, and block the POST as a second guard.
  const form = new URL(u); form.searchParams.delete('autoSubmit');
  console.log(`autoSubmit removed: ${u.searchParams.has('autoSubmit')}`);
  let blocked = 0; const b = await open();
  for (const w of [1440, 390]) {
    const p = await page(b, w);
    await p.route('**/signup**', (r) => r.request().method() === 'POST' ? (blocked++, r.abort()) : r.continue());
    const posts = []; if (w === 1440) p.on('request', (r) => { if (r.method() !== 'GET') posts.push(`${r.method()} ${new URL(r.url()).host}${new URL(r.url()).pathname}`); });
    const r = await p.goto(form.href, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await p.waitForTimeout(3000);
    const at = new URL(p.url());
    if (w === 1440) {
      console.log(`HTTP ${r.status()}; landed on ${at.origin}${at.pathname}; title="${await p.title()}"`);
      console.log('visible text:\n' + redact((await p.locator('body').innerText()).slice(0, 2500)));
      for (const f of await p.locator('input,button,select').all()) if (await f.isVisible()) console.log('control: ' + redact(await f.evaluate((e) => [e.tagName, e.type, e.name, e.getAttribute('aria-label') ?? '', (e.innerText ?? '').trim(), e.disabled ? 'disabled' : ''].join('|'))));
      console.log('frames: ' + p.frames().map((f) => { try { return new URL(f.url()).host; } catch { return f.url(); } }).join(', '));
      console.log('non-GET requests on load: ' + ([...new Set(posts)].join(', ') || 'none'));
    }
    await shot(p, `signup-unsubmitted-${w}`, { phase: 'signup', intent: 'Record the sign-up form without submitting it', action: `Opened the page printed by vercel signup minus autoSubmit, at ${w}px: HTTP ${r.status()}, ${at.origin}${at.pathname}` });
  }
  await b.close(); console.log(`sign-up POSTs blocked: ${blocked}`);
} catch (e) { console.log(`ERROR ${redact(e.message)}`); process.exitCode = 1; } finally {
  // SIGINT alone left the CLI waiting for the device login until the timeout.
  // Kill the group: the npm wrapper starts a native child that outlives it.
  try { process.kill(-cli.pid, 'SIGKILL'); } catch {}
  process.exit();
}
