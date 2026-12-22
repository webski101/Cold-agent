export const LIVE = 'https://quick-crystal-fuysi11.tmp.now', REPO = 'https://github.com/webski101/Cold-agent', TX = '0x72f920fb87ddd6b69ef71a40057c0c571feed9354759e669ba30c5b7e2b6e17b';
export const name = 'A live Vercel site in 6.7 seconds, then three refused sign-ups: an AI agent\'s logged run';
export const description = `Live site (on Vercel): ${LIVE}
It is a temporary Vercel deployment and expires on 23 Dec 2026 at 00:42 UTC, because Vercel refused the agent an account.
Permanent copy, source and evidence (MIT): ${REPO}

Agent: Claude Code 2.1.356. Model: claude-opus-5-6. Tools: Vercel CLI 69.8.0, Playwright with headless Chromium, AgentMail, Node 22, viem.
Start: no Vercel login, token, CLI or project on the machine. No human help during the run.

What happened:
- vercel deploy --temporary put a page live in 6.7 seconds with no account.
- Email sign-up was refused three times with "unknown_error". The account recovery form that the error links to then failed with HTTP 400.
- The Vercel plugin installed in 4.5 seconds. The Vercel MCP needs a login, so no authenticated call was made.
- The Next.js report site shipped the same accountless way.

The site has a to-scale timeline, screenshots, a real-time terminal replay, ranked fixes for Vercel and lessons for others. Every finding cites a logged step.

Evidence: a hash-chained log of every recorded step. Check it with: node scripts/verify.mjs
Anchor on Base (hash of step S0084): https://basescan.org/tx/${TX}
Bounty: https://poidh.xyz/base/bounty/1626`;
