# Brokerage Triage — Message-Triage & Action-Tracking

An **assistant + dashboard**, not an autopilot. It watches one Gmail inbox
(client emails + hand-forwarded WhatsApp), classifies and extracts each message
with the Claude API, drafts a reply, and creates a **tracked task** on a
dashboard. **A human approves every outbound reply and every policy-change
completion** — the system never auto-modifies a policy or closes a claim. Its
value is *catching and drafting*, never silently executing.

Built per the spec in `../` (the build prompt). Stack: Node.js + TypeScript,
Express, Postgres, Anthropic Claude, Gmail API + Pub/Sub, Google sign-in.

---

## Quick start (DEV_MODE — no credentials needed)

DEV_MODE runs the whole pipeline and dashboard with **no Gmail, Anthropic, or
Postgres**: storage is in-memory, classification uses a keyword heuristic, and
replies are logged instead of sent. Use it to see the system end-to-end.

```bash
cd brokerage-triage
npm install
cp .env.example .env          # defaults already have DEV_MODE=true
npm run dev                   # http://localhost:8080
```

Then, in another terminal, load sample messages and open the dashboard:

```bash
curl -X POST http://localhost:8080/dev/seed     # injects 6 realistic samples
# inject your own:
curl -X POST http://localhost:8080/dev/simulate \
  -H 'Content-Type: application/json' \
  -d '{"from":"Jane <jane@x.com>","subject":"Add driver","body":"Please add my wife to policy POL-123."}'
open http://localhost:8080
```

In DEV_MODE the dashboard bypasses Google sign-in (a banner reminds you) and the
signed-in actor is `dev@<your first allowed domain>`.

```bash
npm run typecheck    # tsc, no emit
npm test             # unit tests (dedup, classification, SLA, rules)
npm run build        # compile to dist/ (+ copies schema.sql and the dashboard)
```

---

## Production setup

Set `DEV_MODE=false` and configure the real integrations.

### 1. Postgres
Use a managed Postgres (Supabase / Neon / RDS). Set `DATABASE_URL` (and
`DATABASE_SSL=true` if the provider requires it), then apply the schema:

```bash
npm run migrate
```

For local Postgres: `docker compose up -d` then point `DATABASE_URL` at it.

### 2. Anthropic
Set `ANTHROPIC_API_KEY`. `CLASSIFIER_MODEL` defaults to a Sonnet model — keep
Sonnet for routine classification; only move to a larger model if accuracy on
policy-change vs general-query needs it (hand-check ~30 real messages first,
spec §7 Phase 2).

### 3. Google Cloud project + Pub/Sub (the part with the most gotchas)
1. Create a Google Cloud project and **enable the Gmail API and Pub/Sub API**.
2. Create a Pub/Sub **topic** (e.g. `gmail-inbox`). Grant
   `gmail-api-push@system.gserviceaccount.com` the **Pub/Sub Publisher** role on
   that topic.
3. Create a **push** subscription on the topic with the endpoint:
   `https://<your-host>/gmail/push?token=<PUBSUB_PUSH_TOKEN>`
   (the `token` query param is a shared secret so only Pub/Sub can post).
4. Set `GMAIL_PUBSUB_TOPIC` to the fully-qualified topic name
   (`projects/<project>/topics/gmail-inbox`) and `PUBSUB_PUSH_TOKEN` to a long
   random string.

### 4. Gmail OAuth (least-privilege scopes)
The service operates on **one shared mailbox** (the inbox everything is
forwarded to). Configure the OAuth consent screen, create an OAuth client, and
obtain a **refresh token** for that mailbox with the minimum scopes:
- `https://www.googleapis.com/auth/gmail.readonly` (read messages/history)
- `https://www.googleapis.com/auth/gmail.send` (send approved replies)
- `https://www.googleapis.com/auth/gmail.metadata` is **not** sufficient — you
  need bodies; readonly covers it.

Set `GMAIL_USER`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`GOOGLE_OAUTH_REFRESH_TOKEN`.

Then register the watch (also runs daily — see Scheduling):

```bash
npm run cron:renew-watch
```

### 5. Dashboard auth (domain-restricted Google sign-in)
- Set `DASHBOARD_GOOGLE_CLIENT_ID` (the OAuth client used by the sign-in button).
- Set `ALLOWED_DASHBOARD_DOMAINS` to the brokerage's workspace domain(s). Only
  verified accounts at those domains can sign in; everyone else is rejected.

