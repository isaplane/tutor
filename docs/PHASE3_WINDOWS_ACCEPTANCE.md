# Short Windows GPT integration check — gated

**No Windows action is requested now.** Live GPT is blocked by
[readiness gates](PHASE3_READINESS.md); 0.3.0 cannot launch it. The completed
Phase 1/2 acceptance and standalone GPT smoke test are not repeated. The flow
below is prepared for a later gate-cleared build, not executed evidence.

Keep the shared OneDrive source/plugin folder. Update/build that shared source
once, with no simultaneous edits/builds on the other machine. Each Windows
machine keeps its own existing local marked disposable vault, settings, writer
identity and official-client authentication. Never synchronize/copy credentials,
plugin `data.json` or learning history between those separate test vaults.
`D:\tutor\test_vaults\phase1` is only one machine's reported path.

When the required gates are closed and a safe launcher is implemented, use PowerShell
from the existing shared repository. Supply this machine's local disposable path:

```powershell
git status --short --branch
$vault = Read-Host 'Local marked disposable vault on this machine'
npm run deploy:test-vault -- "$vault"
```

Deployment checks the exact `.tutor-phase0-test-vault` marker contents
`Disposable Adaptive Learning Phase 0 vault` plus LF, refuses unsafe destinations,
and copies only bundle/manifest. Do not change the marker to make another vault
eligible. The branch must be `phase3/gpt-subscription`; preserve local work.
Use the existing Node/dependencies; no repeated Phase 1 setup/checklist is needed.

In Obsidian, enable/reload the gate-cleared build in that local test vault. Select
GPT, Connect (Sign in through the official browser flow only if needed), and
explicitly select an authenticated catalog model. Start one statistics lesson.
Type one short answer, leave it unsaved, and Submit lesson answer. Inspect the
saved request/manifest. On the next response, Submit and Cancel once. Restart the
plugin, open the note, and Resume: it must retain the draft and require an explicit
new attempt rather than resending. Complete the lesson and Disconnect. Observe
that the separate official client remains signed in. This is at most two requested
turns (cancelled usage may still count); never exhaust an allowance or purchase
credits. Actual account failures remain unverified unless safely observed.

Automate saved IDs, counts, snapshots, contexts, statuses and output comparisons:

```powershell
npm run acceptance:phase3 -- "$vault" --audit Learning
```

Use the configured learning root instead of `Learning` if it was changed. The
report contains metadata/hashes, not answer text, and is saved under `work/`.
It cannot independently prove the manual actions or an unsaved capture.

Only if a copied-buffer comparison is needed: in the lesson editor choose
**Source mode** from the editor mode menu, then **Ctrl+A**, **Ctrl+C**. Run:

```powershell
$source64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((Get-Clipboard -Raw)))
$source64 | npm run acceptance:phase3 -- "$vault" --source-base64 Learning
```

This preserves the copied source's Unicode, whitespace and line endings; it does
not normalize the submitted answer. No clipboard action is needed in the current
blocked build. A passing audit alone does not certify rendering, sync/locks,
performance, isolation or real subscription-failure behavior.
