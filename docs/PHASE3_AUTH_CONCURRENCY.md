# Windows refresh process ownership — passed; do not repeat

Accepted November 13, 2026 (America/New_York). The [original Windows
report](phase3-windows-auth-concurrency-passed.json) passes all ten checks:
three child processes, three generated token responses, confirmed cleanup,
zero real auth/model requests, exact marker and **2 original Learning files
unchanged; 0 changed/missing/added**. No probe was retained.

Observed `2026-11-14T00:53:19.645Z` (**November 13, 7:53 p.m. New York**),
tool0.3.6, **Node24.20.0**. Original **1,487 bytes**, SHA256
`61b5ab44da7ddd12e454c460b2e1881e01e1e6e3ae5a3d9a0ea8d89760014407`.
Keep that actual runtime and the owner's preferred upgrade; no rerun or downgrade
is requested. Report/schema/result keys, counts, preservation and timestamp order
were checked against the producing source, without replaying the diagnostic.
Its observation timestamp marks the start; no finish time or duration is recorded.
File identities are omitted, so counts are not correlated with earlier reports.

This closes generated-record Windows process ownership, not real-account
simultaneous refresh or desktop unload. The separate
[pending-consent plugin unload](PHASE3_NATIVE_UNLOAD.md) has since passed.
Next: [returning identity continuity](PHASE3_NATIVE_IDENTITY.md).

## Historical instructions — completed; do not rerun

Keep Node **26.13.1/npm 12.2.2**. No plugin build, deployment or browser sign-in is needed.

1. **Close Obsidian.** Let OneDrive finish syncing. Use your existing marked local
   test vault, never a primary vault. Avoid concurrent updates on the other PC.

2. **Run this in PowerShell in your Tutor checkout:**

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $concurrencyVault = Read-Host 'Full path of the existing marked local test vault'
   npm.cmd run check:phase3-auth-concurrency -- "$concurrencyVault" Learning
   ```

   If your test vault uses a different learning root, replace `Learning` with
   that root. A marker/path refusal means stop; do not create a marker or move files.

3. **Wait for the report.** The command prints six progress messages and a
   `Report saved: work/phase3-auth-concurrency-….json` path. Expected result:
   **`"passed": true`**. It has a three-minute operation deadline plus cleanup.
   If no report appears within four minutes, press **Ctrl+C** and send the last
   progress message. On any failure, leave files in place and do not rerun yet.

4. **Upload that JSON file here.** If no report was created, send the displayed
   fixed error instead. No clipboard report or Obsidian action is needed.

## Optional context

This tests three separate Node processes against fresh generated OAuth records
protected by Windows DPAPI and owner-only permissions. A contender must refuse
while the parent owns the durable renewal checkpoint. Another process must read
the completed rotation and refuse an early/stale update. After a cancelled fake
renewal, a new process must refuse replay and must not find the late replacement.

Only the generated fixture's clock advances. Your machine clock, saved sign-ins
and real token expiry do not change. Browser, loopback and HTTP are simulated;
there are **zero real authentication, OpenAI or model requests**. The helper
reads the marked learning root before/after to check byte preservation. It writes
generated records only in a new `%LOCALAPPDATA%\Tutor\ProtectionProbes\probe-*`
directory outside the vault/source/OneDrive, then removes its own directory after
confirmed cleanup. Uncertain child cleanup retains that directory; never clear
locks manually. The normal `SubscriptionAuth` directory is not opened.

The result does not certify real-account simultaneous refresh, process-crash or
power-loss recovery, Obsidian unload, account switching or live tutoring. The
production inference gate stays closed. The earlier store, renewal and settings
feedback checks remain completed and do not need repeating.
