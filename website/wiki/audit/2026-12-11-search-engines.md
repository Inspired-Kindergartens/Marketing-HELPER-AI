# Search engine health (SEO) audit, 2026-12-11

What the public code of inspiredkindergartens.nz gives a search engine, observed on 2026-12-11 by reading all 81 pages, robots.txt and the sitemap. The exact address behind every finding is listed in the evidence page `audit/2026-12-11-evidence-search-engines.md`. Raw data: `website/audit/2026-12-11/report.txt`.

## What this audit did not check

Observed 2026-12-11. This audit read the site's public code only. It did not check how Google or any other search engine actually treats the site: no Search Console data, no search rankings and no search result pages were looked at. It did not look inside the CMS or the site's template files, so it does not say where any item is changed or who can change it.

## robots.txt names a sitemap at another address

Severity: High. Observed 2026-12-11.

Where: https://inspiredkindergartens.nz/robots.txt. Its last line reads `Sitemap: https://iam.groot/sitemap.xml`. The site's own sitemap is at https://inspiredkindergartens.nz/sitemap.xml and answered 200 OK with 95 addresses.

Suggested change: make the line read `Sitemap: https://inspiredkindergartens.nz/sitemap.xml`.

Not verified: where this line is set (a file on the server or a CMS setting), and whether any search engine has been affected by it.

## robots.txt disallows the site's styles, scripts and pictures

Severity: High. Observed 2026-12-11.

Where: https://inspiredkindergartens.nz/robots.txt. The whole file reads: `User-agent: *`, then `Disallow:` lines for `/assets`, `/admin`, `/_graphql`, `/_resources`, `/_assets`, `/css`, `/fonts`, `/images`, `/js` and `/maintenance`, then `Allow: /images/favicons`, then the Sitemap line. Every uploaded picture and PDF the crawl found is under `/assets`. The site's stylesheet is under `/css` and its script `/js/app.js` is under `/js`.

Suggested change: remove the `Disallow` lines for `/assets`, `/css`, `/fonts`, `/js`, `/images`, `/_resources` and `/_assets`.

Not verified: what effect these lines have had on how Google sees or lists the site.

## No page has a meta description

Severity: High. Observed 2026-12-11.

Where: the `<head>` of every page. Example: https://inspiredkindergartens.nz/ has `<meta name="description" content="">` on line 9 of its code. All 81 pages have the same tag with nothing in it.

Not verified: what text search engines currently show under each page's title, and which CMS field fills this tag.

## Page titles

Severity: Medium. Observed 2026-12-11.

Every page has a `<title>` in the form "Page name - Inspired Kindergartens".

- The home page title is "Home - Inspired Kindergartens".
- Kindergarten page titles carry the kindergarten's name and not its suburb or town, for example "Avenues Kindergarten - Inspired Kindergartens".
- Three different pages share the title "Our Philosophy" and two share "Hours and Fees" (the OPEYS, Maunganui All Day and Tai o Fenua sub-pages).
- 7 titles are longer than 60 characters. The longest is "Find out more about the NZ Certificate in Early Childhood Education (Level 4) - Inspired Kindergartens".

Not verified: how any of these titles appear in search results.

## Main heading (h1) missing or repeated

Severity: Medium. Observed 2026-12-11.

45 of 81 pages have no `<h1>`: all 26 kindergarten pages, their 15 sub-pages, the three how-to-apply guides and the National Senior Teachers Hui page.

Example: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/te-puna-kindergarten. The first heading in its code is `<h2>Welcome to Te Puna Kindergarten</h2>`. There is no `<h1>` on the page. All 26 kindergarten pages have the same pattern.

9 pages have more than one `<h1>`. The home page https://inspiredkindergartens.nz/ has `<h1 class="banner-home-heading">Making the Early Years Count</h1>` twice. https://inspiredkindergartens.nz/about-us/philosophy-and-values has four ("Vision Purpose & Values", "Vision", "Purpose", "Values"). Every page in both groups is listed in the evidence page.

