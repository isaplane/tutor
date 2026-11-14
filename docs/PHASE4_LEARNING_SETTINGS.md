# Phase 4b: learning settings and elapsed spacing

Implemented November 14, 2026 (America/New_York), from `da0f381` on
`phase4/assessment-mastery`. Plugin **0.3.18** exposes the owner's requested
learning controls under **Settings → tutor → Learning rules**. This completes the
settings portion of [4b](PHASE4_PLAN.md); native answer capture, results and
corrections remain next. Assessment HTTP is still independently blocked in the
plugin. The full native workflow is not ready for an owner acceptance check.

## User controls and persistence

Choose **General defaults** or a subject from the indexed domain notes. Subject
fields left blank inherit the current general default; filled fields override
only that subject. Changing a general default also changes inherited fields.
Overrides use stable domain IDs, not display names. Overrides for unavailable
subjects remain inspectable/removable rather than being discarded.

| Control | Initial value | Allowed values |
| --- | --- | --- |
| Successful answers | 3 | 2–16 distinct independent whole-rubric successes |
| Minimum gap (hours) | 0 | 0–8760 whole hours; 24 = a day, 168 = a week |
| Sessions | 2 | 2–16; cannot exceed Successful answers |
| Contexts | 2 | 1–16 configured contexts meeting the per-context threshold |
| Answers per context | 1 | 1–16; Contexts × Answers per context cannot exceed 64 |
| Successes after a contradiction | 2 | 2–16 later counted successes in the failed condition |

**The initial gap is zero:** elapsed spacing must be enabled by choosing a
positive number of hours. This preserves the earlier example thresholds; a
separate session ID alone never establishes an elapsed gap. The defaults and
bounds are provisional implementation choices, not calibrated learning claims.
Counts, independent work and distinct prompts still matter when the gap is zero.

Save is explicit. Invalid or failed saves retain the previous active rules and
the editable form. Drafts survive subject switches, busy rendering and hiding the
settings pane; unsaved drafts are memory-only and do not survive plugin unload.
**Use general defaults** clears the selected subject's form; **Restore initial
values** resets the general form. Both require **Save rules** before taking effect.
Progress/completion/failure feedback is visible immediately, and pending saves
suppress duplicate clicks. A default change that makes an inherited subject
combination invalid is refused as a whole.

`src/core/learning-preferences.ts` defines strict `learning-preferences.v1` with
general rules and up to 64 partial domain overrides. The existing plugin settings
envelope stays schemaVersion1, with an additive versioned `learning` field.
Missing learning settings receive defaults without changing the writer ID,
learning folder, provider or selected context. Invalid/future settings are refused
before any reset/save. Older plugin versions do not understand the new field;
this is forward reading of old settings, not a downgrade migration.

Local settings writes are serialized across learning, provider, context and folder
changes. A folder saved for the next reload cannot be lost to a later setting
save; the current ledger keeps its original folder until reload. Saves recheck
the exact disposable-vault marker and refuse work still waiting on unload.
An already-started host settings write may finish on unload; no new UI is opened.
Learning-rule saves make no authentication/model call, change no provider choice
and write no assessment, answer or evidence record. They do not interrupt teaching.

## Separate v2 interpretation

The unchanged `mastery-policy.v1` / `explained-mastery.v1` implementations retain
their assessment-time ordering, all-configured-condition coverage and hashes.
New `mastery-policy.v2` / `explained-mastery.v2` explicitly introduce elapsed
spacing and configurable condition coverage. A v1 caller does not silently opt in.

`configuredMasteryPolicy` combines a separately pinned, explicit v1 rubric/context
mapping with effective learning preferences. It preserves definition hashes,
criterion acceptance and evaluator-confidence rules; preferences cannot invent
accepted rubric levels or context meanings. `configuredExampleMasteryPolicy`
offers explicit statistics/language mappings. A requested context count larger
than the mapping is refused, never clamped. Custom competencies still require
their own explicit rubric and condition configuration.

The v2 projection:

1. Requires the same validated durable attempt, committed source/event equality,
   technical replay and educational eligibility as v1. Generated/manual/legacy
   evidence and ordinary tutoring cannot become independent mastery.
2. Orders eligible observations by immutable **snapshot.submittedAt**, with stable
   event-ID ties. Provider completion time and the current clock cannot create a
   gap. The local capture clock is not independently attested.
3. Counts the earliest distinct eligible success, then each success at least the
   configured gap after the last counted success, across the competency's
   contexts. Exact boundaries count. A too-close success remains visible as
   `too_close`, with the prior counted event, elapsed/required hours and exclusion
   reason; it does not move the clock. This deterministic rule does not search for
   a more favorable subset to satisfy context coverage.
4. Preserves duplicate prompt/exercise/turn exclusions, including prior assisted
   exposure and too-close answers. Reusing that question later cannot manufacture
   a new independent success. Superseded/invalidated evidence does not reserve
   identities or spacing anchors in the recomputed result.
5. Retains every eligible failed criterion even for repeated or too-close answers.
   Repair needs counted successes in the same context/type, strictly after the
   failed capture and at least the minimum gap from it. Even with a zero gap,
   equal-time successes cannot repair a failure. The explanation lists repair
   support and counted successes too near the failure to repair it.
6. Requires the configured number of satisfied conditions. Each condition retains
   its actual count/support; unmet conditions remain visible even when fewer than
   all configured contexts are required. Current definitions, confidence,
   unresolved evidence and complete-index coverage still constrain reliability.

Example with a 24-hour gap: distinct correct answers at Monday 09:00, Monday 10:00
and Tuesday 09:00 yield two counted successes. The Monday 10:00 answer stays in
history with its spacing exclusion. A wrong answer at Monday 10:00 still exposes
a contradiction; success at Tuesday 09:00 is too early to repair that failure.

`MasteryService.querySpaced` reuses the bounded fresh window/read-back checks:
32 default / 64 maximum seed assessments and 256 dependencies. Completeness is
the current local indexed target, not lifetime or offline-machine coverage.
No persistent mastery cache, model request, recovery or record write occurs.
Requerying the same saved evidence with changed preferences changes the normalized
policy/input/result hashes and explanation, without regrading historical answers.
The v1 `query` entry point and historical evidence contracts remain unchanged.

## Validation and remaining integration

The 21 new generated cases cover migration/refusal, defaults and inheritance,
native settings event handlers, failed/pending saves, concurrent settings writes,
marker/unload behavior, exact spacing boundaries, delayed grading, duplicate and
assisted exposure, context thresholds, contradiction repair, deterministic order,
invalidation/correction, bounded coverage and preserved eligibility. They include
native-condition assertions only as generated fixtures; no real native assessment
or educational outcome is claimed. [Actual project checks](TESTING.md).

Next, compose the [4a boundary](PHASE4_NATIVE_BOUNDARY.md) into explicit native
capture/results/corrections. That workflow must build the current configured v2
policy, call `querySpaced` and label the rules actually used. If preferences change
during an asynchronous result read, refresh or reject the stale display. The
settings UI is present in this build, but native assessment/progress views are
not yet wired to the new calculation. Do not mistake settings persistence for a
completed learner workflow. Preserve ordinary teaching and no-resend recovery.

Prepare one focused new Windows assessment/settings/correction check when that
workflow is complete. No completed acceptance or standalone math test is requested
now. Review scheduling, reminders and FSRS remain later work.
