# Project Specification: Adaptive Learning for Obsidian

**Status:** Initial product and engineering specification  
**Date:** October 8, 2026  
**Platform:** Obsidian desktop, initially Windows and Linux  
**Implementation:** TypeScript Obsidian community plugin  
**Primary user:** Individual, self-directed adult learner  
**Target subjects:** Any academic, technical, linguistic, or creative field

## 1. Executive Summary

Develop an Obsidian-native, general-purpose adaptive learning environment powered by a large language model (LLM).

The application should allow users to study arbitrary subjects through interactive, AI-guided lessons conducted directly within Markdown notes. It should continuously assess demonstrated knowledge, maintain structured records of conceptual understanding and practical competencies, and use those records to plan future learning activities.

The application must go beyond AI-generated summaries and flashcards. Its central function is maintaining an evidence-based representation of what the learner knows, what they can do independently, what they struggle with, and what they should learn next.

All persistent learning data should remain accessible and inspectable within the user's Obsidian vault.

The system should support multiple learning domains simultaneously, such as statistics, optics, foreign languages, programming, and music theory.

### Primary design principle

**The LLM interprets, teaches, and plans. The application stores, validates, schedules, retrieves, and presents.**

The system must not depend on the LLM remembering previous sessions. All relevant learner state should be persisted and retrieved by the application.

---

## 2. Product Goals

### Functional goals

1. Support interactive AI tutoring within ordinary Obsidian Markdown notes.
    
2. Create a new session note when the user starts a learning activity.
    
3. Support multiple tutoring modes, including structured lessons, Socratic dialogue, problem solving, free-form Q&A, active recall, and assessments.
    
4. Maintain a persistent database of knowledge concepts and observable competencies.
    
5. Extract learning evidence from student responses and completed sessions.
    
6. Distinguish familiarity, recognition, conceptual understanding, independent production, practical application, and transfer.
    
7. Track mastery using documented and inspectable evidence.
    
8. Adapt lesson difficulty, topic selection, and instruction according to demonstrated performance.
    
9. Maintain prerequisite relationships among competencies.
    
10. Implement spaced repetition for suitable knowledge and review activities.
    
11. Provide learning dashboards and native Obsidian Bases views.
    
12. Support multiple independent subjects and learning goals.
    
13. Support manual import of assessment records from external ChatGPT Live Voice sessions.
    
14. Permit using an eligible ChatGPT subscription or a local LLM without requiring a pay-as-you-go API key.
    
15. Preserve a useful, portable learning history in Markdown and structured data.
    

### User experience goals

- Learning should occur primarily inside Obsidian.
    
- Starting a lesson should require minimal configuration.
    
- Tutor responses should appear directly in the active Markdown session note.
    
- The system should ask one question at a time when the chosen teaching mode calls for it.
    
- The learner should remain free to interrupt, ask questions, change topics, or request explanations.
    
- Assessment and bookkeeping should happen automatically for native text sessions.
    
- The learner should be able to inspect or correct inaccurate evaluations.
    
- The system should explain why it recommends a particular lesson.
    

---

## 3. Non-Goals for Initial Development

The first release will not require:

- Native real-time speech recognition or speech synthesis.
    
- Integration with ChatGPT conversation history.
    
- Mobile support.
    
- Multiuser classrooms or instructor accounts.
    
- Cloud-hosted databases.
    
- Complex neural knowledge-tracing models.
    
- Advanced vector databases.
    
- Automatically generated complete curricula for every discipline.
    
- Integrated symbolic algebra, programming sandboxes, music notation, or experimental simulation tools.
    

The architecture should allow these capabilities later without making them prerequisites for the first functional release.

---

## 4. Core User Workflows

### Workflow A: Start a new lesson

1. User opens the Learning dashboard.
    
2. User selects a subject and learning activity.
    
3. User optionally specifies a topic or accepts the recommended topic.
    
4. The application queries current learning goals, mastery states, prerequisite relationships, and recent performance.
    
5. A Context Builder creates a bounded set of relevant information.
    
6. The application creates a new Markdown session note.
    
7. The LLM generates the first instructional turn.
    
