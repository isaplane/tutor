# Development context and fresh-chat handoffs

Use repository documents as the durable project wiki. Chat is the working
conversation; decisions that affect future work must also be written to files.
A fresh chat can read these files and inspect the repository without needing the
old transcript. Recheck facts that depend on runtime or external services.

## Which document owns what

| Document | Purpose |
| --- | --- |
| `AGENTS.md` | Short startup/contributor rules, scope and reading order |
| `docs/HANDOFF.md` | Current phase, completed work, exact verification, blockers and next action |
| `docs/PRD.md` | Current product requirements, including explicit user corrections |
| `docs/DECISIONS.md` | Accepted/proposed/superseded decisions and rationale |
| `docs/ARCHITECTURE.md`, `DATA_MODEL.md`, `PROVIDERS.md` | Detailed design and relevant evidence |
| `docs/ROADMAP.md` | Milestone scope, acceptance criteria and progress |
| `docs/PHASE2_PLAN.md`, `PHASE3_PLAN.md` | Bounded phase scope and copyable authorization prompts; a plan alone is not authorization |
| `docs/TESTING.md` | Reproducible checks and limits of what they demonstrate |
| `docs/END_CHAT_PROMPT.md` | Copyable instruction to update the handoff before switching chats |
| `docs/GPT_SUBSCRIPTION_FEASIBILITY.md` | Official transport findings, local probe instructions and safe diagnostics |
| `docs/reference/ORIGINAL_HANDOFF.md` | Original detailed specification, retained as reference |

Keep `HANDOFF.md` concise: link detailed material instead of copying the wiki into
it. Read startup rules and the handoff first, then just the documents/files needed
for the selected task. An entire old transcript is usually unnecessary.

## During a chat

Owner acceptance-testing preference (October 17, 2026, America/New_York): use
copy/paste terminal commands and concrete Obsidian actions. Automate ID, count,
status, folder and report comparisons; do not ask the owner to transcribe modal
contents or use Task Manager/stopwatch routines. If source data is needed, give
explicit Source mode/select-all/copy instructions and a clipboard-to-terminal
check. The owner reported Windows Phase 1 steps 1–9 without issues, then
authorized automating or skipping steps 10–12. Preserve skipped checks as
unverified; skipping manual performance review does not accept numeric limits
or authorize Phase 2, live integration or merging.

Start with one bounded objective, such as a phase, feature or bug. Inspect actual
Git/file state. Track assumptions and pending decisions. Record an important user
correction in its owning document immediately, and keep the handoff aligned.
Store useful research URLs and actual test commands/outcomes; do not store tokens
or personal account data.

At a milestone, record what changed, what was verified (with date and limitations),
what remains blocked, which decisions are accepted, and the next concrete task.
Commit reviewed project files at sensible milestones so other checkouts can use
them. Publishing environment settings and committing/pushing Git changes are
separate actions; neither should be assumed to have happened.

The user has authorized milestone commits and pushes as a standing instruction
in `AGENTS.md`. Follow it without repeated confirmation; merging and advancing
development phases still require the user's instruction.

## When to start a new chat

Use a new chat at a phase or substantial feature boundary, when changing to a
different task, or when a long thread starts repeating decisions or losing track
of constraints. There is no useful fixed message-count rule. Continue in the same
chat while a coherent investigation/fix is in progress and context remains clear.

Before switching, save the handoff and preserve relevant code/document changes.
Use the [end-of-chat prompt](END_CHAT_PROMPT.md) to request this update.
A fresh chat needs the same workspace or a checkout containing those files.
Uncommitted/untracked files are not present in a different checkout automatically.
Do not rely on remembered conversation, live processes or unsaved editor buffers.

Automatic conversation compaction can help a long chat continue, but does not
replace repository records. A fresh agent should verify tests and runtime facts
when necessary rather than treating a previous pass as a current pass.

## Fresh-chat prompt

```text
Continue isaplane/tutor in the existing checkout.
Read AGENTS.md, docs/HANDOFF.md and docs/PRD.md, then inspect current Git/files.
GPT/ChatGPT subscription integration is primary; Claude Code is optional;
Ollama is optional. Follow the documented phase boundaries.
The task for this chat is: [one concrete, authorized objective].
Update the handoff and relevant decisions when the task is complete.
```

Use the task line to authorize the work wanted in that chat. For example, "finish
Phase 0 GPT subscription feasibility" does not authorize Phase 1 implementation.

## Application model context is separate

The tutor's runtime context contains bounded learner state, relevant evidence,
selected sources and session history, as described in `ARCHITECTURE.md`. These
development documents guide coding agents; they should not automatically become
the tutor's instructions or be sent with every lesson.

## Current Phase 2 pickup and Phase 3 preparation

Use the existing `phase2/mock-lessons` checkout and current handoff. The owner
finds the mock satisfactory, but the latest Windows audit failed an exact-input
comparison on a legacy multi-attempt session. A reproduced audit bug is fixed in
helper v2; confirm only its corrected read-only Windows run. Do not repeat lessons
or modify saved evidence to force a pass. Preserve the earlier
passing report and latest failure separately. Phase 1 is complete with documented
deferrals; its missing benchmark remains unavailable, waived measurements stay
unverified and limits provisional. No Phase 1/GPT smoke-test rerun is requested.

The owner requested Phase 3 deliverables/a next-chat prompt. Use
[PHASE3_PLAN.md](PHASE3_PLAN.md) for that proposal. It does not authorize live
integration, another phase or merging in this chat. A subsequent explicit prompt
can authorize the bounded scope; unresolved provider gates still constrain live
enablement and cannot be satisfied by fixtures or mock success.
