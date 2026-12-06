# HTTPS and post-quantum readiness

Checked 7 December 2026 (Australia/Melbourne).

## HTTPS termination

Cloudflare terminates visitor HTTPS for `www.annaworthingtonarttherapy.com` and `annaworthingtonarttherapy.com`. The origin application is the `hello-art-therapy` Cloudflare Worker, using Workers Static Assets and the contact endpoint; there is no customer-managed nginx, Apache or HAProxy TLS listener to patch. Changes belong to Anna's Cloudflare account, not Tundra.

## Changes completed

- Changed Cloudflare SSL/TLS → Edge Certificates → Minimum TLS Version from **TLS 1.0 (default)** to **TLS 1.2**. This applies to the zone's proxied hostnames.
- Kept TLS 1.3 and Always Use HTTPS enabled.
- Independently tested both www and apex: TLS 1.0 and 1.1 receive the server's `protocol_version` alert (70); TLS 1.2 and 1.3 complete with trusted certificates.
- Confirmed the production www homepage returns HTTP 200 from Cloudflare; the apex returns its expected HTTP 301 to HTTPS www.
- After the user's explicit approval, deleted the two generated Google Trust Services Advanced certificate packs that took precedence over Universal SSL. Kept the active Let's Encrypt Universal certificate and backup enabled.
- Re-ran the exact requested public scanner: **70 → 80 → 100 / 100**. The final API scan at `2026-12-06T21:10:19Z` (7 December in Melbourne) reported TLS 1.0/1.1 refused, browser-style TLS 1.3 using `X25519MLKEM768`, and no P-256 CA keys.

## Certificate chain: fixed

Cloudflare now serves the existing Let's Encrypt certificate on both www and apex. The P-256 `WE1` CA is no longer in either observed chain. The scanner observes:

| Role | Certificate | Public key |
| --- | --- | --- |
| Server | annaworthingtonarttherapy.com | ECDSA P-256 |
| Intermediate | Let's Encrypt YE1 | ECDSA P-384 |
| Intermediate | Root YE | ECDSA P-384 |
| Root | ISRG Root X2 | ECDSA P-384 |

Independent Node/OpenSSL validation also builds a trusted cross-sign path to RSA-4096 ISRG Root X1. Neither observed path has a P-256 CA key. Both TLS 1.2 and TLS 1.3 handshakes validate successfully on both addresses.

The Universal certificate covers the apex plus `*.annaworthingtonarttherapy.com` (including www) and expires on **8 January 2027**, with renewal managed by Cloudflare. The removed Advanced packs covered:

1. `*.annaworthingtonarttherapy.com, annaworthingtonarttherapy.com`
2. `*.www.annaworthingtonarttherapy.com, annaworthingtonarttherapy.com, www.annaworthingtonarttherapy.com`

Cloudflare confirmed each deletion. After a dashboard refresh, only the Active Universal certificate and Backup Issued certificate remained; both Advanced packs were gone. The Worker Custom Domains and DNS records were not changed. Do not delete a fallback certificate or disable Universal SSL.

## Server key: provider limitation remains

The replacement's **server public key remains ECDSA P-256**; its certificate signature changed from ECDSA-SHA256 to ECDSA-SHA384. The SHA384 signature does not make the server key P-384. The scanner still reports this as an unscored advisory, and it is not fixed by the CA-chain switch.

Cloudflare's current free managed-certificate controls do not expose a P-384/RSA-3072 selector. Moving this key requires a supported Cloudflare key-selection option or a custom certificate on a plan that supports uploads. Do not claim a paid upgrade alone guarantees the requested key size; confirm the available options first. No paid add-on or plan change was purchased.

At the next renewal, recheck both the server key and chain. Universal SSL's issuing CA is chosen by Cloudflare and can change without notice, so today's clean chain is not a permanent CA pin. The March 2027 Chrome policy concerns P-256 **CA** keys; migrating the server key remains recommended separately.

### Follow-up server-key check

A further exact API scan at `2026-12-06T22:10:19Z` still returns **100/100**, `X25519MLKEM768`, no P-256 CA keys, and the same P-256 server-key advisory. Saved as `output/security/quantum-scan-server-key-recheck-2026-12-07.json`.

