# Windows: check refresh process ownership

Prepared November 13, 2026 (America/New_York). **New check; not yet run on Windows.**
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