Suggested change: output one `<h1>` on each page; on the kindergarten pages the "Welcome to ..." heading is the candidate.

Not verified: where the heading level is set (page content or template files).

## The Browse by location page has no ordinary links to kindergartens

Severity: High. Observed 2026-12-11.

Where: https://inspiredkindergartens.nz/find-a-service/find-a-center. The HTML the server sends holds about 10 words of text in its main area and no `<a href>` link to any kindergarten page. The kindergartens are held in the page as data and drawn by `/js/app.js` on a Google Map when the page runs in a browser.

Following only ordinary links from the home page, the crawl could not reach 26 pages. 12 of them are kindergarten pages: Avenues, Katikati, Kāramuramu, Otamarakau, Pāpāmoa, Pāpāmoa Coast, Te Puna, Thames Coast, Waihi, Wairakei, Whakamārama and Whangamatā. The other 14 kindergarten pages were reached only through the "Not the service for you?" boxes, which link one kindergarten page to others. Avenues, Kāramuramu and Otamarakau have no link from any page. The crawl found these pages through the sitemap.

Suggested change: have the page also output ordinary links to every kindergarten page.

Not verified: whether search engines run the page's script and see the kindergartens, and how a screen reader presents the map.

## Pages nothing links to

Severity: Medium. Observed 2026-12-11.

12 pages are in the sitemap and no other page has a link to them: Avenues Kindergarten, Kāramuramu Kindergarten, Otamarakau Kindergarten, `/about-us/news`, `/about-us/policiesandprocedures`, `/about-us/karakia`, `/about-us/national-senior-teachers-hui-2026`, `/contact-us/educatorenquiry-2`, `/training/training`, `/karamuramu/survey`, `/information/our-new-beginnings-fundraiser-for-gwen-rogers-kindergarten-is-underway` and `/employment-and-careers/how-to-apply/placement-holder`. Full addresses are in the evidence page.

Not verified: whether each of these is meant to be public.

## Sitemap lists addresses that redirect

Severity: Low. Observed 2026-12-11.

14 of the 95 addresses in https://inspiredkindergartens.nz/sitemap.xml answer with a redirect: the five section addresses (`/find-a-service`, `/information`, `/employment-and-careers`, `/about-us`, `/contact-us`), the eight region addresses such as `/find-a-service/find-a-center/papamoa`, and `/training`. The eight region addresses all redirect to https://inspiredkindergartens.nz/find-a-service/find-a-center. The sitemap also lists `/employment-and-careers/how-to-apply/placement-holder` and `/training/training`.

## No canonical link, Open Graph tags or structured data

Severity: Medium. Observed 2026-12-11.

- Canonical link: no page has a `<link rel="canonical">`. The enrolment form page answers 200 OK at several addresses: `/contact-us/enrolment-enquiry`, `/contact-us/enrolment-enquiry?id=44`, `?id=251`, `?id=252`. The contact form answers at `/contact-us/get-in-touch` and `/contact-us/get-in-touch?teamMemberId=1`.
- Open Graph tags: no page has any `og:` meta tag.
- Structured data: no page has any `application/ld+json` block or microdata.

Not verified: how a shared link to the site looks on Facebook or in a message.

## Pages with little text

Severity: Medium. Observed 2026-12-11.

Word counts are of each page's main area, without the menu and footer. Under 120 words: Browse by location (10 words), `/training/training` (6 words), `/employment-and-careers/how-to-apply/placement-holder` (3 words, titled "Placeholder"), Annual Report (31 words), How to apply (33 words), Press Releases (45 words), Policies and Procedures (63 words), Vacancies (64 words), Community (72 words). The full list of 14 is in the evidence page.

## What passed

Observed 2026-12-11. All 81 pages answer 200 OK. No page has a `noindex` tag. Every page has a title, a language (`en-nz`) and a mobile viewport tag. The crawl found no page that is missing from the sitemap. `http://`, `www.` and trailing-slash addresses redirect to the address without them. An address that does not exist answers 404 with a "Page not found" page that links to the home page.
