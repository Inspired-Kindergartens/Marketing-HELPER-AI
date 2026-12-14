# Evidence: every picture on the website and its alt text, 2026-12-11

Made by `scripts/website-images.mts` on 2026-12-11. It fetched 74 live pages and recorded every `<img>` tag in each page's source: where it sits on the page, its file, and whether it has an `alt` attribute.

- Pages read: 74.
- `<img>` tags found: 365. 74 of them are the Facebook tracking pixel (`<img>` inside `<noscript>`, line 66 of every page, no alt), which is not a picture a visitor sees. The figures below leave it out.
- Pictures: 291.
- With no `alt` attribute: 91.
- With an empty `alt=""`: 36.
- With alt words: 164.

The kind of picture is worked out from the picture's own class, its file address and the tag it sits in. Each line also gives the page region and the nearest tag with a class before the picture in the source.

## Totals by kind of picture

| Kind | Alt | Pictures | Pages |
| --- | --- | --- | --- |
| Banner at the top of a kindergarten page | missing | 72 | 26 |
| Bottom photo of a page | text | 7 | 7 |
| Footer Facebook icon | text | 74 | 74 |
| Full image content block | empty | 3 | 2 |
| Header logo | text | 74 | 74 |
| Home page map graphic | missing | 1 | 1 |
| Home page service picture | text | 2 | 1 |
| Home page value icon | empty | 4 | 1 |
| Icon link block | missing | 4 | 1 |
| Photo gallery on a kindergarten page | missing | 10 | 7 |
| Picture placed in page text with the editor | empty | 2 | 2 |
| Picture tag with no file (bottom photo not set) | empty | 19 | 19 |
| Picture typed into page text | empty | 8 | 2 |
| Picture typed into page text | text | 7 | 2 |
| Values picture (Vision Purpose & Values page) | missing | 4 | 1 |

## Alt words in use

- "Inpsired Kindergartens": 74 pictures on 74 pages. File: /images/inspired-kindergartens-logo.svg
- "facebook": 74 pictures on 74 pages. File: /images/facebook-icon_white.png
- "Kindergarten": 1 pictures on 1 pages. File: /assets/Uploads/Papamoa-Kindergarten-Photo-1.jpg
- "Enrolment Enquiry": 1 pictures on 1 pages. File: /assets/Uploads/Waihi-Kindergarten-Photo-2.jpg
- "Whangamata Kindergarten Photo 1": 1 pictures on 1 pages. File: /assets/Uploads/Whangamata-Kindergarten-Photo-1__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.jpg
- "Ladybug icon 72": 1 pictures on 1 pages. File: assets/Uploads/Ladybug-icon-72.png
- "Dragonfly icon 72 01": 1 pictures on 1 pages. File: assets/Uploads/Dragonfly-icon-72-01.png
- "Bee icon 73": 1 pictures on 1 pages. File: assets/Uploads/Bee-icon-73.png
- "Reliever icon": 1 pictures on 1 pages. File: assets/Uploads/Dragonfly-icon-72-02.png
- "Whakamarama Kindergarten Photo 3": 1 pictures on 1 pages. File: /assets/Uploads/Whakamarama-Kindergarten-Photo-3__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.jpg
- "Te Puna Kindergarten Photo 3": 1 pictures on 1 pages. File: /assets/page-images/Te-Puna-Kindergarten-Photo-3__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.jpg
- "Our Philosophy": 1 pictures on 1 pages. File: /assets/Uploads/A-Matua-Icon-01.png
- "Our Curriculum": 1 pictures on 1 pages. File: /assets/Uploads/A-Matua-Icon-02.png
- "Hours and Donations": 1 pictures on 1 pages. File: /assets/Uploads/A-Matua-Icon-04.png
- "Waihi Kindergarten Photo 1": 1 pictures on 1 pages. File: /assets/Uploads/Waihi-Kindergarten-Photo-1__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.jpg
- "Avenues Kindergarten Photo 2": 1 pictures on 1 pages. File: /assets/Uploads/Avenues-Kindergarten-Photo-2__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.jpg
- "Te Puna Kindergarten Photo 2": 1 pictures on 1 pages. File: /assets/page-images/Te-Puna-Kindergarten-Photo-2__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.jpg
- "poster website": 1 pictures on 1 pages. File: /assets/page-images/poster-website-v2__FocusFillWyIwLjAwIiwiMC4wMCIsMTkyMCwxMDgwXQ.png

## Pictures with no alt attribute, page by page

### / (1)

Page: https://inspiredkindergartens.nz/

