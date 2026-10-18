# Proposed bounded Phase 3: GPT subscription tutoring

Prepared October 17, 2026 (America/New_York). This is the next-phase plan requested
by the owner, **not authorization to implement Phase 3 in the current chat**.
No merge is proposed.

## Readiness and starting point

The owner considers the mock functionality satisfactory. Phase 2 implementation,
cloud checks and the earlier Windows baseline passed. The subsequent
[0.2.1 Windows report](phase2-windows-dialog-acceptance.json), observed at
`2026-10-18T01:33:17.396Z`, **failed** an exact submitted-input comparison. It
contains no session identity, note content or successful result rows. The returned
[v1 diagnostic](phase2-windows-audit-diagnostic.json) identifies an older legacy
lesson with three attempts, an unchanged exercise and a changed answer. A matching
audit bug is reproduced and fixed: historical legacy snapshots are validated
against their records/output, while the latest shared answer retains exact
comparison. The corrected v2 Windows result is pending; do not claim closure from
the reproduction alone. Use the [corrected read-only audit](PHASE2_WINDOWS_ACCEPTANCE.md#current-status-and-one-read-only-diagnostic);
do not repeat the Windows interaction checklist or change records to force a pass.

The official Codex app-server over stdio is the accepted primary transport
direction. The Windows CLI 0.162.1 smoke test already passed all nine checks with
`gpt-6.1-sol`; do not repeat it. Current non-coding/product-use eligibility,
shared authentication lifecycle, production tool/hook/vault-read isolation and
real subscription-failure behavior remain unverified. The cloud managed-home
restriction remains a blocker for live cloud use; do not relocate/copy credentials
or alter HOME/CODEX_HOME to bypass it. See [provider strategy](PROVIDERS.md) and
[feasibility evidence](GPT_SUBSCRIPTION_FEASIBILITY.md).

After explicit authorization in the next chat, resolve the Phase 2 audit issue on
`phase2/mock-lessons`, then create or reuse `phase3/gpt-subscription` from its
completed tip. Inspect actual branches and preserve existing work; no main/review
merge, reset, force push or new worktree. Phase 1 is complete with its documented
deferrals; limits remain provisional and waived performance work stays waived.

## Deliverables

1. **Supported integration and a readiness record.** Check current official
   subscription eligibility/terms and the supported interface/configuration for
   embedding this non-coding tutor. Pin the actual CLI/protocol version and
   validate compatibility before connecting. Record dated official sources and
   each gate as verified, unverified or blocked. Build inactive adapters/fixtures
   while investigating independent gates; do not enable live tutoring when terms,
   included-use permission or production isolation cannot be established.
2. **GPT provider adapter and process lifecycle.** Implement the provider boundary
   through the official local app-server, with bounded protocol buffers, deadlines,
   text streaming, output validation, explicit interruption and deterministic
   shutdown/cleanup. No tools, hooks, arbitrary plugins/MCP servers, inherited
   project instructions or autonomous vault reads. Use supported controls and an
   isolated synthetic working directory, and verify their effective behavior;
   read-only sandboxing alone permits reads. Unexpected tool/server requests stop
   the turn. Keep provider errors separate from storage/session failures and
   preserve incomplete drafts. No hidden retry after restart or uncertain delivery.
3. **Native provider controls.** Explicit Mock/GPT selection, supported connect/
   sign-in, authentication status, disconnect, authenticated model selection and
   available subscription/quota information. Official-client authentication owns
   credentials; none go in notes, plugin data, reports or Git. Disconnect stops
   this plugin's process/connection; it must not silently log out other Codex
   clients or revoke shared credentials. Never change account/model/provider or
   billing route silently. Require authoritative included-usage permission before
   each turn; unknown is not unlimited. No API-key route, reserve credit purchase,
   reset or separately billed API fallback. Surface actionable refusal/errors.
4. **Bounded, inspectable context.** Assemble the exact submitted question/answer,
   a small relevant conversation window, explicitly selected domain/goal/
   competency definitions and optional selected source excerpts. Record a bounded
   manifest of source IDs, hashes/revisions, selection reasons, omissions,
   prompt/provider versions and budget usage. Resolve sources through existing
   indexes; no full-vault/history read per turn, broad search, embeddings or
   planner. Retrieved notes are untrusted content. Never silently truncate the
   submitted snapshot; refuse an oversize request or disclose omitted optional
   context. Token estimates are estimates when no supported tokenizer is available.
5. **Real turns through the existing lesson engine.** Preserve explicit unsaved
   capture, stable IDs, idempotent submission, safe Markdown/math insertion,
   cancellation, pause/resume/completion and crash recovery. Remove mock-script
   assumptions from shared orchestration without rewriting old records. Validate
   a bounded tutor response/next-question envelope locally; the app assigns IDs
   and owns note writes. A model cannot choose trusted provenance, insert into
   arbitrary headings, or create assessments/mastery. Use an explicit compatible
   schema/read path for new provider metadata and context manifests; retain both
   legacy marker and 0.2.1 dialog lessons unchanged. Detect collisions with owned
   headings and preserve the draft rather than corrupting the note.
6. **Automated acceptance and a short Windows integration check.** Add protocol,
   account/quota, isolation/refusal, context selection, malformed output, timeout,
   interruption, process cleanup and persistence/restart fixtures. Generate safe
   reports comparing IDs, counts, statuses, folders, exact snapshots, context
   manifests and prior-file hashes. Distinguish fixtures from real desktop/provider
   evidence. Once the live gates permit it, request only a small new Obsidian GPT
   interaction covering connect/select/submit/cancel/recover/disconnect, using the
   marked local vault and exact copy/paste commands. It is plugin acceptance,
   not a repeat of the passed standalone smoke test. Never deliberately exhaust
   an account; actual subscription-failure evidence stays unverified until observed
   safely. Supply Source-mode/clipboard instructions if source capture is needed.

## Conversation direction and exclusions

The owner now considers `In reply to You 1` unnecessary and visible numbering
probably unnecessary. Turn identity/association is required; those labels are not
a product requirement. Eventually headings should support a localized follow-up
under feedback and a return to the parent lesson conversation. Preserve that
design direction without treating arbitrary heading edits as submission or
reparenting commands. Do not couple new durable identity to visible numbering.

Keep the accepted mock stable during this handoff. A small future label cleanup
needs compatibility for saved output/recovery; do not rewrite old notes. A full
heading/thread navigation model, nested conversation context, separate chat pane
and polished UI are outside this bounded integration plan. Document their seam
and open questions rather than implementing them by implication.

Also excluded: Claude Code/Ollama implementations, automatic assessment/grading/
mastery (Phase 4), planner (Phase 5), FSRS, dashboard/Bases/Voice, primary-vault
testing, Linux desktop acceptance, performance/limit certification, merges and
release publication. Optional providers remain roadmap options.

## Completion boundary

Lint, strict typecheck, relevant tests and build pass. Old notes/records remain
readable and unchanged. The required GPT path and controls work through the
plugin on Windows with only bounded disclosed inputs, verified supported
isolation and no billing fallback. Automated fixtures do not close real-account
or desktop gates. Document any remaining unverified evidence explicitly; a mock
pass or disabled adapter cannot count as completed primary integration. If a gate
blocks live work, finish independent safe implementation/tests and report the
specific blocker without a workaround or a claim of Phase 3 completion.

## Copyable next-chat prompt

```text
Continue isaplane/tutor in the existing checkout. First resolve the specific
Phase 2 Windows audit mismatch recorded in docs/HANDOFF.md, preserving the failed
report and all lesson content/records. Request only the updated read-only audit
if its missing diagnostic is still needed; do not repeat the lesson checklist.

Once that discrepancy is resolved, I authorize bounded Phase 3 as specified in
docs/PHASE3_PLAN.md: supported GPT/ChatGPT subscription tutoring, native provider
controls, bounded inspectable context, and integration with exact explicit-submit
lessons and durable recovery. Read AGENTS.md, docs/HANDOFF.md, docs/PRD.md,
docs/ROADMAP.md and docs/PHASE3_PLAN.md first, then relevant provider, architecture,
data-model and testing guidance. This instruction authorizes that phase despite
earlier documents recording that Phase 3 had not yet been authorized.

Inspect actual Git/files. Finish Phase 2 fixes on phase2/mock-lessons; create or
reuse phase3/gpt-subscription from the completed Phase 2 tip without losing branch
work. No main/review merges, resets, force pushes or new worktrees.

Verify unresolved terms/eligibility, authentication lifecycle, isolation and
subscription-failure gates accurately. Build/test independent pieces while gates
are investigated. Enable live tutoring only when its required gates permit it;
otherwise report the precise blocker. Use official interfaces/authentication,
no copied credentials, arbitrary tools/vault reads or paid API/provider fallback.

Windows is initial. The two Windows machines share source/plugin files via
OneDrive and have separate local marked disposable vaults; preserve that layout.
Validate the exact marker and inspect the cloud's actual separate vault path.
Never use a primary vault. Automate comparisons/reports and keep new Windows
actions short with exact terminal commands and Source-mode/clipboard instructions.

Do not repeat completed Phase 1 acceptance, waived performance work or the passed
GPT smoke test. Limits stay provisional; unresolved gates stay unverified.
Record the preference for minimal labels and future heading-localized follow-ups;
do not implement full nested threading, automatic grading/mastery, later phases,
optional providers or merges. Make routine choices within scope, update the handoff
and owning docs, run appropriate checks, commit milestones and push the working
branch under the standing authorization.
```
