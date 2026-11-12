# One Windows consent and model-metadata check

Prepared November 12, 2026 (America/New_York). **Ready; not yet run.** This is a
new authentication check. Do not repeat the passed utility, DPAPI primitive,
generated-record store, Phase 1/2 acceptance or GPT smoke tests.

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
npm.cmd ci --ignore-scripts --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed; stop.' }
$vault = Read-Host 'Full path of your EXISTING LOCAL MARKED DISPOSABLE test vault'
npm.cmd run check:phase3-consent -- "$vault"
```

Define `$vault` in this terminal even if it was set in an earlier window. Supply
the actual existing local path; neither this guide nor the helper guesses it.
An optional final argument supplies the configured learning-root name if it is
not `Learning`. The helper verifies the exact 43-byte marker before auth work.

The system browser opens **Continue with ChatGPT** for Tutor. Choose the intended
account/workspace and review the separate plan-use permission. This check needs
no credit purchase, credit opt-in or changed billing preference. It sends **zero
inference requests**. If this machine has Tutor registrations, the terminal asks
which one to use or whether to add another. Keep different workspaces separate.
The selected registration is signed out afterward; others are preserved.

The helper validates the ID token/grant, saves/reopens the protected record,
reads the authenticated model catalog, checks that Disconnect preserves the
session, then attempts revocation and clears its tokens locally. Host ID and
account/client mapping remain under `%LOCALAPPDATA%\Tutor\SubscriptionAuth` for
future explicit sign-in, outside OneDrive, source, plugin settings and the vault.
It never reads Codex credentials. Closing the browser does not cancel the listener
immediately; **Ctrl+C** in the terminal cancels owned work with bounded cleanup,
or the attempt expires after ten minutes.

Send the printed JSON or `work/phase3-oauth-<id>.json` report. Do not send browser
URLs, callbacks, token files or screenshots of account details. The report contains
fixed statuses/counts and preservation results, not credentials, identities, model
names or private paths. Expected: `passed: true`,
`result.remoteRevocation: "confirmed"`, `result.localSignOut: true`,
`preservation.passed: true`, `modelRequests: 0`, `liveReadiness: "blocked"`.
The current local Learning file count is reported, never assumed.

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
