# Use ChatGPT lessons in the marked Windows test vault

**tutor 0.3.17** · November 14, 2026 (America/New_York).
The Windows first-reply and cancellation/recovery checks are accepted. No rerun
or new acceptance report is requested. This build enables ordinary explicit-submit
lessons in the existing marked test vault. Keep the successful lesson, cancelled
lesson and all four failed lessons intact. The owner reports normal lessons are
working; no additional submission/report is needed. This update requests correct
Obsidian math syntax in future replies/questions and leaves saved text intact.
The owner has deferred checking that rendering to a future test; no standalone
math check is requested. [Phase 3 closeout](PHASE3_CLOSEOUT.md).

1. **Update and deploy.** Close Obsidian, let OneDrive sync and avoid concurrent
   builds on the other PC. In PowerShell in the existing checkout:

   ```powershell
   git pull --ff-only origin phase3/gpt-subscription
   if ($LASTEXITCODE -ne 0) { throw 'Update failed; preserve work and stop.' }
   $tutorVault = Read-Host 'Full path of the existing marked local test vault'
   npm.cmd run build
   if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
   npm.cmd run deploy:test-vault -- "$tutorVault"
   if ($LASTEXITCODE -ne 0) { throw 'Deployment refused; preserve the existing layout.' }
   ```

   Keep Node26.13.1/npm12.2.2. Use the existing marked local test vault only;
   never add a marker to a primary vault to enable it. No baseline/collector needed.

2. **Connect the existing personal sign-in.** Open the vault and confirm **tutor
   0.3.17**. In settings choose **ChatGPT**, then **Load saved sign-ins** and your
   existing personal sign-in. Use **Renew if due** only when due; otherwise
   **Connect**. Choose a visible model and **Confirm credit use is off**. Keep
   ChatGPT app credit use off. This local review clears on Disconnect, sign-in or
   model changes and reload. No new browser consent is requested.

3. **Start or continue a normal lesson.** For a fresh lesson, run **Ctrl+P → Start a statistics lesson with selected
   provider** or **Start a language lesson with selected provider**. Starting a
   lesson sends nothing. Optional context comes only from your explicit selection
   for that new lesson. **Preview bounded lesson context (local; sends nothing)**
   previews the current question/answer and selected sources; it omits recent turns.
   An existing normal lesson can continue under its next unanswered **You** heading;
   the updated math instructions apply to that next explicit submission too.

4. **Use explicit submission.** Write under the current **You** heading, then run
   **Submit lesson answer** once. Continue under the new answer area after a saved
   reply. **Cancel tutor continuation** stops a current turn locally; **Disconnect**
   stops owned work and keeps the saved sign-in. **Inspect exact saved GPT request
   and context manifest** shows what was committed for a sent attempt.

   On interruption/error, keep the draft. Resume can recover validated insertion
   but never resends an uncertain attempt. Do not reuse the earlier diagnostic
   lessons. **Submit as new attempt** is an explicit new request, may consume
   allowance and retains the prior attempt; it is never automatic. If the catalog
   or access expires, reconnect or renew only when due, choose the model and review
   credit use again before continuing. No automatic sign-in, model switch or retry.

## Scope and limits

This enables the accepted app-specific subscription path in the marked Windows
vault. Primary-vault use, Linux desktop acceptance, optional providers, Phase 5+
and release/merge remain outside the authorization. [Phase 4 development](PHASE4_PLAN.md)
is now authorized separately; this build still provides tutoring only. The legacy Codex route
stays blocked. Selected personal usage controls are owner-reported, not read or
changed remotely; remaining allowance is unavailable and is never unlimited.

The existing bounds remain: eight attempts per lesson, 16 KiB exact wire request,
four definitions, two excerpts of at most 2 KiB each, two recent applicable turns,
8 KiB tutor output, bounded stream/time and locally validated completion before
insertion. There is no diagnostic one-request cap or forced first-text cancel in
normal lessons. One owned operation runs at a time. Context omissions are recorded;
submitted question/answer text is never silently truncated.

The real reports establish a completed first reply and local cancellation/recovery
in separate runs. Generated tests cover continued turns and selected context; no
live two-turn continuity, teaching/grading quality, remote stopping/refund, other
account/workspace, simultaneous-grant or crash certification is claimed. These
limits do not request another acceptance-test loop. Keep ordinary feedback or a
fixed error message for follow-up; no private draft/raw stream upload is needed.
[Evidence and admission decision](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316).