- line 409, Home page map graphic (main / a.button.button--big.button--yellow): /assets/Uploads/INS7970-Homepage-Map-Graphic-Update-2026-Feb-v2.png

### /about-us/philosophy-and-values (4)

Page: https://inspiredkindergartens.nz/about-us/philosophy-and-values

- line 309, Values picture (Vision Purpose & Values page) (main / li.values-item): /assets/value-goal-images/values-manaakitanga-large__FocusFillWyIwLjAwIiwiMC4wMCIsNTAwLDUwMF0.png
- line 315, Values picture (Vision Purpose & Values page) (main / li.values-item): /assets/value-goal-images/values-kaitiatanga-large__FocusFillWyIwLjAwIiwiMC4wMCIsNTAwLDUwMF0.png
- line 321, Values picture (Vision Purpose & Values page) (main / li.values-item): /assets/value-goal-images/values-whakamana-large__FocusFillWyIwLjAwIiwiMC4wMCIsNTAwLDUwMF0.png
- line 327, Values picture (Vision Purpose & Values page) (main / li.values-item): /assets/value-goal-images/values-whanaungatanga-large-v2__FocusFillWyIwLjAwIiwiMC4wMCIsNTAwLDUwMF0.png

### /find-a-service/find-a-center/hauraki/thames-coast-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/hauraki/thames-coast-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-thames-coast-v2.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/hauraki/waihi-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/hauraki/waihi-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-waihi-v2.png
- line 378, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/Waihi-Kindergarten-Photo-1__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg
- line 382, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/Waihi-Kindergarten-Photo-2__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/hauraki/whangamata-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/hauraki/whangamata-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-whangamata.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png
- line 377, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/Whangamata-Kindergarten-Photo-1__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/mount-maunganui/arataki-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/mount-maunganui/arataki-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-arataki-v2.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/mount-maunganui/gwen-rogers-mount-maunganui-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/mount-maunganui/gwen-rogers-mount-maunganui-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-gwen-rogers.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten (2)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-maunganui.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png

### /find-a-service/find-a-center/murupara/karamuramu-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/murupara/karamuramu-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-karamuramu.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/papamoa/papamoa-coast-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/papamoa/papamoa-coast-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-papamoa-coast.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/papamoa/papamoa-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/papamoa/papamoa-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-papamoa.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png
- line 373, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/Papamoa-Kindergarten-Photo-1__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/papamoa/wairakei-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/papamoa/wairakei-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-wairakei.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/pukehina-2/otamarakau-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/pukehina-2/otamarakau-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-otamarakau.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/avenues-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/avenues-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-avenues.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png
- line 389, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/Avenues-Kindergarten-Photo-2__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/tauranga-central/brookfieldkindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/brookfieldkindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-brookfield-v2.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/maarawaewae-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/maarawaewae-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-maarawaewae.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/matua-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/matua-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-matua.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/maungaarangi-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/maungaarangi-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-maungaarangi.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/maungatapu-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/maungatapu-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-maungatapu-v2.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten (2)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-opeys.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png

### /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes

- line 313, Icon link block (main / a.icons__link): /assets/Uploads/Icons-for-OPEYS-01-v3.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes/patangaroa)
- line 322, Icon link block (main / a.icons__link): /assets/Uploads/Icons-for-OPEYS-02.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes/terehu)
- line 331, Icon link block (main / a.icons__link): /assets/Uploads/Icons-for-OPEYS-03.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes/tohora)
- line 340, Icon link block (main / a.icons__link): /assets/Uploads/Icons-for-OPEYS-04.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes/wheke)

### /find-a-service/find-a-center/tauranga-central/otumoetai-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/otumoetai-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-otumoetai.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/tai-o-fenua (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/tai-o-fenua

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-tai-o-fenua.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

### /find-a-service/find-a-center/tauranga-central/welcome-bay-kindergarten (1)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/welcome-bay-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/Uploads/banner-welcome-bay.png

### /find-a-service/find-a-center/tauranga-west/katikati-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/katikati-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-katikati.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-28-free-hours.png

### /find-a-service/find-a-center/tauranga-west/te-puna-kindergarten (6)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/te-puna-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-te-puna.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png
- line 394, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/page-images/Te-Puna-Kindergarten-Photo-2__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg
- line 398, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/page-images/Te-Puna-Kindergarten-Photo-3__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg
- line 402, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/TePunaKindergarten23April2019-12__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/tauranga-west/whakamarama-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/whakamarama-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-whakamarama.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png
- line 384, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/Whakamarama-Kindergarten-Photo-3__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/te-puke/paengaroa-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/te-puke/paengaroa-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-paengaroa.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png
- line 379, Photo gallery on a kindergarten page (main / div.gallery-image): /assets/Uploads/IMG-0358-v2__FocusFillWyIwLjAwIiwiMC4wMCIsODc1LDU4MF0.jpg

