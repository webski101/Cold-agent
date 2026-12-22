# Dry run report: poidh bounty #1626

Bounty: https://poidh.xyz/base/bounty/1626, "accepting claims" when read (S036).

`DRY_RUN=1` was set, so this run covered preflight, the recorder, and onboarding
up to the unsubmitted Vercel sign-up form. It reached that form.
**No Vercel account, site, Base transaction, IPFS pin or claim was made.**

IDs such as S021 refer to steps in `evidence/steps.jsonl`. Recorded time runs
from 2026-12-22 23:17:16 to 23:22:27 UTC. Tokens and cost were not measured.

## Main finding: the sign-up form submits itself

`vercel signup --email <inbox>` prints a link containing `autoSubmit=1`. Opening
it posted the form at once (S026), so **the first attempt crossed the dry-run
limit by accident**. The page was loaded twice, at two screen sizes.

Vercel rejected the submission: "Please try again or try a different sign up
method." It gave no reason. No email arrived (S027) and the CLI stayed logged out
(S028), so there is no sign that an account was created. S029 has the details.

I then reopened the form with `autoSubmit` removed and sign-up POSTs blocked. It
loaded without an error and nothing was sent (S032 to S035).

**This is the main risk for the real run.** The cause is unknown. A headless
browser, a cloud IP address and the agentmail.to domain are possible causes; none
was tested.

## Results

| Step | Result | Time | Friction (0-5) | Evidence |
| --- | --- | --- | --- | --- |
| Clean start | No CLI, config, `.vercel` folder, env var or Vercel tool | 23 s | n/a | S002-S004 |
| Find agent docs | The homepage's markdown version links `get-started.md` first | about 1 s | 0 | S007-S010 |
| Install CLI | 69.8.0 | 10 s | 0 | S015, S016 |
| Deploy without an account | Live, public, expires after 60 minutes | 6.5 s | 0 | S021-S023 |
| Create AgentMail inbox | Works, receive-only | 0.7 s | 1 | S012, S014, S020 |
| Reach the sign-up form | Reached; first load submitted itself and was rejected | 9 s on the second try | 4 | S026-S035 |

The probe, https://speedy-crystal-2udrmxm.tmp.now, expires at 2026-12-23 00:18 UTC.

The 100 s recorded for S026 was a fault in my script, not Vercel (S031).

## Limits of the evidence

- **Two edits were made before the first commit.** A device code that slipped
  past redaction was removed from S026, and the model ID was removed from S001,
  which meant recomputing every hash (S030, S039). The chain proves nothing
  changed after the first commit, not before it.
- **Early contact with Vercel.** One reachability check, status codes only, ran
  before the recorder existed (S005).
- **The account has a Vercel connector entry, disconnected.** No Vercel tool was
  loaded (S003). `ABORT.md` is from the previous day's session, when a Vercel MCP
  server was attached.

## Before the real run

1. Unset `DRY_RUN` and start a new session with the Vercel connector still
   disconnected.
2. Expect the sign-up rejection. If it repeats, the run will log it as a wall and
   try Vercel's other sign-up options. It will not disguise the browser.
3. `AGENTMAIL_API_KEY` is optional. This inbox's key exists only in this
   container, so a new session will create a new inbox.
4. `SMS_RELAY_URL` is unset. If Vercel asks for a phone number, that is a wall.
5. The bounty requires the site to name the model. This session's platform rules
   keep the model ID out of pushed files, so that needs settling first.
6. The repository has no `main` branch yet.

Not checked: the wallet's Base balance, whether the Pinata token works, and the
poidh contract.

## Verify

```bash
node scripts/verify.mjs
```
