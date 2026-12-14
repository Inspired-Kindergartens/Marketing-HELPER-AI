# Website folder

Everything about the public website, https://inspiredkindergartens.nz: the wiki the AI answers from, its search index, and the raw results of each audit.

| Folder | What it holds | Master copy? |
| --- | --- | --- |
| `wiki/` | The wiki pages, as Markdown text | Yes. Edit these. |
| `pages/` | A copy of the words on every page of the live website, one file per page with its address | No. Re-read from the website weekly; not in git. |
| `rag/website-wiki.sqlite` | The search index (RAG database) built from the wiki and the page copies | No. Rebuilt from `wiki/` and `pages/`; not in git. |
| `audit/<date>/` | Raw results of one audit: `report.txt`, `site.json`, `pages.json`, `resources.json`, `speed.json`, phone screenshots | Yes, as the record of that date. |

The search index is a SQLite file of its own. It is not part of the Marketing Helper app's PostgreSQL database and shares nothing with it.

The app's AI chats read this knowledge base: ask Beep Beep in General Chat, for example "show me all of the webpages that show our fees".

Start reading at [wiki/index.md](wiki/index.md). The first audit's findings start at [wiki/audit/2026-12-11-summary.md](wiki/audit/2026-12-11-summary.md). Where every kind of data is kept is in [wiki/data/where-data-is-stored.md](wiki/data/where-data-is-stored.md).

## Commands

Run from the project folder.

```
npx tsx scripts/website-kb.mts pages            re-read the live website's pages, then rebuild the index
npx tsx scripts/website-kb.mts index            rebuild the search index from wiki/ and pages/
npx tsx scripts/website-kb.mts search "..."     see what a question finds
npx tsx scripts/website-kb.mts answer "..."     the page list a "which pages ..." question gets
npx tsx scripts/website-kb.mts eval             check the search with known questions
npx tsx scripts/website-audit.mts crawl         run a new site audit
```

More in [wiki/reference/how-this-wiki-works.md](wiki/reference/how-this-wiki-works.md).
