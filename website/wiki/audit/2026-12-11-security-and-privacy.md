# Security, privacy and email audit, 2026-12-11

What can be seen of the protection of inspiredkindergartens.nz from outside, without logging in, observed on 2026-12-11. The pages, forms and outside scripts behind these findings are listed in the evidence page `audit/2026-12-11-evidence-security-and-privacy.md`. Raw data: `website/audit/2026-12-11/site.json` and `report.txt`.

## What this audit did not check

Observed 2026-12-11. Only ordinary requests were made: page requests, header reads, DNS lookups and a TLS handshake. Nothing was attacked, no form was submitted and nobody logged in. Not checked, because they cannot be seen from outside: the CMS version and its updates, how CMS logins are protected, where form submissions are kept, how the Google Maps key is restricted, what is inside the Tag Manager container beyond the scripts it loaded, and how certificates are renewed.

## HTTPS and the certificate

Observed 2026-12-11. Pass.

The site answered over HTTPS with TLS 1.3. A connection attempt limited to older TLS versions was refused with a handshake failure. The certificate is issued by Let's Encrypt, covers `inspiredkindergartens.nz` and `www.inspiredkindergartens.nz`, was issued on 6 November 2026 and expires on 4 February 2027, 56 days after the audit.

Not verified: whether the certificate renews automatically.

## Security headers

Severity: Medium. Observed 2026-12-11.

Where: the response headers of https://inspiredkindergartens.nz/.

- Present: `X-Frame-Options: sameorigin`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy`.
- Not present: `Content-Security-Policy`.
- `Strict-Transport-Security: max-age=2592000` (30 days), without `includeSubDomains`.
- `X-Powered-By: PHP/8.4.28` and `Server: nginx` are sent.

## Session cookie attributes

Severity: Medium. Observed 2026-12-11.

Every page sets a `PHPSESSID` cookie. The `Set-Cookie` header has no `Secure`, `HttpOnly` or `SameSite` attribute.

Not verified: whether the same cookie is used for CMS logins.

## Outside scripts: versions and integrity

Severity: High. Observed 2026-12-11.

- Every page loads jQuery 3.1.1 from `https://cdnjs.cloudflare.com/ajax/libs/jquery/3.1.1/jquery.min.js`. Published advisories for jQuery: CVE-2019-11358, fixed in 3.4.0; CVE-2020-11022 and CVE-2020-11023, fixed in 3.5.0.
- Every page loads Flickity from `https://unpkg.com/flickity@2/dist/flickity.pkgd.min.js`. The address names major version 2 and no exact version.
- Six outside scripts and stylesheets are loaded by tags with no `integrity` attribute; they are listed in the evidence page.

Not verified: whether the site's own scripts use jQuery in a way those advisories describe.

## Google Maps key in the page code

Severity: Low. Observed 2026-12-11.

A Google Maps key starting `AIzaSyBWzC` is in the code of the pages that load Google Maps, for example line 477 of https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/te-puna-kindergarten.

Not verified: how the key is restricted in the Google Cloud console. That cannot be seen from outside.

## Files and admin addresses

Observed 2026-12-11. Pass.

- `/.env`, `/.git/HEAD`, `/composer.json` and `/composer.lock` answered 403.
- `/dev/build` and `/dev/tasks` redirected to `/Security/login`.
- `/admin` redirected to `/admin/pages` and then to `/Security/login`.
- `/phpinfo.php` and `/_graphql` answered 404.

## Enquiry forms

Observed 2026-12-11. Pass.

The forms at https://inspiredkindergartens.nz/contact-us/get-in-touch, https://inspiredkindergartens.nz/contact-us/enrolment-enquiry and https://inspiredkindergartens.nz/contact-us/educatorenquiry-2 each have a hidden `SecurityID` field and load Google reCAPTCHA. The form pages are sent with `Cache-Control: no-cache, no-store`. The Enrolment Enquiry form has fields for the parent's name, email and phone, and the child's name, date of birth and gender.

Not verified: where submissions go and how long they are kept. No form was submitted.

## Email records for inspiredkindergartens.nz

Severity: Medium. Observed 2026-12-11 by DNS lookup.

- SPF: `v=spf1 include:spf.protection.outlook.com -all`.
- DMARC: `v=DMARC1; p=none;`. There is no `rua=` reporting address.
- DKIM: lookups of `selector1._domainkey.inspiredkindergartens.nz` and `selector2._domainkey.inspiredkindergartens.nz` returned no record.

Not verified: whether mail from this domain is DKIM-signed under another selector name. Only those two names were looked up.

## Email records for ikindergartens.nz

Severity: High. Observed 2026-12-11 by DNS lookup.

The email addresses published on the website are `@ikindergartens.nz`, for example `office@ikindergartens.nz`.

- SPF: `v=spf1 include:spf.protection.outlook.com include:_spf.nui.global -all`.
- DMARC: a lookup of `_dmarc.ikindergartens.nz` returned no record.
- DKIM: lookups of `selector1._domainkey.ikindergartens.nz` and `selector2._domainkey.ikindergartens.nz` returned no record.

Suggested change: publish a DMARC record for `ikindergartens.nz`.

Not verified: whether mail from this domain is DKIM-signed under another selector name, and whether anyone has sent fake mail using the domain.

## Other DNS and server observations

Severity: Low. Observed 2026-12-11.

- The domain has no CAA record.
- `/.well-known/security.txt` answered 404.
- `/favicon.ico` answered 404 with the 17 KB "Page not found" page. The pages name their icons in their code.
- The two Facebook links with `target="_blank"` have no `rel="noopener"`.
- No page loads a file over plain `http://`.

## Tracking scripts

Severity: Low. Observed 2026-12-11.

Every page's code starts Google Tag Manager (container GTM-WCGG4VQ) and the Facebook Pixel (1041134629392205). In the test browser, pages also requested Google Analytics 4 (G-0B5MBCVXYK), Google Ads (doubleclick.net) and a LinkedIn Insight tag (snap.licdn.com). The pages loaded in the test browser showed no cookie or tracking notice. The privacy policy at https://inspiredkindergartens.nz/about-us/privacy-policy mentions cookies, Google and the Facebook Pixel; the words "LinkedIn" and "Google Ads" were not found in it.

## Private email addresses

Observed 2026-12-11. Three `@gmail.com` addresses are published on https://inspiredkindergartens.nz/information/our-new-beginnings-fundraiser-for-gwen-rogers-kindergarten-is-underway. See the links and content audit.
