# Phase 4 coverage warning investigation

November 15, 2026 (America/New_York). Runtime **0.3.22**, continuing from
`d3c8553` on `phase4/assessment-mastery`. The completed
[Windows workflow](PHASE4_WINDOWS_OUTCOME.md) remains accepted. This investigation
uses generated data; the owner's local storage diagnostic is still unavailable.

## Finding and evidence

The reported **2 of 2 indexed assessments, 0 omitted, incomplete coverage** can
occur without losing either assessment. `EvidenceLedger.assessmentWindow` also
requires no withheld assessment IDs and no storage diagnostics other than
`cache_unavailable`. Those diagnostics cover the local ledger, including problems
outside the selected competency. Guided assistance is a separate eligibility rule.

A native notification defect reproduces this condition:

1. Obsidian's public `create` callback supplies either a file or a folder. A first
   event segment creates `Learning/Records/Events/<writer-id>`.
2. The plugin previously passed that folder path to `EvidenceLedger.refresh`.
   The ledger's authority-prefix check accepts paths beneath `Records/Events/`.
3. `ObsidianRecordIO.stat` intentionally returns file metadata only. For a folder
   it returns `undefined`; the ledger consequently records `missing_record_file`.
4. Both committed assessments remain readable, but that diagnostic makes coverage
   incomplete. The diagnostic is in memory, not an assessment or stored corruption
   record. A full index rebuild in the same instance does not necessarily remove
   the spurious entry; a fresh plugin instance reconstructs from actual files.

The new native integration case first failed against 0.3.21 with precisely
`missing_record_file` at the generated writer-folder path. Its setup has two
completed, committed guided assessments and no omitted history. The fixture uses
the actual plugin/adapter/ledger/progress code, a generated folder notification,
in-memory records and fake provider/authentication responses. It does not establish
that the owner's Windows instance received that notification or had that diagnostic.

## Bounded fix

The native change handler now ignores folder create/modify notifications. Actual
file notifications and conservative deletion handling remain active. No ledger
diagnostic is suppressed, no completeness rule is relaxed, and no evidence is
rewritten. The progress view now displays the withheld-assessment count and storage
diagnostic codes, with the existing local status command for details. It displays
no additional source text, file paths or account information.

Regression coverage verifies two guided results retain complete local coverage
after folder creation, remain at zero independent successes, preserve all saved
bytes and send no additional request. A separate case verifies a genuinely malformed
commit file still yields incomplete coverage even when every assessment is counted;
the reason is displayed and the malformed bytes are retained. Deleting a real event
file still produces `missing_record_file` and withholds evidence.

Exact requests, prompts, v1/v2 mastery rules, learning preferences, assessment
schemas, corrections and no-resend recovery are unchanged. [Validation](TESTING.md#phase-4-coverage-notifications-and-closeout-review--0322).

## Remaining local evidence

The original screenshot alone cannot identify its storage diagnostic. The owner
tried the existing **Inspect storage conflicts and unresolved records** command,
but its **Foundation storage status** text was not selectable in Obsidian. No
diagnostic has been supplied. Version **0.3.23** adds **Copy report**, selectable
text and graceful clipboard failure. Use the [update/copy steps](PHASE4_STORAGE_STATUS_COPY.md)
in the existing Phase 4 vault; no assessment, sign-in or acceptance rerun is needed.

The command reads current in-memory diagnostics after the normal disposable-marker
check; it does not rebuild, recover or change records. Reloading the plugin for
the update does reconstruct its in-memory index, so a new report need not preserve
the earlier spurious warning. Preserve the original vault, lesson and report history.

`missing_record_file` at `Records/Events/<writer-id>` with no segment filename
would support the reproduced folder-notification explanation. A diagnostic at a
real file, an invalid record, a pending transaction or a conflict needs its own
read-only review. An empty current report would establish current status, not the
cause of an earlier warning. Do not delete records, clear errors, change assistance
or send another assessment to remove the warning.

The [Phase 4 closeout review](PHASE4_CLOSEOUT.md) is prepared. Its remaining item is
confirmation of this original local warning; completed Windows acceptance stays
closed. The owner also requested a [Phase 5 handoff](PHASE5_NEXT_CHAT_PROMPT.md),
which can be prepared without a local report. No Phase 5 implementation, merge
or release is performed by that handoff task.