Anna's live dashboard still shows the Free plan, the active Universal certificate and backup, with custom uploads disabled. Cloudflare's published availability table confirms that custom certificate uploads require Business or Enterprise; Pro does not include them. Cloudflare's advanced-certificate order options do not establish a supported P-384/RSA-3072 key-size choice, so do not buy ACM merely to attempt to remove this advisory.

The reviewed Cloudflare route is to upgrade to Business and install an independently issued Let's Encrypt P-384 certificate covering www and apex, keeping Universal SSL as fallback. Custom certificate issuance, renewal and upload must be automated and monitored separately; Cloudflare does not renew uploaded certificates for the customer. Verify the actual key, chain, TLS 1.3 hybrid exchange and both hostnames after deployment.

The dashboard quoted Business at **US$250/month**, or **US$200/month billed annually (US$2,400 upfront)**, before any applicable tax. Pricing screenshot: `output/security/cloudflare-custom-certificate-plan-cost-2026-12-07.png`. This adds a recurring charge and requires explicit user approval; no upgrade, purchase, certificate issuance or TLS change was made during this follow-up. Recommendation: retain the current free setup unless the user decides the server-key requirement justifies that cost. The paid-route decision was requested from the user.

## Scope of readiness

Hybrid post-quantum key exchange is already negotiated by compatible clients. Classical P-384/RSA certificates are not post-quantum authentication; Cloudflare's visitor-facing post-quantum signature rollout is provider-managed. A scanner score is not a claim of complete end-to-end post-quantum authentication.

The browser report also identifies `static.cloudflareinsights.com`, a Cloudflare-operated analytics script host, as negotiating hybrid key exchange while still serving a WE1 chain. Its certificate is controlled by Cloudflare, not this zone; analytics was left enabled. The report's auxiliary certificate-discovery section initially retained older WE1 results for the site's own names, whereas the fresh primary scan and independent tests of both names showed Let's Encrypt.

## Verification and evidence

```sh
curl "https://isitquantumready.com/api/scan?domain=www.annaworthingtonarttherapy.com"
```

The scanner caches results for five minutes; compare `scannedAt` before interpreting a retest. Evidence saved locally in `output/security/` contains public certificate metadata, not private keys or tokens:

- `quantum-scan-before-2026-12-07.json`: original 70/100 report.
- `quantum-scan-after-tls-2026-12-07.json`: 80/100 after minimum TLS change.
- `quantum-scan-after-certificate-switch-2026-12-07.json`: final 100/100 API report.
- `tls-probes-after-certificate-switch-2026-12-07.json`: both addresses, all four protocol versions, and validated chain key details.
- `quantum-readiness-100-2026-12-07.png`: final browser report, including the remaining server-key advisory.
- `cloudflare-minimum-tls-1-2-2026-12-07.png` and `cloudflare-existing-letsencrypt-2026-12-07.png`: Cloudflare settings and replacement certificate proof.
- `cloudflare-certificate-switch-complete-2026-12-07.png`: final inventory with Universal SSL and backup retained, both Advanced packs removed.

## Sources

- [Cloudflare minimum TLS configuration](https://developers.cloudflare.com/ssl/edge-certificates/additional-options/minimum-tls/)
- [Cloudflare Workers Custom Domain certificates](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
- [Cloudflare certificate priority](https://developers.cloudflare.com/ssl/reference/certificate-and-hostname-priority/)
- [Cloudflare Universal SSL limitations](https://developers.cloudflare.com/ssl/edge-certificates/universal-ssl/limitations/)
- [Cloudflare custom certificate availability and renewal responsibilities](https://developers.cloudflare.com/ssl/edge-certificates/custom-certificates/)
- [Cloudflare custom certificate upload requirements](https://developers.cloudflare.com/ssl/edge-certificates/custom-certificates/uploading/)
- [Chrome's 3 December 2026 announcement](https://blog.google/security/keeping-https-connections-safe-in-chrome/)
- [Let's Encrypt algorithm recommendations](https://letsencrypt.org/2026/12/03/crypto-algorithms.html)
- [Cloudflare PQC status](https://developers.cloudflare.com/ssl/post-quantum-cryptography/)