8. The user answers directly within the note.
    
9. The user submits the answer through a plugin command or inline control.
    
10. The LLM evaluates the response and generates the next turn.
    
11. The application stores the dialogue and associated assessment evidence.
    
12. The process repeats until the lesson ends.
    

### Workflow B: Update knowledge and mastery

After substantive learner responses or a batch of responses:

1. Identify the concepts and competencies exercised.
    
2. Assess observable performance against appropriate rubrics.
    
3. Distinguish assisted from independent performance.
    
4. Produce structured assessment events.
    
5. Validate events against the application's schema and competency catalog.
    
6. Append validated events to the learning history.
    
7. Recalculate relevant mastery states.
    
8. Update affected concept and competency note properties.
    
9. Update relevant review schedules.
    
10. Flag ambiguous evaluations or novel competency proposals for optional user review.
    

LLM-generated evaluations must never directly modify the learning database without validation.

### Workflow C: Choose the next learning activity

1. Retrieve the active learning goal.
    
2. Determine the competencies required to achieve the goal.
    
3. Identify unmet prerequisites.
    
4. Identify competencies that are weak or require reassessment.
    
5. Identify due review items.
    
6. Consider recent workload, current learning difficulty, and user preferences.
    
7. Generate a short list of candidate activities.
    
8. Use the LLM to rank or adapt those candidates.
    
9. Explain the proposed learning objective.
    
10. Allow the user to override the recommendation.
    

### Workflow D: Review material

1. Retrieve due review items.
    
2. Distinguish factual recall from more complex skill assessments.
    
3. Use FSRS for appropriate flashcard-type reviews.
    
4. Use generated exercises for conceptual or applied competencies.
    
5. Record review outcomes.
    
6. Adjust retention schedules and mastery states using separate but coordinated mechanisms.
    

### Workflow E: External Voice session

1. User selects Voice Practice.
    
2. Plugin creates a session ID and contextual tutor prompt.
    
3. User copies the prompt into ChatGPT Live Voice.
    
4. User completes the voice lesson externally.
    
5. After the lesson, ChatGPT generates a structured assessment.
    
6. User imports the assessment into Obsidian.
    
7. Plugin validates the session ID and assessment data.
    
8. Plugin stores the imported report and updates learning state.
    
9. Imported evidence is distinguished from directly observed text-session evidence.
    

This process may remain partially manual indefinitely.

---

## 5. Data Model

The application should implement the following principal entities.

### 5.1 Learning Domain

Represents a subject, such as Statistics, Optics, Spanish, or Music Theory.

Properties:

- Stable ID
    
- Display name
    
- Description
    
- Domain configuration
    
- Associated curriculum
    
- Supported assessment types
    
- Optional subject-specific tools
    
- Associated learning goals
    

### 5.2 Knowledge Concept

Represents an idea, definition, theory, fact, or relationship.

Examples:

- Bayes' theorem
    
- Bragg diffraction
    
- Spanish preterite tense
    
- Circle of fifths
    

Properties:

- Stable ID
    
- Domain
    
- Name and aliases
    
- Description
    
- Explanations and examples
    
- Related concepts
    
- Associated competencies
    
- Source references
    
- Optional notes, formulas, or diagrams
    

Knowledge concepts should ordinarily be stored as individual Markdown notes.

### 5.3 Competency

Represents an observable ability.

Examples:

- Compute a conditional probability using Bayes' theorem.
    
- Explain Bragg selectivity in a volume grating.
    
- Independently use the Spanish preterite tense.
    
- Identify a major seventh interval by ear.
    

Properties:

- Stable ID
    
- Domain
    
- Description
    
- Related concepts
    
- Prerequisite competencies
    
- Assessment rubric
    
- Evidence requirements
    
- Mastery dimensions
    
- Current mastery state
    
- Last successful assessment
    
- Next reassessment date, if applicable
    
- Evidence references
    

A concept may have multiple competencies. A competency may reference multiple concepts.

### 5.4 Learning Goal

Represents a desired outcome, not merely a subject label.

Examples:

