// Totals token usage from this session's own Claude Code transcript and prices it at Anthropic's published API rates.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const dir = path.join(os.homedir(), '.claude/projects/-home-user-Cold-agent'), seen = new Map();
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.jsonl'))) for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { try { const m = JSON.parse(l).message; if (m?.usage && m.id && m.model !== '<synthetic>') seen.set(m.id, m); } catch {} }
const P = { input: 4, cache_write_1h: 8, cache_write_5m: 5, cache_read: 0.2, output: 20 }; // USD per million tokens, Claude Opus 5.6
const t = { input: 0, cache_write_1h: 0, cache_write_5m: 0, cache_read: 0, output: 0 }, models = {};
for (const { usage: u, model } of seen.values()) { models[model] = (models[model] || 0) + 1; t.input += u.input_tokens || 0; t.cache_read += u.cache_read_input_tokens || 0; t.output += u.output_tokens || 0; const c = u.cache_creation || {}; t.cache_write_1h += c.ephemeral_1h_input_tokens || 0; t.cache_write_5m += c.ephemeral_5m_input_tokens || 0; }
const usd = Object.entries(t).reduce((s, [k, v]) => s + v / 1e6 * P[k], 0);
const out = { measured_at: new Date().toISOString(), requests: seen.size, models, tokens: t, total_tokens: Object.values(t).reduce((a, b) => a + b), price_per_mtok_usd: P, price_source: 'https://platform.claude.com/docs/en/about-claude/pricing', estimated_usd: Number(usd.toFixed(2)) };
fs.writeFileSync('evidence/usage.json', JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out, null, 1));
