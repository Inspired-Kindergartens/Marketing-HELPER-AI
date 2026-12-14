# Website action list, 2026-12-11

Every finding of the 2026-12-11 audit of inspiredkindergartens.nz, written so a person can check it and act on it. Each item says what it is, whether it can be seen on the page, how to see it yourself, where it is in the CMS, and what to change. Checked against the live pages and the CMS edit screens on 2026-12-11.

## Status after the user's fixes, 2026-12-11

On 2026-12-11 the user stated that the items before B2 (A1 to A9 and B1) are dealt with: fixed where they needed fixing, otherwise ignored by the user's decision. Do not raise A1 to A9 or B1 as open problems. The items from B2 onward (B2 to B9, C1 to C4) are still open. The live pages were fetched again afterwards and showed:

- A1: no longer observed. The "How much will it cost" button on https://inspiredkindergartens.nz/information/kindergarten now points to `https://inspiredkindergartens.nz/information/how-much-will-it-cost-kindergarten`.
- A2: no longer observed. https://inspiredkindergartens.nz/karamuramu/survey now answers 404.
- A3: no longer observed. https://inspiredkindergartens.nz/about-us/national-senior-teachers-hui-2026 now answers with a redirect.
- A4: the "Download:" link and the "Teaching Council's Educational Leadership Capability Framework" link no longer point to teachingcouncil.nz; the second now points to `/assets/Leadership_Capability_Framework.pdf`. One link to the old teachingcouncil.nz address remains in the source of https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/how-to-apply-kindergarten-3, line 363, with nothing inside it: `<a href="https://teachingcouncil.nz/sites/default/files/Leadership_Capability_Framework.pdf" rel="noopener noreferrer" target="_blank"></a>`. A visitor does not see it.
- A7: no longer observed on https://inspiredkindergartens.nz/home/education-subpage and https://inspiredkindergartens.nz/home/environment: neither "Home Based Education" nor the `homebasededucation` link is in their source.
- A9: no longer observed. The five conference page addresses now answer with a redirect.
- B1: no longer observed. The hidden link is gone from line 303 of https://inspiredkindergartens.nz/employment-and-careers/vacancies.
- Still as described on the live site, and ignored by the user's decision: A5, A6, A8.
- Still as described on the live site, and still open: B2 to B9, C1 to C4.

The sections below describe the site as it was before these fixes.

## Which open items the user can fix in the CMS, checked 2026-12-11

Checked against the 203 page edit screens, the Settings screen, the screens `admin/patterns`, `admin/redirects`, `admin/reports`, `admin/assets`, the `admin/contact` screen (it lists enquiry form submissions only), and the edit form of banner file 1464. Not opened: the Security section (users and groups), the Archive section (deleted pages), the content blocks of Elemental pages, the list of files in the Files section, and the picture dialog of the text editor. Nothing was saved in the CMS, so no avenue was tested by trying it.

Fixable by the user in the CMS:

- B9, headings typed into a page's Content field. The heading tag is in the Content field of these pages, where the editor's format menu changes the level: Kindergarten (id 33) `<h6>Hours</h6>` and `<h6>For more information`; Work with us (id 10) `<h3>Why work with us` and `<h6>For more information`; Vacancies (id 39) `<h4>Latest Job Listing`; FAQ (id 60) `<h4>` question headings; Education (id 111), Environment (id 112) and Affordability (id 114) `<h6>For more information`; News (id 27) `<h3>Invitation to parents`; Privacy Policy (id 303) `<h5>INTRODUCTION`; Policies and Procedures (id 375) `<h5>OUR POLICIES`; the Gwen Rogers fundraiser (id 485) `<h5>Our Parent Fundraising`.
- C4, large pictures under `/assets/`. A file's edit form in the Files section has a "Replace file" button. This covers the home page photos and the kindergarten banners. It does not cover `/images/footer-bg.png`, which is not a CMS file.
- Pictures placed inside a Content field with an empty alt text (evidence list "Pictures with an empty alt description"). They are stored in the Content field as, for example, `[image src="/assets/Boy_balloon_logo.png" id="1205" ... title="Boy balloon logo"]` on GOSH FAQ (id 421) and the Kati KaiWay picture on page id 390. The stored code has a title and no alt. Not verified: that the editor's picture dialog has an alt text box; it was not opened.

