# Recover Phase 0 work into a separate cloud environment

Current recovery status (October 11, 2026): the transferred text patch was
recovered in a separate cloud instance, validated, and pushed to `origin/main`
as `bd5e84440a2ab3fab671f9ccc65118b008a7c8c4`; an independent remote-ref read matched.
The updated probe 0.0.2 bundle is delivered. See [HANDOFF.md](HANDOFF.md) for
current next steps. The following records the old environment's observations and
recovery procedure; it does not establish that its authentication or editor was fixed.


The GitHub connector reset completed, but native Git and the supplied GitHub
credential helper still fail authentication in the existing `tutor` environment.
A separate environment can test freshly provisioned access. It is not a
guaranteed fix; the authentication cause has not been established.

## Create and test the separate environment

1. Keep the existing `tutor` environment available.
2. Open **Settings → Coding → Codex Cloud → Create environment**.
3. Name the new environment `tutor-recovery`; select `isaplane/tutor` and `main`.
4. Start a new chat attached to `tutor-recovery`, and use the prompt below.

The last verified remote revision had the older probe. Updated diagnostics, the
portable bundle and later handoff changes are local unpublished commits. To transfer them, save
either backup outside the current cloud workspace and attach it to the new chat:

- Complete Git history: `/workspace/tutor-pending-github.bundle`.
- Text patch with binary ZIP data: `/workspace/tutor-pending-github.patch`.

The patch is against the last verified remote commit,
`5a1688d60e01b602ad48a849df04ff72ebd2d76d`. Actual current remote state must be
checked before recovery or push. These backups contain tracked project changes,
not Git credential configuration, dependency caches, authentication files or logs.

Until a backup has been transferred successfully, retain the old environment.
The new environment can test Git access first while transfer is pending, but
must not claim the unpublished fixes were recovered. Copies remaining only
inside the old cloud workspace are not an external backup.

## Prompt for the new chat

Copy this, attach a backup if available, and send it in the new environment:

> Use $cloud-environment-onboarding:setup for this new tutor-recovery environment.
> This continues Phase 0 of isaplane/tutor. Read AGENTS.md and the handoff/PRD.
> The previous tutor environment could not authenticate Git even after the
> ChatGPT Codex Connector was reinstalled with code read/write access to
> isaplane/tutor. First test read-only native Git access with the existing
> platform authentication; never request or copy credential values.
>
> If I attached tutor-pending-github.bundle or tutor-pending-github.patch,
> inspect and recover the unpublished Phase 0 changes after checking the remote
> and preserving existing work. The last verified remote baseline was
> 5a1688d60e01b602ad48a849df04ff72ebd2d76d. Do not overwrite newer remote changes
> or force-push. If no backup is attached, verify access and report that recovery
> remains pending; do not replace the missing changes with fresh implementation.
>
> Follow standing authorization in AGENTS.md to validate, commit where needed,
> and push the recovered work when authentication works. Restore the setup
> workflow with the Phase 0 scripts and update the handoff with actual results.
> Keep GPT through supported ChatGPT subscription integration primary, use
> official authentication and keep credentials outside the vault. No automatic
> paid API/provider fallback, and no live model requests during setup.
> Do not begin Phase 1. After recovery, resume the updated Windows diagnostic
> for the original ambiguous report_write_failed error.

## Evidence to bring back

Report whether Git access worked and whether the backup was recovered and pushed,
with the verified commit if pushed. A successful new environment does not
establish that the old environment's credential was refreshed or that the
environment editor failure was fixed.
