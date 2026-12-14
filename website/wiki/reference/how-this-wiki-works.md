# How the website wiki and its search index work

How to add to the wiki, rebuild the search index, and run a new audit of inspiredkindergartens.nz. All commands are run from the project folder, `D:\iK\Marketing-HELPER-AI`.

## Adding or changing a wiki page

Wiki pages are Markdown text files under `website/wiki/`. The folder a page is in is its category: `audit`, `site`, `data` or `reference`. To add knowledge, create or edit a `.md` file, then rebuild the index.

Write each page so the search can find it: start with one `# Title`, put each separate fact or finding under its own `## Heading` that names the thing (for example "## No page has a meta description"), and keep the rule, the figure and the date in that same section. A section should make sense when read alone, because the AI is given sections, not whole pages.

## Rebuilding the search index

Run `npx tsx scripts/website-kb.mts index`. It reads every page under `website/wiki/`, cuts each into heading-sized chunks, turns each chunk into an embedding with the local help search model, and writes the result to `website/rag/website-wiki.sqlite`. Unchanged pages are skipped, deleted pages are removed. It needs Ollama to be running. If Ollama is not running, the text is still indexed for keyword search and the embeddings are added on the next run.

`npx tsx scripts/website-kb.mts status` shows how many pages and chunks the index holds.

## Searching the wiki

`npx tsx scripts/website-kb.mts search "which pages have no meta description"` prints the chunks a question finds, with their scores. `npx tsx scripts/website-kb.mts ground "..."` prints the exact text an AI chat would be handed. `npx tsx scripts/website-kb.mts eval` runs a set of questions with known answers and reports how many found the right passage: run it after changing a wiki page or the search code.

The search combines three signals: meaning (the embedding), keywords (BM25 scoring) and exact two-word phrases. It returns nothing when a question is unrelated to the website.

## Running a new audit

1. `npx tsx scripts/website-audit.mts crawl` reads the whole site and writes `site.json`, `pages.json`, `resources.json` and `report.txt` into `website/audit/<today's date>/`. It takes about three minutes and only reads public pages.
2. `npx tsx scripts/website-speed.mts website/audit/<date> https://inspiredkindergartens.nz home find-a-service/find-a-center find-a-service/find-a-center/tauranga-west/te-puna-kindergarten contact-us/enrolment-enquiry information/faq-kindergarten` loads the key pages in headless Chrome as a phone and a desktop and writes `speed.json` and screenshots.
3. `npx tsx scripts/website-audit.mts evidence https://inspiredkindergartens.nz/ website/audit/<date>` writes the evidence pages (`audit/<date>-evidence-*.md`): the exact address, link text or picture behind every finding.
4. Write the findings as new wiki pages, following the "Facts only" rules in `reference/health-checks.md`. Every finding must say where it is: the full page address and the exact code or words observed. Write nothing that was not checked; list what was not checked in a "Not verified:" line. Name the pages named with the new date (for example `audit/2027-03-01-summary.md`). Keep the old audit pages: they are the history that shows what has been fixed.
4. Rebuild the index.

## The code

- `scripts/website-audit.mts`: the site crawl and report.
- `scripts/website-speed.mts`: the page speed test.
- `scripts/website-kb.mts`: index, search and test commands.
- `src/website-kb/store.ts`: the index and search code. It exports `buildWebsiteGrounding`, which returns wiki excerpts as text ready to hand to an AI chat.

## Connection to the Marketing Helper app

Since 2026-12-11 the app's AI chats read this knowledge base. General Chat answers website questions from the wiki and from the copy of the live pages. A "which pages ..." question, such as "show me all of the webpages that show our fees", is answered with a complete list written by the app itself. The dashboard chat answers website questions more briefly, when the question names the website. There is no separate page for the wiki in the app.

## The copy of the live website's pages

`website/pages/` holds the words of every page of inspiredkindergartens.nz, one Markdown file per page, each starting with the page's address and the date it was read. `npx tsx scripts/website-kb.mts pages` re-reads the site and rebuilds the index. The app does the same by itself once a week. These files are a copy: do not edit them, edit the website.

`npx tsx scripts/website-kb.mts list "which pages mention enrolment"` prints every live page that matches. `answer "..."` prints the finished list the chat would give.