Not fixable by the user in the CMS, with what was checked:

- B2, logo text "Inpsired": no field holds it (see B2).
- B3, meta description: the "Meta Description" field is filled on 35 pages, those pages are published with no unpublished changes showing in the page tree, and the public pages output an empty tag. The second field, "Custom Meta Tags", was checked too: on Home (id 1) it holds `<meta name="facebook-domain-verification" content="...">`, and the public home page has no `facebook-domain-verification` tag. Neither field reaches the public page.
- B4, no h1 on kindergarten pages: the heading words are in the plain text field "Intro"; no Intro field in any edit screen holds a tag. The "Not the service for you?" h4 is not in any page edit screen. Not tested: typing an `<h1>` heading into the Content field, which would add a second heading lower on the page.
- B5, banner alt text: no alt field on the file or the page (see B5). Same for "Gallery Images" pictures.
- B6, menu buttons and Facebook icon: Settings has "Facebook link", which holds the address only. The buttons are not in any screen read.
- B8, Enrolment Enquiry field types and the unlabelled "Gender" field: `admin/contact` lists submissions only; no screen read has the form's fields.
- C1, robots.txt: no field in Settings or any screen read holds its text.
- C2, DMARC: a DNS record, not in the CMS.
- C3, server headers, cookie flags, jQuery version: Settings has Google Analytics Code and Domain only.
- B7 needs no change.

## How to read this list

- "Seen on the page: yes" means a visitor sees it and you can test it by looking or clicking.
- "Seen on the page: no" means it exists only in the page's source code. A visitor does not see it and clicking around the page will not find it. To see it: open the page in Chrome, press Ctrl+U to open the source code, press Ctrl+F, and type the search words given.
- "In the CMS" gives the page's edit address and the field, where it was found. "Not found in the CMS screens read" means it is not in the Settings screen or in any of the 203 page edit screens; the Files section, the content blocks of Elemental pages and the site's code files were not read.

## Group A: things a visitor can see

### A1. "How much will it cost" button goes to the wrong page

- What: a button that opens the Enrolment Process page, not the cost page.
- Seen on the page: yes. On https://inspiredkindergartens.nz/information/kindergarten click the button "How much will it cost" (in the page's main text, not the one in the top menu). It opens https://inspiredkindergartens.nz/information/enrolment-process.
- The code: `href="/information/how-much-will-it-cost/"`.
- In the CMS: page "Kindergarten" (id 33), https://inspiredkindergartens.nz/admin/pages/edit/show/33, field "Content".
- Change: point the button at the page "How much will it cost?" (id 166), https://inspiredkindergartens.nz/information/how-much-will-it-cost-kindergarten.

### A2. "Start the survey" button opens an error page

- What: a button to a Formstack form that answers 404 with "ERROR: It looks like we couldn't find a form with that URL".
- Seen on the page: yes. On https://inspiredkindergartens.nz/karamuramu/survey click "Start the survey". No page on the site links to this page; type the address to reach it.
- The code: `href="https://inspiredkindergartens.formstack.com/forms/k_ramuramu_kindergarten_community_survey"`.
- In the CMS: page "Kāramuramu Kindergarten Community Survey" (id 460), https://inspiredkindergartens.nz/admin/pages/edit/show/460, field "Content".
- Change: your decision. Unpublish the page, or replace the link with a working form address.

### A3. "Secure Your Tickets Here" button opens an error page

- What: a button to a Formstack form that answers 404.
- Seen on the page: yes. On https://inspiredkindergartens.nz/about-us/national-senior-teachers-hui-2026 click "Secure Your Tickets Here". No page on the site links to this page; type the address to reach it.
- The code: `href="https://inspiredkindergartens.formstack.com/forms/national_senior_teachers_conference_2026"`.
- In the CMS: page "National Senior Teachers Hui 2026" (id 462), https://inspiredkindergartens.nz/admin/pages/edit/show/462. It is an Elemental page: the button is in one of its content blocks, which were not read, so the block is not identified.
- Change: your decision. Unpublish the page, or replace the link.