### /find-a-service/find-a-center/te-puke/te-puke-kindergarten (3)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/te-puke/te-puke-kindergarten

- line 297, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/banner-te-puke.png
- line 301, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-100-percent-trained-v2.png
- line 305, Banner at the top of a kindergarten page (main / div.hero-slider-image): /assets/banners/bannerZ-30-free-hours-v2.png

## Pictures with an empty alt, page by page

### / (4)

Page: https://inspiredkindergartens.nz/

- line 423, Home page value icon (main / a.home-introduction-item-link): /assets/Uploads/INS3984-Icons-100x100px1.png (inside a link to /home/education-subpage)
- line 432, Home page value icon (main / a.home-introduction-item-link): /assets/Uploads/INS3984-Icons-100x100px2.png (inside a link to /home/environment)
- line 441, Home page value icon (main / a.home-introduction-item-link): /assets/Uploads/INS3984-Icons-100x100px3.png (inside a link to /home/community)
- line 450, Home page value icon (main / a.home-introduction-item-link): /assets/Uploads/INS3984-Icons-100x100px4.png (inside a link to /home/affordability)

### /about-us/about-us (1)

Page: https://inspiredkindergartens.nz/about-us/about-us

- line 310, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /about-us/news (1)

Page: https://inspiredkindergartens.nz/about-us/news

- line 305, Picture tag with no file (bottom photo not set) (main / span.color--blue): (no file)

### /about-us/our-team (1)

Page: https://inspiredkindergartens.nz/about-us/our-team

- line 530, Picture tag with no file (bottom photo not set) (main / p.our-team-item-email): (no file)

### /about-us/philosophy-and-values (1)

Page: https://inspiredkindergartens.nz/about-us/philosophy-and-values

- line 337, Picture tag with no file (bottom photo not set) (main / p.values-item-paragraph): (no file)

### /about-us/policiesandprocedures (1)

Page: https://inspiredkindergartens.nz/about-us/policiesandprocedures

- line 311, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /about-us/privacy-policy (1)

Page: https://inspiredkindergartens.nz/about-us/privacy-policy

- line 321, Picture tag with no file (bottom photo not set) (main / (no class nearby)): (no file)

### /employment-and-careers/how-to-apply/how-to-apply-kindergarten (1)

Page: https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/how-to-apply-kindergarten

- line 434, Picture tag with no file (bottom photo not set) (main / div.element.fullimage.margin-top--none.margin-bottom--none.padding-top--none.padding-bottom--none.background--white): (no file)

### /employment-and-careers/how-to-apply/how-to-apply-kindergarten-2 (2)

Page: https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/how-to-apply-kindergarten-2

- line 314, Full image content block (main / div.element.fullimage.margin-top--none.margin-bottom--none.padding-top--none.padding-bottom--sm.background--white): /assets/Uploads/Snail-stripA-02-v5.png
- line 387, Full image content block (main / div.element.fullimage.margin-top--none.margin-bottom--none.padding-top--none.padding-bottom--none.background--white): /assets/Uploads/Timelime-working2-01.png

### /employment-and-careers/how-to-apply/how-to-apply-kindergarten-3 (1)

Page: https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/how-to-apply-kindergarten-3

- line 404, Full image content block (main / div.element.fullimage.margin-top--none.margin-bottom--none.padding-top--none.padding-bottom--none.background--white): /assets/Uploads/Timeline-01-v2.png

### /employment-and-careers/how-to-apply/placement-holder (1)

Page: https://inspiredkindergartens.nz/employment-and-careers/how-to-apply/placement-holder

- line 305, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /employment-and-careers/vacancies (1)

Page: https://inspiredkindergartens.nz/employment-and-careers/vacancies

- line 312, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten

- line 320, Picture typed into page text (main / div.sales-content): /assets/Uploads/A-Matua-Icon-01.png (inside a link to /find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten/our-philosophy/)
- line 323, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-02.png (inside a link to /find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten/our-programme/)
- line 326, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-03.png (inside a link to /find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten/hoursandfees/)
- line 329, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-04.png (inside a link to /find-a-service/find-a-center/mount-maunganui/maunganui-all-day-kindergarten/faqs/)

### /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten (4)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten

- line 325, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-03.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/hoursandfees-2/)
- line 328, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-01.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-philosophy-2/)
- line 331, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-02.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/our-programmes/)
- line 334, Picture typed into page text (main / (no class nearby)): /assets/Uploads/A-Matua-Icon-04.png (inside a link to /find-a-service/find-a-center/tauranga-central/opeys-all-day-kindergarten/faqs-2/)

### /find-a-service/find-a-center/tauranga-west/katikati-kindergarten/katikaiway (2)

Page: https://inspiredkindergartens.nz/find-a-service/find-a-center/tauranga-west/katikati-kindergarten/katikaiway

- line 299, Picture placed in page text with the editor (main / div.page-divider): /assets/Kati-KaiWay__ResizedImageWzMwMCwxNTFd.jpg (title "Kati KaiWay")
- line 307, Picture tag with no file (bottom photo not set) (main / img.leftAlone.ss-htmleditorfield-file.image): (no file)

### /home/affordability (1)

Page: https://inspiredkindergartens.nz/home/affordability

- line 315, Picture tag with no file (bottom photo not set) (main / (no class nearby)): (no file)

### /home/community (1)

Page: https://inspiredkindergartens.nz/home/community

- line 305, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /home/education-subpage (1)

Page: https://inspiredkindergartens.nz/home/education-subpage

- line 310, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /home/environment (1)

Page: https://inspiredkindergartens.nz/home/environment

- line 310, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /information/faq-kindergarten (1)

Page: https://inspiredkindergartens.nz/information/faq-kindergarten

- line 392, Picture tag with no file (bottom photo not set) (main / (no class nearby)): (no file)

### /information/gosh-faq (2)

Page: https://inspiredkindergartens.nz/information/gosh-faq

- line 299, Picture placed in page text with the editor (main / (no class nearby)): /assets/Boy_balloon_logo__ResizedImageWzI1NiwzNzNd.png (title "Boy balloon logo")
- line 307, Picture tag with no file (bottom photo not set) (main / img.leftAlone.ss-htmleditorfield-file.image): (no file)

### /information/press-releases (1)

Page: https://inspiredkindergartens.nz/information/press-releases

- line 310, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

### /information/thames-coast-kindergarten-faq (1)

Page: https://inspiredkindergartens.nz/information/thames-coast-kindergarten-faq

- line 444, Picture tag with no file (bottom photo not set) (main / span.EOP.SCXW5019714.BCX0): (no file)

### /training/training (1)

Page: https://inspiredkindergartens.nz/training/training

- line 305, Picture tag with no file (bottom photo not set) (main / div.page-divider): (no file)

## Background pictures set in a style attribute

These are not `<img>` tags and cannot carry an alt text.

- a.home-service_button.button.button--big.button--full: /assets/Uploads/INS7970-Homepage-Map-Graphic-Update-2026-Feb-v2.png on 1 pages (/)
- div.banner-slide: /assets/homebanners/ImInspired.jpg on 1 pages (/)
- main.main:    on 6 pages
- main.main:  /assets/background-images/background__FocusFillWyIwLjAwIiwiMC4wMCIsMTM2Niw3Njhd.jpg  on 6 pages
- main.main:  /assets/background-images/employment__FocusFillWyIwLjAwIiwiMC4wMCIsMTM2Niw3Njhd.jpg  on 3 pages
- main.main:  /assets/background-images/information__FocusFillWyIwLjAwIiwiMC4wMCIsMTM2Niw3Njhd.jpg  on 8 pages
- main.main: /assets/Uploads/pattern003B.png on 18 pages
- main.main: /assets/background-images/background__FocusFillWyIwLjAwIiwiMC4wMCIsMTM2Niw3Njhd.jpg on 2 pages (/about-us/our-team , /about-us/philosophy-and-values)
- main.main: /assets/background-images/contact__FocusFillWyIwLjAwIiwiMC4wMCIsMTM2Niw3Njhd.jpg on 3 pages
- main.main: /assets/background-images/service__FocusFillWyIwLjAwIiwiMC4wMCIsMTM2Niw3Njhd.jpg on 27 pages
- section.home-map: /assets/Uploads/INS7970-Homepage-Map-Graphic-Update-2026-Feb-v2.png on 1 pages (/)

## Drawings (svg) in the source

- header / a.primary-navigation-facebook, no title, aria-label or aria-hidden, inside a link to https://facebook.com/Inspiredkindergartens/?__tn__=CH-R: on 74 pages
- main / div.sales-content-open-link, no title, aria-label or aria-hidden: on 26 pages
