Subject: Inspired Kindergartens website: 11 small items we can't fix in the CMS

Hi Blacksheep team,

We reviewed inspiredkindergartens.nz this week and fixed what we could in the CMS. These are the ones we couldn't. Can you tell us which you can pick up, and roughly the time and cost? Details for each are in the attached list.

1. Gallery photos not showing: Avenues has 3 in the CMS, 1 on the page, and two keep a "draft" badge. Te Puna is similar.
2. Logo alt text is misspelt "Inpsired" on every page.
3. robots.txt ends with "Sitemap: https://iam.groot/sitemap.xml".
4. Banner, gallery and values pictures are output with no alt text. Could they use the file's Title, as the bottom photo already does?
5. Kindergarten pages have no h1. The "Welcome to ..." heading is an h2.
6. The five menu toggle buttons and the header Facebook icon have no text label.
7. Meta descriptions don't reach the public page. Example: Avenues Kindergarten has text in its "Meta Description" field and is published, but its public page has <meta name="description" content="">.
8. Enrolment form: Email and Phone fields are type="text". Could they be "email" and "tel"? (optional)
9. Server: no Content-Security-Policy header, session cookie has no Secure/HttpOnly/SameSite flags, jQuery is 3.1.1.
10. No DMARC record for ikindergartens.nz. Do you manage our DNS?
11. Uploading a same-named image creates a second file. Can it overwrite, or is "Replace file" the way to do it?

Only item 1 affects what visitors see.

Ngā mihi,
[Your name]
Inspired Kindergartens