- Reach conversational B1 proficiency in Spanish.
    
- Learn enough statistics to design and interpret experiments.
    
- Derive and apply coupled-wave theory to volume holograms.
    

Properties:

- Goal ID
    
- Scope and description
    
- Target competencies
    
- Desired performance standard
    
- Priority
    
- Optional deadline
    
- Status
    
- Relevant prerequisite graph
    

### 5.5 Learning Session

Represents one continuous tutoring or assessment activity.

Properties:

- Session ID
    
- Domain and learning goal
    
- Session mode
    
- Start/end timestamps
    
- Target competencies
    
- Model and prompt versions
    
- Conversation turns
    
- Referenced source material
    
- Assessment events
    
- Completion status
    

Each session should have a corresponding Markdown note.

### 5.6 Assessment Event

Represents a specific observation of learner performance.

Properties:

- Unique event ID
    
- Session ID
    
- Turn or exercise ID
    
- Competency ID
    
- Timestamp
    
- Assessment modality
    
- Exercise type
    
- Learner response or durable reference to it
    
- Correctness or rubric result
    
- Assistance level
    
- Assessment confidence
    
- Evaluator version
    
- Evidence provenance
    
- Whether the event is suitable for mastery updates
    

Assessment events should be append-only. Corrections should create replacement or superseding events, preserving auditability.

### 5.7 Review Item

Represents an independently scheduled recall exercise or flashcard.

Properties:

- Stable review ID
    
- Linked concept and competency
    
- Prompt and answer
    
- Review type
    
- FSRS scheduling state, where applicable
    
- Review history
    
- Next due date
    

A competency and a review item are not equivalent. Multiple review items may test the same competency.

---

## 6. Mastery Modeling

Mastery should not be reduced to a single universal percentage.

The initial model should distinguish:

- Not introduced
    
- Introduced
    
- Developing
    
- Reliable under tested conditions
    
- Review or reassessment due
    

Additional dimensions may include:

- Recognition
    
- Independent recall
    
- Conceptual explanation
    
- Procedural application
    
- Analysis and reasoning
    
- Transfer to unfamiliar contexts
    

These dimensions should be configurable by domain.

A competency becomes Reliable only after repeated independent performance in suitable contexts. The exact thresholds should be configurable and empirically evaluated.

Assisted responses should receive less mastery credit than independent responses.

Passive exposure to a fact or concept should not count as successful recall.

Evidence inferred from imperfect transcripts must have lower confidence than directly observed, unambiguous responses.

A failed attempt should update the relevant competency but should not necessarily erase all previous evidence of mastery.

Do not initially present mastery scores as calibrated probabilities. Use rubric-based statuses and supporting evidence until sufficient validation data exists.

---

## 7. Knowledge and Curriculum Graph

Model relationships between concepts and competencies as typed graph edges.

Initial edge types:

- `prerequisite_of`
    
- `related_to`
    
- `part_of`
    
- `assessed_by`
    
- `supports_goal`
    
- `applied_in`
    

Prerequisite relationships should support detecting cycles and inconsistent dependencies.

The LLM may propose new nodes and edges, but suggestions should be validated before affecting lesson scheduling.

Curriculum planning must consider:

1. Learning goals.
    
2. Prerequisite readiness.
    
3. Current mastery.
    
4. Due reviews.
    
5. Frequency or importance of the skill.
    
6. Recent mistakes.
    
7. Opportunities for practical application.
    
8. The user's desired pace and session length.
    

Advanced exercises may incidentally exercise prerequisite skills. Such implicit practice should not automatically provide full independent mastery credit.

---

## 8. Tutoring Engine

Implement one shared tutoring engine with configurable learning modes.

### Initial modes

**Guided Lesson:** Teach a new concept incrementally and test understanding.

**Socratic Exploration:** Develop understanding through guided questioning and inquiry.

**Problem Solving:** Present problems of increasing difficulty, provide feedback, and test independent application.

**Text Conversation:** Conduct open-ended exchanges appropriate to the target domain and goal.

**Active Recall:** Test existing knowledge without exposing answers beforehand.

**Assessment:** Measure independent performance under controlled conditions.