### A4. Two links to a Teaching Council PDF open an error page

- What: two links to `https://teachingcouncil.nz/sites/default/files/Leadership_Capability_Framework.pdf`, which answers 404.
- Seen on the page: yes. On https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/how-to-apply-kindergarten-3 click "Download:" or the words next to it, "Teaching Council's Educational Leadership Capability Framework".
- In the CMS: page "How to apply > Senior Teacher" (id 285), https://inspiredkindergartens.nz/admin/pages/edit/show/285. It is an Elemental page: the links are in one of its content blocks, which were not read.
- Change: point both links at a working address. The site has a PDF at https://inspiredkindergartens.nz/assets/Leadership_Capability_Framework.pdf (answers 200, 221 KB). Whether it is the same document was not checked: open it and confirm before using it.

### A5. Three private Gmail addresses are published

- What: three `@gmail.com` email links.
- Seen on the page: yes. On https://inspiredkindergartens.nz/information/our-new-beginnings-fundraiser-for-gwen-rogers-kindergarten-is-underway, under the heading "Our Parent Fundraising Committee". No page on the site links to this page; type the address to reach it.
- In the CMS: page "Our 'New Beginnings' fundraiser for Gwen Rogers Kindergarten is underway!" (id 485), https://inspiredkindergartens.nz/admin/pages/edit/show/485, field "Content".
- Change: your decision. Keep them, remove them, or replace them.

### A6. Free-hours figures differ between pages

- What: the site states 20, 28 and 30 free hours in different places.
- Seen on the page: yes.
  - https://inspiredkindergartens.nz/ near the bottom: the counter "30 Free hours*(T&Cs)".
  - https://inspiredkindergartens.nz/ in the Affordability box: "All children receive at least 20 hours free per week."
  - https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/katikati-kindergarten: "We offer up to 28 free hours* per week" and a banner reading "28 free hours".
  - https://inspiredkindergartens.nz/information/faq-kindergarten: 30 hours "applies to some kindergartens only".
  - 21 kindergarten pages show a banner reading "30 free hours* *conditions apply".
- In the CMS: the home page counter is on page "Home" (id 1), https://inspiredkindergartens.nz/admin/pages/edit/show/1, in the list that has the rows "Kindergartens", "Free hours*(T&Cs)", "From 3 months - 6 years" and "Children Enrolled". The row's own edit address is https://inspiredkindergartens.nz/admin/pages/edit/EditForm/1/field/Number/item/2/edit. The Affordability sentence was not located in the Home edit screen; the Home screen has a list with a row "Affordability" (https://inspiredkindergartens.nz/admin/pages/edit/EditForm/1/field/Value/item/4/edit), which was not opened.
- Change: your decision on which figures are correct. Nothing here is known to be wrong.

### A7. "Home Based Education" sections

- What: a "Home Based Education" heading with a "click here" link that opens the Browse by location page.
- Seen on the page: yes. On https://inspiredkindergartens.nz/home/education-subpage and https://inspiredkindergartens.nz/home/environment, scroll to "Home Based Education" and click "click here" after "To find out more about home based education". It opens https://inspiredkindergartens.nz/find-a-service/find-a-center. https://inspiredkindergartens.nz/home/affordability has the heading too.
- In the CMS: pages "Education" (id 111), "Environment" (id 112) and "Affordability" (id 114), field "Content". Edit addresses: https://inspiredkindergartens.nz/admin/pages/edit/show/111, .../112, .../114. The link is stored as a link to page id 28, and no page with id 28 is in the CMS page tree.
- Change: your decision. If the home based service has ended, delete those sections. Whether it has ended is not known here.

### A8. A page titled "Placeholder" and a near-empty Training page are public

- What: two published pages with almost no text.
- Seen on the page: yes, by typing the address. https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/placement-holder (3 words) and https://inspiredkindergartens.nz/training/training (6 words). No page on the site links to either.
- In the CMS: "Placeholder" (id 352), https://inspiredkindergartens.nz/admin/pages/edit/show/352. "Training" (id 411), https://inspiredkindergartens.nz/admin/pages/edit/show/411.
- Change: your decision. Unpublish, or add content.

