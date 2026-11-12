# Short Windows GPT integration check — gated

**The live plugin flow below is still gated.** Live GPT is blocked by
[readiness gates](PHASE3_READINESS.md); 0.3.2 refuses before app-server startup.
The separate [native authentication check](PHASE3_NATIVE_AUTH.md) passed on
0.3.3 with zero inference and is accepted without a rerun. The standalone utility/DPAPI/store/consent diagnostics
are accepted and must not be repeated. The completed
Phase 1/2 acceptance and standalone GPT smoke test are not repeated. The flow
below is prepared for a later gate-cleared build, not executed evidence.

Keep the shared OneDrive source/plugin folder. Update/build that shared source
once, with no simultaneous edits/builds on the other machine. Each Windows
machine keeps its own existing local marked disposable vault, settings, writer
identity and official-client authentication. Never synchronize/copy credentials,
plugin `data.json` or learning history between those separate test vaults.
`D:\tutor\test_vaults\phase1` is only one machine's reported path.

When the required gates are verified, use PowerShell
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

Before starting the new lesson, **disable the plugin** in the local test vault.
Capture the old files and retain the path printed as `baselineFile`:

```powershell
npm run acceptance:phase3 -- "$vault" --baseline Learning
$baseline = Read-Host 'Paste the printed work/phase3-baseline-...json path'
```

Use this vault's configured learning root in all commands if it differs from
`Learning`. Baseline reports contain paths/lengths/hashes, no note contents, and
are bound to this machine's vault/root. Re-enable the plugin after capture so its
new event segment does not append to a pre-existing segment. Use one new lesson;
leave old notes unchanged. Keep the two machines' acceptance runs separate.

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
npm run acceptance:phase3 -- "$vault" --compare Learning "$baseline"
```

Reports contain metadata/hashes, not answer text, and are saved under `work/`.
The audit checks saved lessons; compare additionally checks every original file
against the pre-flow baseline, allowing only added paths. Changed/missing old
files fail and remain untouched. Neither report proves manual actions or unsaved
capture by itself. A report from the other machine/root is refused.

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
