# New native renewal check — only when naturally due

Prepared November 13, 2026 (America/New_York), for plugin/helper **0.3.4**.
**This test has not run on the owner's Windows machine. Live tutoring stays
blocked.** The [v3 durability report](phase3-windows-direct-lessons-passed.json)
and earlier native auth/consent/catalog/store checks are accepted and closed.

## Purpose and boundary

This is a new check of **one naturally due renewal in Obsidian**. The existing
native **Renew if due** control reads only the explicitly selected protected
registration, checkpoints under its lease, makes one official refresh request,
requires replacement tokens, validates a returned ID token if present, commits
the protected replacement, re-reads local status and fetches the model catalog.
An omitted ID token retains the previously validated identity; this test must
not claim that a new ID token was necessarily issued.

The new helper only compares two copied redacted native reports and a raw-byte
Learning-root baseline. It cannot read credentials, open a browser, change timing,
refresh a token or send a model request. The native action performs the actual
renewal and authenticated metadata access. No early-renewal override, automatic
retry, paid/provider fallback, model call or included-usage settings change is
part of this check. Keep Node **26.13.1/npm 12.2.2** and the current per-machine
authentication location. No credentials or callback URLs should be copied.

A passing report requires eight checks: native Windows host; same instance/vault/
runtime; ordered reports; freshly loaded, naturally due selected ready session;
unchanged action history plus exactly one successful Renew with no selection
change; ready access and a catalog afterward; settled work without cleanup/error/
observation-loss indicators; and zero inference. It does not attest account
switching, Windows multi-process refresh, pending-work unload, real crash behavior,
a new ID token, or real tutoring. These remain separate evidence boundaries.

## Prepare once

Close Obsidian and let the shared OneDrive source/plugin files finish syncing.
Avoid concurrent builds on the other PC. In PowerShell in the existing
`phase3/gpt-subscription` checkout:

```powershell
git pull --ff-only origin phase3/gpt-subscription
if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
$renewalVault = Read-Host 'Full path of this machine’s existing marked local test vault'
$renewalRoot = 'Learning' # Use its configured learning folder if different.
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
npm.cmd run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
npm.cmd run deploy:test-vault -- "$renewalVault"
if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
npm.cmd run check:phase3-native-renewal -- "$renewalVault" --before "$renewalRoot"
if ($LASTEXITCODE -ne 0) { throw 'Baseline failed.' }
$renewalBaseline = Read-Host 'Paste the printed work/phase3-native-renewal-...baseline.json path'
```

Keep this terminal open. Use only the existing marked local test vault; never a
primary vault, relocated authentication or a changed marker. The collector saves
its baseline/checkpoints/report under checkout `work/`, outside the vault, and
refuses symlinked/escaping targets. No existing Learning file is changed by it.
Leave Learning files unchanged for this focused check; newly created files are
counted separately and are allowed.

## Wait for a real due session, then capture it

Open Obsidian with **0.3.4** and Tutor settings. **Load saved sign-ins** and
explicitly select the intended app-owned registration. If it is signed out or
requires reauthorization, use **Sign in** for that selected registration with
fresh official browser consent. This is setup for renewal, not a rerun of the
accepted authentication checklist. Do not change accounts/settings or test a
different workspace. Leave this plugin instance running.

**A disabled Renew if due button immediately after successful sign-in is
expected.** Fresh consent supplies a new token validity period. Renewal becomes
due only when both the server's earliest permitted refresh time (if supplied)
has passed and the access token has at most 60 seconds left before expiry (or
has already expired). **This is not a 60-second wait after signing in.** The
actual wait depends on the returned token timing; this UI/report does not expose
that timing, so no fixed waiting interval can be inferred here.

Leave the selected sign-in and this plugin instance in place. Do not sign in again
to try to enable renewal: that replaces the saved grant with fresh tokens. Later,
click **Load saved sign-ins** to recompute the local due status and redraw the
settings. The button does not update on a timer. Loading is a local read; it
clears the catalog/model selection and does not send a refresh request or advance
the token's due time. **Proceed to the checkpoint below only when the selected
status is `ready` and Renew if due is enabled after that load.** Expired access
alone is allowed: the protected refresh grant is the renewal credential. Do not
force early renewal or change the system clock.

Before clicking Renew, run this PowerShell block **first**:

```powershell
& {
  [void](Read-Host 'Now copy the authentication report in Obsidian, return here and press Enter')
  Get-Clipboard -Raw | npm.cmd run check:phase3-native-renewal -- "$renewalVault" --checkpoint "$renewalRoot" "$renewalBaseline"
}
```

While it waits, in Obsidian run **Copy ChatGPT authentication report (no inference)**,
click **Copy report**, then return and press Enter. Copy the report last so a
copied command cannot overwrite it. Continue only if the helper reports
`phase3.native-renewal-checkpoint` with `saved: true`. `renewal_not_due` means no
checkpoint was created; wait for the natural boundary and refresh local status
later. For another refusal, return its fixed error and retain files; do not
repeatedly attempt renewal.

## Renew once and collect the result

In the same plugin instance and with the same selected registration, click
**Renew if due once**. Wait for it to settle. Do not select a model, switch a
registration, load again, disconnect, sign out or reload between these two reports;
the check requires exactly one new Renew observation. If renewal fails, stop and
collect its report; never retry an uncertain rotating token or clear a lock.

Run the block below first, then copy the new native authentication report last:

```powershell
& {
  [void](Read-Host 'Now copy the new authentication report in Obsidian, return here and press Enter')
  Get-Clipboard -Raw | npm.cmd run check:phase3-native-renewal -- "$renewalVault" --after "$renewalRoot" "$renewalBaseline"
}
```

Return the generated **`work/phase3-native-renewal-…json`**, including a failed
report if one is produced. On `native_renewal_check_refused`, return only that
fixed error and retain existing files. Do not post clipboard data unless it is
the redacted plugin report. After collection, **Disconnect** may be used to end
the connection while preserving the selected app-owned record. No extra sign-out
or authentication acceptance rerun is requested.

## Implementation and validation

The production OAuth/controller/lesson code and plugin version are unchanged.
`native-renewal-report.ts` accepts the 0.3.4 native report; the historical 0.3.3
auth reader remains pinned and unchanged. Before checkpointing, the collector
requires due status after an explicit local load and rejects reports predating
this baseline. It refuses repeated checkpoint writes, unexpected/private fields,
changed vault/root/runtime/action history, observation loss and nonzero inference.
Errors contain fixed codes, not clipboard contents. The next action is this new
local check once its natural timing boundary permits it; it is not a live-tutoring
enablement. Automated results are recorded in [TESTING](TESTING.md).
