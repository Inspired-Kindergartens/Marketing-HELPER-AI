# Website profile: inspiredkindergartens.nz

What the public website is and how it is put together, as seen from outside on 2026-12-11.

## Platform and hosting

Observed 2026-12-11, from outside only.

- The server sends the headers `Server: nginx` and `X-Powered-By: PHP/8.4.28`. The domain resolves to IP address 203.89.183.113.
- Silverstripe: the sitemap's own address contains `SilverStripe-CMS-Model-SiteTree` (`https://inspiredkindergartens.nz/sitemap.xml/sitemap/SilverStripe-CMS-Model-SiteTree/1`), `/admin` redirects to `/Security/login`, and the forms carry a `SecurityID` field. The Silverstripe version is not shown.
- It answers on HTTPS with TLS 1.3, offers HTTP/2, and has a Let's Encrypt certificate.
- `http://inspiredkindergartens.nz/`, `http://www.inspiredkindergartens.nz/` and `https://www.inspiredkindergartens.nz/` each redirect to `https://inspiredkindergartens.nz/`.
- The domain's name servers are Amazon Route 53 (`awsdns`) and its mail records point to Microsoft 365 (`mail.protection.outlook.com`).
- The crawl read each page's text from the HTML the server sends. The Browse by location page had about 10 words in its main area (see below).

Not verified: the hosting company, the Silverstripe version, and who maintains the site.

## Size of the site

The sitemap lists 95 addresses. 14 of them are section addresses that only redirect, which leaves 81 distinct pages. All 81 answered 200 OK on 2026-12-11, and no page was found that the sitemap leaves out. The media the pages use add up to 97 files and about 33 MB.

## Main sections

- Home: `/`, with four "points of difference" sub-pages under `/home/` (Education, Environment, Community, Affordability).
- Find a Service: `/find-a-service/find-a-center` ("Browse by location"), then one page per kindergarten under a region folder.
- Information: enrolment process, cost, kindergarten, FAQ, GOSH FAQ, press releases, Thames Coast Kindergarten FAQ.
- Careers: `/employment-and-careers/` with Work with us, How to apply (three guides) and Vacancies.
- About Us: about, vision purpose and values, our team, annual report, privacy policy, plus unlinked pages for news, policies, karakia, waiata and past conferences.
- Contact Us: `/contact-us/get-in-touch` and `/contact-us/enrolment-enquiry`.

The top menu links to a section address such as `/information`, which redirects (302) to the section's first page.

## The 26 kindergarten pages

Each kindergarten has a page at `/find-a-service/find-a-center/<region>/<name>`. Regions: tauranga-central (Avenues, Brookfield, Maarawaewae, Matua, Maungaarangi, Maungatapu, OPEYS All Day, Otūmoetai, Tai o Fenua, Welcome Bay), tauranga-west (Katikati, Te Puna, Whakamārama), mount-maunganui (Arataki, Gwen Rogers, Maunganui All Day), papamoa (Pāpāmoa, Pāpāmoa Coast, Wairakei), te-puke (Paengaroa, Te Puke), hauraki (Thames Coast, Waihi, Whangamatā), murupara (Kāramuramu) and pukehina-2 (Otamarakau).

OPEYS All Day, Maunganui All Day and Tai o Fenua have sub-pages (philosophy, programmes, hours and fees, FAQs). OPEYS also has four room pages: Patangaroa, Terehu, Tohora and Wheke. Each kindergarten page has an "Enrol now" link to the enrolment form with that kindergarten's number, for example `/contact-us/enrolment-enquiry?id=44`.

## The kindergarten finder

`/find-a-service/find-a-center` is drawn by JavaScript (`/js/app.js`) on a Google Map, from a list of kindergartens embedded in the page as data. The page's HTML holds no ordinary links to the kindergarten pages and about 10 words of text in its main area. See the search engines audit.

## Forms

- Get in touch: `/contact-us/get-in-touch` (5 fields: Name, Email, TeamMemberID, Phone, Message). The page also answers at `/contact-us/get-in-touch?teamMemberId=1`.
- Enrolment Enquiry: `/contact-us/enrolment-enquiry` (10 fields: kindergarten, name, email, phone, relationship to child, child's name, date of birth, gender, preferred start date).
- Educator enquiry: `/contact-us/educatorenquiry-2` (5 fields), not linked from any page.

All three post to an address on inspiredkindergartens.nz, have a hidden `SecurityID` field, and load Google reCAPTCHA. Not verified: where a submission goes after that. No form was submitted.

## Tracking and outside services

Every page loads Google Tag Manager (container GTM-WCGG4VQ) and the Facebook (Meta) Pixel (1041134629392205). Pages also load Adobe Fonts (use.typekit.net), jQuery 3.1.1 from cdnjs, the Flickity slider from unpkg.com, and Google Maps on 45 of the 81 pages. Two pages embed a YouTube video and one embeds a Google map. The privacy policy at `/about-us/privacy-policy` mentions cookies, Google and the Facebook Pixel.

## Contact details shown on the site

Phone 0800 250 052. Postal address P.O. Box 951, Seventh Avenue, Tauranga 3144. Physical address 518 Cameron Rd, Tauranga 3110. Facebook page facebook.com/Inspiredkindergartens. Each kindergarten page shows its own `@ikindergartens.nz` email address.
