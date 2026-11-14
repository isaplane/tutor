# Prompt to prepare a development handoff

Paste this into the current chat before switching to a new one:

```text
Prepare this project for a fresh chat to take over.

Update docs/HANDOFF.md with:
- Work completed and files changed.
- Tests actually run, their results, and anything untested.
- Accepted decisions and changes to requirements.
- Unresolved issues, blockers, and pending decisions.
- Current Git state, including uncommitted work.
- The next concrete task and its authorized scope.

Update the relevant requirements, architecture, decisions, and roadmap documents
where needed. Keep the handoff concise and link detailed material.

Preserve GPT/ChatGPT subscription integration as primary, with Claude Code and
Ollama optional. Do not start another development phase.

Follow the standing Git instruction in AGENTS.md: run appropriate checks, commit
the milestone changes, push the working branch, and report the actual result.

Finish with a copyable prompt for the next chat.
```

For the next chat's startup prompt, see [DEVELOPMENT_CONTEXT.md](DEVELOPMENT_CONTEXT.md).
The current authorized Phase 4 continuation is [ready to copy](PHASE4_NEXT_CHAT_PROMPT.md).
Phase 3's [closeout](PHASE3_CLOSEOUT.md) preserves its accepted scope and deferrals.
