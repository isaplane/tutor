# Next chat: review the Phase 3 catalog retry and continue behind gates

Prepared November 12, 2026 (America/New_York). Inspect current Git state; do not
reset to an earlier implementation revision. The authentication boundary is
implemented; Windows consent/sign-out passed while catalog access hit a response
bound. The focused v2 catalog retry is ready but unrun.

```text
Continue isaplane/tutor in the existing checkout on phase3/gpt-subscription.
Bounded Phase 3 and standing milestone check/commit/push authorization remain
active. Read AGENTS.md, docs/HANDOFF.md, docs/PRD.md, docs/ROADMAP.md and
docs/PHASE3_PLAN.md first, then docs/PHASE3_OAUTH.md,
docs/PHASE3_WINDOWS_CONSENT_CHECK.md, docs/PHASE3_CREDENTIAL_STORE.md,
docs/PHASE3_READINESS.md and relevant provider/architecture/data/test guidance.

Inspect actual Git/files/runtime and preserve existing work. No merges, resets,
force pushes or new worktrees. The approved primary route is official app-specific
ChatGPT subscription OAuth/direct Responses with fresh protected per-machine
credentials. Preserve the gated legacy Codex adapter and strict v1 mock/v2 Codex
records; never move existing or uncertain attempts automatically. No copied
credentials, private endpoints, model tools/vault reads, API keys or paid/provider
fallback. Never sign out the owner's shared Codex client.

Current implementation: bounded pinned official HTTP/discovery/JWKS, jose ID-token
verification, owned loopback bound before browser launch, protected per-registration
records and stable machine host ID, lease-held checkpointed refresh, cancellation,
request-free restoration and explicit revocation/local-only sign-out status.
Pending records never automatically retry an exchange/rotating token. Unknown
stale locks are retained. Plugin OAuth/live factories remain disabled.

Full Linux Node 26.13.1/npm 12.2.2 check passed lint/typecheck/187 tests/build.
New tests use generated tokens/fixture HTTP/crypto plus real loopback sockets and
a separate synthetic contender process, not real OAuth or Windows refresh.
The new Linux wrapper refused windows_protection_required before auth/browser/
OpenAI access, preserving the exact marker and absent Learning root (0 files).
Keep the owner's Node 26.13.1/npm 12.2.2 security upgrade; preserve Node 24 helper/
type targets and the ES2022 plugin target.

The first Windows report is archived unchanged as
docs/phase3-windows-consent-catalog-blocked.json (SHA-256
b6e9551150def9d2b051ec7c629ec779ea97c25d40eaf698819cfae0822277b5).
It passed consent/ID-token/grant validation, protected read-back, local sign-out,
confirmed revocation and owned cleanup; exact marker/1 Learning file were
preserved with zero inference. Catalog access failed oauth_http_response_bounds;
v1 recorded no size/status/reason. Its visibleModelCount=0 and
disconnectPreservedSession=false were unrun checks, not negative findings.

The focused v2 retry is ready but unrun. Catalog now has a separate provisional
2 MiB cap; auth/discovery/JWKS remain 256 KiB. Fixed catalog HTTP stage/status/
declared and received bytes/size-refusal diagnostics contain no remote text.
Disconnect preservation runs before catalog access; unread model count is null
and primary versus cleanup failures are separate. Reuse the saved signed-out
registration on that same machine; browser sign-in is needed because the first
run cleared its tokens. No dependency reinstall or plugin deployment is needed.
If the owner supplies v2, validate/archive exact bytes and assess only its actual
evidence before requesting another run. It sends zero inference and signs out
afterward; it does not force refresh. Never request tokens, callback URLs,
response/header contents, account screenshots or credential files.
Do not repeat accepted Windows utility, DPAPI primitive or encrypted-store checks,
completed Phase 1/2 acceptance, waived performance work or the GPT smoke test.

Included-only usage remains unresolved: current official docs/source establish
no authoritative pre-turn direct-route enforcement contract. Scopes, catalogs,
preferences and successful inference cannot clear it. One-machine consent and
sign-out are accepted partial evidence; catalog/Disconnect, full eligibility/auth
lifecycle/renewal and Obsidian integration remain unverified. Keep tutoring gated.
Direct request serialization/streaming, new v3 lessons/v2 context manifests and
native OAuth controls remain independent implementation work; retain exact-submit,
old-record compatibility and no hidden resend. No optional providers, threading,
automatic grading/mastery, later phases or merges.

Preserve the two PCs' OneDrive-shared source/plugin files and separate local marked
disposable vaults/settings/writers/authentication. The new Windows guide explicitly
sets $vault in its terminal; never guess the owner's path. Cloud source is
/workspace/tutor and its separate vault was /workspace/tutor-dev-vault-phase0;
inspect actual paths. Before any vault write verify .tutor-phase0-test-vault is
exactly "Disposable Adaptive Learning Phase 0 vault\n" (43 UTF-8 bytes, LF, no BOM).
Never use a primary vault or relocate HOME/CODEX_HOME/credentials.

Make routine choices and continue independent work until specific feedback is
required or another genuinely new local test is ready. Update owning docs and
the handoff, run appropriate checks, commit milestones and push this branch.
```
