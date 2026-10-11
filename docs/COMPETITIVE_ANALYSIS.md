# Existing plugins and build-versus-fork recommendation

Reviewed October 9, 2026. Sources were downloaded from the official GitHub
repositories at the commits below. This is source and documentation inspection;
the competing plugins were not loaded in Obsidian, and their suites were not run.
Registry membership is not evidence of independent security or quality review.

## Findings

| Project | Inspected version / commit | Useful overlap | Main gap for this project | License evidence |
| --- | --- | --- | --- | --- |
| [LearnKit](https://github.com/ctrlaltwill/learnkit) | 1.8.2 / `f5c99d2ec95e19c9b33ba0dd7d6ca1d7e4c343e0` | Markdown cards, `ts-fsrs`, note review, AI tests, Companion, analytics | Card and test persistence rather than the proposed competency/event model; substantial existing UI and feature surface | `LICENSE.md`: MIT, William Guy, 2026 |
| [Adaptive Practice](https://github.com/anupchavan/adaptive-practice) | 0.7.2 / `872b7eeee91aef635b6370b6ba46e5507c658296` | Bounded note indexing, practice generation, adaptive topic queues, grading, local providers, subscription CLI routes | Note-path-based skill/fluency state needs replacement; quiz UI and native generation pipeline differ from editable Markdown tutoring | `LICENSE`: MIT, Anup Chavan, 2026; `package.json` says `0-BSD`, a metadata discrepancy |
| [Feynman Learning](https://github.com/jialingxiao/obsidian-feynman-learning) | 1.3.2 / `78cc04a3a7cc540ab63fd8a2921eb41afe516f34` | Explain, receive gap feedback, drill weak dimensions, concept notes and scheduled review | Fixed teaching workflow, language-specific rubric, concept-level mastery; much functionality in one roughly 2,005-line `src/main.ts` | `LICENSE`: MIT, Xiaoxiaoqi, 2025 |
| [ChatGPT MD](https://github.com/bramses/chatgpt-md) | 3.3.1 / `c4de557cf2f1cec9607e8b2a44660e8d2de5d0a7` | Explicit Markdown chat commands, local/cloud providers, streaming and cancellation, linked-note context | Does not supply the proposed learning-goal, competency, prerequisite, and evidence-ledger model | `LICENSE`: MIT, Bram Adams, 2023; package metadata also says MIT |

### LearnKit

The strongest candidate if the principal product were a flashcard/review suite.
Its [scheduler](https://github.com/ctrlaltwill/learnkit/blob/f5c99d2ec95e19c9b33ba0dd7d6ca1d7e4c343e0/src/engine/scheduler/scheduler.ts)
wraps `ts-fsrs`; the package includes React, charts, Tailwind, Anki import, and
SQLite/WASM support. Its
[exam persistence](https://github.com/ctrlaltwill/learnkit/blob/f5c99d2ec95e19c9b33ba0dd7d6ca1d7e4c343e0/src/platform/core/exam-tests-sqlite.ts)
stores tests and attempts in SQL tables with score percentages and serialized
answers/results. Companion uses provider API keys according to the README.

A fork would supply significant Phase 6/7 functionality but still require a new
evidence model and Markdown session orchestration in Phases 1–5. Maintaining the
inherited features would enlarge the first milestone. Reuse `ts-fsrs` directly
when Phase 6 arrives, instead of adopting the entire scheduler and UI.

### Adaptive Practice

The closest adaptive-practice reference. Its
[types](https://github.com/anupchavan/adaptive-practice/blob/872b7eeee91aef635b6370b6ba46e5507c658296/src/types.ts)
use `NotePracticeState` with a note path, scalar skill, attempts, stability,
fluency, and subtopic counters. Its scheduler is correspondingly note-oriented.
The JSONL export in `src/main.ts` exports feedback and current note state; that
does not by itself provide an authoritative, append-only competency observation
ledger with immutable response snapshots and supersession.

Its [native bridge](https://github.com/anupchavan/adaptive-practice/blob/872b7eeee91aef635b6370b6ba46e5507c658296/src/practice/engine-bridge.ts)
downloads checksum-pinned Whetstone binaries and delegates question generation.
The [Whetstone engine](https://github.com/anupchavan/whetstone-engine/tree/d3fe98a6e4453c32f0f757dec21e91f3afa029a3)
is AGPL-3.0, unlike the plugin's MIT license file. Distribution and integration
obligations need a separate review before reuse; do not assume the whole stack
is MIT. No Whetstone code or binaries were incorporated here.

A fork would save indexing and quiz-interface work, but replace the scheduling
unit, persistence authority, and interaction model. An independently implemented
provider adapter using OpenAI's official integration avoids importing the native
engine merely to reach a subscription CLI.

### Feynman Learning

Useful examples of explanation-based tutoring and targeted remediation. The
README describes three language-specific scoring dimensions and configurable
1/7/30-day review intervals with pass/partial/fail adjustments. The source
requires a configured API key in several interaction paths despite documenting
OpenAI-compatible local endpoints. General domain rubrics, independent evidence,
FSRS, and provider separation would require substantial restructuring.

### ChatGPT MD

The strongest Markdown interaction reference. Its
[ChatHandler](https://github.com/bramses/chatgpt-md/blob/c4de557cf2f1cec9607e8b2a44660e8d2de5d0a7/src/Commands/ChatHandler.ts)
coordinates explicit commands, editor messages, model calls and cancellation.
Services separate file operations, providers, settings and tools. The README
describes API-key cloud access or local Ollama/LM Studio; that does not establish
ChatGPT subscription access. Adding the learning system remains most of the work.

## Recommendation

Build a standalone plugin using the official Obsidian sample as a structural
reference. Start with native settings, commands, and small selection modals;
defer large dashboard frameworks. Use maintained libraries for schema validation
and, later, FSRS. Consult the existing plugins for interaction and indexing design.

For this project's first milestones, neither LearnKit nor Adaptive Practice
meaningfully removes the central engineering work: safe editable sessions,
competency identity, evidence provenance, event replay and corrections. This is
a qualitative fit assessment, not a measured implementation-time estimate.

If code is subsequently copied, record exact files/commits and retain the
relevant copyright/license notices. Resolve Adaptive Practice's license metadata
discrepancy before copying, and review Whetstone separately. Choose this project's
own license explicitly before distribution.
