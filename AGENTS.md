# Working on Adaptive Learning for Obsidian

Read `docs/HANDOFF.md` first, then `docs/PRD.md`. Load the architecture, data model,
provider strategy, decision log and test guidance relevant to the current task.
Use `docs/DEVELOPMENT_CONTEXT.md` for chat/handoff conventions.

- GPT through supported ChatGPT subscription integration is the required primary
  path. Claude Code subscription integration and Ollama are optional. A mock or
  local-provider success cannot satisfy primary subscription feasibility.
- The owner authorized bounded Phase 2 in `docs/PHASE2_PLAN.md`: editable Markdown
  lessons, explicit exact-answer submission, deterministic local mock, cancellation,
  pause/resume/completion and restart recovery. Implement on `phase2/mock-lessons`
  from completed `phase1/foundation`; preserve all branch work and local changes.
  No live providers, automatic grading/mastery, later phases or merges are authorized.
  Phase 1 is complete with documented deferrals. Do not repeat its Windows acceptance,
  waived performance review or the passed GPT smoke test. Limits stay provisional;
  unresolved provider gates stay unverified. See `docs/PHASE2_LESSONS.md` and the
  short `docs/PHASE2_WINDOWS_ACCEPTANCE.md`; automate comparisons and reporting.
  Owner feedback prefers minimal renderable Markdown Tutor/You dialogs,
  status-only notifications and visible duplicate-submit feedback. Repetitive
  reply-parent prose/visible numbering are not requirements; heading-localized
  follow-ups are a future design direction, not authorized nested-thread work.
  Phase 2 is complete with documented deferrals. The owner finds the mock
  satisfactory; the corrected Windows v2 audit passed both groups, including
  the new two-turn dialog, legacy history and preservation of 215 files. Keep
  prior failed reports as history of the corrected audit bug. No further Phase 2
  Windows checks or audit reruns are requested. Phase 3 planning is prepared, but its
  implementation is not yet authorized; see `docs/PHASE3_PLAN.md` and its prompt.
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
