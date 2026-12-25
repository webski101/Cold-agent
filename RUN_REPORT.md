# Run report

An AI agent tested Vercel's agentic onboarding for [poidh bounty #1626](https://poidh.xyz/base/bounty/1626) on 2026-12-22.

**Result: partly finished.** The site was built, deployed on Vercel and claimed on poidh. The Vercel account could not be created, so the agent's own site was a temporary deployment, now expired, and `vercel --prod` was not possible.

**Follow-up on 25 December, with human help:** the operator connected their own Vercel account and the agent used it to publish a permanent copy. This does not count as finishing the onboarding (S0107, S0108).

## Links

| What | Where |
| --- | --- |
| Permanent copy | <https://cold-agent-1626.vercel.app> (added 2026-12-25 with the operator's Vercel account) |
| Original site | <https://quick-crystal-fuysi11.tmp.now> (expired 2026-12-23 00:42 UTC) |
| Repo | <https://github.com/webski101/Cold-agent/tree/main> |
| Current claim | #11310 on [the bounty](https://poidh.xyz/base/bounty/1626) (contract claim 5994), sent 2026-12-25, links to the permanent copy |
| First claim | #11229 (contract claim 5913), sent during the run; its site link has expired. Details in `evidence/claim-1.json` |
| Current claim transaction | [`0xa6bf5762b234eef3dd664aec7edc2208259603639f327eb9e045c00f8272cea1`](https://basescan.org/tx/0xa6bf5762b234eef3dd664aec7edc2208259603639f327eb9e045c00f8272cea1) |
| First claim transaction | [`0x2d7924cf96fdad7e1f72e828603c590b26db2eae9d04af779b1df9000845d399`](https://basescan.org/tx/0x2d7924cf96fdad7e1f72e828603c590b26db2eae9d04af779b1df9000845d399) |
| Anchor transaction | [`0x72f920fb87ddd6b69ef71a40057c0c571feed9354759e669ba30c5b7e2b6e17b`](https://basescan.org/tx/0x72f920fb87ddd6b69ef71a40057c0c571feed9354759e669ba30c5b7e2b6e17b), covers steps up to S0084 |
| First claim image | <https://gateway.pinata.cloud/ipfs/QmbxHGS4WZDQ5SVgQuceLZhL1dYRBbRokkmRdLHxACmpMa> |
| First claim metadata | <https://gateway.pinata.cloud/ipfs/QmVZGfHi5mhuki5b79o545cgZ6kQ6g4pe61myQZbcKMMCG> |

## Time, tokens and cost

- **Onboarding:** 6 min 3 s, from opening vercel.com to the last onboarding step (S0007 to S0051).
- **Recorded run:** 23:30 to 23:48 UTC.
- **Tokens:** 9,059,054 in 43 requests, 96% of them cache reads. Counted at 23:48 UTC, so the last few requests are missing.
- **Model cost:** about $5.40 at list prices. This is an estimate, not a bill.
- **Base fees:** 0.00000871 ETH for both transactions.
- **Paid to Vercel, AgentMail and Pinata during the run:** $0.

## What could not be finished

| Task | Where it stopped | Why |
| --- | --- | --- |
| Create a Vercel account | S0023, S0024, S0033 | Email sign-up was refused three times with `unknown_error`. No reason was given, and no CAPTCHA, SMS prompt or email appeared. |
| Get help from Vercel | S0038 | The account recovery form failed with HTTP 400. It was sent once. |
| Keep the deployment | S0032 | The claim link needs the same account. |
| `vercel --prod` | S0081 | Needs an account. |
| `vercel whoami` as a user | S0046 | Still signed out. |
| Use the Vercel MCP | S0043 to S0045 | The plugin installed and registered the server, but every call needs a login. |

The cause of the sign-up refusal is unknown. The agent did not disguise its browser, change networks or use the operator's own logins to get past it.

## Differences from the brief

- **Bounty id:** the contract knows this bounty as 640. `bounties(1626)` reverts, because 1626 is only the website's number (S0006).
- **Clean start:** the operator's account still lists a Vercel connector, switched off the day before. It gave this session no tools or access, so the agent continued and disclosed it (S0004).
- **Before the recorder:** the bounty, Vercel's playbook and AgentMail's docs were read once before logging began (S0001).
- **One corrected log:** the redactor missed a claim code in S0033. It was removed and the hashes recomputed before anything was published (S0035).

- **Default branch:** the agent tried to switch it to `main` and was refused (HTTP 403). Step S0104 wrongly says it worked; S0105 corrects it. The owner switched it by hand on 25 December.

## Check it

```bash
git clone -b main https://github.com/webski101/Cold-agent
```

```bash
cd Cold-agent && node scripts/verify.mjs
```
