# HTTPS and post-quantum readiness

Checked 7 December 2026 (Australia/Melbourne).

## HTTPS termination

Cloudflare terminates visitor HTTPS for `www.annaworthingtonarttherapy.com` and `annaworthingtonarttherapy.com`. The origin application is the `hello-art-therapy` Cloudflare Worker, using Workers Static Assets and the contact endpoint; there is no customer-managed nginx, Apache or HAProxy TLS listener to patch. Changes belong to Anna's Cloudflare account, not Tundra.

## Changes completed

- Changed Cloudflare SSL/TLS → Edge Certificates → Minimum TLS Version from **TLS 1.0 (default)** to **TLS 1.2**. This applies to the zone's proxied hostnames.
- Kept TLS 1.3 and Always Use HTTPS enabled.
- Independently tested both www and apex: TLS 1.0 and 1.1 receive the server's `protocol_version` alert (70); TLS 1.2 and 1.3 complete with trusted certificates.
- Confirmed the production homepage still returns HTTP 200 from Cloudflare.
- Re-ran the requested public scanner after its five-minute cache expired: **70 → 80 / 100**. At `2026-12-06T21:03:18Z` it reported TLS 1.0/1.1 refused and browser-style TLS 1.3 using `X25519MLKEM768`.

## Certificate findings: awaiting approval

The live certificate is still a Google Trust Services certificate with a P-256 server key and P-256 `WE1` intermediate; its root, GTS Root R4, uses P-384. This has not yet been replaced.

The dashboard already contains an **Active Universal SSL certificate issued by Let's Encrypt**, valid until 8 January 2027 and covering the apex plus `*.annaworthingtonarttherapy.com` (including www). Let's Encrypt's ECDSA CA roots and intermediates use P-384. The dashboard labels its certificate `ECDSA SHA384`; that label alone does not establish the server public-key curve. Inspect the public key after this certificate is served.

Two generated Google Trust Services Advanced packs currently take precedence:

1. `*.annaworthingtonarttherapy.com, annaworthingtonarttherapy.com`
2. `*.www.annaworthingtonarttherapy.com, annaworthingtonarttherapy.com, www.annaworthingtonarttherapy.com`

Proposed no-cost switch: keep the active Let's Encrypt Universal certificate and backup enabled; after the user's explicit deletion confirmation, remove only the two older Advanced packs, then verify both hostnames' chain, leaf key, HTTPS response and hybrid key exchange. Cloudflare removes deleted packs immediately, which is why confirmation was requested. Do not delete a fallback certificate or disable Universal SSL.

The replacement's server key remains unverified until it is served. Cloudflare's free managed-certificate controls do not expose a P-384/RSA-3072 selector. Do not claim that the server-key finding is resolved without measuring it. Universal SSL's issuing CA is chosen by Cloudflare and can change at renewal; the served chain should be rechecked after renewal. No paid add-on or plan change has been purchased.

## Scope of readiness

Hybrid post-quantum key exchange is already negotiated by compatible clients. Classical P-384/RSA certificates are not post-quantum authentication; Cloudflare's visitor-facing post-quantum signature rollout is provider-managed. A scanner score is not a claim of complete end-to-end post-quantum authentication.

## Verification and evidence

```sh
curl "https://isitquantumready.com/api/scan?domain=www.annaworthingtonarttherapy.com"
```

The scanner caches results for five minutes; compare `scannedAt` before interpreting a retest. Independent protocol probes and screenshots are saved locally in `output/security/`; they contain public certificate metadata, not private keys or tokens.

## Sources

- [Cloudflare minimum TLS configuration](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/minimum-tls/)
- [Cloudflare Workers Custom Domain certificates](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Cloudflare certificate priority](https://developers.cloudflare.com/ssl/reference/certificate-and-hostname-priority/)
- [Cloudflare Universal SSL limitations](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations/)
- [Chrome's 3 December 2026 announcement](https://blog.google/security/keeping-https-connections-safe-in-chrome/)
- [Let's Encrypt algorithm recommendations](https://letsencrypt.org/2026/12/03/crypto-algorithms.html)
- [Cloudflare PQC status](https://developers.cloudflare.com/ssl/post-quantum-cryptography/)