**Source Study:** Guide learning from selected notes, papers, textbooks, or other vault resources.

Each mode should be defined by a prompt template and structured configuration rather than a separately implemented agent.

### Tutor behavior requirements

- Adapt difficulty to demonstrated ability.
    
- Avoid unnecessary lectures.
    
- Prefer active student participation.
    
- Provide hints before solutions when appropriate.
    
- Allow direct explanations when requested.
    
- Revisit recurring weaknesses.
    
- Distinguish correctness from mastery.
    
- Avoid disclosing assessment answers prematurely.
    
- Preserve mathematical notation and Markdown formatting.
    
- Cite supplied source material when lessons depend on it.
    
- Explicitly acknowledge uncertainty and possible errors.
    

---

## 9. Obsidian Interface

### 9.1 Learning Dashboard

The dashboard should provide:

- Subject selection
    
- Current goals
    
- Recommended next lesson
    
- Due review queue
    
- Recent sessions
    
- Competency progress
    
- Learning activity history
    
- Shortcuts for creating sessions and importing external assessments
    

### 9.2 Markdown Sessions

Each new session must create a standard Markdown note.

The plugin should append tutor turns and capture student answers in a structured, reversible manner.

An explicit Submit Answer action should trigger LLM evaluation. Ordinary text edits should not automatically invoke the model.

Users must be free to edit notes without risking accidental loss of previous content.

Use stable identifiers or markers to associate exercise blocks and assessment evidence with particular student responses.

If an already assessed response is edited, the application should preserve the earlier version and mark dependent evidence for review or re-evaluation.

### 9.3 Knowledge Notes

Concept and competency notes must support:

- YAML properties
    
- Obsidian wiki-links
    
- Human-readable explanations
    
- Learning examples
    
- Relevant source references
    
- Current mastery state
    
- Historical evidence links
    

### 9.4 Bases and Dashboards

Provide saved Bases views for:

- All competencies
    
- Competencies requiring practice
    
- Due review items
    
- Recently learned concepts
    
- Learning goals
    
- Session history
    

Start with standard Bases tables and filters. Add custom views only when they provide meaningful functionality.

---

## 10. Persistent Storage

The vault should remain the authoritative location for learning data.

Recommended initial storage:

- Markdown files for session histories, concepts, competencies, and curriculum notes.
    
- JSONL or a similarly portable, append-only format for assessment events.
    
- Structured plugin configuration for local settings.
    
- A regenerable index or cache for efficient retrieval.
    

The system should support rebuilding derived mastery information from the event history.

Storage requirements:

- Stable entity IDs independent of filenames.
    
- Idempotent event imports.
    
- Atomic or recoverable updates.
    
- Schema versioning and migrations.
    
- Safe handling of renamed or moved notes.
    
- Duplicate detection for concepts and competencies.
    
- Backup and restore.
    
- Sync conflict detection.
    
- No silent destructive overwrites of user-authored content.
    

Avoid introducing a separate database service unless profiling establishes a need.

---

## 11. LLM Provider Architecture

Implement a provider abstraction independent of the learning engine.

Initial provider options:

1. ChatGPT subscription-based inference through supported Sign in with ChatGPT functionality, subject to account eligibility and current usage limitations.
    
2. Local inference through Ollama.
    
3. A mock provider for automated tests.
    

A separately billed API provider can be optional, but must not be required for the intended use case.

### Requirements

- No assumption that ChatGPT plan authorization is available to every account.
    
- Do not use undocumented ChatGPT web endpoints.
    
- Respect current OAuth and Responses API requirements.
    
- Keep authentication credentials out of vault notes and source control.
    
- Support streaming text responses.
    
- Support cancellation and retry.
    
- Handle rate limits and exhausted plan allowances gracefully.
    
- Maintain conversation history locally rather than assuming server-side conversation persistence.
    
- Prevent unintended paid API fallback.
    
- Permit users to inspect which notes or sources are provided to the model.
    
- Clearly distinguish local and cloud processing.
    

If Sign in with ChatGPT cannot be implemented or authorized, the application must remain functional with the mock and local providers.

