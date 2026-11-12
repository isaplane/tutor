# Focused Windows model-catalog retry

Updated November 12, 2026 (America/New_York). **V2 retry ready; not yet run.**
The [first report](phase3-windows-consent-catalog-blocked.json) passed consent,
ID-token/grant validation, protected read-back, local sign-out, remote revocation
and cleanup. Its one Learning file was unchanged and inference was zero. The
catalog hit `oauth_http_response_bounds`; the v1 report cannot identify which
size check failed or the actual size/status. Disconnect preservation was not
reached. Do not repeat the passed utility, DPAPI primitive, generated-record
store, Phase 1/2 acceptance or GPT smoke tests.

The catalog now has a separate provisional 2 MiB cap; auth/discovery/JWKS retain
256 KiB. V2 records fixed HTTP stage/status/size diagnostics without remote text
and checks Disconnect before the catalog. This is one focused retry with the
saved registration. Fresh browser sign-in is required because the first run
successfully cleared its access/refresh/ID tokens.

Use one Windows machine, your existing shared Phase 3 checkout and its existing
**local marked disposable test vault**. Keep Obsidian closed and let OneDrive
finish source sync; avoid concurrent source changes on the other PC. Preserve
Node **26.13.1 / npm 12.2.2**. No plugin deployment, new vault, Source-mode or
clipboard action is needed. Never use or mark a primary vault.

From that checkout in PowerShell:

```powershell
if ((git branch --show-current).Trim() -ne 'phase3/gpt-subscription') { throw 'Use the existing Phase 3 checkout; preserve other work.' }
git pull --ff-only origin phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
$vault = Read-Host 'Full path of your EXISTING LOCAL MARKED DISPOSABLE test vault'
npm.cmd run check:phase3-consent -- "$vault"
```

Define `$vault` in this terminal even if it was set in an earlier window. Supply
the actual existing local path; neither this guide nor the helper guesses it.
An optional final argument supplies the configured learning-root name if it is
not `Learning`. The helper verifies the exact 43-byte marker before auth work.

When the terminal lists saved registrations, choose the prior **signed_out** row
on this same machine. Reuse its account/workspace in the system browser; do not
choose `0` to create another registration for this retry. If the saved row is
missing or the identity is uncertain, cancel with Ctrl+C and return the fixed
report before trying another registration. Dependencies are unchanged from the
first run, so another dependency installation is unnecessary.

The system browser opens **Continue with ChatGPT** for Tutor. Review the separate
plan-use permission if shown. This check needs
no credit purchase, credit opt-in or changed billing preference. It sends **zero
inference requests**. Keep different workspaces separate.
The selected registration is signed out afterward; others are preserved.

The helper validates the ID token/grant, saves/reopens the protected record,
checks that Disconnect preserves the session, reads the authenticated model
catalog, then attempts revocation and clears its tokens locally. Host ID and
account/client mapping remain under `%LOCALAPPDATA%\Tutor\SubscriptionAuth` for
future explicit sign-in, outside OneDrive, source, plugin settings and the vault.
It never reads Codex credentials. Closing the browser does not cancel the listener
immediately; **Ctrl+C** in the terminal cancels owned work with bounded cleanup,
or the attempt expires after ten minutes.

Send the printed JSON or `work/phase3-oauth-<id>.json` report. Do not send browser
URLs, callbacks, token files or screenshots of account details. The report contains
fixed statuses/counts, catalog HTTP status/byte counts and preservation results,
not credentials, identities, model names, remote text or private paths. Expected:
`schemaVersion: 2`, `passed: true`, `result.catalogHttp.stage: "complete"`,
`result.remoteRevocation: "confirmed"`, `result.localSignOut: true`,
`preservation.passed: true`, `modelRequests: 0`, `liveReadiness: "blocked"`.
The current local Learning file count is reported, never assumed.

On catalog failure, send that one report before retrying again. `failureStage`
identifies the operation; `catalogHttp.sizeRefusal` distinguishes `invalid_length`,
`declared_length` and `streamed_body`. `declaredBytes` is null if no valid numeric
length was supplied; `receivedBytes` counts decoded bytes read before stopping.
An unread catalog has `visibleModelCount: null`. `cleanupFailure` is separate so
a cleanup error cannot conceal the original failure. Do not capture a network
trace or send response/header contents.

If revocation is `unconfirmed`, local sign-out may still have completed; disconnect
Tutor in ChatGPT Settings and return the report. If local cleanup or a store lock
is uncertain, return the fixed failure before retrying. Do not delete locks/records,
copy credentials, run elevated or weaken execution policy. Failed auth is not a
reason to switch provider or billing route.

This check does not wait for expiry or force refresh. Real renewal, multiple
Obsidian processes, desktop controls, account switching and subscription failures
remain separate evidence. Catalog success is **not included-only permission**.
Live tutoring remains gated by that unresolved contract and unfinished direct
request/durable integration.
