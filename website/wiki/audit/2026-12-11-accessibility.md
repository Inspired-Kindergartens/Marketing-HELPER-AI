# Accessibility audit, 2026-12-11

What the public code of inspiredkindergartens.nz contains that bears on the Web Content Accessibility Guidelines (WCAG 2.2), observed on 2026-12-11. The exact page and picture behind every finding is listed in the evidence page `audit/2026-12-11-evidence-accessibility.md`. Raw data: `website/audit/2026-12-11/report.txt`.

## What was and was not checked

Observed 2026-12-11. Checked by reading the code of all 81 pages: picture `alt` attributes, text inside buttons and links, heading levels, form labels, page language. Checked by loading five pages in headless Chrome at phone size: page width, tap target sizes, font sizes.

Not checked: the site was not used with a screen reader or with a keyboard only, and colour contrast was not measured. This audit therefore states what is in the code. It does not state what a screen reader says on any page. It did not look inside the CMS or the template files, so it does not say where any item is changed.

## Kindergarten banner pictures have no alt attribute

Severity: High. Observed 2026-12-11.

Where: the banner slider at the top of each of the 26 kindergarten pages. Example page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/te-puna-kindergarten. Its code is:

`<div class="hero-slider-image"><img src="/assets/banners/banner-te-puna.png"></div>`
`<div class="hero-slider-image"><img src="/assets/banners/bannerZ-100-percent-trained-v2.png"></div>`
`<div class="hero-slider-image"><img src="/assets/banners/bannerZ-30-free-hours-v2.png"></div>`

None of the three `<img>` tags has an `alt` attribute. The three pictures were opened and looked at on 2026-12-11:

- `/assets/banners/banner-te-puna.png` shows the words "Te Puna Kindergarten" beside a photo of seven adults.
- `/assets/banners/bannerZ-100-percent-trained-v2.png` shows the words "100% qualified teachers" beside a photo of two adults and four children.
- `/assets/banners/bannerZ-30-free-hours-v2.png` shows the words "30 free hours* *conditions apply" beside a photo of a child on a swing.
- `/assets/banners/bannerZ-28-free-hours.png`, used on the Katikati page, is the same picture with "28 free hours* *conditions apply".

The other kindergartens' name banners were not opened.

The same words are also on the site as text. The Te Puna page has `<h2>Welcome to Te Puna Kindergarten</h2>`. "100% qualified" is in the text of the home page and several kindergarten pages. "We offer up to 30 free hours* per week" is in the text of 9 kindergarten pages (Arataki, Avenues, Brookfield, Gwen Rogers, Kāramuramu, Maarawaewae, Matua, Maungaarangi, Thames Coast), the Whakamārama page says "offering 30 free hours*", and the Katikati page says "up to 28 free hours* per week". The other 11 kindergarten pages that show the "30 free hours" banner, Te Puna among them, do not mention free hours in their text.

21 kindergarten pages have these three banners (name, `bannerZ-100-percent-trained-v2.png`, `bannerZ-30-free-hours-v2.png`). OPEYS and Maunganui All Day have two banners. Welcome Bay and Waihi have only the name banner. Katikati's third banner is `bannerZ-28-free-hours.png`. Seven kindergarten pages also have other pictures with no `alt` (Te Puna, Whakamārama, Avenues, Pāpāmoa, Paengaroa, Waihi, Whangamatā).

Three other pages have pictures with no `alt`: the home page https://inspiredkindergartens.nz/ (`/assets/Uploads/INS7970-Homepage-Map-Graphic-Update-2026-Feb-v2.png`), https://inspiredkindergartens.nz/about-us/philosophy-and-values (four pictures) and https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes (four pictures). 29 pages in all; every page and picture is in the evidence page.

Standard: WCAG success criterion 1.1.1 (Non-text Content) asks for a text alternative for a picture that carries information.

Suggested change: give each banner `<img>` an `alt` with the words the picture shows.

Not verified: where a banner's `alt` text would be entered or output.

## Pictures with an empty alt attribute

Severity: Low. Observed 2026-12-11.

10 pages have pictures with `alt=""`. They are listed page by page in the evidence page: the home page (4 icons), `/information/gosh-faq` (1), the OPEYS and Maunganui All Day pages (4 each), two how-to-apply guides (1 and 2), `/find-a-service/find-a-center/tauranga-west/katikati-kindergarten/katikaiway` (1), `/about-us/keynotes` (5), `/about-us/directions-baypark` (1) and `/about-us/national-senior-teachers-hui-2026` (3).