### A9. Pages about past dates are public

- What: published pages for a 2025 conference and others.
- Seen on the page: yes, by typing the address: https://inspiredkindergartens.nz/about-us/auaha-rere-conference-2025 (id 378), https://inspiredkindergartens.nz/about-us/keynotes (id 379), https://inspiredkindergartens.nz/about-us/waiata (id 383), https://inspiredkindergartens.nz/about-us/karakia (id 384), https://inspiredkindergartens.nz/about-us/directions-baypark (id 425).
- In the CMS: `https://inspiredkindergartens.nz/admin/pages/edit/show/<id>` with the ids above.
- Change: your decision. Whether they are still wanted is not known here.

## Group B: things only in the source code

A visitor does not see these. Use Ctrl+U, then Ctrl+F with the search words.

### B1. A hidden link on the Vacancies page

- What: a second link with no text, straight after the visible "> Why work with us?" link. Its address is `http://employment-and-careers/work-with-us/`, which has no site name in it. The visible link works.
- Seen on the page: no. Whether a visitor can click it was not tested.
- How to see it: source of https://inspiredkindergartens.nz/employment-and-careers/vacancies, search `http://employment-and-careers`. It is on line 303: `<a href="http://employment-and-careers/work-with-us/" rel="noopener noreferrer" target="_blank"><br></a>`.
- In the CMS: page "Vacancies" (id 39), https://inspiredkindergartens.nz/admin/pages/edit/show/39, field "Content". It does not show in the normal editor view; open the editor's source-code view and find the second `<a ...>` in the "Why work with us?" heading.
- Change: delete `<a href="http://employment-and-careers/work-with-us/" rel="noopener noreferrer" target="_blank"><br></a>`. Leave the first link.

### B2. The logo's hidden text is misspelt "Inpsired"

- What: the logo picture's `alt` and `title` text read "Inpsired Kindergartens" and "Return to Inpsired Kindergartens home page". The logo picture itself is not misspelt.
- Seen on the page: no.
- How to see it: source of any page, for example https://inspiredkindergartens.nz/, search `Inpsired`. Line 95.
- In the CMS: no edit point found. Searched on 2026-12-11 for `Inpsired`, `inspired-kindergartens-logo` and `header-logo`, with no match, in: all 203 page edit screens, the page tree, and the screens `admin/settings`, `admin/patterns`, `admin/contact`, `admin/redirects`, `admin/reports` and `admin/assets`. Settings has no logo field and its Site title reads "Inspired Kindergartens", spelt correctly. The logo file is `/images/inspired-kindergartens-logo.svg`; files uploaded through the CMS are served under `/assets/`.
- Not verified: that the text is typed into the website's code files. Those files cannot be read through the CMS. Not searched: the list of files inside the Files section (its screen loads the list separately), the Security and Archive sections, and the content blocks of Elemental pages.
- Change: the two words need correcting wherever the header code is kept. That place is not known here. This is one to send to whoever maintains the website's code, with the line above.

### B3. Meta description is empty on every public page

- What: every page has `<meta name="description" content="">`.
- Seen on the page: no.
- How to see it: source of any page, search `name="description"`. Line 9.
- In the CMS: the field "Meta Description" exists on 164 page edit screens and 35 of them have text in it. Example: Te Puna Kindergarten (id 20) has "Te Puna Kindergarten" in the field, and the public Te Puna page still has the empty tag.
- Change: typing into the CMS field does not reach the public page at present, as the Te Puna example shows. This is one to send to whoever maintains the website's code: "the Meta Description field is filled in on 35 pages and the public pages output an empty description tag".

### B4. Kindergarten pages have no h1 heading

