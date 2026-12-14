# Website wiki: start here

This wiki is the in-house record of the public website, https://inspiredkindergartens.nz. It holds what the site is, what each audit found, which areas are a concern, and where every piece of data about it is stored. The AI reads it through a search index (RAG), so an answer about the website comes from these pages and not from guesswork.

## What the wiki covers

- The site profile: platform, hosting, sections, the 26 kindergarten pages, forms and outside services. See `site/site-profile.md`.
- Where data is stored: this folder, the search index, the audit files, the website's own data and the marketing app's data. See `data/where-data-is-stored.md`.
- Audits: one set of pages per audit date, named with the date. The first audit is 2026-12-11. Start with `audit/2026-12-11-summary.md`.
- Health checks: what each metric means, the pass mark, and when to flag it as a concern. See `reference/health-checks.md`.
- How to re-run an audit and rebuild the index. See `reference/how-this-wiki-works.md`.

## How to read an audit finding

Every finding says what was observed, at which full page address, and on what date. It states facts only: what is in the site's public code or what was measured from outside. It does not say where something is changed, who can change it, what caused it or what effect it has, because the audit cannot see inside the CMS, the template files or the server. Anything useful that was not checked is listed in a line starting "Not verified:". A finding describes the site on its date only. Before telling someone a problem still exists, check the newest audit date in the wiki, and say that date.

## Severity words used in this wiki

A severity is a label given by the rules in `reference/health-checks.md`. It is not a measured effect.

- Critical, High, Medium, Low: the label the rule for that check gives.
- Pass: checked, and the rule was met. Passes are recorded too, so a question such as "is our certificate valid?" has an answer.
