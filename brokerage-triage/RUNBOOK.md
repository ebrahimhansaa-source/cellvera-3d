# Runbook — "messages stopped appearing"

> **The cause is almost always the 7-day Gmail watch expiring.** Start there.

## 0. 30-second triage

```bash
curl https://<your-host>/healthz
```

Look at the `gmail` block:

```json
{
  "gmail": {
    "hasHistoryCursor": true,
    "lastPushAt": "2026-06-24T09:12:00.000Z",
    "watchExpiresAt": "2026-06-30T09:00:00.000Z",
    "watchExpired": false
  }
}
```

- `watchExpired: true` (or `watchExpiresAt` in the past) → **the watch lapsed.**
  Go to §1.
- `lastPushAt` is old / null but the watch is valid → **pushes are not
  arriving.** Go to §2.
- Everything looks current but a known test email produced no task → go to §3.

## 1. The watch expired (most common)

Gmail's `watch()` must be renewed at least every 7 days; otherwise Gmail stops
publishing to Pub/Sub and **no new messages are ingested**.

**Fix now:**
```bash
npm run cron:renew-watch       # re-registers the watch, refreshes historyId
```
Then confirm `/healthz` shows a future `watchExpiresAt`.

**Stop it recurring:** the daily renewal isn't running. Check:
- Single-container host: the in-process scheduler is alive (service didn't crash;
  `DEV_MODE` is false).
- Cloud Run: the **Cloud Scheduler** job for `cron:renew-watch` exists, is
  enabled, and its last run succeeded.
- Renewal failures raise an alert — check Slack/`ALERT_EMAIL` and the error logs
  for `Gmail watch renewal FAILED`.

## 2. Watch is valid but pushes aren't arriving

1. **Pub/Sub subscription:** in Google Cloud, confirm the **push** subscription
   exists and its endpoint is exactly
   `https://<your-host>/gmail/push?token=<PUBSUB_PUSH_TOKEN>`. A wrong/missing
   `token` makes the endpoint return 401 and Pub/Sub will show delivery errors.
2. **Topic permission:** `gmail-api-push@system.gserviceaccount.com` still has
   **Pub/Sub Publisher** on the topic.
3. **The endpoint is reachable** (service up, TLS valid, returns fast). Slow
   handlers cause Pub/Sub retries.
4. **Reconciliation should have caught this.** The fallback poll
   (`cron:reconcile`) runs a `history.list` when no push has arrived for
   `RECONCILE_AFTER_MINUTES`. If tasks still appeared via reconciliation, the
   push path is broken but you weren't *losing* messages — fix the push path at
   your leisure. If reconciliation also produced nothing, treat it as §1/§3.
   Force one manually: `npm run cron:reconcile`.

## 3. Pushes arrive but no task is created

- **Duplicate suppression working as intended:** a message already ingested
  won't create a second task (dedup on `gmail_message_id`). Re-sending the same
  test email is a no-op — send a genuinely new one.
- **Classification failures fail loud, not silent:** a Claude error after one
  retry still creates a low-confidence "needs human classification" task and
  raises a `Claude classification failed` alert. If you see the alert but no
  task, check `ANTHROPIC_API_KEY` and the DB connection.
- **History cursor missing:** if `hasHistoryCursor` is false, `history.list` has
  no baseline. Run `npm run cron:renew-watch` to seed it.
- **DB connectivity:** check the service logs for Postgres errors; verify
  `DATABASE_URL` / SSL.

## 4. Replies aren't sending

- Approve & send returns 502 → check the Gmail `gmail.send` scope is granted and
  the refresh token is valid. Errors are logged as `approve-reply send failed`.
- In `DEV_MODE` replies are intentionally **not** sent (logged only, `sent:false`
  in the response). Confirm `DEV_MODE=false` in production.

## 5. Escalation checklist

- [ ] `/healthz` — watch expiry and last push
- [ ] `cron:renew-watch` ran today and succeeded (logs / scheduler)
- [ ] Pub/Sub subscription endpoint + token correct, no delivery errors in GCP
- [ ] Topic publisher permission intact
- [ ] Alerts channel (Slack/`ALERT_EMAIL`) — any `FAILED` / `gap` alerts?
- [ ] `ANTHROPIC_API_KEY` and `DATABASE_URL` valid
- [ ] Service is up, not crash-looping, `DEV_MODE=false`

If all green and messages still missing, manually force a sync
(`npm run cron:reconcile`) and capture the logs for the window in question.
