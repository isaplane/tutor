# Phase 3 in progress; live GPT blocked

Updated October 17, 2026 (America/New_York). Read `AGENTS.md`, `PRD.md`,
[the authorized plan](PHASE3_PLAN.md), [readiness](PHASE3_READINESS.md) and
[the implementation contract](PHASE3_INTEGRATION.md). Inspect actual Git/files.

## Authorization and checkout

The owner explicitly authorized bounded Phase 3, superseding earlier documents'
planning-only status: supported GPT/ChatGPT subscription tutoring, native provider
controls, bounded inspectable context and exact explicit-submit/durable recovery
integration. Phase 1/2 are complete with documented deferrals. No optional provider,
automatic grading/mastery, full nested threading, later phase or merge is authorized.

Existing checkout `/workspace/tutor`; working branch `phase3/gpt-subscription`,
created from actual completed remote `phase2/mock-lessons` tip `ad3d1ae` after
fetching it. The starting local `work` checkout was stale Phase 0, not the actual
Phase 2 tip. Local foundation/work/review branches and the completed Phase 2
remote are preserved. No reset, stash, worktree, main/review merge or force push.
Standing authorization covers checks, owning docs, milestone commits and normal
pushes. Inspect current upstream/HEAD rather than assuming a commit identity.

## Delivered independent milestone — plugin 0.3.0

- Native Mock/GPT selection, connection/sign-in/disconnect controls, explicit
  authenticated model selection, safe status/allowance display and context
  selection/inspection. **The production factory refuses before launch**; these
  controls cannot enable live tutoring while required gates are unverified.
- Inactive pinned Codex protocol adapter plus bounded stdio driver, tested with
  in-memory protocol fixtures and real synthetic subprocesses. There is no
  production launcher. Candidate config validation is not isolation attestation.
- Exact bounded context bundles with snapshot/payload/source hashes, selection
  reasons/revisions, omissions and disclosed byte/token estimates. Only explicit
  indexed definitions/excerpts and a small eligible same-lesson window are used.
- Strict reply/next-question envelope validation and app-owned insertion through
  the existing engine. Markdown/math render normally; structural collisions,
  active markup/embeds and malformed output retain an incomplete draft.
- Additive v2 `tutor.lesson` records preserve v1 mock/marker/dialog formats unchanged.
  Immutable context precedes inference; raw partial envelopes and validated output
  are separate. Reopen/Resume never resend uncertain GPT delivery; explicit new
  attempts can send again. Validated insertion recovers without a provider.
- Fresh Phase 3 fixture/report helper and prepared, unrun
  [short Windows plugin check](PHASE3_WINDOWS_ACCEPTANCE.md). No owner action is
  requested while gates block live use.

Minimal labels and future heading-localized follow-ups returning to a parent
lesson remain recorded preferences. Existing numbering/reply-parent text is
retained for compatibility. No old-note relabeling or nested-thread implementation.

## Actual validation and evidence

Linux Node v24.19.0: **`npm run check` passed lint, strict typecheck, 102 tests,
zero failures/skips, and build.** Source/fixture checks do not certify Windows
Obsidian, effective provider isolation, account lifecycle or teaching quality.

`npm run acceptance:phase3 -- /workspace/tutor-dev-vault-phase0` passed with
**zero model requests**, three synthetic turns, exact snapshots/context hashes,
generated follow-up, duplicate reuse, invalid-output retention, explicit retry/
completion and restart refusal to resend. It preserved **16** earlier fixture
files, including a v1 lesson, in a fresh `GptIntegrationFixtures/<run-id>` root.
Outer `Learning` was absent (**0** files), so nonempty compatibility/preservation
was deliberately verified inside that isolated root. [Raw report](phase3-cloud-fixtures.json).
The native [read-only audit](phase3-cloud-audit.json) and
[base64-source comparison](phase3-cloud-source.json) also passed, preserving all
**65** files in that root. The source comparison used saved synthetic file bytes,
not a human Windows clipboard or an unsaved editor. Reports contain metadata/hashes.

