# Phase 0 findings and review package

Prepared October 9, 2026 for the new `isaplane/tutor` project. This package is
research, proposed design and isolated feasibility code. It is not a completed
application, and no future phase was implemented.

Provider priority revised October 10, 2026 following the user's correction.
The earlier Ollama-primary recommendation is superseded. Research/test results
below describe the October 9 run unless explicitly identified otherwise.
The revised provider interfaces compiled strictly on October 10; documentation
links were verified. On October 11 UTC the pinned primary GPT probe was added,
strict compilation and all 10 HTTP/34 Codex fixtures passed, and the public CLI
live check reproduced the read-only-home blocker. See the
[detailed primary-provider record](GPT_SUBSCRIPTION_FEASIBILITY.md).
Later on October 11, probe 0.0.2 separated filesystem failures and added a
filesystem-only diagnostic after an ambiguous Windows error. Strict compilation,
10 HTTP fixtures and 42 Codex/filesystem fixtures passed; the real Linux
filesystem diagnostic passed. The Windows failure's exact cause remains unknown.

Probe 0.0.3 subsequently fixed normal user-message classification. Strict
compilation and all 10 HTTP plus 44 Codex fixtures passed. The user returned a
Windows live report at `2026-10-11T18:35:05.679Z` with all nine checks and cleanup
passed, zero observed tools and no provider/API fallback. The primary transport
smoke-test gate is satisfied for that account/runtime; architecture, production
controls and current product-use suitability remain review gates.

## Recommendation

Build a standalone Obsidian desktop plugin. Keep the learning core independent
of Obsidian, providers and domains. Use Markdown catalog/session notes, immutable
submitted-response snapshots, validated append-only evidence, and deterministic
derived state. GPT through supported ChatGPT subscription integration is the
required primary path. Claude Code subscription integration and local Ollama are
optional; a deterministic mock supports early development. The bounded Windows primary transport smoke test passed; production controls and
usage suitability still require review. No local fallback substitutes for this route.

LearnKit and Adaptive Practice offer useful study/practice functionality but do
not remove the project's central evidence/session engineering. Adaptive Practice's
MIT plugin integrates an AGPL Whetstone engine, which needs separate review.
Its package metadata also differs from its MIT license file. No third-party
implementation code was copied and no project license was selected.

## Deliverables

1. [Comparative source/license analysis](COMPETITIVE_ANALYSIS.md).
2. [Components, data flows, public APIs and repository structure](ARCHITECTURE.md).
3. [Provider strategy and observed feasibility](PROVIDERS.md).
4. [Data ownership, correction and persistence rules](DATA_MODEL.md), plus
   [strictly compiled proposed TypeScript interfaces](proposed-data-model.ts).
5. [Architecture decision proposals](DECISIONS.md).
6. [Narrow Phase 1 plan and later phase boundaries](ROADMAP.md).
7. [Reproducible checks and desktop test boundaries](TESTING.md).
8. [Pinned research-source inventory](research-sources.json) and
   [latest sanitized Codex probe outcome](gpt-subscription-probe-result.json).
9. [Isolated GPT subscription probe and smallest local test](GPT_SUBSCRIPTION_FEASIBILITY.md),
   plus a saved [end-of-chat prompt](END_CHAT_PROMPT.md).

## Validation outcomes

| Check | Outcome | What it establishes |
| --- | --- | --- |
| Existing project and Git access | Passed; clean, valid unborn checkout before work; remote has no refs | New project, not a dependency-installation failure |
| All four plugin alternatives | Source/docs/licenses inspected at recorded commits | Qualitative reuse comparison; competing applications not run |
| Public Obsidian APIs | Official source/docs inspected; strict probe compiles against 1.11.4 | Relevant symbols and signatures available; not desktop runtime behavior |
| Proposed entity/provider/storage interfaces | Strict TypeScript 6.0.3 compile passed | Type consistency; runtime schemas not yet implemented |
| Local provider contract tests | **10 passed, 0 failed, 0 skipped** | HTTP streaming/chunk handling, schema/result checks, errors, cancellation and remote-route refusal |
| Codex protocol/safety/filesystem fixtures (October 11 UTC, probe 0.0.2) | **42 passed, 0 failed, 0 skipped** | Subscription/API route refusal, included allowance, streaming, schema, interruption, isolation requests, timeouts/redaction, safe filesystem failures and result preservation; synthetic, not real GPT |
| Filesystem-only diagnostic (October 11 UTC, probe 0.0.2) | Passed on Linux with no client/auth/model requests | Scratch/report-parent write and cleanup work here; Windows error still needs local diagnostic |
| Exact cloud install sequence | Passed on repeat; pinned tool install remained up to date | Reproducible Phase 0 tooling and checks |
| Disposable vault preparation | Passed; repeat preserves existing Welcome content; unmarked directory refused | Safe isolated filesystem fixture at `/workspace/tutor-dev-vault-phase0` |
| ChatGPT subscription login metadata | Managed CLI and public 0.162.1 report cached ChatGPT login | Official client metadata available; not proof of current eligibility; no credentials inspected |
| Codex app-server / real inference (October 11 UTC) | Public pinned probe blocked before initialization: `runtime_read_only`, despite SQLite/log relocation | Account/quota/model reads and tutoring/schema/streaming/cancellation unrun; no inference or API/provider fallback |
| Claude Code subscription integration | Unresearched beyond competing-plugin documentation; no inference test | Optional route; requires official-interface/eligibility review |
| Real Ollama inference | Unrun: no local service/model; registry HTTPS request denied by proxy | Optional local provider; does not meet the primary subscription requirement |
| Actual Obsidian load/editor/Bases and Windows/Linux behavior | Unrun; no Obsidian desktop executable available | Desktop acceptance remains outstanding |

