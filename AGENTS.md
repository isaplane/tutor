# Working on Adaptive Learning for Obsidian

Read `docs/HANDOFF.md` first, then `docs/PRD.md`. Load the architecture, data model,
provider strategy, decision log and test guidance relevant to the current task.
Use `docs/DEVELOPMENT_CONTEXT.md` for chat/handoff conventions.

- Latest owner failure (November 16): the next Ask for changes reached
  `response.completed` but failed `subscription_invalid_output` at `planning_output`:
  325,414 stream bytes, 3,572 text bytes, 1,004 seen / 1,003 accepted events,
  HTTP200/missing MIME and one accepted metadata event. Initial outline generation
  remains accepted. The supplied saved request/output confirms six skills and
  three goals reuse IDs from the previous unapproved draft; exact request, schema
  and input hash pass. **0.5.5** adds an explicit `study.outline.v2` draft-revision
  contract and read-only fixed output-validation diagnostics. V1 prompt/request
  bytes, accepted output, terminal authority and approval stay unchanged. Follow
  [one new revision](docs/PHASE5C_REVISION_FAILURE.md#resume-the-revision-once), including
  explicit reconnect before the request. Preserve the successful outline and all
  three failed attempts; never promote failed text. All six new cases and lint/
  typecheck/build pass. The full run passes 577/578; an old subprocess cleanup
  failure passes unchanged in isolated recheck. Keep this mixed-run qualification
  and the initial test-setup reconnect correction in HANDOFF. The preservation
  audit passes 287 non-Markdown files and all 41 reports.
  Approval/reopening and 5D remain pending; no earlier Windows acceptance rerun.
- Latest owner outcome (November 16): “I received an outline” after the 0.5.4
  follow-up. Accept initial outline generation by owner report; do not repeat
  setup, area creation or Suggest outline. The installed version was not separately
  restated and no new transport report was supplied. Resume only the
  [remaining revision, approval and reopen checks](docs/PHASE5C_PLANNING_LIMITS.md#received-outline-remaining-checks).
  Those checks remain pending; this does not complete Phase 5. Runtime and prior
  generated validation are unchanged. Record concrete issues or the remaining
  result before continuing 5D; preserve both failed requests and all prior acceptance.
- Latest repair (November 16): the next owner diagnostic confirms the planning
  HTTP stream exceeded 512 KiB: 525,093 received bytes, 8,795 text bytes, 1,802
  accepted events, HTTP200 and `subscription_http_response_bounds`. Missing MIME
  is supported and was not the cause. **0.5.4** gives planning its own bounded
  8 MiB stream / 256 KiB frame / 32,768-event profile and planning-only diagnostic
  counters. Teaching/assessment, 64 KiB planning output, deadlines, accepted events,
  terminal proof and no-resend behavior stay unchanged. Preserve both failed
  attempts; the first attempt's discarded cause stays unknown. Follow
  [the size-limit fix](docs/PHASE5C_PLANNING_LIMITS.md) for one new explicit request
  in the existing area. Checks: 572 cases, 571 passed in the full run; one old
  helper interruption and its leftover bundle needed an unchanged isolated recheck,
  now passed. All 8 new cases and lint/typecheck/build pass. Preserve this mixed-run
  qualification in [HANDOFF](docs/HANDOFF.md). The audit preserves 283 non-Markdown
  files and all 41 reports. No completed Windows rerun, migration, 5D start, merge
  or release.
- Previous diagnostic update (November 16): the first Windows Suggest outline failed with
  uncertain delivery and `planning_provider_failed`. The owner supplied the saved
  request/draft. Exact hashes, output parsing and normalization pass offline; a
  generated workflow also accepts the same content. The actual stream/native
  failure remains **unknown** because 0.5.2 discarded the specific cause. Do not
  call it an output-format rejection or provider outage. **0.5.3** adds optional
  bounded failure diagnostics, clear status wording and Copy diagnostic. It does
  not establish a repair for the underlying issue or promote the old text.
  [Follow-up](docs/PHASE5C_PLANNING_DIAGNOSTICS.md) prepares one new explicit request
  in the existing area, preserving the first attempt. Read [HANDOFF](docs/HANDOFF.md)
  for final checks: 564 generated tests (10 new), lint/typecheck/build pass; the
  audit preserves 278 non-Markdown files including all 41 reports. No completed
  Windows rerun or 5D start; await the scoped result.
- Previous 5C milestone: [native Study areas](docs/PHASE5C_NATIVE_STUDY_AREAS.md)
  is implemented at **0.5.2** from 45d65a9, following 5B in this continuation.
  The owner asked to work until a blocker or a new local test was ready. The
  [first new Windows outline check](docs/PHASE5C_WINDOWS_OUTLINE_CHECK.md) is now
  prepared; the latest blocked report above supersedes its previously unrun status.
  No completed Windows/auth/assessment acceptance rerun. Full generated run:
  554 cases, 553 passed and one old subprocess timeout; the unchanged test passes
  in isolated recheck. All 15 new cases and lint/typecheck/build pass. Retain the
  mixed-run qualification. Preservation passes 272 unchanged non-Markdown files,
  including 226 source/test/tooling and all 41 archived reports. After the outcome,
  resolve concrete issues or continue 5D generic lesson/activity execution, then 5E
  feedback and 5F completion. Outline approval is not Phase 5 completion or mastery.
- Previous 5B milestone: [durable AI planning](docs/PHASE5B_DURABLE_PLANNING.md)
  is implemented at **0.5.1** from241b499. Full generated run:539 cases,537 passed
  and two old auth HTTP timeouts; both pass unchanged in isolated follow-up.
  All23 new planning cases pass; lint/typecheck/build pass. Keep the initial failure
  log and do not claim a clean single-run pass. Continue5C to a focused new native
  study-area/outline check under the active owner instruction below. No completed
  Windows rerun, real cloud inference, migration, merge or release.
- Active owner instruction (November 16, 2026): continue from 5A through the
  authorized remaining Phase 5 milestones until a real blocker or a focused new
  local test is ready. Do not stop merely because 5B's generated core is complete.
  Preserve prior Windows acceptance and checkpoint/commit/push buildable milestones.
  The immediate sequence is 5B durable planning, then 5C native area/outline review
  and its first new scoped Windows planning check. That check is not full Phase 5
  completion; 5D/5E lesson execution and feedback still follow. A compatibility
  regression was found: the old assessment feature gate accepts only 0.3.x, so
  restore its availability for 0.5.x with generated regression coverage.
- Current continuation (November 16, 2026): the owner authorized implementing 5A.
  [Study-area records and local approval](docs/PHASE5A_LOCAL_WORKFLOW.md) are now
  implemented in **0.5.0**, from clean `936c018` on `phase5/goals-planner`.
  This adds strict local records, authored-area preservation, immutable application
  and no-provider recovery, explicit policies and reserved lesson/run identities.
  No new model request, native command or actual planned-activity execution is enabled.
  Next implement **5B durable AI planning** with generated transport, separate purpose
  validation/admission, bounded context and terminal-attempt provenance; 5C supplies
  the native Study areas UI. **516 generated tests (38 new), zero failures/skips,
  lint/typecheck/build pass.** Read the revised plan and HANDOFF for the next boundary.
  The owner questioned version drift: development builds now explicitly use
  `0.<phase>.<update>`. Package/manifest/lock advance together; this is not a claim
  Phase 5 is complete. Keep historical 0.3.x reports and stored schema/prompt versions
  unchanged. Preserve prior work; no completed Windows rerun, migration, merge or release.
- Previous design milestone (November 16, 2026): the owner instructed proceeding with
  the revised design. [PHASE5_STUDY_AREAS_PLAN.md](docs/PHASE5_STUDY_AREAS_PLAN.md)
  now defines the remaining Phase 5 milestones **5A–5F**. This milestone changes
  documentation only, from clean `6812e0a`; runtime remains 0.3.25 and the last actual
  code check remains 478 tests/lint/typecheck/build. Next implement **5A: records and
  local workflow**, with generated proposals and no new inference/UI activation.
  The design includes generic subjects, explicit policy bindings, separate planning
  admission, reviewable approvals and one learning session per planned lesson across
  its activities. Existing seed-only lessons/capture cannot supply that lifecycle.
  Preserve all old formats/evidence and phase boundaries; no automatic migration,
  completed Windows rerun, merge or release. Architectural/numeric choices in the
  design are provisional implementation choices, not new educational requirements.
- Latest owner clarification (November 16, 2026): use **study areas** above goals,
  with AI-proposed rough outlines, approved detailed lesson/activity plans,
  learner feedback, follow-up planning and periodic review. Read
  [STUDY_AREA_WORKFLOW.md](docs/STUDY_AREA_WORKFLOW.md). AI-assisted planning was
  already explicit in the original Phase 5 specification; the recent deterministic
  core/manual controls are only a foundation. Do not declare Phase 5 complete
  from the interim UI check or defer the everyday study workflow to dashboards.
  This feedback turn removes Description from the goal editor and moves counts/
  diagnostics into a separate optional **Progress and details** window in 0.3.25,
  preserving saved descriptions and all underlying rules. Checks pass 478 generated
  tests (1 new), lint/typecheck/build. The study-area/AI planning lifecycle remains
  unimplemented; the revised design above now supplies the implementation sequence. The owner inspected
  the goal/planning UI, but did not report the whole Windows check passed. No rerun
  is requested for this clarification. Phase 6 reviews and Phase 8 source intake/
  incorporation retain their scope; no automatic migration, merge or release.
- Current authorization (November 15, 2026): the owner instructed beginning
  **bounded Phase 5** from the [prepared prompt](docs/PHASE5_NEXT_CHAT_PROMPT.md).
  Follow [PHASE5_PLAN.md](docs/PHASE5_PLAN.md). Work on `phase5/goals-planner`
  from verified `58cc6ce`, preserving Phase 3/4 and all prior work. The first
  planner/graph core and [native milestone](docs/PHASE5_NATIVE.md) are implemented.
  The owner instructed continuing after the core. Runtime **0.3.24** adds goal
  editing, audited candidate explanations/choice and separate lesson creation.
  Checks pass **477 generated tests (36 new)**, lint/typecheck/build. The new
  [focused Phase 5 Windows check](docs/PHASE5_WINDOWS_CHECK.md) is prepared but
  unrun; completion review remains. One goal at a time in the native UI, with the
  existing statistics/language starters and explicit rubric mappings. Reuse catalog
  schemas, typed adjacency and current v2 mastery/settings; incomplete, stale,
  unknown or conflicting evidence cannot satisfy prerequisites. Choices/overrides
  are in-memory intents with no provider or evidence-write capability. Starting
  a chosen lesson is separate and preserves existing admission/Submit gates.
  Planning audits current sources and pending change receipts without recovery
  or evidence writes; notifications invalidate pending reads/selections. Numeric
  bounds and ranking are provisional. No Phase 6+, merge, release or completed
  Windows acceptance rerun. The original Phase 4 local diagnostic remains
  unverified. This authorization supersedes older Phase 5 exclusions below.
- Previous request (November 15): record [future Phase 8](docs/PHASE8_LEARN_BEFORE_INCORPORATING.md):
  queue existing notes/documents/artifacts, teach and assess their contents, then
  incorporate only demonstrated knowledge with relevant existing-note links.
  This is a roadmap/requirements update only; do not implement the importer or
  expand Phase 5. Former Phase 8 hardening moves to Phase 9. Keep the source queue
  distinct from learned knowledge; exact formats and thresholds remain future design.
- Previous request (November 15): prepare a [Phase 5 next-chat prompt](docs/PHASE5_NEXT_CHAT_PROMPT.md)
  and fix copying the existing storage diagnostic. This turn prepares the handoff;
  it does not implement Phase 5 or mark the unknown Windows diagnostic passed.
  **0.3.23** adds **Copy report** and selectable report text, with graceful clipboard
  failure; **411 tests (1 new), lint/typecheck/build** pass with generated data.
  [Local update/copy steps](docs/PHASE4_STORAGE_STATUS_COPY.md) require no assessment
  or acceptance rerun. The local report is not needed to prepare the handoff;
  retain its unknown cause and strict coverage rules in future planning.
- GPT through supported ChatGPT subscription integration is the required primary
  path. Claude Code subscription integration and Ollama are optional. A mock or
  local-provider success cannot satisfy primary subscription feasibility.
- Previous authorization (November 14, 2026): bounded Phase 3 is complete with
  [documented deferrals](docs/PHASE3_CLOSEOUT.md). The owner explicitly defers the
  post-fix Obsidian math check to a future test and authorizes **Phase 4** in
  [the new plan](docs/PHASE4_PLAN.md): validated assessment, explained versioned
  mastery and evidence correction. Continue on `phase4/assessment-mastery` in
  this checkout from the Phase 3 closeout; preserve `phase3/gpt-subscription` and
  all existing work. No main/review merge, reset, force push, worktree, optional
  provider, Phase 5+ or release. Earlier milestone exclusions of Phase 4 below
  are historical and superseded only by this explicit authorization.
- First Phase 4 implementation milestone is complete: [assessment-proposal
  validation and educational eligibility](docs/PHASE4_ASSESSMENT_VALIDATION.md),
  with 17 new generated cases and 289 total tests/lint/typecheck/build passed.
  The second [durable assessment-attempt milestone](docs/PHASE4_DURABLE_ASSESSMENTS.md)
  is also complete with 24 new cases and 313 tests/lint/typecheck/build passed.
  It adds exact saved requests, terminal-only events and no-resend recovery using
  generated providers. Native plugin controls were unwired at that milestone. The third [explained mastery
  milestone](docs/PHASE4_MASTERY.md) is complete with 26 new cases and 339 tests,
  lint/typecheck/build passed. Its explicit provisional rules disclose coverage,
  contributions, exclusions and contradictions. No persistent mastery cache or
  automatic old-history grading. [Milestone 4a](docs/PHASE4_NATIVE_BOUNDARY.md) now
  adds atomic desktop creation and separate guarded assessment HTTP/session/provider
  boundaries; 359 tests (20 new), lint/typecheck/build pass. Teaching admission
  cannot enable assessment. The settings portion of 4b was implemented in **0.3.18**:
  [learning settings and v2 spacing](docs/PHASE4_LEARNING_SETTINGS.md), with
  defaults and partial subject overrides for repetitions, elapsed hours, sessions,
  contexts and contradiction recovery. Initial gap 0 preserves prior defaults;
  v2 uses submission times, while v1 policy/projector files remain unchanged.
  Checks pass 380 tests (21 new), lint/typecheck/build.
  The complete [native workflow](docs/PHASE4_NATIVE_WORKFLOW.md) is now implemented
  in **0.3.19**: exact current-answer review, explicit competency/context/assistance,
  separate assessment request, results/progress under current settings, append-only
  invalidation/corrections and offline no-resend recovery. Checks pass **403 tests
  (23 new)**, lint/typecheck/build. Capture/change receipts use bounded atomic
  creation; queued and active cancellation await owned cleanup. Native activation
  remains scoped to the marked Windows personal-subscription configuration.
  Follow-up **0.3.20** replaces the opaque pre-review error with an actionable
  ChatGPT-lesson requirement. A fresh vault defaults to Mock; provider selection
  affects new lessons only. The owner reported `assessment_current_answer_required`
  before assessment review after required ChatGPT setup steps were omitted.
  That path is reproduced under Mock; the owner's saved state was not inspected.
  Checks pass **404 tests (1 new)**, lint/typecheck/build with generated data only.
  Restore the sign-in/provider/model/credit-off steps before creating a new lesson.
  Keep the earlier lesson/answer. Follow-up **0.3.21** reproduces the owner's
  edited-answer reassessment refusal after the five-minute model catalog expires
  despite a connected sign-in. Settings now distinguishes catalog expiry from
  connection and reflects session invalidation. Explicit **Refresh models** keeps
  the same model only if still offered, clears credit-off review and sends no
  assessment or token renewal. Checks pass **408 tests (4 new)**, lint/typecheck/
  build; generated evidence only, with old attempts and no-resend recovery preserved.
  The owner's exact elapsed time/session state was not inspected. The owner has
  now completed the resumed assessment and remaining focused Windows workflow:
  [accepted outcome](docs/PHASE4_WINDOWS_OUTCOME.md). The screenshot shows validated,
  completed, committed evidence, `reason: supported`, and guided assistance.
  Introduced / 0 of 3 independent successes is expected for guided work. Do not
  relabel it or repeat the test. A separate pre-correction coverage warning remains
  open: 2 of 2 indexed assessments, 0 omitted, but incomplete. The local storage
  diagnostic was not supplied; do not infer its cause or waive completeness.
  No independent-mastery or general grading-quality claim follows. Follow-up
  **0.3.22** reproduces and fixes a folder-create notification being classified as
  `missing_record_file` despite two committed guided assessments. It ignores
  folder create/modify notifications; actual file errors and completeness remain
  unchanged. Progress now shows withheld counts and diagnostic codes. Checks pass
  **410 tests (2 new), lint/typecheck/build** using generated data only. The owner's
  actual diagnostic is still unavailable; do not claim that local cause confirmed.
  [Investigation](docs/PHASE4_COVERAGE_FOLLOWUP.md) and
  [closeout review](docs/PHASE4_CLOSEOUT.md) retain that single open item. Use only
  the existing read-only storage status command for further local evidence; no
  completed test or assessment rerun. No inference/history edits
  on learning-setting changes, and no review scheduler yet.
  Teaching snapshots currently hardcode independent assistance; do not promote
  old tutoring or fixture/manual evidence into mastery from those fields.
  Preserve known prompt/version pairs, old hashes and no-resend recovery.
- Phase 3 includes supported GPT subscription tutoring, native controls, bounded
  inspectable context and exact-submit/durable recovery integration. Required
  eligibility/isolation/authentication evidence is scoped below. Unconfigured
  clients and the legacy factory stay blocked. The dated 0.3.16
  assessment now admits normal marked-Windows explicit-submit lessons with the
  enforced native/durable guards; broader scope remains excluded. See `docs/PHASE3_READINESS.md` and `docs/PHASE3_INTEGRATION.md`.
- Plugin 0.3.2 retains the gated native launcher, separate connection/inference gates,
  a zero-auth/model installation diagnostic and pre-flow byte baselines. Follow
  `docs/PHASE3_LAUNCHER.md`; a schema/config echo does not attest startup isolation.
  Pending checks/connections now cancel on Disconnect/unload and await owned
  cleanup. The [Windows utility report](docs/phase3-windows-installation-passed.json)
  passed version/schemas, cleanup and one-file preservation with zero auth/model
  requests. Do not repeat it; Obsidian controls, startup/turn isolation and auth
  lifecycle remain unverified. The owner approved the
  [primary-route revision](docs/PHASE3_ROUTE_PROPOSAL.md): official app-specific
  ChatGPT plan OAuth and direct Responses, with protected per-machine credentials.
  Implement behind gates; this replaces the earlier Codex credential contract
  for new primary-route work, not the live readiness requirements. Preserve old
  Codex records/adapter and never automatically move an uncertain attempt.
  The [Windows DPAPI primitive report](docs/phase3-windows-protection-passed.json)
  passed roundtrip, tamper/entropy refusal, cleanup and one-file preservation.
  Do not repeat it; native renewal evidence is recorded separately below.
  Only generated data was used and no real credentials were accessed.
  The [generated-record Windows store report](docs/phase3-windows-store-passed.json)
  passed all 15 checks on Node 26.13.1, including permissions/replacement/cleanup
  and 1 unchanged Learning file. Do not repeat it; actual multi-process refresh
  and desktop lifecycle remain unverified. Direct inference stays disabled; explicit native authentication is now testable.
- The [OAuth boundary](docs/PHASE3_OAUTH.md) now implements bounded official HTTP/
  discovery/JWKS, jose ID-token validation, owned loopback, protected registration
  records and lease-held checkpointed refresh, cancellation and explicit sign-out.
  Current checks: 272 tests/lint/typecheck/build on Node 26.13.1/npm 12.2.2.
  The [Windows v2 consent/catalog report](docs/phase3-windows-consent-catalog-passed.json)
  passed consent/ID-token/grant validation, protected read-back, catalog access
  (8 visible models; HTTP 200; 655,729 decoded bytes within the 2 MiB bound),
  Disconnect preservation, local sign-out, confirmed revocation and cleanup.
  Exact marker and 1 Learning file were preserved; inference was zero. Do not
  repeat this check. The [earlier failure](docs/phase3-windows-consent-catalog-blocked.json)
  stays archived; its response size/status/reason were not recorded. That check
  does not establish refresh/account switching or native cancellation;
  inference stays disabled. Never replay an uncertain exchange/refresh.
- The [included-use investigation](docs/PHASE3_INCLUDED_USAGE.md) found documented
  personal-plan controls. The owner confirmed a personal account, Tutor limit
  100%, and app credit use off. This supersedes the earlier blanket documentation
  blocker for that configuration; no separate per-request allowance endpoint is
  inherently required. Do not infer the setting for other accounts or change it.
  The [direct request/stream component](docs/PHASE3_RESPONSES.md) now implements
  exact bounded wire bytes, strict SSE completion/output checks, cancellation and
  private draft recovery, with no retry. Its default policy refuses before HTTP;
  its internal session seam now checks the selected registration/catalog and
  protected revision under one lease. Plugin 0.3.4 adds [v3 lessons/v2 manifests](docs/PHASE3_DIRECT_LESSONS.md),
  exact durable pre-HTTP requests, registration-bound included-use review and
  abort-aware draft/insertion recovery. Default native inference stays blocked.
  Plugin 0.3.3 exposed explicit native OAuth controls with inference
  blocked; no credential read/network on load. The [new Windows desktop auth
  check](docs/PHASE3_NATIVE_AUTH.md) now passed all ten checks: cancellation,
  selection, reload/Connect and sign-out with confirmed revocation, zero inference,
  one original Learning file unchanged and one added. Do not repeat it. The
  embedded runtime was Node 20.18.2/Electron 34.2.0; the helper used Node 26.13.1.
  This does not establish renewal, account identity continuity, pending-work unload
  or real inference. The [Windows v3 durability report](docs/phase3-windows-direct-lessons-passed.json)
  now passed all seven checks/five synthetic requests: zero authentication/model
  requests, exact marker and 2 original files unchanged, none changed/missing/added.
  Do not repeat it or count it as live/editor/auth evidence. The
  [native renewal report](docs/phase3-windows-native-renewal-passed.json) now passes
  all eight checks: one successful naturally due renewal, ready access/eight
  models afterward, zero inference and 2 original files unchanged, none added/
  changed/missing. Plugin/helper0.3.5, helper Node24.20.0, embedded Node20.18.2.
  Preserve those actual versions; no rerun or toolchain downgrade is requested.
  Plugin 0.3.6 adds immediate/persistent settings progress/results, duplicate
  suppression and cancellation through pre-auth work. Its separate
  [small UI check](docs/PHASE3_SETTINGS_FEEDBACK.md) passed by owner report; it
  only loaded local sign-ins and reopened settings. No JSON was requested and
  no unexercised cancellation/unload case is inferred. Do not repeat it.
  The [Windows process-ownership report](docs/phase3-windows-auth-concurrency-passed.json)
  passed all ten checks: three actual child processes with DPAPI/ACLs, generated
  records/fake HTTP and clock, confirmed cleanup, zero real auth/model calls,
  2 original Learning files unchanged and none changed/missing/added. Helper
  0.3.6/Node24.20.0; retain those actual versions. Do not repeat the check or
  count generated evidence as real-account simultaneous refresh.
  Plugin 0.3.7 prepares the [pending-consent unload check](docs/PHASE3_NATIVE_UNLOAD.md).
  Explicit redacted memory receipts/counters survive disable/re-enable only;
  they never contain credentials or go into settings/vault/browser storage.
  Its [Windows report](docs/phase3-windows-native-unload-passed.json) now passes
  all eleven checks, zero inference and 2 unchanged original Learning files.
  Helper0.3.7/Node24.20.0, embedded Node20.18.2/Electron34.2.0. This closes
  pending-consent disable/re-enable only; do not repeat it. Full exit/crash and
  pending refresh/HTTP are not attested. Plugin 0.3.8 replaces ordinal sign-in
  labels with stable registration labels and optional validated account details,
  kept only in protected local records/settings views. Returning sign-in checks
  protected identity/revision read-back before activation. The
  [identity continuity check](docs/PHASE3_NATIVE_IDENTITY.md) now passes all twelve
  checks: one returning selected sign-in, protected read-back, closed listener,
  zero inference and 2 unchanged original files. Helper/plugin0.3.8, helper
  Node24.20.0, embedded Node20.18.2/Electron34.2.0. No rerun. One registration
  does not establish multi-account preservation; the included-use review was
  already false. Plugin 0.3.9 fixes the owner's reported settings clipping with
  scoped stacked descriptions, wrapping controls and a built/deployed stylesheet.
  The [short visual check](docs/PHASE3_SETTINGS_LAYOUT.md) passed by owner report;
  no rerun. The owner requested the display name **tutor**; 0.3.10 changes the
  name/heading/notices while retaining the installed ID and all local records.
  The original [bounded live check](docs/PHASE3_NATIVE_LIVE.md) used one fresh lesson,
  selected personal registration/model plus credit-use-off review, two explicit
  requests, automatic cancellation on the second request's first text, and
  fresh-service recovery without resend. Exact durable request/evidence checks
  precede HTTP. A 15-minute timer, Disconnect/unload/settings/auth changes close
  the memory-only permit. It cannot be rearmed in that instance. General live
  tutoring and the legacy route stay blocked. The [first Windows live report](docs/phase3-windows-native-live-blocked.json)
  failed at a Content-Type check after HTTP200, one exact saved request and zero
  body bytes consumed. No header/body value was recorded. Recovery/cleanup and
  2 original files passed; 27 files were added. Preserve this failed attempt.
  Version0.3.11 follows official SDK SSE selection independently of MIME while
  retaining strict framing/completion/output checks and adds redacted media
  categories. The [second live report](docs/phase3-windows-native-live-stream-blocked.json)
  now confirms HTTP200 with missing Content-Type and received text, then an
  unexpected-capability refusal. One957-byte request/57,087 received bytes,
  29 prior files unchanged/15 added, recovery/cleanup passed. The rejected event
  or item was not recorded; its exact cause remains unknown. Version0.3.12 adds
  fixed event/item names, stages and counters to receipts without changing
  accepted events or tool restrictions. The native check is now limited to ONE
  request, even after success; collect immediately, skip duplicate/cancellation
  steps. Its full acceptance result remains false by design. The [returned 0.3.12
  report](docs/phase3-windows-native-live-unknown-event.json) now validates exactly:
  one 908-byte request, HTTP200/missing MIME,66,433 received bytes,191 events seen/
  190 accepted, last output_text.delta, rejected event unknown, stage event_type,
  no rejected item. All 44 original files unchanged,15 added, no-resend recovery and
  cleanup passed. Full false is expected; do not repeat 0.3.12. Preserve all THREE
  failed lessons. Version 0.3.13 adds six public diagnostic names and a bounded
  unknown-type SHA256 fingerprint for offline public-name comparison; no raw
  unknown name/payload export. It changes no accepted event, tool restriction or
  one-request limit. The exact event remains unknown; this is not a fix. One
  updated fresh-lesson capture was prepared. The [returned 0.3.13 report](docs/phase3-windows-native-live-metadata-refused.json)
  now identifies response.metadata: one 871-byte request, HTTP200/missing MIME,
  67,336 received bytes, 199 seen/198 accepted, event_type refusal after text.
  All 59 original files unchanged, 15 added, cleanup and no-resend recovery pass.
  Full false is expected; do not repeat 0.3.13. Preserve all FOUR failed lessons.
  Version 0.3.14 narrowly handles known metadata shapes with response/item/model
  binding, verification/Guardian-review refusal, terminal-only reply insertion
  and no automatic retry/model change for buffering. Unknown events/shapes still
  refuse. Receipts add only metadata seen/accepted counters; old reports keep
  absent fields. The native limit remains one; full/general acceptance stays
  blocked. Its payload was not recorded, and earlier unknown events remain
  unknown. See [analysis](docs/PHASE3_RESPONSES.md#identified-metadata-event-and-bounded-compatibility--0314)
  and the updated one-request compatibility check. No old-turn resend/private
  draft upload. Synthetic tests cannot promote live readiness.
  The [returned 0.3.14 report](docs/phase3-windows-native-live-completed.json)
  now confirms first-reply compatibility: one 871-byte request, HTTP200/missing
  MIME, 70,409 bytes, 185 accepted events including one metadata event, explicit
  completion and saved validated editor insertion. All 74 original files
  unchanged, 19 added; cleanup and authored-text preservation pass, recovery
  sent nothing. Full false remains expected from the original two-send evaluator;
  there was no uncertain attempt for recovery to refuse. Accept this first-reply
  check; do not repeat it. Preserve the successful lesson and all FOUR failed
  lessons. Version 0.3.15 prepares one fresh cancellation-only request, armed on
  preparation to abort after its first text delta. No second request or
  rearming; ordinary Submit cannot bypass cancellation. Its distinct report and
  collector require one cancelled draft, no inserted reply, exact durable saves,
  cleanup and fresh-service no-resend recovery. Historical reports/evaluator stay
  unchanged. General inference remains blocked; separate evidence does not prove
  live two-turn continuity or remote stopping/refunds. See [accepted evidence](docs/PHASE3_RESPONSES.md#accepted-first-reply-and-cancellation-only-check--0315)
  and [the cancellation-only instructions](docs/PHASE3_NATIVE_LIVE.md).
  The [returned 0.3.15 cancellation report](docs/phase3-windows-native-cancellation-passed.json)
  now passes all nine checks: one 871-byte request, HTTP200/missing MIME, 11,071
  bytes, seven accepted events, local first-text cancellation, saved draft/no
  reply, cleanup and fresh-service no-resend recovery. All 93 original files
  unchanged, 15 added. Do not repeat either accepted live check. Preserve both
  accepted lessons and all four failures. The [dated admission assessment](docs/PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
  enables ordinary explicit-submit lessons in the marked Windows test vault in
  0.3.16. Native selection/credit-off review, exact pre-HTTP checkpoint, one owned
  operation and existing binding/lease/parser/output/recovery bounds remain.
  Completed diagnostic commands are hidden; no new JSON or acceptance loop is
  requested. [Normal usage](docs/PHASE3_WINDOWS_USE.md). Primary vaults, Linux
  desktop, other-account certification, optional providers/later phases/release/
  merge stay excluded. Separate reports do not attest live two-turn continuity or
  remote stopping/refunds. Development fixtures cannot manufacture that evidence.
  Names/emails/registration IDs never enter its report or synced settings.
  Outside the current native admission, inference stays blocked. Never force early renewal, replay an uncertain
  token or clear locks. Different-account switching and real simultaneous grants
  remain unverified; do not manufacture races or require a second account.
- Phase 1/2 are complete with documented deferrals. Do not repeat completed Windows
  acceptance, waived performance work or the passed GPT smoke test. Limits remain
  provisional; synthetic checks do not close real provider/desktop gates.
- The owner upgraded local tooling to Node 26.13.1/npm 12.2.2 for security
  patches. Preserve that upgrade; project engines admit Node 24/26. Historical
  Node 24 reports keep their actual versions; no completed Windows rerun is needed.
- Windows is initial. Preserve shared OneDrive source/plugin files and separate
  local marked disposable vaults/settings/writer IDs on both machines. Inspect the
  actual cloud vault path and exact marker before writes; never use a primary vault.
  Owner clarification: use a new local test-vault folder for each phase. Prepare
  a missing/empty folder with `tools/phase0/prepare-test-vault.mjs` before deploying
  or opening it in Obsidian. The legacy Phase 0 marker is shared across phases.
  Preserve prior phase vaults and any populated unmarked folder; use another empty
  folder if preparation refuses. See [Phase 4 setup](docs/PHASE4_WINDOWS_ASSESSMENT.md).
- The owner prefers minimal labels, renderable Markdown/math, status-only notices
  and visible duplicate-submit feedback. On November 14 the owner reported
  ordinary answers/reasonable responses; no additional report is needed.
  Version 0.3.17 sends explicit Obsidian inline/display math instructions as
  tutor.v2; keep exact v1 requests readable and their prompt versions matched.
  Never rewrite or replay saved attempts to change formatting. The owner's
  [full heading rules](docs/PRD.md#lesson-organization-for-a-future-phase) use
  level 1 Lesson/Conversation/Notes, level 2 concepts, unnumbered Q/A and nested
  clarifications. Keep the full nested redesign separately deferred; it is not
  implicitly added to Phase 4. Assessment/mastery is now authorized by the plan
  above; Phase 5+ and old-note relabeling remain outside scope. The owner has
  explicitly deferred checking the new math rendering; no standalone rerun.
- Write Windows test instructions with numbered top-level stages describing what
  happens, followed by numbered substeps with **one action per substep**. Keep
  labels and actions short. Move familiar setup, optional background and repeated
  reminders to the bottom or omit them; retain only relevant new constraints
  beside the affected action. Required ChatGPT provider/sign-in/model setup must
  remain in the main sequence before creating a lesson, even when familiar.
  In chat, link instruction pages on GitHub using
  the working branch. Follow [the wiki guidance](docs/DEVELOPMENT_CONTEXT.md).
- Keep proposed architecture choices distinct from approved user requirements.
  Preserve tested/unverified/blocked status accurately and date observations.
- Use the existing isolated checkout. Do not create a worktree unless requested.
  Use only the marked disposable test vault, never a primary vault.
- Keep learning logic separate from Obsidian/provider code. Validate model output,
  preserve source-linked evidence, and never overwrite user-authored data silently.
- Use official authentication/interfaces. Do not copy credentials, use undocumented
  ChatGPT endpoints, or silently fall back to paid APIs or different providers.
  Read `docs/GPT_SUBSCRIPTION_FEASIBILITY.md` for the pinned probe and local test.
- Before ending a development milestone or handing off, update `docs/HANDOFF.md`
  with scope, decisions, actual validation, blockers and the next concrete action.
  Update durable requirements/decisions in their owning documents, not only chat.
- Standing user authorization: at each completed development milestone, update
  the handoff, run appropriate checks, commit the task's project changes, and
  push the working branch to GitHub. Do not ask again for routine commits/pushes
  within this scope. Do not merge or begin another development phase without
  the user's instruction. Preserve unrelated work, do not force-push, and exclude
  credentials, authentication files, local logs and dependency caches from commits.
- Inspect actual files and Git state on startup; a handoff is a guide, not proof
  of current runtime, Git revision, credentials, process state or test results.
