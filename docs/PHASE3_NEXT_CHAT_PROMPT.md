# Next chat: finish the Phase 3 authentication boundary

Prepared November 12, 2026 (America/New_York). Paste the following into a new
chat attached to the existing checkout. The implementation baseline is
`d8354d5`; later handoff-only commits may follow it. Inspect actual Git state
rather than checking out or resetting to that revision.

```text
Continue isaplane/tutor in the existing checkout. Bounded Phase 3 remains
authorized despite older documents saying otherwise. Read AGENTS.md,
docs/HANDOFF.md, docs/PRD.md, docs/ROADMAP.md and docs/PHASE3_PLAN.md first, then
docs/PHASE3_ROUTE_PROPOSAL.md, docs/PHASE3_OAUTH.md,
docs/PHASE3_CREDENTIAL_STORE.md and docs/PHASE3_READINESS.md, plus relevant
provider, architecture, data-model and testing guidance.

Inspect actual files, branch, upstream and runtime. Continue
phase3/gpt-subscription in place; the latest implementation milestone is
d8354d5. Preserve all branch/local work. No main/review merges, resets, force
pushes or new worktrees. Phase 1/2 are complete with documented deferrals.

The approved new primary route is official app-specific ChatGPT subscription
OAuth with direct Responses. Tutor may own fresh protected per-machine
credentials. This supersedes the earlier Codex-owned-login contract for new
work. Preserve the gated legacy Codex adapter and v1 mock/v2 Codex records;
never move an existing or uncertain attempt automatically. No copied
credentials, private endpoints, arbitrary model tools/vault reads, API keys,
paid API/provider fallback or shared Codex logout.

Current evidence: plugin 0.3.2; 159 tests plus lint/typecheck/build passed on
Linux x64 with exact Node 26.13.1/npm 12.2.2. The owner uses those versions on
Windows after security updates; preserve them. Cloud defaults were Node
24.19.0/npm 11.9.0; recheck, and retain the Node 24 helper/type baseline.
Windows utility, DPAPI primitive and encrypted-store diagnostics all passed;
their raw reports are committed in docs. The store passed all 15 checks with
1 Learning file unchanged and zero auth/model requests. Do not repeat those
tests, completed Phase 1/2 Windows acceptance, waived performance work or the
passed GPT smoke test. Actual multi-process refresh/OAuth/desktop lifecycle
remain unverified. Limits remain provisional.

Next objective: finish the new authentication boundary behind gates. The
offline subscription-oauth.ts module only constructs one-use PKCE/state/nonce
attempts, validates callbacks/registration matching and builds public-client
forms. It has no listener, HTTP, JWT validation or credential activation.
Implement bounded official discovery/HTTP/JWKS handling, maintained-library
ID-token signature/issuer/audience/expiry/nonce validation, returned-grant and
selected issuer/subject/client checks, and an owned loopback listener bound
before browser launch. Handle cancellation, expiry and late completions.
Integrate protected per-registration records, a stable actual per-machine
host ID, lease-held rotating-token refresh, atomic replacement/uncertain
commits, restart recovery and explicit revocation/local-only sign-out status.
Keep Disconnect distinct from sign-out; never replay an uncertain exchange
or refresh automatically. Test these boundaries independently first.

Investigate current eligibility, authoritative included-only usage, isolation
and subscription-failure gates accurately while building independent pieces.
No reviewed direct-route contract yet establishes the required pre-turn
included-only permission. Scopes, model lists, credit preferences and successful
inference do not prove it. Keep live tutoring disabled until required gates
permit it; report precise blockers. Direct request serialization/new durable
variants also remain unfinished. Preserve exact-submit and durable recovery.

When the authentication/storage boundary permits it, prepare one short new
Windows browser-consent/model-metadata check with zero inference. No such test
is ready yet. Preserve the two PCs' OneDrive-shared source/plugin files and
separate local marked disposable vaults/settings/writer IDs/authentication.
Never use a primary vault. Cloud source was /workspace/tutor and its separate
vault /workspace/tutor-dev-vault-phase0; inspect actual paths. Before any vault
write verify .tutor-phase0-test-vault is exactly
"Disposable Adaptive Learning Phase 0 vault\n" (43 UTF-8 bytes, LF, no BOM).
Do not guess the owner's current Windows vault path. PowerShell $vault lasts
only in its terminal; explicitly define it when a new test needs it. Automate
comparisons/reports and give short exact commands and, where needed, Source-mode
and clipboard instructions. Do not change HOME/CODEX_HOME or relocate credentials
to bypass cloud restrictions.

Keep minimal labels; heading-localized follow-ups are a future preference.
No full nested threading, automatic grading/mastery, optional providers, later
phases or merges. Make routine choices within scope. Continue implementing
until specific user feedback is required or a new local test is ready, rather
than stopping at a plan. Update the handoff and owning docs, run appropriate
checks, commit milestones and push this working branch under standing
authorization without asking again for routine approval.
```
