// Renders public/og.png (1200x630) from the recorded evidence.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const st = fs.readFileSync('evidence/steps.jsonl', 'utf8').trim().split('\n').map(JSON.parse), g = id => st.find(s => s.id === id), u = JSON.parse(fs.readFileSync('evidence/usage.json', 'utf8'));
const a = Date.parse(g('S0007').start), b = Date.parse(g('S0051').end), run = b - a;
const lanes = [['temporary', 'Deploy', 'live'], ['plugin', 'Plugin', 'works'], ['signup', 'Sign up', 'refused'], ['claim', 'Claim', 'refused'], ['recovery', 'Help form', 'error 400']];
const font = fs.readFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2').toString('base64');
const html = `<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#ff5a2b;color:#14110f;font:500 26px/1.2 A;padding:44px 56px;display:flex;flex-direction:column;justify-content:space-between}
.top{display:flex;justify-content:space-between;align-items:center;font-size:28px;font-weight:700}.top b{background:#14110f;color:#fff;padding:9px 18px}
h1{font-size:67px;line-height:1;font-weight:800;font-stretch:112%;letter-spacing:-.025em}
.l{display:grid;grid-template-columns:150px 1fr 150px;gap:18px;align-items:center;height:32px}.t{position:relative;height:100%;border-bottom:1px solid #14110f55}.t i{position:absolute;top:5px;bottom:5px;min-width:6px;background:#14110f}.t .w{background:repeating-linear-gradient(115deg,#14110f 0 2px,transparent 2px 8px);border:1px solid}
.r{font-weight:700}.no{background:#14110f;color:#fff;padding:0 10px;justify-self:start}.s{display:flex;justify-content:space-between;font-size:26px;border-top:3px solid;padding-top:16px}.s b{font-weight:800}</style>
<div class="top"><span>Vercel’s agentic onboarding, tested by an agent</span><b>poidh bounty #1626</b></div>
<h1>Live site in ${(g('S0017').duration_ms / 1000).toFixed(1)} seconds.<br>No account, ever.</h1>
<div>${lanes.map(([k, n, r]) => `<div class="l"><span>${n}</span><div class="t">${st.filter(s => s.phase === k && s.exit_code !== null && Date.parse(s.end) <= b).map(s => `<i class="${s.exit_code === 'SIGTERM' ? 'w' : ''}" style="left:${(Date.parse(s.start) - a) / run * 100}%;width:${s.duration_ms / run * 100}%"></i>`).join('')}</div><span class="r ${/refused|error/.test(r) ? 'no' : ''}">${r}</span></div>`).join('')}</div>
<div class="s"><span><b>${st.filter(s => s.kind !== 'score' && s.phase !== 'followup').length}</b> logged steps</span><span><b>${st.filter(s => s.kind === 'wall').length}</b> walls</span><span><b>${(u.total_tokens / 1e6).toFixed(1)}M</b> tokens</span><span><b>$${u.estimated_usd.toFixed(2)}</b> est. model cost</span><span><b>${Math.round(run / 60000)} min</b> onboarding</span></div>`;
const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: 'public/og.png' }); await br.close(); console.log('public/og.png written');