No test vault or repository was reset; files added to the new project are
Phase 0 artifacts only. The initial research created local artifacts without
committing or pushing them; see `HANDOFF.md` for the current Git delivery state.
Environment publication has not been performed by this task.

## Risks and open decisions

- Required subscription access is a supported Codex integration candidate, not a generic
  ChatGPT OAuth/Responses entitlement. Desktop login, quota, tool isolation and
  usage suitability still need validation.
- Primary GPT transport is proposed as the official pinned app-server. Its isolated
  probe and local instructions are ready, but real-model acceptance, current plan
  suitability and production-strength tool isolation remain unresolved. Synthetic
  Codex/Ollama success is not a substitute for the account-specific local test.
- Claude Code and Ollama are optional; their feasibility remains unverified.
- Agree on event segmentation and the recovery journal before implementing storage.
  Cross-device sync cannot be treated as a global append order or atomic transaction.
- Review response-edit invalidation, correction chains and evidence eligibility.
- Confirm minimum Obsidian version, desktop editor behavior and secret-storage use.
- Choose the project license before distribution; keep third-party notices if
  implementation reuse is subsequently chosen.
- Define concrete mastery thresholds in Phase 4 with reviewed response sets.
  Phase 1 replays evidence indexes, not an invented mastery score.

## Cloud configuration

The reusable draft contains the Phase 0 installation sequence and startup guidance:
existing isolated checkout, pinned research tools/public Codex CLI, strict
compilation, HTTP and Codex fixture tests, and marked test-vault preparation.
The live subscription probe is manual, never an automatic setup request. No
services need startup yet.

Requested custom network additions are `developers.openai.com`, `docs.ollama.com`,
`docs.obsidian.md`, `help.obsidian.md`, and `registry.ollama.ai`. Existing package
manager presets are preserved. These destinations support direct official-document
research and a future Ollama model pull; actual blob redirects may need additional
specific hosts after diagnosis. No secrets were requested or saved.

Draft persistence was confirmed by the configuration tool (`status: saved`,
`requires_publish: true`). Fields saved: `install_script`, `start_skill`, and
`network.allowed_domains`. A saved draft does not execute scripts, update runtime
networking or publish the environment. Review and save the changes in environment
settings, then publish the environment. Future-task restoration and publication
have not been validated.

On October 10 the corrected `start_skill` and handoff reading order were confirmed
saved. Installation/network fields were preserved. Review/save and publication
remain user actions; saving this correction did not apply or publish it.

On October 11 UTC the complete updated install sequence passed: research tooling,
public CLI 0.162.1, strict compilation, 10 HTTP/34 Codex fixtures and vault
preparation. The installation/startup draft was confirmed saved with
`requires_publish: true`. `help.openai.com` was added for current official plan
guidance; the five existing custom domains and package-manager preset were
preserved. No credentials or runtime variables were added. Review/save in
environment settings, then publish; saving did not apply or publish these changes.

## Phase 0 acceptance and next step

Alternative plugins, APIs, licenses and supported inference candidates have been
reviewed, and a fresh isolated development vault is prepared. Primary GPT
subscription feasibility remains an unresolved required Phase 0 gate. Architecture
approval, real inference and desktop acceptance remain outstanding. An optional
local provider is not sufficient to mark primary feasibility complete.

Review the architecture/data model and decision proposals before authorizing the
bounded Phase 1 plan. Its first deliverable is safe, typed persistence in a loadable
plugin; interactive lessons, automatic assessment, adaptive planning and the
polished dashboard remain later increments.

## Owner approval and Phase 1 handoff

The owner approved checklist A–H and requested a Phase 1 implementation handoff.
Architecture directions and Windows-only initial scope are accepted. The next
task is the bounded plugin/storage foundation; it has not been implemented.
Production provider terms/lifecycle/isolation remain unresolved evidence and
must not be described as verified. See HANDOFF.md and ROADMAP.md.
