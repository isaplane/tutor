# Phase 3 provider readiness

Reviewed October 17, 2026 (America/New_York). Bounded Phase 3 is authorized by the
owner's explicit continuation instruction. This supersedes earlier authorization
status, not the outstanding evidence gates. **Live GPT remains blocked.**

## Gate ledger

| Gate | Evidence and current status | What remains |
| --- | --- | --- |
| Primary transport smoke | **Previously verified**, Windows official CLI 0.162.1, nine checks; [saved report](gpt-subscription-windows-live-passed.json) | Do not repeat this test |
| Official embedding interface | **Verified documentary evidence**: app-server stdio, official account/model/turn interfaces; version pinned to 0.162.1 / `7a078f6bb4ce0dc2a81408b334ce52979d92c603` | Experimental compatibility must be checked by a future safe launcher before each connection |
| Current non-coding eligibility/terms | **Unverified for this product and pinned Codex-managed login route**; current official pages were retrieved successfully in this review | Establish applicable permission/eligibility for this non-coding embedded tutor on this route; no inference from smoke success or general plan availability |
| Production isolation | **Unverified; blocks startup/live enablement** | Establish effective Windows suppression of tools, hooks, MCP/plugins, inherited instructions and autonomous file reads, including startup behavior, before adding a production launcher |
| Authentication lifecycle | **Documented semantics; real plugin lifecycle unverified** | Safely exercise official-client refresh, external account change, cancellation during login, owned launcher/native-child cleanup and plugin-only disconnect on Windows after startup isolation is established |
| Included-use permission | **Per-turn runtime gate**, not a permanent pass | Require authoritative `ordinaryUsageAllowed === true` for the active account immediately before each turn; null/missing/false refuses |
| Subscription failures | **Synthetic refusal verified; real failures unverified** | Preserve this distinction until an actual failure is safely observed. Never deliberately exhaust an account. Actual exhaustion is not a prerequisite to enablement |
| Cloud runtime | Earlier managed-home write restriction **not repaired or re-probed** | No home relocation, credential copy or live cloud attempt; cloud success is not required for initial Windows acceptance |
| Windows plugin acceptance | **Unrun** | A small new plugin interaction only after required gates permit it; no Phase 1/2 or standalone GPT reruns |

`src/providers/readiness.ts` owns code-level refusal. Settings cannot mark a gate
verified. The production factory rejects before launching a child, opening a
browser, authenticating or sending input. There is deliberately **no production
Codex launcher** in 0.3.0. The adapter/stdio driver operate against injected
synthetic sessions in tests; these cannot certify provider isolation.

## Current official sources and interpretation

- [Codex plan access and terms](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)
  describes plan/workspace-dependent access and applicable ChatGPT agreements.
  [Terms of Use](https://openai.com/policies/terms-of-use/) were retrieved with a
  January 1, 2026 effective date. These pages do not establish this tutor's
  specific non-coding embedding eligibility on the pinned login route. This is
  an unresolved applicability question, not a finding that tutoring is prohibited.
- [Codex authentication](https://developers.openai.com/codex/auth) documents shared
  CLI/extension login caching and official-client token refresh. Shared logout
  clears cached authentication. Therefore plugin Disconnect closes its own
  connection/process; it never sends `account/logout`, reads token files or
  revokes shared credentials. These semantics are documented, not yet tested
  across the owner's two Windows installations.
- [App-server](https://developers.openai.com/codex/app-server) documents embedding,
  browser login, model catalog, turn events and interruption. Current web docs
  may differ from the pinned CLI. Inspect actual version/schema rather than
  assuming current examples work on 0.162.1.
- The newly found [ChatGPT plan-usage overview](https://developers.openai.com/siwc/token-sharing-open-source)
  describes a separately registered OAuth route for open-source/local apps.
  Its [app-server setup](https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server)
  requires an app-owned OAuth lifecycle and a different provider configuration.
  Its [preview limitations](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
  also describe local agent tools and token renewal. This is **distinct from the
  pinned Codex-managed login**. It was not adopted as a provider/API fallback,
  no client was registered, and no tokens were obtained or copied. Its existence
  does not retroactively verify the chosen route or Windows isolation.

Documentation redirects to `learn.chatgpt.com` were followed by the read-only web
tool. This does not prove shell egress to those domains or alter network policy.
No support message, enrollment, login or model request was sent.

## Pinned source findings

Installed public-package metadata is 0.162.1; no new official-client connection
or authentication check ran. The official source archive for the exact commit
was downloaded under ignored
`work/phase3/` for read-only inspection; it is not a new checkout/worktree.

- [Thread protocol](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server-protocol/src/protocol/v2/thread.rs)
  marks provider-model fallback, environments, dynamic tools and capability roots
  experimental. Empty environments explicitly disables environment access for
  turns without overrides; empty dynamic tools is not a complete tool inventory.
- [Tool registration](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/core/src/tools/spec_plan.rs)
  gates environment tools separately and can register other capabilities such as
  clock/sleep from feature/model configuration. A read-only sandbox is not a
  no-read guarantee. Rejecting an observed tool notification can happen after
  execution starts; it is defense in depth, not proof of prevention.
- [Feature definitions](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/features/src/lib.rs)
  identify `hooks`; `plugin_hooks` is a removed compatibility flag. The new
  candidate validator does not use that old flag as evidence. It refuses enabled
  MCP, hooks, custom provider routes, notifications or missing candidate controls.
  A config echo still does not certify the effective runtime tool set/startup.
- [Allowance protocol](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server-protocol/src/protocol/v2/account.rs)
  defines ordinary included-usage permission separately from percentages/resets.
  [Account processor](https://github.com/openai/codex/blob/7a078f6bb4ce0dc2a81408b334ce52979d92c603/codex-rs/app-server/src/request_processors/account_processor.rs)
  filters it against the active account/user. The adapter refuses unknown/false,
  advertises no reserve fallback, and performs no credit purchase/reset/API route.

The next enabling work is resolving eligibility and proving supported startup/
Windows isolation, then completing a safe launcher and real authentication
lifecycle validation. Do not toggle a settings flag, replace credentials, launch
against a vault or reinterpret synthetic evidence to skip these gates.