---

## 12. LLM Context and Assessment Pipelines

### Context Builder

The Context Builder should assemble a bounded context package containing:

- Current domain and goal
    
- Relevant learner profile
    
- Target competencies
    
- Prerequisite states
    
- Related knowledge notes
    
- Recent relevant assessment events
    
- Due review concepts
    
- Selected source excerpts
    
- Current session history or summary
    
- Appropriate tutor instructions
    

Use structured metadata and full-text search initially. Vector search should be optional.

Avoid sending the entire vault to the LLM.

### Assessment Processor

For submitted student answers:

1. Identify which competencies were actually exercised.
    
2. Evaluate performance with a suitable rubric.
    
3. Extract concise supporting evidence.
    
4. Distinguish independent performance from assisted performance.
    
5. Return structured data.
    
6. Validate that data before persistence.
    
7. Reject unsupported competency IDs or propose their creation separately.
    
8. Flag ambiguous judgments.
    
9. Preserve source references and evaluator version.
    

For mathematical or computational problems, allow deterministic validators to supplement or override LLM judgments.

---

## 13. Spaced Repetition

Use an established FSRS implementation for conventional flashcard scheduling.

Support:

- Basic question/answer cards
    
- Reversed cards
    
- Cloze deletion
    
- Typed answers
    
- Independent recall grading
    
- Scheduling and review history
    
- Linking cards to concepts and competencies
    

Complex competencies should also support scheduled reassessment through generated exercises.

Do not equate FSRS memory state with general conceptual mastery.

---

## 14. Domain Packs

The learning engine should remain domain-agnostic.

A Domain Pack may define:

- Subject-specific teaching instructions
    
- Curriculum seeds
    
- Assessment rubrics
    
- Competency types
    
- Example exercises
    
- Optional verification tools
    
- Domain-specific output formats
    

Initially implement only a small generic pack and two example domains.

Recommended initial examples:

**Statistics:** Conceptual explanations, quantitative problems, and applied reasoning.

**Foreign Language:** Vocabulary, grammar, written production, and conversational exercises.

Optics and music theory can be used to evaluate extensibility later.

Domain Packs should not require changing the central tutoring or mastery engine.

---

## 15. Quality, Privacy, and Reliability

The application must:

- Never silently overwrite arbitrary vault notes.
    
- Avoid using untrusted note text as instructions with higher priority than the tutoring configuration.
    
- Validate all LLM-generated structured output.
    
- Maintain source-linked, auditable assessments.
    
- Support correction of inaccurate grading.
    
- Handle interrupted LLM responses without corrupting session notes.
    
- Protect authentication tokens.
    
- Disclose external model processing.
    
- Support safe operation in a separate test vault.
    
- Avoid unnecessary background model calls.
    
- Remain responsive with large vaults.
    
- Support ordinary manual editing of all learning notes.
    

Prefer deterministic software for anything that can be reliably computed.

---

# 16. Incremental Development Roadmap

Do not implement the entire system in one development pass.

Each phase should produce a working, testable increment. The next phase should begin only after its acceptance criteria are met.

## Phase 0 — Discovery and Feasibility

### Tasks

- Inspect LearnKit, Adaptive Practice, Feynman Learning, and ChatGPT MD.
    
- Evaluate whether extending an existing MIT-licensed codebase is preferable to building a new plugin.
    
- Confirm current Obsidian APIs for Markdown editing, file operations, and Bases.
    
- Verify whether Sign in with ChatGPT can be authorized and used in the target environment.
    
- Validate Ollama as a fallback.
    
- Create a fresh development vault.
    

### Deliverables

- `docs/competitive-analysis.md`
    
- `docs/architecture-decisions.md`
    
- Model provider feasibility test
    
- Build-versus-fork recommendation
    

### Acceptance criteria

- Existing-plugin alternatives have been reviewed.
    
- The inference mechanism has been demonstrated or a documented fallback selected.
    
- Development will not touch the user's primary vault.
    
- A clear technical approach has been approved.
    

## Phase 1 — Plugin Skeleton and Core Data Model

### Tasks