The exact marker and real separate vault path were inspected and validated:
`/workspace/tutor-dev-vault-phase0`, `.tutor-phase0-test-vault` containing exactly
`Disposable Adaptive Learning Phase 0 vault` plus LF. The 0.3.0 bundle/manifest were
deployed there, independently byte/SHA-256 compared with `dist`, and contain no
fixture provider. Obsidian was not opened here. No primary vault was used. Local documentation validation
passed 169 links and whitespace checks; prior Windows evidence files are unchanged.

Dependency installation passed using
`npm ci --ignore-scripts --no-audit --no-fund --cache /workspace/.cache/npm`.
The default npm cache was unwritable; no home/authentication location was changed.
Synthetic subprocess diagnostics found that this managed Node's child stream
writes to pipes dropped output; raw stdin/stdout fixture I/O made the test valid.
This is not evidence of a Codex/Windows failure or repair. Real synthetic child
EOF, timeout, overflow/refusal and bounded signal cleanup are tested separately
from the unrun official-client lifecycle.

## Precise live blockers

Current official documentation and the pinned public source were reviewed; links,
interpretations and closure criteria are in [PHASE3_READINESS.md](PHASE3_READINESS.md).

1. Eligibility/terms for this non-coding embedded product on the pinned
   Codex-managed login route remain **unverified**, not declared prohibited.
2. Supported effective Windows startup/tool/hook/MCP/plugin/instruction and
   autonomous-file-read isolation remain **unverified**. Empty environments and
   candidate flags are promising controls, not a full tool inventory or prevention
   proof. There is deliberately no production launcher to run before this gate.
3. Shared-cache refresh, external account changes, login cancellation, owned
   launcher/native-child cleanup and plugin disconnect remain **unverified on Windows**. Official docs confirm shared login/
   logout semantics; the adapter never sends logout and synthetic lifecycle tests
   do not certify the real shared-client behavior.

Authoritative `ordinaryUsageAllowed === true` is required per turn. Percentages,
credits/reset times and missing metadata cannot establish permission. Real
subscription-failure behavior remains unverified until safely observed; it is not
an exhaustion prerequisite. No deliberate exhaustion, reserve credits, purchases,
resets or separately billed/provider fallback is allowed.

The newly documented separately registered OAuth ChatGPT plan-usage route was
investigated but not adopted. It has distinct registration/token ownership and
provider configuration, so it cannot silently replace the chosen route or verify
its eligibility/isolation. No login, token read/copy, inference, support message or
client registration ran. Installed public package metadata is 0.162.1; actual new
app-server/runtime compatibility was not probed. The earlier cloud managed-home
restriction was neither bypassed nor repaired.

## Preserved acceptance and machine layout

The [corrected Phase 2 Windows v2 report](phase2-windows-dialog-passed.json),
observed `2026-10-18T01:56:08.375Z`, passed both groups: four completed sessions,
a two-turn dialog, legacy history and preservation of 215 files. Prior failed
audit reports remain unchanged as tooling history. Phase 1 and the
[all-nine-check GPT smoke test](gpt-subscription-windows-live-passed.json) remain
accepted with their documented boundaries. Do not repeat these checks or waived
performance work. Numeric limits remain provisional; sync/locks, Linux desktop
and unmeasured performance stay deferred/unverified.

The two Windows machines share source/plugin files through OneDrive, with separate
local marked disposable vaults, settings, writer IDs and authentication. One
reported local path is `D:\tutor\test_vaults\phase1`; it is not universal. Deploy
only bundle/manifest. Do not copy settings, history or credentials between machines.

## Next concrete action

Continue within authorized Phase 3: establish product eligibility and supported
startup/Windows isolation, implement a safe launcher only when those controls are
proved, then validate real authentication lifecycle before enabling tutoring.
Only then run the small prepared Windows **plugin integration** check. No more
Phase 1/2 Windows actions, standalone GPT smoke tests, benchmark routines or
credential workarounds are requested. An inactive adapter does not complete
primary integration; Phase 3 remains incomplete and no merge is authorized.
