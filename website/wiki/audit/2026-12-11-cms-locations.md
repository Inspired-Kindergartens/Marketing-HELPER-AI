# Where the audit findings are in the CMS, 2026-12-11

What was seen inside the website's CMS on 2026-12-11, and where each audit finding was or was not found in it. The CMS was read only: the login form was the only form submitted, every other request was a GET, and nothing was changed. Raw data: `website/cms/2026-12-11/` (the page tree in `tree.json` and each page's edit screen in `forms/<page id>.html`).

## How the CMS was read

Observed 2026-12-11. The script `scripts/website-cms.mts` logged in at https://inspiredkindergartens.nz/Security/login with the login stored in `.env` (`WEBSITE_USER_NAME`, `WEBSITE_PASSWORD`), read the page tree, and saved the edit screen of every page in the tree. A page's edit screen is at `https://inspiredkindergartens.nz/admin/pages/edit/show/<page id>`.

Not read: the Files, Reports, Security, Archive and Redirects sections; the content blocks of "Elemental Page" pages, which are not part of the page's edit screen; the site's template files and server files, which are not in the CMS.

## What the CMS is

Observed 2026-12-11.

- The admin's title is "Silverstripe" and its help links point to `silverstripe.org/en/6/`.
- The left menu has links to `admin/pages`, `admin/assets`, `admin/reports`, `admin/security`, `admin/archive`, `admin/contact`, `admin/patterns`, `admin/redirects` and `admin/settings`.
- The page tree holds 203 pages. The public sitemap lists 81 distinct pages.
- Page record types seen include Home Page, Category Page, Subpage, Service Finder, Service Region, Service Sales Page, Elemental Page, Redirector Page, Team Page, Values Subpage, Downloads Page, Alert Page and Error Page.

## Settings section

Observed 2026-12-11. Where: https://inspiredkindergartens.nz/admin/settings. Its fields are: Site title, Google Analytics Code, Google Analytics Domain, Display Phone Number, Phone Number, Contact Email, the three access choices (who can view, edit, create top-level pages), Footer content and Facebook link. Site title holds "Inspired Kindergartens".

## The logo's "Inpsired" text was not found in the CMS

Observed 2026-12-11. The word "Inpsired" does not appear in the Settings screen or in any of the 203 page edit screens. The public page still has `alt="Inpsired Kindergartens"` on the logo.

Not verified: where the text is. The sections and files listed under "Not read" were not searched.

## Findings found in a page's Content field

Observed 2026-12-11. Each of these is in the field labelled "Content" on the page's edit screen.

- The empty link to `http://employment-and-careers/work-with-us/`: page "Vacancies", id 39, https://inspiredkindergartens.nz/admin/pages/edit/show/39.
- The "How much will it cost" link to `/information/how-much-will-it-cost/`: page "Kindergarten", id 33, https://inspiredkindergartens.nz/admin/pages/edit/show/33.
- The "Start the survey" link to the Formstack form `k_ramuramu_kindergarten_community_survey`: page "Kāramuramu Kindergarten Community Survey", id 460, https://inspiredkindergartens.nz/admin/pages/edit/show/460.
- The three `@gmail.com` addresses: page "Our 'New Beginnings' fundraiser for Gwen Rogers Kindergarten is underway!", id 485, https://inspiredkindergartens.nz/admin/pages/edit/show/485.

## Findings not found in any page edit screen

Observed 2026-12-11.

- The "Download:" link to `teachingcouncil.nz/.../Leadership_Capability_Framework.pdf`. Its page is "How to apply > Senior Teacher", id 285, record type Elemental Page, https://inspiredkindergartens.nz/admin/pages/edit/show/285. Neither "teachingcouncil" nor "Leadership" appears in that edit screen.
- The "Secure Your Tickets Here" link to the Formstack form `national_senior_teachers_conference_2026`. Its page is "National Senior Teachers Hui 2026", id 462, record type Elemental Page, https://inspiredkindergartens.nz/admin/pages/edit/show/462.
- The robots.txt text `iam.groot`.

Not verified: where these are. The content blocks of the two Elemental Pages were not read.

## Kindergarten pages: banners

Observed 2026-12-11. A kindergarten page has the record type "Service Sales Page". Its edit screen has a field labelled "Hero Slider Images" that holds files, and a field labelled "Gallery Images".

Example: "Te Puna Kindergarten", id 20, https://inspiredkindergartens.nz/admin/pages/edit/show/20. Its Hero Slider Images field holds three files from the Files folder "banners": file 1464 with the title "banner   te puna", file 1493 "bannerZ   100 percent trained" and file 1494 "bannerZ   30 free hours". "Maungatapu Kindergarten", id 44, holds file 1519 "banner   maungatapu" and the same files 1493 and 1494.

Each of these files has a title in the CMS, and the public page's `<img>` tags for them have no `alt` attribute.

Not verified: whether a file in the Files section has a separate alt text field. The Files section was not read.

## Meta Description: text is in the CMS but not on the public page

Observed 2026-12-11. 164 of the 203 page edit screens have a field labelled "Meta Description". 35 of them have text in it. Examples: Home (id 1) starts "Inspired Kindergarten", Te Puna Kindergarten (id 20) starts "Te Puna Kindergarten", Maungatapu Kindergarten (id 44) starts "Maungatapu Kindergarten", Kindergarten (id 33) starts "Kindy".

The public Te Puna page, fetched again on 2026-12-11 after reading the CMS, still has `<meta name="description" content="">` on line 9.

Not verified: why the text in the field is not in the public page.

## Other pages named in the audit

Observed 2026-12-11.

- "Placeholder", id 352, record type Subpage: https://inspiredkindergartens.nz/admin/pages/edit/show/352.
- "Training", id 411, record type Subpage (tree label "Training Modules"): https://inspiredkindergartens.nz/admin/pages/edit/show/411.
- Home, id 1, record type Home Page: https://inspiredkindergartens.nz/admin/pages/edit/show/1. The words "Free hours" appear in its edit screen. Which field holds them was not identified.
- "Browse by location", id 19, record type Service Finder: https://inspiredkindergartens.nz/admin/pages/edit/show/19.
- Home sub-pages Education (id 111), Environment (id 112) and Affordability (id 114) have "Home Based Education" in their Content field. Their "click here" links are stored as links to page ids (33, 19, 28, 18 and 14), not as typed addresses.
