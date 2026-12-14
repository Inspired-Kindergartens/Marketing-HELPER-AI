# Where website data is stored

Everything made for the website work lives in one folder on the office computer: `D:\iK\Marketing-HELPER-AI\website`. Nothing about the website wiki is stored in the marketing app's database.

## The website folder at a glance

- `website/wiki/` holds the wiki pages. They are plain Markdown text files. These are the master copy: to change what the AI knows about the website, edit or add a page here.
- `website/pages/` holds a copy of the words on every page of the live website, one Markdown file per page, with the page's address. The app re-reads the website once a week. It is a copy of public pages only.
- `website/cms/<date>/` holds a read-only copy of the website CMS's page tree (`tree.json`) and each page's edit screen (`forms/<page id>.html`), made by `scripts/website-cms.mts`. It is left out of git and is not part of the search index. The CMS login is in `.env` (`WEBSITE_USER_NAME`, and `WEBSITE_PASSWORD`, which is stored encrypted).
- `website/rag/website-wiki.sqlite` is the search index (the RAG database) built from the wiki pages and the page copies.
- `website/audit/<date>/` holds the raw results of each audit, one folder per audit date, for example `website/audit/2026-12-11/`.
- `website/README.md` is a short guide to the folder.

## The wiki search index (RAG database)

The index is one file: `website/rag/website-wiki.sqlite`. It is a SQLite database, a different database system and a different file from the marketing app's PostgreSQL database. The two share nothing: no tables, no connection, no login.

The index holds three tables. `article` has one row per wiki page (path, title, category, a content fingerprint and when it was indexed). `chunk` has the page text cut into heading-sized pieces, each with its embedding, the list of numbers used to search by meaning. `meta` records which embedding model made the vectors.

The index is a copy, never the master. It can be deleted at any time and rebuilt from `website/wiki/` and `website/pages/` with `npx tsx scripts/website-kb.mts index`. It is left out of git for that reason. It holds only what is written in the wiki pages and on the public website's pages.

## Audit result files

Each audit folder, for example `website/audit/2026-12-11/`, holds:

- `report.txt`: every check and every affected page in plain text. Read this first.
- `site.json`: site-wide checks: robots.txt, sitemap, redirects, security headers, certificate, DNS and email records, and probes for files that should not be public.
- `pages.json`: one record per page: title, description, headings, links, images, forms, scripts, response time.
- `resources.json`: every image, video, script, stylesheet, document and outside link, with its status, size and caching.
- `speed.json`: page speed measured in headless Chrome for the key pages, as a phone and as a desktop.
- `phone-*.jpg`: screenshots of the key pages as a phone shows them.
- `pagespeed.json`: Google PageSpeed Insights results. On 2026-12-11 Google refused the request (daily quota used up), so this file only records the refusal.

The audit only reads public pages. It holds no visitor data, no enquiry form submissions and no logins.

## Where the public website's own data lives

The website is not hosted on the office computer. As seen from outside on 2026-12-11:

- Pages and uploaded files: served from IP address 203.89.183.113 by a server that sends `Server: nginx` and `X-Powered-By: PHP/8.4.28`. The site shows Silverstripe markers (see the site profile). The pictures, PDFs and the banner video the crawl found are under `/assets/`. Not verified: the hosting company and where the server is.
- Page editing: `/admin` redirects to the login page `/Security/login`. The CMS was read, without changing anything, on 2026-12-11: see `audit/2026-12-11-cms-locations.md`.
- Domain records (DNS): the name servers are Amazon Route 53 (`awsdns`).
- Email for the domain: the mail record points to Microsoft 365 (`inspiredkindergartens-nz.mail.protection.outlook.com`).
- Enquiry forms: the Contact, Enrolment Enquiry and Educator Enquiry forms post to addresses on inspiredkindergartens.nz. The Enrolment Enquiry form has fields for a parent's name, email and phone, and the child's name, date of birth and gender. Not verified: where a submission is stored or sent, and for how long it is kept. No form was submitted.
- Surveys and event registration: two pages link to forms on `inspiredkindergartens.formstack.com`. Both links answered 404 on 2026-12-11.
- Visitor tracking: every page's code starts Google Tag Manager container GTM-WCGG4VQ and Facebook (Meta) Pixel 1041134629392205, which send requests to Google's and Meta's servers. Not verified: what those accounts hold or who has access to them.
- Other outside services the pages load: Google Maps, Google reCAPTCHA on the forms, Adobe Fonts (use.typekit.net), YouTube embeds, and code libraries from unpkg.com and cdnjs.

## Where the marketing app's data lives

The Marketing Helper app keeps its own data separately: a PostgreSQL database named `app_local_db` on this computer (127.0.0.1, port 5432), its uploaded files, its backups, and its AI models in `.local/ollama-models`. The website wiki does not read or write any of these. The only things the two share are the code that cuts text into chunks and the local embedding model that turns text into search vectors.

## What leaves this computer

Building or searching the index sends nothing outside the computer: the embedding model runs locally. Running an audit sends ordinary page requests to the public website and to the outside sites it links to, the same as a visitor's browser would. The PageSpeed check sends Google's PageSpeed service a request containing the page address. Reading the live pages for `website/pages/` sends ordinary page requests to the public website.