Not verified: these pictures were not opened, so whether each one is decoration or carries information is not known.

## Menu buttons and the Facebook link contain no text

Severity: High. Observed 2026-12-11.

Where: the header of every page, for example https://inspiredkindergartens.nz/.

- Five buttons, one beside each top-menu item (Find a Service, Information, Careers, About Us, Contact Us), are written `<button class="primary-nav-link-toggle"></button>`: no text and no `aria-label`.
- The Facebook link in the header is written `<a class="primary-navigation-facebook" href=" https://facebook.com/Inspiredkindergartens/?__tn__=CH-R" target="_blank"><svg ...></svg></a>`: an SVG drawing with no text and no `aria-label`.
- On https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten and https://inspiredkindergartens.nz/find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten, four links to the sub-pages contain only a picture with `alt=""`. The four room links on https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes are the same.

Standard: WCAG success criterion 4.1.2 (Name, Role, Value) asks that every button and link has a name.

Suggested change: add an `aria-label` to each of these buttons and links.

## The logo's alt and title text are misspelt

Severity: Medium. Observed 2026-12-11.

Where: the logo in the header of every page, for example line 95 of https://inspiredkindergartens.nz/. The code is `<img class="header-logo-image" src="/images/inspired-kindergartens-logo.svg" alt="Inpsired Kindergartens" title="Return to Inpsired Kindergartens home page">`. "Inpsired" appears twice. The same page's `<title>` reads "Home - Inspired Kindergartens", spelt correctly.

Not verified: whether this text comes from a CMS setting or from the template files. The CMS has not been looked at.

## Heading levels are skipped

Severity: Medium. Observed 2026-12-11.

48 of 81 pages skip a heading level. Examples: https://inspiredkindergartens.nz/information/kindergarten goes from h1 to h6 ("Hours"); https://inspiredkindergartens.nz/about-us/privacy-policy from h1 to h5 ("INTRODUCTION"); every kindergarten page from h2 to h4 at "Not the service for you?". All 48 are listed in the evidence page. 45 pages have no h1 and 9 have more than one (see the search engines audit).

## Enrolment Enquiry form

Severity: Medium. Observed 2026-12-11.

Where: https://inspiredkindergartens.nz/contact-us/enrolment-enquiry. Observed in its code:

- Each text field has a `<label>` tied to it.
- The two "Gender" radio buttons are not inside a `<fieldset>` with a `<legend>`, and the group's label is not tied to them.
- The Email field is `<input type="text" name="Email">`, not `type="email"`.
- The Phone field is `<input type="text" name="Phone">`, not `type="tel"`.
- No field has an `autocomplete` attribute.
- The two date fields (`DateOfBirth`, `PreferredStartDate`) are `type="date"` with `lang="en-US"`.
- Only Email and Relationship to child have `required`.

The forms at https://inspiredkindergartens.nz/contact-us/get-in-touch and https://inspiredkindergartens.nz/contact-us/educatorenquiry-2 have a label on each of their five fields.

Not verified: how the form behaves on a phone or with a screen reader. No form was filled in or submitted.

## Home page banner video has no controls

Severity: Low. Observed 2026-12-11.

Where: line 307 of https://inspiredkindergartens.nz/. The code is `<video class="banner-video" playsinline autoplay muted>`. It has no `controls` attribute.

Standard: WCAG success criterion 2.2.2 (Pause, Stop, Hide) applies to moving content that starts automatically and lasts more than five seconds.

Not verified: the length of the video, and whether the page offers another way to pause it.

## Small tap targets on phones

Severity: Low. Observed 2026-12-11.

Measured in headless Chrome at phone size (412 pixels wide) on five pages. https://inspiredkindergartens.nz/information/faq-kindergarten has 11 links or buttons smaller than 24 by 24 pixels. The other four pages have 1 to 3 each. The smallest text measured is 10 pixels on Browse by location and 13 pixels on the home page.

Standard: WCAG success criterion 2.5.8 (Target Size, Minimum) sets 24 by 24 pixels.

## Links that open a new tab

Severity: Low. Observed 2026-12-11.

The two Facebook links on every page have `target="_blank"` and nothing in the link says it opens a new tab.

## What passed

Observed 2026-12-11. Every page has `lang="en-nz"`. Every page has a mobile viewport tag. None of the five pages loaded at phone size was wider than the screen. Text fields on all three forms have labels. The mobile menu button has the label "Menu". One page (`/karamuramu/survey`) has a duplicated element id; no other page does.