### 6. Deploy
Single managed container (Cloud Run / Render / Railway / Fly). Build the image
with the included `Dockerfile`. Expose the one HTTPS endpoint. Put **all
secrets in the platform's secret manager**, never in code or the repo.

---

## Scheduling the cron jobs

Two options:

- **Single container (Render/Railway/Fly):** the built-in `scheduler.ts` runs
  watch-renewal (daily), reconciliation (every few minutes), SLA reminders
  (hourly) and the digest (at `DIGEST_SEND_TIME`) in-process. Nothing extra to
  configure.
- **Cloud Run:** disable in-process scheduling and use **Cloud Scheduler** to
  hit the standalone scripts on a schedule:
  - `npm run cron:renew-watch` — **daily** (the 7-day watch expiry is the #1
    silent-failure cause — do not skip).
  - `npm run cron:reconcile` — every ~10–15 min (fallback if a push is dropped).
  - `npm run cron:sla` — hourly (overdue reminders).
  - `npm run cron:digest` — daily at the digest time.

---

## What the non-technical owner can change (no code, spec §9)

All of these are environment variables (or your hosting dashboard's settings):

| Setting | Env var | Default |
|---|---|---|
| SLA window for policy/claim tasks (business hours) | `SLA_BUSINESS_HOURS` | `4` |
| Business day window (for SLA math) | `BUSINESS_DAY_START` / `BUSINESS_DAY_END` | `9` / `17` |
| Confidence threshold for "needs human classification" | `CONFIDENCE_THRESHOLD` | `0.6` |
| Daily digest send time | `DIGEST_SEND_TIME` | `08:00` |
| Staff list (assignees + digest recipients) | `STAFF_EMAILS` | — |
| Category → priority mapping | `CATEGORY_PRIORITY` | policy/claim = high |
| Fallback poll threshold (minutes) | `RECONCILE_AFTER_MINUTES` | `30` |
| Allowed dashboard domains | `ALLOWED_DASHBOARD_DOMAINS` | — |

Change a value, restart the service, done.

---

## How it works (data flow)

```
Gmail inbox ──watch()──► Pub/Sub push ──► POST /gmail/push (ACK <5s)
                                              │ enqueue
                                              ▼
                    history.list (from stored historyId) ──► messages.get
                                              │  dedup on gmail_message_id
                                              ▼
                       Claude classify + extract + draft  (retry once, fail loud)
                                              ▼
                          tasks (+ audit_log) in Postgres
                                              ▼
        Dashboard (Google sign-in, domain-locked) ─ staff approve / send / mark done
                                              ▼
              On approval: send reply via Gmail API + audit row
```

Key guarantees (spec §8):
- **Human approves every outbound reply and policy-change completion.** No
  exceptions.
- **The AI never writes to policy/claim systems of record** — it drafts and
  tracks only. "Mark policy change actioned" records that a *human* made the
  change elsewhere.
- **Dedup on Gmail message id** — a message never creates two tasks (enforced in
  code and by a DB unique constraint).
- **Policy changes and claims are protected** — pinned, SLA-tracked, and never
  bulk-archived; dismissal requires an explicit, logged reason.
- **Fail loud** — watch-renewal failures, missing-push gaps and malformed AI
  output raise alerts (`SLACK_WEBHOOK_URL` or error logs + `ALERT_EMAIL`).
- **Full audit trail** — every state change and every sent reply is a row in
  `audit_log`, including the AI's classification.

## Project layout

```
src/
  config.ts              all §9 settings, read from env in one place
  types.ts               domain types
  db/                    Repository interface + Postgres & in-memory impls, schema, migrate, seed
  classify/              Claude call (strict JSON, retry-once) + heuristic fallback + prompt
  gmail/                 OAuth client (watch/history/get/send) + MIME parser + watch renewal
  ingestion/             Pub/Sub webhook (ACK-fast), processor (dedup+classify), sync, state cursors
  tasks/                 task service (state transitions + audit), digest builder
  dashboard/             domain-locked auth, REST routes, static SPA (public/)
  cron/                  standalone cron entrypoints (renew-watch, reconcile, sla, digest)
  scheduler.ts           in-process scheduler for single-container hosts
  lib/                   logger, alerts, queue, SLA business-hours math, notify
  server.ts              Express wiring
test/                    dedup, classification, business-rule unit tests
```

See `RUNBOOK.md` for "what to check when messages stop appearing."
