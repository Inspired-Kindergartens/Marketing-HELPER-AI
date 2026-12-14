Subject: Inspired Kindergartens website: a list of template and server items from our site review

Hi Blacksheep team,

We have been through inspiredkindergartens.nz page by page this week and tidied up everything we could in the CMS ourselves. What is left are the items below, which we could not find a way to change from the CMS. For each one I have noted where to see it and what we checked, so you don't have to go hunting.

Nothing here is urgent or broken for visitors, apart from item 1. Could you let us know which of these you can pick up, and a rough idea of time and cost?

GALLERY

1. Gallery photos not showing on kindergarten pages
   - Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/avenues-kindergarten
   - The "Gallery Images" field for Avenues holds 3 photos in the CMS. The public page shows 1.
   - Two of the photos keep a "draft" badge in the CMS after the page is published.
   - Te Puna looks the same: 6 photos in the field, 3 on the public page. There may be others.
   - Question: how do we get these photos published, and can publishing the page publish its gallery photos too?

SMALL TEXT FIXES

2. Logo alt text is misspelt "Inpsired"
   - Every page, line 95 of the source:
     <img class="header-logo-image" src="/images/inspired-kindergartens-logo.svg" alt="Inpsired Kindergartens" title="Return to Inpsired Kindergartens home page">
   - Should read "Inspired" in both places.
   - We looked for it in Settings and in every page edit screen and did not find it. Site title in Settings is spelt correctly.

3. robots.txt points to the wrong sitemap
   - https://inspiredkindergartens.nz/robots.txt ends with:
     Sitemap: https://iam.groot/sitemap.xml
   - Should read:
     Sitemap: https://inspiredkindergartens.nz/sitemap.xml
   - We did not find anywhere in the CMS to edit this file.

ACCESSIBILITY

4. Pictures with no alt text
   - We checked every picture on all 74 public pages: 291 pictures, 91 with no alt attribute and 36 with an empty one.
   - The ones we cannot fix from the CMS are output with no alt attribute at all:
     - Banners at the top of kindergarten pages (72 pictures on 26 pages):
       <div class="hero-slider-image"><img src="/assets/banners/banner-te-puna.png"></div>
     - Gallery photos on kindergarten pages (10 pictures on 7 pages):
       <div class="gallery-image"><img src="..."></div>
     - The four values pictures on https://inspiredkindergartens.nz/about-us/philosophy-and-values
     - The four programme icons on the OPEYS "Our Programmes" page, and the map graphic on the home page
   - The file edit screen in Files has a Title but no alt text field, and the Title is not output for these.
   - A suggestion: the photo at the bottom of a page already uses the file's Title as its alt text (for example alt="poster website"). Could the banners, gallery photos and values pictures do the same?
   - Related: pages with no bottom photo set still output an empty picture tag, <img class="img-fluid" src="" alt="" title="" /> (19 pages).

5. Kindergarten pages have no h1 heading
   - Example: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/te-puna-kindergarten
   - The top heading is <h2>Welcome to Te Puna Kindergarten</h2> and there is no <h1> on the page. This is the same on all 26 kindergarten pages.
   - The words come from the "Intro" field. Could that heading be output as the h1?
   - On the same pages, "Not the service for you?" is an h4 straight after an h2.

6. Menu buttons and the Facebook icon have no text label
   - In the header of every page there are five empty buttons, <button class="primary-nav-link-toggle"></button>, and the Facebook link (class "primary-navigation-facebook") contains only the icon drawing.
   - Could each be given a label for screen readers, for example an aria-label?

SEARCH ENGINES

7. Meta descriptions entered in the CMS do not appear on the public pages
   - Every public page has <meta name="description" content=""> (line 9 of the source).
   - The "Meta Description" field is filled in on 35 pages in the CMS. Example: Avenues Kindergarten has text in the field, the page is published, and its public page still has the empty tag.
   - "Custom Meta Tags" looks the same: the home page has a facebook-domain-verification tag in that field and it is not in the public home page.
   - We have new descriptions written and ready to paste in once the field is working.

FORMS

8. Enrolment Enquiry form field types (optional)
   - https://inspiredkindergartens.nz/contact-us/enrolment-enquiry
   - The Email and Phone fields are both type="text". The form works.
   - It would be nicer for parents on a phone if they were type="email" and type="tel", so the right keyboard comes up.

SERVER AND DOMAIN

9. Server settings
   - No Content-Security-Policy header.
   - Strict-Transport-Security is set to 30 days.
   - The PHPSESSID cookie has no Secure, HttpOnly or SameSite flags.
   - Every page loads jQuery 3.1.1.
   - Could you tell us which of these you would recommend changing?

10. No DMARC record for ikindergartens.nz (our email domain)
   - A lookup of _dmarc.ikindergartens.nz returns no record. _dmarc.inspiredkindergartens.nz returns "v=DMARC1; p=none;".
   - You can see it at https://mxtoolbox.com/dmarc.aspx
   - If you manage our DNS, could you add one? If not, please let us know who does.

IMAGES AND FILE HANDLING

11. Replacing an image with a smaller version
   - Some of our pictures are large: two home page photos (2.0 MB and 1.1 MB), 13 kindergarten name banners of 800 to 965 KB, and /images/footer-bg.png (957 KB), which is not a CMS file.
   - We are happy to upload smaller versions ourselves. The catch is that uploading a new version of an image with the same file name saves it as a separate file, so the old one has to be deleted and the new one re-attached on every page that uses it.
   - Can uploads overwrite a same-named file? Or is "Replace file" in the Files section the intended way to do this, and does it keep the image attached to every page that uses it?
   - Could you swap /images/footer-bg.png for a smaller file at your end?

Thanks very much. Happy to jump on a call or send the page-by-page lists behind any of these if that helps.

Ngā mihi,
[Your name]
Inspired Kindergartens
