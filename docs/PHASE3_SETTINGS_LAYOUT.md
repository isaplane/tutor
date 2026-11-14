# Windows settings layout — passed; do not repeat

Plugin **0.3.9** · November 13, 2026 (America/New_York).
The owner reported **“Looks good”** and asked to continue Phase 3. This closes
the settings clipping check. No JSON was requested; no additional auth evidence
is inferred. Next: [the first live tutoring check](PHASE3_NATIVE_LIVE.md).

The instructions below are historical; **do not repeat them**.

1. **Update the plugin.** Close Obsidian, let OneDrive finish syncing, and avoid
   concurrent builds on the other PC. In PowerShell in your existing Tutor
   checkout, run:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $layoutVault = Read-Host 'Full path of the existing marked local test vault'
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$layoutVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   ```

   Keep Node **26.13.1/npm12.2.2**. Use only the existing marked local test vault;
   do not create markers or move files to bypass a refusal.

2. **Check Tutor settings.** Open that vault, confirm plugin **0.3.9**, and click
   **Load saved sign-ins** once. Check that descriptions are readable and all
   buttons fit. Narrow the window once: controls should wrap onto another line.
   Long dropdown labels may shorten inside the closed dropdown.

3. **Reply with the result.** Say whether the clipping is fixed, or describe what
   still clips. No JSON report or account details are needed.

## Optional context

Descriptions now sit above controls. The build and deploy commands include the
new `styles.css`, which applies only to Tutor settings. Browser fixtures passed
at four pane widths with normal/enlarged text and generated long labels; your
Obsidian layout was subsequently accepted by the owner. General live tutoring
remains gated; 0.3.10 adds a separate bounded acceptance permit.
