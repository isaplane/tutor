# Next chat: continue Phase 3 direct request integration behind gates

Prepared November 12, 2026 (America/New_York). Inspect current Git state; do not
reset to an earlier implementation revision. The authentication boundary is
implemented; the Windows v2 consent/catalog check passed. No diagnostic rerun or
new owner test is currently requested. Direct request/durable integration is the
next independent implementation objective.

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

Unchanged application baseline 88ffcc2 passed Linux Node 26.13.1/npm 12.2.2
lint/typecheck/187 tests/build. The subsequent report-acceptance milestone changed
only documentation/evidence; it validated report fields/bytes/hashes and docs,
without repeating application checks or Windows diagnostics.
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

The v2 Windows report PASSED at 2026-11-12T20:50:36.172Z on Node 26.13.1/tool 0.3.2,
archived unchanged as docs/phase3-windows-consent-catalog-passed.json (1,437 bytes;
SHA-256 784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9).
It passed consent/ID-token/grant validation, protected read-back, catalog access
(8 visible models), Disconnect preservation, local sign-out, confirmed revocation
and cleanup. HTTP 200 returned 655,729 decoded bytes with no Content-Length,
within the separate 2 MiB catalog cap; auth/discovery/JWKS remain 256 KiB.
This measures the retry, not the first run's exact response/failing guard.
Exact marker and one Learning file were preserved; inference was zero and
readiness remains blocked. All failure fields were null. The selected tokens were
cleared. Do not infer account identity continuity between redacted reports or
claim renewal, restart, real cancellation, multiple processes or Obsidian evidence.

The standalone consent/catalog check is accepted; no additional owner action is
requested. Never ask to repeat it, the utility/DPAPI/store checks, completed
Phase 1/2 acceptance, waived performance work or the passed GPT smoke test.
Never request tokens, callback URLs, response/header contents, account screenshots
or credential files.

Included-only usage remains unresolved: current official docs/source establish
no authoritative pre-turn direct-route enforcement contract. Scopes, catalogs,
preferences and successful inference cannot clear it. The standalone consent/
catalog/Disconnect/sign-out check is accepted; full eligibility, renewal/rotation,
multi-process Windows, account switching, actual cancellation and Obsidian
integration remain unverified. Keep tutoring gated.

Next implement supported direct request serialization and bounded streaming/
cancellation with fixture HTTP behind disabled factories; then explicit new v3
lessons/v2 context manifests and native OAuth controls. Retain exact-submit,
old-record compatibility, incomplete drafts and no hidden resend. Do not send
real inference or force early renewal. Prepare a small new Windows plugin check
only when its required boundaries permit it; a catalog pass cannot enable live
use. No optional providers, threading, automatic grading/mastery, later phases
or merges.

Preserve the two PCs' OneDrive-shared source/plugin files and separate local marked
disposable vaults/settings/writers/authentication. Any future Windows instructions
must explicitly set $vault in that terminal; never guess the owner's path. Cloud source is
/workspace/tutor and its separate vault was /workspace/tutor-dev-vault-phase0;
inspect actual paths. Before any vault write verify .tutor-phase0-test-vault is
exactly "Disposable Adaptive Learning Phase 0 vault\n" (43 UTF-8 bytes, LF, no BOM).
Never use a primary vault or relocate HOME/CODEX_HOME/credentials.

Make routine choices and continue independent work until specific feedback is
required or another genuinely new local test is ready. Update owning docs and
the handoff, run appropriate checks, commit milestones and push this branch.
```
