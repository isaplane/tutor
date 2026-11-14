# Included-only usage: documented personal controls

**November 14, 0.3.16:** selected Windows reply/cancellation/recovery evidence is
accepted. [Native admission](PHASE3_READINESS.md#november-14-cancellation-acceptance-and-native-admission--0316)
now permits ordinary explicit-submit lessons in the marked Windows test vault.
The same personal credit-off review and provider-enforced included-use controls
apply to every request; no remote setting changes, allowance inference or paid
fallback. Earlier blocked status below is historical. No repeated usage questions
or deliberately exhausted allowance tests are requested.

Reviewed November 12, 2026 (America/New_York). The owner confirmed in this chat:
**personal Go/Plus/Pro account; Tutor app limit 100%; app credit use off**.
These are owner-reported settings, not fields in the OAuth diagnostic. No settings
were changed, credentials inspected, or inference/exhaustion test requested.

## Investigation result

The current [OpenAI Help Center guidance](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites),
sections **View app usage and manage limits** and **For Go, Plus, and Pro: let apps
use credits after reaching plan limits**, establishes provider-side controls:

- Personal-plan credit use requires a separate opt-in. With it off, plan limits
  stop requests. A 100% app limit does not itself enable credit use.
- An app limit below 100% independently prevents that app from using credits.
- Credit-use permission and automatic credit purchasing are different controls.
- Business workspaces have different membership/credit rules; the personal-plan
  conclusion cannot be applied to them.

The official [OSS account/session guide](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions#tracking-usage)
links the same Usage controls and explicitly discusses private/open-source clients.
The [OSS overview](https://developers.openai.com/siwc/token-sharing-open-source)
binds settings/limits to the issued client registration and selected workspace.

**The previous statement that no documented enforcement path was established is
superseded.** For the owner's confirmed configuration, the documented controls
provide an included-only path while app credit use remains off. No limit change
is needed. The project need not invent a separate allowance-preflight endpoint
or reuse the old Codex `ordinaryUsageAllowed` field for this route.

## Application responsibility

Each future live request must use the explicitly selected personal registration
under those controls. Preserve the choice across protected token renewal; changing
account/workspace, registration or credit settings requires reviewing its controls
again. A setting observed for one account is not permission for another.
The current docs do not supply a supported API for reading/changing this setting;
do not scrape private endpoints, copy credentials, or claim automatic observation.
Remaining-allowance display may stay unknown; never label it unlimited. Provider
admission/error handling supplies the stop behavior under the configured controls.
An absent switch or absent app row must not be treated as evidence that credits
are disabled. Never enable credits, purchase allowance, reset limits or fall back.

The [official error contract](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery)
provides structured admission/stream failures. An exhausted app/plan allowance
stops the attempt; unavailable usage information also stops it. Preserve the
incomplete draft and known error code, without guessing reset times or treating
partial output as completion. No hidden resend or repeated login to bypass limits.

This resolves the documentary billing question for the stated configuration;
it does not certify the unfinished plugin. The [request/stream implementation](PHASE3_RESPONSES.md)
is fixture-tested with a default blocked policy and protected-session/model binding.
Native authentication controls passed their [zero-inference desktop check](PHASE3_NATIVE_AUTH.md).
Plugin 0.3.4 adds [durable direct lessons and the gated native adapter](PHASE3_DIRECT_LESSONS.md).
The local **Confirm credit use is off** action binds this owner-reported personal
condition to the currently selected registration in memory. It does not inspect
or change the remote setting, persist a synced authorization flag, or open the
independent live gate. Disconnect, auth/model/registration changes and reload
clear it. This supplies the implementation binding, not new evidence about a
different account. One-machine natural renewal and pending-consent unload have
since passed, as has [returning identity continuity](PHASE3_NATIVE_IDENTITY.md)
for one selected personal registration. Its review flag was already false;
the report does not attest a true-to-false transition or change remote settings.
Live inference cancellation, other pending HTTP/refresh unload and tutoring
evidence remain open. General live use remains disabled. Versions 0.3.10–0.3.12 permit only the explicit
[bounded live check](PHASE3_NATIVE_LIVE.md), using this selected personal
configuration and stopping on admission errors without fallback. The guidance was
rechecked November 13. The usage questions and accepted diagnostics are not repeated.

The first live run returned HTTP200 but failed tutor's response MIME check before
reading body data. One model request was sent; zero consumed bytes does not prove
zero remote generation or allowance use. Version0.3.11 changes streaming selection
only, retaining these included-only controls and the same bounded permit.

The second0.3.11 run received text before a capability refusal. Its one request
and 57,087 received bytes do not attest final remote generation/usage. Version
0.3.12 narrows native testing to one diagnostic request under the same personal
credit-off controls; no account setting or paid/provider fallback changes.