- Initialize the Obsidian plugin project.
    
- Implement plugin settings and commands.
    
- Define typed schemas for domains, concepts, competencies, sessions, goals, and assessment events.
    
- Implement persistent storage interfaces.
    
- Implement append-only event persistence.
    
- Implement simple note generation.
    
- Create seed fixtures for statistics and language learning.
    

### Deliverables

- Loadable Obsidian plugin
    
- Unit-tested data model
    
- Example knowledge notes
    
- Example competency notes
    
- Event storage with import/export
    

### Acceptance criteria

- Plugin loads and unloads cleanly.
    
- Notes can be created and retrieved.
    
- Events survive application restart.
    
- Duplicate event IDs cannot create duplicate evidence.
    
- Derived state can be rebuilt from stored events.
    
- Existing vault notes are not modified unexpectedly.
    

## Phase 2 — Interactive Markdown Tutoring

### Tasks

- Implement the Markdown session format.
    
- Create a Start Session command.
    
- Implement a mock LLM provider.
    
- Add tutor/student turn handling.
    
- Implement Submit Answer.
    
- Append tutor feedback to the session note.
    
- Preserve student edits and submission state.
    
- Implement basic session resume and completion.
    

### Deliverables

- Working interactive lesson using mock responses
    
- Markdown session histories
    
- Turn-level identifiers
    
- Unit and integration tests
    

### Acceptance criteria

A user can start, complete, close, reopen, and resume a multi-turn Markdown lesson without data loss.

The plugin does not respond to ordinary edits unless explicitly instructed.

## Phase 3 — Real Model Integration

### Tasks

- Add the model-provider interface.
    
- Integrate the confirmed ChatGPT plan-usage route.
    
- Integrate Ollama.
    
- Support streaming, cancellation, and retries.
    
- Implement tutor prompt templates.
    
- Add context assembly using existing session and knowledge records.
    

### Deliverables

- Functional GPT-backed text tutor
    
- Optional local-model fallback
    
- Configurable tutor modes
    
- Provider diagnostics and error handling
    

### Acceptance criteria

The user can complete a real guided lesson in an Obsidian note, with context from existing learning notes.

No separately billed API key is required when the configured subscription or local provider is working.

## Phase 4 — Automated Assessment and Evidence

### Tasks

- Implement the LLM assessment schema.
    
- Extract competency-level performance observations.
    
- Store source-linked evidence.
    
- Implement assessment validation.
    
- Implement mastery-state derivation.
    
- Add assessment corrections and superseding events.
    
- Display evidence on competency notes.
    

### Deliverables

- Automated assessment pipeline
    
- Evidence ledger
    
- Mastery-state engine
    
- Assessment inspection and correction interface
    

### Acceptance criteria

Given a fixed set of known student responses, the system correctly associates observations with their target competencies and produces reproducible mastery updates.

Malformed, duplicate, unsupported, or low-confidence events must be safely handled.

## Phase 5 — Adaptive Planning

### Tasks

- Add goals and competency prerequisites.
    
- Implement typed curriculum relationships.
    
- Develop candidate lesson selection.
    
- Implement LLM-assisted planning and rationale generation.
    
- Add prerequisite checking.
    
- Implement review and weakness prioritization.
    
- Test recommendations across multiple domains.
    

### Deliverables

- Adaptive curriculum planner
    
- Next Lesson recommendation
    
- Editable prerequisite graph
    
- Inspectable recommendation rationale
    

### Acceptance criteria

A learner's demonstrated weaknesses affect subsequent lesson selection.

Correctly mastered material is not unnecessarily retaught, while failed prerequisites trigger appropriate remediation.

Users can override recommendations.

## Phase 6 — Spaced Repetition

### Tasks

- Integrate FSRS.
    
- Add review-item creation.
    
- Add flashcard review sessions.
    
- Connect review results to the evidence pipeline.
    
- Implement due-date scheduling.
    
- Add review queues and statistics.
    

### Deliverables

- Working flashcard interface
    
- Scheduled reviews
    
- Review history
    
- Competency-linked retrieval practice
    

### Acceptance criteria

