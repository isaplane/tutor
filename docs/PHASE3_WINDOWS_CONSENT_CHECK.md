# Accepted Windows consent and model-catalog check

Updated November 12, 2026 (America/New_York). **V2 passed; no rerun is requested.**
The [owner-returned report](phase3-windows-consent-catalog-passed.json) closes the
requested standalone authentication/metadata diagnostic. It does not enable
live tutoring or certify the whole Phase 3 lifecycle.

## Accepted result

Observed `2026-11-12T20:50:36.172Z`, Windows Node **26.13.1**, tool **0.3.2**,
report schema **2**. The exact 1,437 uploaded bytes are archived unchanged.
SHA-256: `784c4107b2448abb1b0bee350a573b790da718ea5d02ab544f4b27cc170fd3a9`.

| Check | Reported result |
| --- | --- |
| Consent / ID-token / returned-grant validation | Passed |
| Protected session read-back | Passed |
| Authenticated model catalog | Passed; 8 visible models |
| Catalog HTTP | 200; 655,729 decoded bytes within 2,097,152-byte cap; no Content-Length |
| Disconnect preserves session | Passed |
| Local sign-out / remote revocation | Passed / confirmed |
| Owned cleanup | Passed; no primary or cleanup failure |
| Preservation | Exact marker; 1 Learning file unchanged; 0 added/changed/missing |
| Inference / live readiness | 0 requests / blocked |

The check signed out its selected registration afterward. Its tokens were cleared;
protected host/account/client mapping remains for future explicit sign-in. Other
registrations are outside the selected operation. The report exposes no identity,
model names, credential values or private paths; identity continuity between
reports and second-machine behavior are not attested.

## Earlier catalog failure

The [first report](phase3-windows-consent-catalog-blocked.json) remains unchanged
with `passed: false` and `oauth_http_response_bounds`. It passed consent,
protected read-back and sign-out/revocation, but catalog access failed and
Disconnect preservation was not reached. Its zero model count was not evidence
of no available models. It recorded no response size/status or specific guard.

V2 separates the provisional **2 MiB catalog limit** from **256 KiB auth/discovery/
JWKS limits**, records safe stage/status/byte-count diagnostics and checks
Disconnect before catalog access. The observed retry body exceeds the old cap
and fits the new one. This measures the retry response; it cannot retroactively
identify the first run's exact size or failing guard. The successful retry closes
the outstanding catalog diagnostic without removing the original evidence.

## Remaining boundaries

No additional standalone consent command is requested. The separate
[new native authentication check](PHASE3_NATIVE_AUTH.md) now covers Obsidian's
controls with zero inference. Preserve Node 26.13.1/npm 12.2.2,
OneDrive-shared source/plugin files and separate local marked disposable vaults
and authentication on each machine. Do not repeat this check, accepted utility/
DPAPI/store checks, Phase 1/2 acceptance, waived performance or the GPT smoke test.

The helper did not wait for expiry, force refresh or send inference. Real renewal,
multiple Windows processes, account/workspace switching, cancellation during
actual login, restart/power-loss and Obsidian controls remain unverified. The one
Learning-file comparison does not attest other vault paths or desktop actions.

Catalog access and eight visible models do not establish billing controls. The
later [included-use investigation](PHASE3_INCLUDED_USAGE.md) records the documented
path and owner-confirmed configuration separately. Live tutoring remains blocked
by unfinished durable lesson/inference integration and outstanding evidence.
The separate native authentication check now passed and is accepted without a
rerun. Its scope covers cancellation/selection/restore/Connect/sign-out in Obsidian,
not actual renewal or inference.
