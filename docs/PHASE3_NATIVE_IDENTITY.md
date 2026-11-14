# Windows returning identity — passed; do not repeat

Plugin **0.3.8** · Accepted November 13, 2026 (America/New_York).
The [owner's report](phase3-windows-native-identity-passed.json) passes all
**twelve source-recomputed checks**. One returning sign-in matched the selected
issuer/subject/client, reused its registration and read back the protected record.
One listener opened/closed, work settled, and the ready catalog contained eight
models. Zero model requests; exact marker and **2 original Learning files
unchanged, 0 changed/missing/added**. No authentication rerun is needed.

Observed `2026-11-14T03:01:28.599Z` (**November 13, 10:01 p.m. New York**),
helper/plugin0.3.8, helper **Node24.20.0**, embedded **Node20.18.2/Electron34.2.0**,
Chrome132.0.6834.196. The original **4,007 bytes** are archived unchanged, SHA256
`78420a57a666016de071df7aa2d546661a555445b7457cbe282f6ed6aa2a2518`.
Strict raw schema/evaluator equality, outer fields/counts and timestamp order
were checked. Only one registration was present, so this is not real multi-account
preservation evidence. Included-use review was false before and after, not an
observed true-to-false transition. Different-account/workspace switching,
simultaneous remote grants, app crashes and inference remain unverified.

The accompanying screenshots revealed squeezed descriptions and clipped buttons.
Plugin **0.3.9** fixes that layout; next is the [short visual check](PHASE3_SETTINGS_LAYOUT.md).
The identity commands remain only in the historical 0.3.8 build/tests.

## Historical instructions — completed; do not rerun

1. **Update and prepare.** Close Obsidian, let OneDrive sync, and avoid concurrent
   builds on the other PC. In PowerShell in the existing Tutor checkout, run:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $identityVault = Read-Host 'Full path of the existing marked local test vault'
   $identityRoot = 'Learning'
   $OutputEncoding = [System.Text.UTF8Encoding]::new($false)
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$identityVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   npm.cmd run check:phase3-native-identity -- "$identityVault" --before "$identityRoot"
   if ($LASTEXITCODE -ne 0) { throw 'Baseline refused; preserve files and stop.' }
   $identityBaseline = Read-Host 'Paste the printed work/phase3-native-identity-...baseline.json path'
   ```

   Use only the existing marked local test vault; adjust `Learning` if needed.
   Keep Node26.13.1/npm12.2.2. Do not create markers or move files to bypass refusal.
   Keep this terminal open.

2. **Select the saved sign-in.** Open that vault and confirm plugin **0.3.8**.
   In Tutor settings, click **Load saved sign-ins** and select the saved sign-in
   used for the earlier checks. Its label now includes a stable code; older records
   initially say **Saved sign-in**. Do not select **New sign-in**. If there are
   several and you cannot identify the intended one, stop and tell me.

3. **Prepare the identity check.** Close settings. Run **Ctrl+P → Prepare ChatGPT
   identity check**. Expect **“Identity check ready.”** Finish steps 4–6 within
   fifteen minutes and keep Obsidian open. On refusal, stop and send the fixed message.

4. **Sign in once.** Reopen Tutor settings and click **Sign in** once. In the
   browser choose the **same personal account** used previously, then return to
   Tutor settings. Wait for **Connected** and inspect the account label; do not
   click Load again, Renew, Connect or select a model. Returning sign-in may finish
   without another consent page. If the account is unexpected, Disconnect and stop.
   If sign-in fails, keep the files and continue only to collect the report.

5. **Start the collector before copying the report.** In the same PowerShell
   terminal, copy and run this block, then leave it waiting:

   ```powershell
   & {
       [void](Read-Host 'Now copy the identity report in Obsidian, return here and press Enter')
       Get-Clipboard -Raw | npm.cmd run check:phase3-native-identity -- "$identityVault" --after "$identityRoot" "$identityBaseline"
   }
   ```

6. **Copy the report last.** Close settings. Run **Ctrl+P → Copy ChatGPT identity
   report (no inference)**, then **Copy report**. Return to PowerShell and press
   **Enter without copying anything else**. On refusal, send only the fixed error.

7. **Upload the printed `work/phase3-native-identity-….json`.** Expected: twelve
   checks true, zero model requests, and original Learning files unchanged.
   If account details were absent or the label looked wrong, mention that without
   posting your name/email. Keep any failed report; do not repeat sign-in.

## Optional context

The completed unload check is closed. This check covers the remaining observed
identity-continuity gap: one fresh ID token must match the selected saved issuer,
subject and issued client; its encrypted record must read back at the committed
revision. It also verifies registration separation and closed listener/work.
It does not require a second account, workspace switch, concurrent remote refresh,
token-expiry wait or allowance exhaustion. Existing credit settings stay unchanged.

Names/emails are optional display metadata from validated ID tokens, never identity
or workspace keys. They stay in the protected per-machine record and local settings
view, not synced settings, notes, URLs or copied reports. A stable registration
suffix replaces list-position labels such as “Saved 1”. Old records remain readable;
the explicit sign-in supplies available display details without decoding old tokens
as fresh authentication. Sign-out retains this local account mapping but clears tokens.

The checkpoint is private to this plugin instance and is lost on reload. The
copied report contains runtime/status/counts and comparison results, no account
details, registration identifiers or credentials. Its helper only validates that
report and compares original selected-root bytes. Other-record revision comparisons
come from the native controller's protected reads, not a helper credential scan.

Live tutoring remains blocked. This evidence is accepted; next implementation
reviews readiness for the bounded real Responses/editor test. Different-account/
workspace switching,
simultaneous remote grants and app crashes remain unverified; this check does not
claim them or request deliberate races. Fixture separation/refusal and the accepted
Windows process-ownership evidence remain distinct from those cases.
