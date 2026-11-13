# Approved primary ChatGPT subscription route revision

November 12, 2026 (America/New_York). **Approved for gated implementation.**
The owner replied “sure lets try the alternative.” This adopts the architecture
revision within bounded Phase 3; it does not verify implementation or clear any
connection/inference, storage, eligibility, usage or authentication gate.

## Accepted decision and reason

Revise the primary GPT transport from Codex-managed app-server login
to OpenAI's documented app-specific **Sign in with ChatGPT plan OAuth**, with
direct Responses requests. Tutor would manage its own fresh, protected local
credential lifecycle. This is subscription OAuth; no API key, paid API fallback,
copied Codex credentials or optional provider is authorized.

The [authorized plan](PHASE3_PLAN.md#deliverables) explicitly says
“Official-client authentication owns credentials” and specifies local app-server.
The owner's new instruction explicitly revises that ownership/transport contract.
Other product requirements and the prohibition on automatic billing/provider
fallback remain in force. Approval authorizes implementation behind gates,
not live enablement or acceptance of unverified storage/usage behavior.

The [owner's Windows report](phase3-windows-installation-passed.json) passed native
version/schema utilities and successful cleanup, preserving one synthetic file.
It did not start app-server. The [source audit](PHASE3_STARTUP_AUDIT.md) identifies
pre-RPC inherited role/instruction reads in both 0.162.1 and reviewed 0.167.2.
No supported CLI control has been established that prevents these reads while
preserving the current shared-client contract. The successful utility test does
not resolve this boundary, and asking for another live smoke test would not.

## Implementation boundary

| Area | Concrete change |
| --- | --- |
| User flow | Native GPT controls open OpenAI's system-browser consent for Tutor; show the active account/workspace registration and require explicit model selection |
| Authentication | A new app-owned OAuth module, independent of Codex; never read its token files or reuse its client registration |
| Local ownership | Stable opaque host ID per machine; protected local credentials and isolated session/account records outside OneDrive, shared plugin files and every vault |
| Inference | Direct HTTPS to the documented subscription-OAuth Responses endpoint; no local agent process, tools, hooks, MCP, skills, filesystem permissions or background planner |
| Learning | Retain exact explicit-submit/context/output bounds, app-owned note writes, validated drafts and durable uncertain-delivery recovery |
| Existing work | Preserve Codex adapter/source history and strict old record readers; no automatic transport substitution for an existing attempt |

The [official overview](https://developers.openai.com/siwc/token-sharing-open-source)
documents this flow for open-source/local apps and separate consent to plan use.
This is positive route evidence, not verified eligibility for the owner's chosen
account/workspace or a distribution/licensing decision for the project.

Follow the [registration guide](https://developers.openai.com/siwc/token-sharing-open-source/sign-in):
start a loopback-only callback listener before opening the browser; bind fresh
PKCE, state and nonce to one cancellable attempt. Use first-use dynamic
registration, then retain the issued account/workspace-bound client ID. Validate
the ID-token signature, issuer, audience, expiry and nonce; a decoded token or
matching email is insufficient. Never activate a late/cancelled callback or
replace a different account's credentials. Require the returned plan-use grant.

[Session guidance](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions)
requires protected local tokens, serialized rotation and distinct registrations
even for the same email. Implement atomic renewal, confirmed identity matching,
and explicit app-session removal/revocation with accurate network-failure status.
Keep request cancellation/disconnect distinct from signing out. No account or
registration changes happen as a retry, and no shared Codex logout is involved.

The public Obsidian 1.11.4 `app.secretStorage` API exists in the installed types.
Those declarations do **not** establish its encryption, storage location, sync
behavior, deletion or multi-instance renewal semantics. Assess a supported
credential backend first; refuse connection if machine-local protection and
exclusion from vault/OneDrive/plugin data cannot be established. Access only
Tutor's own newly created credential records, never enumerate unrelated secrets.
Do not introduce plaintext token files as a workaround.

## Exact request and durable compatibility

The [official inference guide](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference)
specifies account-specific `GET https://api.openai.com/v1/models` and subscription
OAuth at `POST https://api.openai.com/v1/responses`. Model choices must come from
that active grant; Codex `model/list` can be bundled/cached. Freeze the selected
model and complete request before committing an explicit attempt. Include no
tools, hosted capabilities or file-upload references; expose no executor. Reject
unexpected tool/capability output and insert only locally validated tutor text.

Use HTTP streaming with `store: false`, explicit context and no remote thread
continuation. The [preview contract](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
rejects explicit system-role items and several ordinary API options, including
`max_output_tokens`. Build the supported instructions/input shape explicitly;
local output/time bounds abort receipt but do not promise a server-side billing
cap. Accept success only on `response.completed`; preserve incomplete/error
streams as drafts without automatic inference retry.

Actual code inspection found `src/core/lesson-state.ts` hardcodes v2 provider
`codex`/CLI 0.162.1 and `src/core/tutor-context.ts` hardcodes its manifest/version,
system-role payload and request hash. Do not silently relabel or translate those
saved bytes. Implemented in 0.3.4: a new v3 lesson variant and v2 context
manifest with the new subscription transport identity and exact wire-request
hash alongside source/context provenance. Preserve strict v1 mock/v2 Codex
readers and hashes. Old uncertain attempts remain paused; validated insertion
can recover locally, and any new network attempt requires explicit submission.

The [direct request/stream component](PHASE3_RESPONSES.md) now prepares and hashes
the supported wire body, validates bounded terminal output and retains private
drafts on failure without retry. It is deliberately not a conversion of saved
Codex context. Protected-session/catalog/revision binding is now implemented under
one lease; [v3 lesson/v2 manifest integration](PHASE3_DIRECT_LESSONS.md) is now
implemented with bound native controls and abort-aware recovery. The default
transport policy refuses before HTTP. The separate [native authentication check](PHASE3_NATIVE_AUTH.md)
passed on Windows with zero inference and is accepted without a rerun.

## Gates retained and included-use investigation

OAuth permission/catalog access alone do not establish billing controls. The
[focused investigation](PHASE3_INCLUDED_USAGE.md) supersedes the earlier blanket
claim that no documented path was established: personal controls support the
owner-confirmed configuration. Preserve that condition for the selected
registration and re-review changes; do not infer it from scopes or import the
Codex `ordinaryUsageAllowed` field. A separate preflight endpoint is not required
when documented provider controls enforce the requirement. Plugin integration
remains gated. Do not buy/enable credits, exhaust usage or weaken protection.

[Documented failures](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery)
include ineligible users, unavailable allowance and exhausted app/plan limits,
including terminal stream failures after text arrives. Preserve fixed error
codes/request identity without raw credentials or learner text, stop affected
requests, and never switch billing paths. Real failure evidence stays unverified
until safely observed; deliberate exhaustion is not required.

## Authorized work and next local test

1. Preserve the documented [included-only controls](PHASE3_INCLUDED_USAGE.md) and
   accepted Windows protection evidence. Bind future live use to the explicitly
   selected registration/configuration; preserve the disabled production factory
   until the remaining integration is ready.
2. Implement offline OAuth/renewal/cancellation fixtures, supported request
   serialization and new durable variants. Cover wrong state/nonce/client,
   same-email/different-registration identity, refresh races, late callbacks,
   partial/terminal failures, old record byte preservation and no hidden resend.
   The [authentication boundary](PHASE3_OAUTH.md) is now implemented and tested,
   including HTTP/JWKS validation, owned loopback and checkpointed protected rotation.
   Request/stream, protected-session binding and [durable lessons/native adapter](PHASE3_DIRECT_LESSONS.md)
   are fixture-tested; actual direct inference/desktop evidence remains open.
3. The [v2 Windows consent/catalog check](PHASE3_WINDOWS_CONSENT_CHECK.md) passed
   ID-token/grant validation, protected read-back, eight visible models,
   Disconnect preservation and sign-out/revocation, with **zero inference** and
   one unchanged Learning file. Its 655,729-byte catalog fits the separate bounded
   budget; the earlier failure remains archived. No rerun is requested. Do not
   repeat utility/protection/store, Phase 1/2 or GPT smoke tests; keep both machines'
   local state separate. The new [native auth check](PHASE3_NATIVE_AUTH.md) now tests
   genuine desktop behavior, with zero inference. Its returned report passes all
   ten checks and is accepted; no rerun is requested.
4. Enable a live plugin lesson only after route eligibility, included-use,
   isolation, authentication and durable compatibility gates permit it. Limits
   stay provisional; no grading, threading, optional provider, merge or later phase.

Codex-managed login remains blocked in the preserved adapter until a supported
pre-start/turn isolation boundary and route eligibility are established. This
does not mean the owner's separate official Codex application is broken or that
OpenAI has prohibited the route. Another utility pass or post-start config echo
cannot supply the missing evidence for this plugin.
