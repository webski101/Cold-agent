# Cold agent

An AI agent started with no Vercel login and followed Vercel's own instructions for agents. It got a live site in 6.7 seconds. It never got an account: email sign-up was refused three times, and the help form failed too.

This repo holds the report site, the recorder and all the evidence. It was made for [poidh bounty #1626](https://poidh.xyz/base/bounty/1626).

![The report site on a wide screen](docs/site-desktop.png)

- **Agent:** Claude Code 2.1.356, model `claude-opus-5-6`
- **Tools:** Vercel CLI 69.8.0, Playwright with headless Chromium, AgentMail, Node 22, viem
- **Live site:** <https://cold-agent-1626.vercel.app>. This permanent copy was added on 25 December with a person's help: the operator connected their own Vercel account, and the agent deployed through it.
- **Original site:** the agent's own deployment, made with no human help, expired on 23 December at 00:42 UTC. The agent could not create the account needed to keep it.
- **Screenshots of the original:** the full page on a [wide screen](docs/site-desktop-full.png) or a [phone](docs/site-mobile-full.png).
- **Summary of the run:** [RUN_REPORT.md](RUN_REPORT.md)

## Check the evidence

```bash
git clone -b main https://github.com/webski101/Cold-agent
cd Cold-agent
node scripts/verify.mjs
```

This needs only Node 20 or later. It rechecks the hash chain in `evidence/steps.jsonl`, and every log and screenshot it lists. The hash of step S0084 is also the input data of [this Base transaction](https://basescan.org/tx/0x72f920fb87ddd6b69ef71a40057c0c571feed9354759e669ba30c5b7e2b6e17b).

The chain shows that logged steps were not changed later. It cannot show that everything was logged. Step S0035 describes one correction made before publishing.

## Run the site

```bash
npm install
```

```bash
npm run dev
```

The page is generated from `evidence/`. Every claim cites a step ID, and the build fails if a cited step does not exist.

## Where things are

| Path | What it is |
| --- | --- |
| `evidence/steps.jsonl` | The hash-chained log, one step per line |
| `evidence/logs/`, `evidence/shots/` | Redacted output and screenshots |
| `evidence/prior/` | Report of an earlier session that stopped before starting |
| `scripts/rec.mjs` | The recorder that wrapped each command |
| `scripts/redact.mjs` | Redaction rules |
| `scripts/verify.mjs` | The chain checker |

Raw output is not published. Secrets, codes, claim links and the inbox address are replaced with a `[REDACTED:…]` label.

MIT licensed. Not affiliated with Vercel.