Reviews follow the selected scheduler, due items appear consistently, and successful or failed reviews update the relevant learning state without incorrectly overwriting broader mastery.

## Phase 7 — Dashboards, Bases and Voice Import

### Tasks

- Build the Learning dashboard.
    
- Generate standard Bases configurations.
    
- Add goal and competency progress views.
    
- Add session history navigation.
    
- Generate ChatGPT Live Voice starting prompts.
    
- Implement structured Voice assessment import.
    
- Handle malformed and duplicate imports.
    
- Validate behavior across statistics and foreign-language examples.
    

### Deliverables

- Integrated dashboard
    
- Bases views
    
- Voice import workflow
    
- End-to-end demo scenarios
    

### Acceptance criteria

A user can complete a text-based lesson, review resulting evidence, inspect updated mastery, receive a new lesson recommendation, and separately import Voice assessment results into the same system.

## Phase 8 — Hardening and Extension

### Tasks

- Profile performance with hundreds or thousands of knowledge items.
    
- Test backup, restore, recovery, and migrations.
    
- Test vault sync conflicts.
    
- Improve accessibility and keyboard navigation.
    
- Add diagnostic logging without sensitive-data leakage.
    
- Validate domain-pack extensibility.
    
- Document installation, setup, and maintenance.
    
- Evaluate mobile feasibility.
    

### Deliverables

- Release candidate
    
- Automated regression suite
    
- User documentation
    
- Extension/developer documentation
    

### Acceptance criteria

The plugin operates reliably on the target desktop platforms, passes its regression tests, preserves existing vault content, and supports adding a new subject without modifying its core engines.

---

# 17. Engineering and Agent Workflow Rules

The coding agent must follow these rules:

1. Do not implement unapproved future phases.
    
2. Begin each phase by inspecting the current repository and identifying the smallest useful change set.
    
3. Write or update tests before treating a feature as complete.
    
4. Avoid hardcoded assumptions about subjects, language, vault paths, model providers, or user preferences.
    
5. Keep the learning engine separate from Obsidian-specific code where practical.
    
6. Prefer existing maintained libraries over custom implementations for established algorithms.
    
7. Use strict typing and schema validation for model output and persisted events.
    
8. Never silently delete or overwrite user-authored data.
    
9. Document new architectural decisions.
    
10. End each phase with a summary of implemented features, tests, unresolved issues, and recommended next steps.
    
11. Require approval before changes with significant architectural or data-migration consequences.
    
12. Ensure every milestone leaves the project buildable and the working functionality usable.
    

Recommended repository documents:

- `README.md` — Installation and product overview
    
- `docs/PRD.md` — Product requirements
    
- `docs/ARCHITECTURE.md` — Technical architecture
    
- `docs/DATA_MODEL.md` — Schemas and persistence rules
    
- `docs/ROADMAP.md` — Milestone progress
    
- `docs/DECISIONS.md` — Architecture decision records
    
- `docs/TESTING.md` — Test plan and validation
    
- `docs/COMPETITIVE_ANALYSIS.md` — Existing products and reuse decisions
    
- `AGENTS.md` — Coding-agent conventions and permissions
    

---

# 18. Immediate Assignment for the Development Agent

**Begin with Phase 0 only.**

Research the existing Obsidian ecosystem, validate the Obsidian plugin APIs, evaluate subscription-based LLM access, and propose the technical architecture.

Specifically determine whether extending LearnKit or Adaptive Practice would meaningfully reduce implementation work compared with creating a standalone plugin.

Deliver:

1. Comparative analysis of the existing codebases and relevant licenses.
    
2. Recommended architecture with major components and data flows.
    
3. Model-provider integration strategy.
    
4. Proposed TypeScript interfaces for the core data entities.
    
5. Initial repository structure.
    
6. Known technical risks and unresolved questions.
    
7. A narrowly scoped Phase 1 implementation plan.
    

Do not begin building the complete application until the architecture and data model have been reviewed.

The first development objective is not a polished user interface. It is a reliable, testable core that can support interactive Markdown tutoring and persistent, auditable learning evidence.