- What: the 26 kindergarten pages have no `<h1>`. The first heading is `<h2>Welcome to ... Kindergarten</h2>`. It looks like a normal heading to a visitor.
- Seen on the page: no.
- How to see it: source of https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/te-puna-kindergarten, search `<h1` (no result) and `<h2` (line 313).
- In the CMS: the words "Welcome to Te Puna Kindergarten" are in the field "Intro" of page id 20. The field holds the words only; the `<h2>` tag is not in it.
- Change: the tag needs changing from h2 to h1 in the website's code. One to send to whoever maintains it.

### B5. Pictures with no alt text or an empty alt text (every picture on the site)

Checked 2026-12-11 by `scripts/website-images.mts`, which read the source of all 74 live pages and recorded every `<img>` tag. The full list, page by page with line numbers, is in `audit/2026-12-11-evidence-pictures-alt.md`. All of these pictures display normally; a visitor does not see that the alt text is missing. To see any of them: open the page, Ctrl+U, Ctrl+F, and search for the file name given in the evidence list.

Totals: 291 pictures. 91 have no `alt` attribute, 36 have an empty `alt=""`, 164 have alt words. (Each page also has a Facebook tracking pixel `<img>` inside `<noscript>` on line 66; it is not a picture a visitor sees and is left out.)

By kind of picture, with where it comes from in the CMS and whether the user can fix it there:

1. Banners at the top of kindergarten pages: 72 pictures on 26 pages, no `alt`.
   - Code: `<div class="hero-slider-image"><img src="/assets/banners/banner-te-puna.png"></div>`.
   - CMS: field "Hero Slider Images" on each kindergarten page.
   - Fixable by the user: no. The file's edit form (file 1464 checked) has Title and no alt field, and the Title ("banner   te puna") is not output.
2. Photo gallery on kindergarten pages: 10 pictures on 7 pages, no `alt`. Te Puna 3, Waihi 2, and 1 each on Whangamatā, Pāpāmoa, Avenues, Whakamārama and Paengaroa. The other 19 kindergarten pages have no gallery picture in their source.
   - Code: `<div class="gallery-image"><img src="/assets/page-images/Te-Puna-Kindergarten-Photo-2__FocusFill....jpg"></div>`.
   - CMS: field "Gallery Images" on each kindergarten page.
   - Fixable by the user: no. The file's edit form (file 1388 checked, Title "IMG 3529") has Title and no alt field, and the gallery `<img>` has no `alt`.
3. Bottom photo of a page: 7 pictures on 7 pages, all have alt words. Example: `alt="poster website"` on the Gwen Rogers fundraiser page.
   - CMS: field "Photo" on the page. The alt is the file's Title: file 1394 has the Title "poster website" and the public tag has `alt="poster website" title="poster website"`.
   - Fixable by the user: yes. Change the file's Title in the Files section to change the alt words. The words in use now are file-name style, for example "Te Puna Kindergarten Photo 3", "Whangamata Kindergarten Photo 1", "poster website".
4. Bottom photo not set: 19 pages output a picture tag with no file, `<img class="img-fluid" src="" alt="" title="" />`. Nothing shows on the page.
   - Fixable by the user: setting a "Photo" on the page would give the tag a file. Removing the empty tag when no photo is set needs a change to the website's code.
5. Pictures placed in page text with the editor: 2 pictures, empty `alt`. `/assets/Boy_balloon_logo...png` on GOSH FAQ (id 421) and `/assets/Kati-KaiWay...jpg` on Kati KaiWay (id 390).
   - Fixable by the user: yes. The editor's picture form has a field "Alternative text (alt)" (checked for file 1205; it is empty). Open the page's Content field, select the picture, edit it and fill that field.
6. Icons typed into page text as links: 8 pictures, empty `alt`. The four `A-Matua-Icon-0x.png` icons on OPEYS All Day Kindergarten (id 251) and on Maunganui All Day Kindergarten (id 252). Each is the only thing inside a link, so the link has no text.
   - Fixable by the user: yes. They are in the Content field as `<img ... src="/assets/Uploads/A-Matua-Icon-01.png" alt="">`. Tai o Fenua (id 290) has the same icons with alt words ("Our Philosophy", "Our Curriculum", "Hours and Donations").
