# Website health checks: what each one records and when to flag it

The checks an audit of inspiredkindergartens.nz makes and the rule this wiki uses for giving a finding a severity label. Use these rules when writing up a new audit or answering "is this a problem?".

## Facts only

Set by the user on 2026-12-11: stick with facts, and never assume or infer anything that cannot be verified.

- Write only what was observed: the full page address, the exact code or words, the figure measured, and the date.
- Do not write where something is changed (CMS or template files), who can change it, how long it takes, what caused it, or what effect it has on Google, on a screen reader or on visitors, unless that was checked. The audit sees the public site only.
- When something useful was not checked, say so in a line starting "Not verified:".
- Before describing a picture, open it. Before saying words are missing from a page, search the page's text.
- A severity label is a label from the rules below. It is not a measured effect.

## How to flag a finding

Flag a finding when it meets a rule below. Give it the severity from this page, name the pages affected by their full address, and say the date it was observed. Do not describe something as current unless the newest audit shows it. If two audits differ, report the change ("no longer observed on <date>" or "first observed on <date>").

## Where the pass marks come from

The pass marks below are of two kinds. Marks from a named published standard are labelled with it: Google's Core Web Vitals, Lighthouse, and WCAG 2.2. They were written from the assistant's knowledge of those standards and were not looked up again on 2026-12-11. All other marks are this wiki's own house rules, chosen so that findings are labelled the same way each time. A house rule is not an industry standard.

## Availability checks

House rules.

- Page status: a page answering 404 or 500 is Critical if it is in the menu or is a kindergarten page, otherwise High.
- Server response time (time to first byte): Medium over 800 ms on average, High over 1,800 ms.
- Certificate expiry: High with fewer than 21 days left, Critical with fewer than 7.
- `http://` and `www.` addresses that do not redirect to `https://inspiredkindergartens.nz/`: High.

## Link checks

House rules.

- Failing link to a page or file on the site: High. Critical if it is an Enrol now or Enrolment Enquiry link.
- Failing link to another website: Medium. High when the link is the page's main button, such as a registration form.
- Link inside the site that redirects: Low.
- Page that no other page links to: Medium for a kindergarten page, Low otherwise.

## Search engine checks

House rules.

- robots.txt disallows pictures, styles or scripts, or its Sitemap line is not the site's sitemap: High.
- Sitemap lists an address that redirects: Low.
- Empty or missing meta description: High on the home page, Browse by location, Enrolment Enquiry or a kindergarten page; Medium elsewhere.
- Two pages with the same title: Medium.
- No `<h1>`, or more than one: Medium.
- No canonical link, Open Graph tags or structured data: Medium.
- Under 120 words of text in the main area: Low, or Medium if the page is in the menu.
- `noindex` tag on a published page: Critical.

## Speed checks

Measured in a test browser with the phone setting.

- Largest Contentful Paint (Google Core Web Vitals): good 2.5 seconds or less, poor over 4 seconds. House rule: poor on the home page or a kindergarten page is High.
- Cumulative Layout Shift (Google Core Web Vitals): good 0.1 or less, poor over 0.25. House rule: poor is High.
- Total Blocking Time (Lighthouse): good 200 ms or less, poor over 600 ms. House rule: poor is Medium, High over 1,000 ms.
- House rule, page weight: over 3 MB is Medium, over 5 MB is High.
- House rule, picture size: over 500 KB is Medium, over 1 MB is High.
- House rule: the site's own pictures, styles and scripts sent with no `Cache-Control` header is Medium.

## Accessibility checks

- Picture with no `alt` attribute (WCAG 1.1.1). House rule: High where the picture shows words, otherwise Medium. An empty `alt=""` is recorded as Low until the picture has been opened.
- Button or link with no text and no label (WCAG 4.1.2). House rule: High when it is on every page.
- Heading level skipped. House rule: Medium.
- Form field with no label. House rule: High on the Enrolment Enquiry form.
- Tap target under 24 by 24 pixels (WCAG 2.5.8). House rule: Low.
- Colour contrast (WCAG 1.4.3: 4.5 to 1, or 3 to 1 for large text). Not measured by the audit.

## Security and email checks

House rules.

- Server accepts TLS older than 1.2: High.
- One of `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy` not sent: Medium.
- Session cookie without `Secure`, `HttpOnly` or `SameSite`: Medium.
- `/.env`, `/.git/HEAD` or `/composer.json` readable: Critical.
- A script library version with a published advisory: High.
- No DMARC record: High. DMARC with `p=none`: Medium.
- A private email address, or a child's full name with a photo, published: Medium; the organisation decides whether it is intended.

## Content checks

House rules.

- Figures that differ between pages (hours, ages, counts): Medium.
- A page about a past date still published: Low.
- Spelling error in something on every page: Medium.
- A page titled as a placeholder: Medium.