7. Full image content blocks: 3 pictures, empty `alt`. `Snail-stripA-02-v5.png` and `Timelime-working2-01.png` on How to apply > Non teaching position, `Timeline-01-v2.png` on How to apply > Senior Teacher (id 285).
   - CMS: a content block of the Elemental page. Its form (block 250 checked) has the fields Description, External link, Title (not visible) and three picture fields. Description is empty.
   - Fixable by the user: not known. Not tested: whether words typed into "Description" become the alt text.
8. Values pictures: 4 pictures, no `alt`, on https://inspiredkindergartens.nz/about-us/philosophy-and-values.
   - CMS: page id 8, list "ValueAndGoals"; each item has Title, Description and Photo.
   - Fixable by the user: no alt field on the item.
9. Home page value icons: 4 pictures, empty `alt`, each inside a link with the value's heading and paragraph.
   - CMS: Home (id 1), list "Value"; each item has Title, Details, Icon, Page link. No alt field.
10. Home page map graphic: 1 picture, no `alt`, `/assets/Uploads/INS7970-Homepage-Map-Graphic-Update-2026-Feb-v2.png`, inside a link.
    - CMS: Home (id 1). The field was not identified.
11. Icon links on OPEYS Our Programmes: 4 pictures, no `alt`, `Icons-for-OPEYS-01-v3.png` to `-04.png`, each inside a link to a programme page.
    - CMS: the page's content blocks were not read.
12. Header logo: `alt="Inpsired Kindergartens"` on 74 pages (item B2). Footer Facebook icon: `alt="facebook"` on 74 pages.

Also recorded, not `<img>` tags: 26 kindergarten pages have a drawing (svg) in `div.sales-content-open-link` with no title or label, and every page has the Facebook drawing in the header link (item B6).

How far "fixable by the user" is verified (2026-12-11). No change was saved in the CMS, so none of these was proved by making the change:

- Kind 3, bottom photo: two of two files checked match. File 1394 Title "poster website" and public alt "poster website"; file 1465 Title "Te Puna Kindergarten Photo 3" and public alt "Te Puna Kindergarten Photo 3" on Work with us. Not verified: that editing a Title changes the public alt.
- Kind 6, icons typed into page text: the alt words stored in a Content field are the alt words on the public page in both cases found. Tai o Fenua (id 290) Content has `alt="Our Philosophy"`, `alt="Our Curriculum"`, `alt="Hours and Donations"`; How to apply (id 37) Content has `alt="Ladybug icon 72"`, `alt="Dragonfly icon 72 01"`, `alt="Bee icon 73"`, `alt="Reliever icon"`; the public pages show the same words. The editor's second toolbar row lists `code` (source code view) and `ssmedia` (insert picture).
- Kind 5, pictures placed with the editor: the server's form for inserting file 1205 has the field "Alternative text (alt)". No page in the CMS has an editor-placed picture (`[image ...]`) with alt words stored, so there is no example showing those words reach the public page. Not verified.

For the developers (kinds 1, 2, 4, 8 and, unless Description works, 7): the bottom photo already outputs the file's Title as its alt text, so the same could be done for banners, gallery pictures and values pictures.

### B6. Five menu buttons and the Facebook icon have no text label

- What: in the header of every page, five `<button class="primary-nav-link-toggle"></button>` with nothing inside, and a Facebook link that contains only a drawing.
- Seen on the page: no. What these look like on screen was not checked.
- How to see it: source of any page, search `primary-nav-link-toggle` and `primary-navigation-facebook`.
- In the CMS: not found in the CMS screens read. Settings has a field "Facebook link" that holds the address only.
- Change: add a label to each in the website's code. One to send to whoever maintains it.

### B7. Browse by location has no ordinary links in its source

- What a visitor sees (headless Chrome, phone size, 2026-12-11): the heading "Browse by location", the line "Find the right Kindergarten for your child.", an "Enter an address" box with a distance drop-down, and a Google map with a round marker for each kindergarten. Not checked: what happens when a marker is clicked.
- What is in the page's source: the heading, the line of text, and one long line of data (line 306) that holds the 26 kindergartens for the map: each one's name, web address and map position, for example `"title":"Te Puna Kindergarten"`. The page's scripts turn that data into the map markers after the page loads. The source has no written list of kindergartens and no `<a href>` link to any kindergarten page.
- What the finding is: anything that reads this page without running its scripts gets the heading and no kindergarten names or links. This is a house rule of the audit, not a fault a visitor meets.
- Not verified: any effect on search engines. The 26 kindergarten pages are listed in the sitemap, and each has "Next service" or "Previous service" links to another.
- How to see it: source of https://inspiredkindergartens.nz/find-a-service/find-a-center, search `Te Puna Kindergarten`. It appears on line 306 inside the data, not as a link.
- In the CMS: page "Browse by location" (id 19), record type Service Finder. Its Content field holds `<h2>Find the right Kindergarten for your child.</h2>`, and the public page puts that inside another `<h2>` (`<h2><h2>...</h2></h2>`). Not tested: adding a list of links in that Content field.
- Change: nothing is broken for a visitor. A written list of kindergarten links under the map would be an addition, not a fix.

### B8. Enrolment Enquiry form field types

- What: the Email field is `type="text"` and the Phone field is `type="text"`. The form works.
- Seen on the page: no.
- How to see it: source of https://inspiredkindergartens.nz/contact-us/enrolment-enquiry, search `name="Email"`.
- In the CMS: not found in the CMS screens read.
- Change: optional, in the website's code.

### B9. Heading levels skipped

- What: 48 pages jump heading levels, for example h1 to h6. The headings display normally.
- Seen on the page: no.
- How to see it: the full list is in `audit/2026-12-11-evidence-accessibility.md`.
- Change: for headings typed into a page's Content field, choose the next heading level down in the editor. On kindergarten pages the "Not the service for you?" heading is an h4 after an h2 on all 26 pages.

## Group C: not on a web page

### C1. robots.txt

- What: the file's last line is `Sitemap: https://iam.groot/sitemap.xml`, and it has `Disallow:` lines for `/assets`, `/css`, `/fonts`, `/images` and `/js`.
- How to see it: open https://inspiredkindergartens.nz/robots.txt. The whole file is shown as text.
- In the CMS: not found in the CMS screens read.
- Change: the last line should read `Sitemap: https://inspiredkindergartens.nz/sitemap.xml`. One to send to whoever maintains the website's code or server.

### C2. No DMARC record for ikindergartens.nz

- What: a DNS lookup of `_dmarc.ikindergartens.nz` returns no record. `_dmarc.inspiredkindergartens.nz` returns `v=DMARC1; p=none;`.
- How to see it: at https://mxtoolbox.com/dmarc.aspx enter `ikindergartens.nz`.
- In the CMS: not applicable. This is a DNS setting for the email domain.
- Change: one to send to whoever manages the domain's DNS.

### C3. Server settings

- What: no `Content-Security-Policy` header; `Strict-Transport-Security` is 30 days; the `PHPSESSID` cookie has no `Secure`, `HttpOnly` or `SameSite`; every page loads jQuery 3.1.1.
- How to see it: these are in the server's responses, not on a page. jQuery: source of any page, search `jquery/3.1.1`.
- In the CMS: not found in the CMS screens read.
- Change: one to send to whoever maintains the website's server and code.

### C4. Large picture files

- What: pictures of 800 KB to 3.0 MB. The largest: `/assets/Uploads/Waihi-Kindergarten-Photo-2.jpg` (2.0 MB) and `/assets/Uploads/Papamoa-Kindergarten-Photo-1.jpg` (1.1 MB) on the home page; the name banner on 13 kindergarten pages (for example `/assets/banners/banner-te-puna.png`, 962 KB); `/images/footer-bg.png` (957 KB).
- Seen on the page: the pictures display normally. Their file size is not shown on the page.
- The full list with addresses is in `audit/2026-12-11-evidence-pictures-and-speed.md`.
- In the CMS: the kindergarten banners are files in the Files folder "banners", attached to each kindergarten page in the field "Hero Slider Images". `/images/footer-bg.png` is not under `/assets` and was not found in the CMS screens read.
- Change: replace each file with a smaller version of the same picture. How much smaller, and the effect on loading time, were not tested.
