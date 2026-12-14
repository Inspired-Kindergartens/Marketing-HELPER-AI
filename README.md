# Marketing Helper AI

```text
                                                                                                                         
                          ^.                                                   nwwmmmZZC_   :nUUYYYn !vUUYYYUJUUUYvi     
                          ;]                                                   0$$$$$$$$$U }%$$$$$$ax@$$$$$$$$$$$$$$Q.   
                           j|                                                  0$$$$$$$$$%<&$$$$$$$W%$$$$$$$$$$$$$$$$X   
                            n?                                                 0$$$$$$$$$$W$$$$$$$$$$$$$$$$$$$$$$$$$$Wl  
                            >b<                                                0$$%?  u@$$$$$Bt^^""a$$8?^^""b$$&,<#$$$\  
                            .cb_        '>vZC"',I!il:^'.                       0$$%?  ^B$$$$$ol    k$$w`    d$$&. +@$$Y  
                             :hbt{jz0##MMkbcQm###o##**a*#M&hUx<.               0$$B0cco$$@c@$@pXXXcr$$@0XXXnb$$&. ;B$$J  
                            .fM8&&&a*bQu/k*o#*&&W&WW&M&&W&WW#kddqn:            O$$$$$$$$$0.d@$$$$$8'*$$$$$$*k$$&. t$$$v  
                          !p%&*#dwwuLaW&WMW&&M8&&8888%%&zl^                    O$$$$$$$$$Q.X@$$$$$&'m@$$$$$*k$$@*#@$$@]  
                      .{Q*#booOQLa&&&8&&888&888888WJ1^                         O$$$$$$$$$@X@$$$$$$&\@$$$$$$*k$$$$$$$$b,  
                    lwho*00udW88%%%8%%%%%%%%8&#O[.                l<i"         O$$%?  .#$$$$$Bt""""o$$8]""""b$$$$$$$@}   
                   "mQrb*W88%%%BBB%%8%%%%%&q<.                   ~pB@%O>       O$$%-   Q$$$$$oI   '8$$m`    b$$$$$$#!    
                 iZa&W&&8%BBBBBBBB%8%%&w("                       +#$Mmbqj ^    O$$BX//f%$$$$$@0rrrr%$$BYrrrj#$$&:"`      
               ;wWMM&88%%B%B%%%%%88*UI                           iLwdB$@Wr]`   O$$$$$$$$$$@$$$$$$$$$$$$$$$$$$$$W.        
             .U##WW&%%%%%%%%%%%8W('                               [W@$$$@m_?   O$$$$$$$$$@_8$$$$$$$#B$$$$$$$$$$W.        
            _a**M8%%%88%%%888a\"                                  ^w@@@@8p+'   O$$$$$$$$$j -W$$$$$$k\B$$$$$$$$$W.        
           t#**M8%%8888&&&#X,                                       tOZZwL`i   ;!ii>><<!     +11))([ .-11))(){{}         
         .C###W8%8888&&Wb>                                           .[n~ ?<                                             
         cah*W8888&W&Wv"                                                ILU.   ^,,""""^'                    ..           
       .z**#W8&&W&W*\                                                 ~m#k`    0$$$$$$$$8> ,q$$$$$$wi#$$$$$$$$$$$$$dI    
       {a*MWW8W&&#1                                               .lUMM*L      0$$$$$$$$$a^h$$$$$$$w#$$$$$$$$$$$$$$$$~   
       Lb#W&&88Wr                   ';(vjn|>                   `>Jo&MM&f.      0$$$$$$$$$@w@$$$$$$$@$$$$$$$$$$$$$$$$$q^  
      ;ok*&888b!                 ljk@&Ovj}]<               ',{C#&&knoai        0$$@p00&$$$$$$@MkhhhB$$@*khhhB$$Bk*@$$B~  
      [kh#M8&q^                ^COX!                    ^~\a88&WC.n&1          0$$%?  "B$$$$$a;    M$$Z'    o$$*  X$$$f  
      \oaa#&wl<                "<"                  "[xmM&88Wv!{p&f'           0$$%?  )@$$%$$W+    p$$h,    o$$*  <@$$c  
      ]oha*a?`"[[        ";`                    .;tO#888&wj;1mJ_1              O$$$$$$$$$*~B$$$$$$#~B$$$$$$bo$$*  }$$$n  
      ^kdoop~    .`i-<nvL0cz?>.            .'`}a&8888#x',JkC'}l                O$$$$$$$$$) /@$$$$$# U@$$$$$bo$$#`IW$$@{  
       )-ca#Lt/ucrzUYULJUXzuXc|'        '(LoW&88Wv+^+Cap{+J}`                  O$$$$$$$$$&~8$$$$$$#lB$$$$$$bo$$$$$$$$*;  
       "]_v*L|XuvXvcncu()<-,      "_|Z#88&888%88cdWmLtXQJ?                     O$$@qQQO@$$@$$@Whhhwb$$@#hhhQo$$$$$$$$c   
        '|1mam".".       .'`"}Z*&888&W&8888&W&W&WWWMqo0J`                      O$$%-   0$$$$$a;   ^%$$Z'    *$$$$$$@0    
         '}*M#aqYvzUQqbh*MMMWW&W&W&&WWWWMMMWMMWhh*ppkY:                        O$$%-   k$$$$$M>   ,B$$b^    *$$%OOv!     
            <Y#WW##M*#*M#M#MM#*#WoM####WM*oaqbdphOCr`                          O$$$@@@@$$$$$$$$$$$$$$$$$$$$$$$$o         
                lnd*MMWM#WMMMMWWWMohmn~:>}()?>:'                               O$$$$$$$$$@h@$$$$$$$@@$$$$$$$$$$o         
                      .`^",""^`.                                               O$$$$$$$$$b^O@$$$$$$Ob$$$$$$$$$$o         
                                                                               Xhhhaaaahc` 'r#888%%L^YM888%%8&8k         
                                                                                                                         
```

Marketing Helper AI is a local Fastify dashboard for reading childcare centre demand, capacity, waitlist quality, Meta advertising coverage, and Google Analytics traffic in one place.

The app is designed to answer practical marketing and enrolment questions:

- Which centres have space that needs attention?
- Which centres have demand but may not need more advertising?
- Which waitlists are healthy, stale, or distorted by older children?
- Which Meta ads are active, learning, blocked, or no longer needed?
- Which website pages are getting attention from families?

The dashboard is local-only. `src/server.ts` refuses to start on a non-local host, so it is intended for internal analysis rather than public hosting.

## Main Data Sources

- **Infocare** supplies open centres, enrolled children, waiting list children, licence capacities, bookings, starting dates, leaving dates, birth dates, and waitlist application dates where available.
- **Manual capacity overrides** fill missing Infocare licence capacity values, including optional under-2 and over-2 capacity splits.
- **Infocare attendance, roster and staff lists** supply Enrolment Quality's monthly bookings and staffing (read-only).
- **Meta Ads** supplies campaign/ad/ad set status, spend, results, impressions, budgets, and end dates.
- **Google Analytics** supplies site totals and page-level traffic for the selected range.
- **Ministry of Education ECE directory** (data.govt.nz) and **competitor websites** supply Sector Insight's centre list, promotions, meals and transport; **ERO review pages and report PDFs** (ero.govt.nz) supply approximate opening dates.

## Running The App

Install dependencies and generate the Prisma client:

```bash
npm install
npm run prisma:generate
```

Run database migrations:

```bash
npm run prisma:migrate
```

Start the local server:

```bash
npm run dev
```

Beep Beep works out of the box with the built-in dashboard reasoning engine. To add an optional local language model runtime:

```bash
npm run ai:setup
```

Check whether the local model runtime is installed, reachable, and has the configured model:

```bash
npm run ai:doctor
```

Build and run the compiled server:

```bash
npm run build
npm start
```

Run the compiled server persistently, with automatic restart after failures:

```bash
npm run run:build
```

Start the compiled server in a background supervisor:

```bash
npm run server:background
```

Install the logon task that keeps the server running (`Marketing Helper AI Server`):

```bash
npm run server:install
```

Run this from the Windows account that should own the server, because the task is registered for the current user. It launches `scripts/run-build-persistent.cmd` through `conhost.exe --headless`, so no console window appears. Output goes to `.persistent-server.log`, or to `.persistent-server-fallback.log` if that file is locked. A detached Ollama process can hold the lock after the server's process tree is killed.

By default the app runs on `http://127.0.0.1:3000`.

Useful checks:

```bash
npm test
npm run typecheck
```

## Main Pages

The landing page links to the main local tools:

- **Marketing** (`/app`) - Infocare analytics, waitlist quality, Meta Ads, Google Analytics, and the dashboard-specific AI panel.
- **Tasks** (`/tasks`) - local task and project tracking.
- **Info Sheets** (`/one-pager`) - the one-page PDF flyer for each kindergarten, from one shared template, with editable text and photos. Main landing tile. See [Info Sheets](#info-sheets).
- **General Chat** (`/chat`) - a general-purpose local AI chat with retained conversations and groups. Secondary landing row, after Sector Insight.
- **Image Generator** (`/image-generator`) - AI pictures for print (300 dpi) or the screen (72 dpi), from a description or an uploaded photo. Main landing tile, where Communications was. See [Image Generator](#image-generator).
- **Communications** (`/comms`) - Postmark, Mailchimp, Formstack, and communications-focused AI help. First in the secondary landing row.
- **Job Descriptions** (`/jd`) - AI-drafted website vacancy blurbs and PDF job descriptions per kindergarten.
- **Budget** (`/budget`) - the marketing budget per financial year: subscriptions, purchases, desire spends, totals and predictions, year-over-year, PDF. Main landing tile. See [Budget](#budget).
- **Things To Know** (`/wiki`) - the marketing team wiki; articles are AI-categorised and ground the AI chats. Secondary landing row, after Sector Insight.
- **Code Snippets** (`/snippets`) - reusable code (tracking tags, embeds, email HTML) with one-click copy and an AI snippet helper.
- **Links** (`/subscriptions`) - categorised links, such as the services the team subscribes to and the newsletter links under the "Panui Tools" category (no AI chat). Shown as "Links"; the route, tables and code still use the original name "Subscriptions".
- **Sector Insight** (`/sector`) - competitors and other ECE services with their promotions, meals and transport, a monthly crawler, and an AI chat that answers from the exact matching rows. See [Sector Insight](#sector-insight).
- **Centre Staff** (a dialog on the landing page, not a page) - **Upload** replaces the workbook that says which Senior Teacher looks after each kindergarten (only its `Kindergarten` and `Key Senior Teacher` columns are read, and the app works without it); **Download** is a PDF of every kindergarten's head teacher, administrator and other staff. See [Kindergarten Contacts](#kindergarten-contacts). Opened from the landing page footer, alongside Infocare Login, Restart server and Back up data.
- **Infocare Login** (`/settings/infocare`) - write-only form to change `INFOCAREUSER`/`INFOCAREPASS`. See [Credentials And Secrets](#credentials-and-secrets).
- **Read Me** (`/readme`) - the plain-language user guide, rendered from `docs/USER-GUIDE.md`.

### Documentation

There are two readmes, and every change to the app should update both:

- `README.md` (this file) - the technical readme for the repository.
- `docs/USER-GUIDE.md` - the user guide shown by the landing page's **Read Me** button, in simple language with links to each page.

## Styling And Themes

All styling lives in two stylesheets, linked from every page head in this order:

- `src/ui/app.css` (`/app.css`) - the **Default** theme (the original dark, square, uppercase look) and every layout rule.
- `src/ui/themes.css` (`/themes.css`) - the **Light** and **Dark** themes. They apply only while the root element carries `data-theme="light"` or `data-theme="dark"`; with no attribute the page is the Default theme.

There is no inline styling in the markup. Values that come from data are passed as `data-*` attributes and read by CSS with typed `attr()` (Chrome/Edge 133+): `data-percent` (waitlist threshold bars, Google Analytics bars), `data-position` (Gantt bars) and `data-chart-rows` (recent-demand chart height). Task description/note fields and the JD blurb editor grow to fit their content with CSS (`field-sizing: content`), not script. Two inline styles remain on purpose, both for content that leaves the app: the Postmark RSS item (RSS readers ignore our stylesheet) and the wiki's copy-to-clipboard HTML (Word and Outlook ignore stylesheets).

`app.css` is organised as:

1. **Tokens** on `html`: colours, font sizes, and theme hooks (`--radius-*`, `--shadow-*`, `--text-transform-label`, `--color-panel-title`, warning/danger alert tones, chart colours). The Default values reproduce the original look exactly; themes change the look by overriding tokens.
2. **Base** element, panel and button rules.
3. **Shared building blocks** - classes for patterns that recur across pages, applied in the markup next to the component class:
   - surfaces: `card` (+ `card--inset`, `card--quiet`), `stat-tile`, `note-box`, `panel--scroll`
   - headings: `section-header`, `section-title`, `subheading`
   - tables: `table-frame` (+ `table-frame--scroll`), `data-table`, `data-table__numeric`
   - lists: `list-row`, `badge` (+ `badge--warning`, `badge--accent`)
   - forms: `field-label`, `form-control` (+ `form-control--sm` for the compact Tasks fields)
   - buttons (size/layout only - colour always comes from the standard button): `button-sm`, `button-md`, `button-icon`, `button-remove`, `button-danger`
   - rich text: `rich-text` (+ `rich-text--editable`), `format-toolbar`
   - utilities: `flex`, `inline-flex`, `grid`, `flex-col`, `flex-wrap`, `items-*`, `justify-*`, `gap-4`...`gap-16`, `min-w-0`, `nowrap`, `text-small`, `font-strong`, `label-case`, `text-body`/`text-strong`/`text-muted`/`text-ghost`/`text-empty`/`text-accent`
4. **Component rules** per page, holding only what is specific to each component.
5. **Shared states** last (`.button-danger:hover`), so they win over component hovers.

`themes.css` holds one token block per theme (Light, Dark) and a shared block of shape and type refinements for both (rounded corners, soft shadows, sentence-case labels, focus rings). Its selectors use `:where()` so `app.css`'s more specific rules still apply. The waitlist charts read their colours from the same tokens (`--color-chart-grid`, `--color-chart-text`, `--color-wait-*`) when they render, so they follow the active theme.

### Modals keep what was typed

Every modal that closes on a backdrop click follows the same two rules:

- **A backdrop click only counts if it starts on the backdrop.** Each handler records where `pointerdown` landed and closes only when the `click` target is the backdrop too. Without this, selecting text inside the modal and releasing outside it fires a `click` on the dialog (the common ancestor) and closes it.
- **A dismissal (backdrop click or Esc) never clears the fields.** Only a button does: Cancel/Close, or a submit once the request has used the text.
  - Wiki, Code Snippets, Links create dialogs: `closeCreateDialog(keep)`; the backdrop passes `true`, Cancel resets the form. `onBackdropClick(dialog, close)` is the shared handler in each script.
  - Budget dialogs (`openDialog`): the dialog carries `data-budget-draft` (the row id and prefill values). Reopening for the same thing skips the reset and refill; Cancel and a successful save remove the attribute.
  - Info Sheets: the generate and regenerate dialogs carry `data-draft` (the slot, or `slot:action`). Regenerate still resets the form and restores only the request and option, so `containsRealChildren` is always blank and the question is asked again. The crop dialog uses the same `pressedOn` check, so dragging the crop box off the modal does not close it.
  - Meta note modal (`openMetaNoteModal`): it is rebuilt on each open, so unsaved text is held in `metaNoteDrafts` by notification id. `closeMetaNoteModal(true)` (the Close button) discards it; a saved note empties the box.

### Choosing a theme (`src/ui/theme.ts`)

- The **Look** drop-down (Default / Light / Dark) sits at the end of the landing page footer.
- The choice is stored per browser in `localStorage` under `marketing-helper-theme` (no entry = Default), so each person's computer remembers its own look.
- `THEME_HEAD_SCRIPT` sits in every page `<head>` right after the two stylesheet links. It sets `data-theme` before the body is drawn, so a page never flashes the wrong look. It also defines `window.setAppTheme(theme)` (used by the drop-down) and follows a change made in another tab through the `storage` event.
- Every change fires a `themechange` event on `document`; the waitlist charts destroy and redraw themselves on it, so an open dashboard picks up the new colours.

## Sector Insight

`/sector` (landing tile next to **Links**) holds every competitor and other early childhood service around Inspired's centres, with their promotions/incentives, meals and transport.

### Data model (`prisma/schema.prisma`)

- `SectorCentre` - one service. `eceId` is the Ministry of Education licence number (unique; null for a centre only known from the CSV). Directory fields (type, ownership, address, district, coordinates, licensed / under-2 places, roll, 20 Hours ECE) are refreshed every update; `operator`, `website`, `promotionUrl`, `meals`/`providesMeals`, `transport`/`providesTransport` (null = not known) and `notes` are editable. Opening-date fields (`opened*`, `eroCheckedAt`) come from ERO, see 4a below. `isOwn` is set when the licence number equals an Inspired `CentreReference.licenseNumber`; own centres get operator "Inspired Kindergartens" and are excluded from every competitor count. `inDirectory = false` with an `eceId` means the service has dropped out of the directory (closed/relicensed).
- `SectorPromotion` - per centre, unique on `(centreId, text)`; `category` (free_period / discount / free_hours / gift / other), `origin` (csv / crawl / manual), `active`, `firstSeenAt` / `lastSeenAt` / `endedAt`.
- `SectorCrawlRun` - one update: trigger, status and counts, shown in the page's Update History.

### Sources and the update (`src/sector/sync.ts`)

1. **Ministry of Education ECE directory** (`src/sector/ece-directory.ts`) via the data.govt.nz CKAN datastore API (dataset `directory-of-educational-institutions`, the `ecedirectory` resource, refreshed daily). Scope: `Regional_Council = Bay of Plenty Region`, plus every service in the territorial authorities of Inspired centres outside it (Hauraki, Thames-Coromandel).
2. **CSV seed** (first run only, when the table is empty): the newest `docs/Bay_of_Plenty_ECE_Competitor_Promotions_*.csv`. Excel saves it as Windows-1252; `decodeCsvBytes` maps the 0x80-0x9F block itself because Node's `TextDecoder("windows-1252")` decodes it as Latin-1. The export turned macron vowels into `?`, which `namesMatch` treats as a one-letter wildcard, so rows link to their directory entry and take its correctly spelled name. "Unverified" operators are stored as `""`.
3. **Directory refresh**: updates linked services, links CSV-only rows that turn out to be a directory service (same town, loose name match), adds new services, and marks missing ones `inDirectory = false` (only when the pull returned at least 100 services). Unverified centres whose name starts with a group's shared opening ("BestStart …", "Busy Bees …"; two words, or one distinctive word) are filed under that group. Centres with no website get their group's most common website, else their email domain when it isn't a free-mail provider.
4. **Website crawl**: centres are grouped by URL (`promotionUrl`, `website`), so a group page shared by 30 centres is read once. Per site: robots.txt honoured, one request at a time with a delay, the page plus up to three same-site links about offers/fees/meals/transport. `src/sector/page-text.ts` builds a ≤7,000-character excerpt from the visible text **and** embedded JSON payloads (Nuxt `__NUXT_DATA__` devalue arrays are unflattened; BestStart renders its offers that way). An offer listing participating centres is kept only if one of ours is listed, and says which. On a group's "find a centre" page each of our centres' own lines ("Busy Bees Katikati / 20 Hours ECE / Meals provided") are kept as a window.
5. **Extraction** (`src/sector/extract.ts`): `runLocalJson` (`src/ai/client.ts`) calls Ollama with a JSON schema, `think: false`, temperature 0. The reply is then checked: every number and most words of an offer must be on the page (`isSupportedByPage`), ended/past offers and the plain government 20 Hours ECE are dropped, hedged statements ("some centres provide meals") are ignored, and on a centre list meals/transport only apply to a centre whose own window mentions them.
4a. **Opening dates** (`src/sector/ero.ts`, between the directory refresh and the website crawl): neither the MoE directory nor ERO publishes an opening date, so each licensed centre's ERO institution page (`https://www.ero.govt.nz/institution/<eceId>/report`, any slug works) is read one request at a time, and so is its report PDF when there is one (since mid-2025 the report body is only in the PDF; text via `extractPdfText`). Guidance PDFs (framework, rubric) are skipped, and redirects are followed only within ero.govt.nz. The best clue wins: `stated` (the service — by name, or as "the service / centre / it" — "opened / was established / licensed in [Month] YYYY"; a building, room, team or re-licensing doesn't count, and a stated year later than an older ERO report is ignored), then `first-review` ("First ERO review/report of the service": the report's date), then `earliest-review` (the oldest month-year in "Most recent ERO report(s)", the Past Reports list, the heading, or "the 2018 ERO report"), then `no-review` (the page 302s to `/review-reports`). A governing-organisation page (BestStart and others) gives nothing. Kindergarten associations and some groups (Central Kids, Inspired, Evolve) have no page per centre at all, so after each pass `clearGroupReviewedAsRecent` keeps `no-review` only from `recentLicenceThreshold` up: the lowest `eceId` that ERO itself dates (`stated` / `first-review`) to the last 3 years, since licence numbers are issued in order. Below that, the basis is cleared with the evidence "reviewed as part of its group". Stored as `openedYear`, `openedMonth`, `openedBasis`, `openedEvidence` (shown on hover) and `eroCheckedAt`. ERO only shows the latest report, so `mergeOpening` keeps the better reading, and an older report date always wins. `stated` and `first-review` are final and not fetched again; the rest are re-read every update (~400 centres at first, under an hour, mostly the report PDFs; later updates only re-read the unsettled ones). Labels: `Aug 2018` / `c. 2022` / `2015 or earlier` / `Recent`. The value counts the current licence: a service re-licensed after a change of owner reads as new. Run on its own with `npm run sector:opened`.
6. **Applying it**: a found offer matches an existing one by token overlap with equal numbers (`promotionSimilarity`), refreshing `lastSeenAt`; otherwise it is added. An offer from this site that wasn't found again is ended, unless its wording is still on the page. Manual offers are never ended. A "yes" for meals/transport always wins; a "no" only fills an unknown. When the local AI is off or fails for a site, that site is left unchanged.

The server checks daily (first check 2 minutes after startup) and runs when the last **complete** run is over 30 days old (`sync-cursor` key `sector:completed-at`) or there is no data. **Update now** (`POST /api/sector/sync`) starts one in the background; the page polls `GET /api/sector/sync/status`. A run left "running" by a restart is marked failed at startup and re-run by the next check. The first run read ~180 sites at roughly 25 seconds each on the 4 GB GPU, since most of the 8B model runs on the CPU.

### Chat (`src/ai/sector-context.ts`, `src/sector/query.ts`)

The local model has a 4,096-token window, far too small for ~400 centres, so the app decides which centres answer a question and the model only words the reply. `parseSectorQuestion` turns the question into filters: named centres, operators (by alias, e.g. "BestStart", "Learning Adventures"), places (town, suburb or district, so "Tauranga" covers Pāpāmoa and the Mount), service types ("free kindergarten" is a type, never an offer), meals / transport (with negation), promotions and their categories ("offer" as a verb is not a promotion), under-2s, Inspired-only or include. Own and closed centres are excluded unless asked for. The page table lists competitors only (own and closed rows are not rendered) and starts filtered to centres running a promotion. A follow-up ("which of those…") is read together with the previous question; on a centre's page, "it"/"this centre" questions are about that centre.

`POST /api/sector/ai/chat/stream` sends a `results` SSE event first (the exact matching rows, up to 200, listed under the reply with links), then the model's summary grounded on a sector overview plus the matching rows (≤6,000 characters; full records when 1-3 match). Without the model, the reply is a deterministic sentence and the list still shows.

### Other routes

`GET /sector[?centre=id]`, `POST /api/sector/centres/:id` (edit), `POST /api/sector/centres/:id/promotions` (add), `POST /api/sector/promotions/:id/end|delete` (both return the refreshed promotions table HTML, swapped in place), `GET /api/sector/export.csv` (UTF-8 with BOM; the spreadsheet's columns first, then directory fields, then "Opened (from ERO)" and its source).

## Tasks & Projects

`/tasks` is a local task and project tracker, independent of the Infocare/Meta/GA dashboard.

### Tasks

Each task has a title/description, a **status** (`To do` / `In progress` / `Completed`, stored as `todo` / `in_progress` / `done`), an optional due date, an optional checklist, and time tracking. On the Task Detail panel the status is a group of radio buttons that post to `POST /api/tasks/:id/status` as soon as one is chosen. The Task Board shows one column per status with the newest task at the top of each column (`listTasks` orders by `createdAt desc`). Each column is paged ten cards at a time (`TASK_BOARD_PAGE_SIZE`): every card is rendered, the ones past the first page start `hidden`, and the column's Previous/Next buttons swap pages in the browser. The page each column is on is kept in `sessionStorage`, so the reload after a board action does not send it back to page 1. Each task also has:

- **Estimated minutes** - a manual estimate.
- **Logged minutes** - the running total, built from manual time entries plus stopped timer sessions.
- **Timer** - starting a timer stamps `timerStartedAt`; stopping it folds the elapsed minutes into the logged total and records a `TimeEntry` row. Reading a task's logged time while a timer is running includes the live elapsed minutes without writing anything.

Checklist items are reordered by dragging the grip at the left of a row; the new order is posted to `POST /api/tasks/:id/checklist/reorder` as a list of item ids and saved to `ChecklistItem.position`. Ticking, adding, editing and deleting checklist items also save without a page reload: the page re-fetches itself and swaps in only the checklist rows, its done count and the board card's badges, so the Task Detail panel keeps its scroll position.

The Projects and Members panels render only on the board view (`/tasks`); with a task selected (`/tasks?task=<id>`) the shell leaves them out, since the page is about that one task.

Moving a task's status to `Done` stamps `completedAt`; moving it back out of `Done` clears it.

A task can optionally carry a project/group, a centre, and an assignee (from the Members directory). It can also hold file attachments and a draft email (subject/body/recipient) that hands off to the user's mail client via a `mailto:` link — Postmark/Mailchimp are not involved, this is a local compose convenience only.

### Reminders

The landing page shows a reminders strip for tasks that are **overdue** or **due soon** (not-done tasks with a due date, partitioned by whether the due date has already passed). Only the oldest `LANDING_REMINDER_TASKS` (5, earliest due date first) are drawn by `renderReminders`, and the strip has no scroll of its own; the heading counts them all. The section is hidden entirely when there is nothing due. Each reminder links straight to that task's detail panel.

### Projects

A project consolidates tasks into named **groups**, tracks a member roster drawn from the **Members** directory, and renders a **timeline**: each scheduled task becomes a horizontal bar positioned by due date across the project's date range, grouped by task group. Tasks without a due date fall into an "Unscheduled" lane. If a project has no usable dates yet, the timeline falls back to a simple status breakdown (todo/in progress/done counts).

### Members

A simple directory of people who can be assigned to tasks and added to projects (name, optional email/role, active/inactive).

## Job Descriptions

`/jd` creates and maintains kindergarten-specific Job Descriptions (JDs). Each JD produces two outputs: an AI-drafted website vacancy blurb and a downloadable PDF matching the current template.

### Job Title, Location, and field-driving rules

Creating a JD starts with two dropdowns:

- **Job Title** - `Teacher`, `Head Teacher`, `Administrator`, or `Part-time Teacher` (in that order). The title selects a `JdTitleProfile`, which supplies the Job Category, qualifications text, Role & Responsibilities sections, default Position Type, and which **PDF layout variant** to use:
  - *Standard* (Teacher, Head Teacher, Part-time Teacher) - the full field table (Job Title / Job Category / Location / Collective Agreement / Position Type / Date advertised / Level-Salary Range / Closing Date / Senior Teacher / Start Date).
  - *Administrator* - a shorter field table (Job Title / Job Category / Location / Position Hours), no pay scale, and Core duties / Other duties / Required Skills / Reports To sections.
- **Location** - any open, non-ignored kindergarten (`JdCentreProfile`, extending `CentreReference`). Location supplies the intro paragraph (operating hours, max roll), Senior Teacher name/acronym, and the Reviewed By acronym.

Selecting both composes a new `JobDescription` by copying every field from the title/centre profiles at that moment - editing the JD afterwards never touches the shared profiles, and re-generating the profiles later doesn't retroactively change existing JDs.

In the JD Editor, changing **Position Type** rewrites any `full time` / `part time` (space, hyphen or joined; casing kept) in the intro paragraph to match, client-side in `syncIntroPositionType` (`src/ui/jd-app-shell.ts`), before the change autosaves the form.

### Job Positions folder and Settings layout

The Job Descriptions panel header and the website blurb panel header (`/jd?panel=jd-blurb&jd=…`) both have a **Job Positions** button (shared markup in `renderPanelActions` in `src/ui/jd-app-shell.ts`, same delegated click handler). Browsers will not follow `file://` links from an `http://` page, so the button POSTs to `/api/jd/open-folder`, and the server (which runs on this PC) runs `explorer.exe <folder>`. The route only opens the stored setting and never a path from the request, and it returns 404 with a message if the folder is missing. The folder is `JdGlobalSetting.jobPositionsFolder`, edited under **Settings > Folder shortcuts**. When blank it falls back to `DEFAULT_JOB_POSITIONS_FOLDER` (`D:\Apps\Inspired Kindergartens\IK Data - Documents\Communications\Job Positions`) in `src/storage/jd-store.ts`. `/api/jd/settings/global` (GET/POST) does a partial update: each field is changed only if it is sent.

The Settings panel is one exclusive `<details name="jd-settings-sections">` accordion, using the same `wiki-list__group--collapsible` markup as the Links page. Settings forms save in place with `postSilent` and show a "Saved." line instead of reloading, so the open section stays open. **Add job type** still reloads, because it adds a row.

### Pay scales (KTCA)

Salary ranges are computed from `JdPayScale` rows (K1 stepped scale, K2/K2R flat rates), each with an `effectiveFrom` date. `formatSalaryRange` picks the latest rate not after the JD's advertised date, so ranges roll forward automatically as new KTCA rate steps take effect (e.g. the 28 Jan 2027 step). Part-time positions pro-rate the range by FTE.

On every server start, the app logs the currently-effective KTCA agreement and warns (in the log and via a landing-page reminder) when the imported `JdAgreement.expiresOn` is past or within 90 days - a prompt to import the next collective agreement. The **Import new KTCA** control in JD Settings accepts a new agreement PDF; full AI-assisted rate-table extraction is not yet implemented, so pay-scale rows are reviewed and entered manually after upload.

### Website blurb

The **Website Blurb** panel is a custom `contenteditable` WYSIWYG editor (headings, bold/italic, bullet lists, links - no external rich-text dependency). **Generate with AI** calls the local model with context built from: the IK generic base text, the centre's current and old website blurbs (seeded from the supplied blurb PDFs), and the centre's previously saved blurbs - so new drafts stay in that centre's established voice rather than reinventing it.

Only the *variable, editorial* section is AI-generated. A fixed, non-editable **boilerplate** block is appended verbatim below the editor and is never sent through the AI, so the model cannot paraphrase or drop it. It contains, in order: the italic KTCA terms sentence (which also states the New Zealand work-eligibility requirement - "By applying for this role you acknowledge that you are eligible to work in New Zealand. If you are not eligible to work in New Zealand then do not apply."), the JD title as plain text (not linked), the **Please apply online here** link, Start Date, Closing Date, and the "Be at the cutting edge" tagline. **Copy to clipboard** copies both the editorial section and the boilerplate together, as both HTML and plain text.

The apply link (`buildJdApplicationFormUrl` in `src/ai/jd-context.ts`) points at Formstack. Teaching roles (job title contains "Teacher") use `job_application_form_2026` prefilled with the centre (minus "Kindergarten") and role (minus any Full/Part-time prefix), e.g. `https://inspiredkindergartens.formstack.com/forms/job_application_form_2026?service_location=Gwen%20Rogers&role=Teacher`. Every other role uses the generic `https://inspiredkindergartens.formstack.com/forms/job_application_form_copy`.

Every save (AI-generated or hand-edited) appends a new `JdBlurb` history row rather than overwriting - all prior versions stay available to restore and double as future AI reference material for that centre.

### Publishing to the website and Ed Gazette

Advertising a vacancy involves three pieces that must agree with each other: the **page title** you give the website, the **page URL** the website generates from that title, and the **link you send to Ed Gazette**. The app derives all three from the same job description so they cannot drift apart.

**Copy Website Page Name** (Website Blurb panel toolbar) copies the exact title to paste into the website when creating the vacancy page, for example:

```
Full-time Teacher / Kaiako Position - Gwen Rogers Kindergarten August 2026
```

The title is assembled from the JD, not typed by hand:

- **Position type** comes from the JD's Position Type field and is stated once, at the front. `Full Time` is written as `Full-time`. If the job title already carries its own prefix (the `Part-time Teacher` title profile), it is not repeated.
- **Role** is the job title, paired with `/ Kaiako` for teaching roles only - `Administrator` is never paired with it, since *kaiako* means teacher.
- **Location** is title-cased, and a duplicated trailing "Kindergarten" is collapsed, so a stored `GWEN ROGERS  KINDERGARTEN Kindergarten` reads `Gwen Rogers Kindergarten`.
- **Month and year** come from the JD's **Date Advertised**.

The month and year exist to keep each posting unique. The website builds a vacancy page's URL automatically from its title, so re-advertising the same role at the same centre in a later month produces a distinct page instead of colliding with the previous one.

**Generate Email** (JD Editor panel) opens a pre-filled mail draft to `office@ikindergartens.nz` announcing that the vacancy is live, containing the link to send on to Ed Gazette (shown wrapped here for readability - it is a single unbroken URL in the email):

```
https://inspiredkindergartens.nz/employment-and-careers/vacancies/full-time-teacher-kaiako-position-gwen-rogers-kindergarten-august-2026?utm_source=education_gazette&utm_medium=referral&utm_campaign=gwen_rogers_teacher_2026
```

That link *is* the live vacancy page URL, so its path is the slugified page title above - the same string **Copy Website Page Name** gives you. The `utm_` parameters tag arriving traffic as an Ed Gazette referral so those visits are attributable in Google Analytics; the campaign tag combines centre, role, and the Date Advertised year.

**Two things to watch:**

- The link only resolves once the vacancy page actually exists on the website, and only if the page was created with the copied title unchanged. Editing the title on the website changes the URL the site generates and breaks the emailed link. Publish the page first, then send the email.
- Changing a JD's **Date Advertised**, **Position Type**, **Job Title**, or **Location** changes the title, and therefore the URL. If the page is already published, update it on the website too, or any link already sent out will 404.

### PDF

**Download PDF** (`GET /api/jd/:id/pdf`) renders the JD with `pdfmake`, matching the layout of the existing PD PDFs: the Inspired Kindergartens logo, the bordered field table, the "Applications only accepted by" band with qualifications alongside, the Role & Responsibilities sections, and a footer review table (Reviewed By / Approved By / Last Updated By). The filename follows the existing convention, hyphen-separated and ending in a timestamp so each regeneration is distinct: `PD-<Job-Title>-<LOCATION>-<Month>-<Day>-<Year>-<YYYYMMDD-HHMMSS>.pdf` (e.g. `PD-Teacher-GWEN-ROGERS-KINDERGARTEN-August-27-2026-20260827-235731.pdf`). The location keeps its stored upper-case form here, because this is the published asset filename on the website - only on-screen and in-document text is title-cased. Because this app is local-only and Windows-only, the PDF fonts are read straight from the OS Arial install (`C:\Windows\Fonts`) rather than bundling font files into the repo.

### Settings

JD Settings maintains the shared profiles editors draw from: per-centre intro paragraph and Senior Teacher name/acronym, per-title qualifications text, the blurb knowledge base (generic IK text plus per-centre current/old website blurbs), and the KTCA pay-scale/agreement status.

## Backup And Moving To Another Machine

All persistent state lives in **one PostgreSQL database** (`DATABASE_URL`; the `SHADOW_DATABASE_URL` database is Prisma's throwaway migration scratch DB and holds nothing) plus a handful of git-ignored files. **Back up data** in the landing footer opens `/backup` (`src/ui/backup-page.ts`), which asks for a passphrase (minimum 12 characters, typed twice). `POST /actions/backup { passphrase }` (`src/backup.ts`) bundles everything into `backups/marketing-helper-backup-YYYYMMDD-HHMM.mhbak` on disk and returns only the saved path. The file is **never served over HTTP** (see [Credentials And Secrets](#credentials-and-secrets)); copy it from the `backups` folder.

The `.mhbak` file is a zip encrypted with **AES-256-GCM** under a key derived from the passphrase with **scrypt** (N=2^16, r=8, p=1). Layout: `MHBAK1` | salt(16) | iv(12) | ciphertext | tag(16). Nothing inside is readable without the passphrase, a wrong passphrase or any tampering fails the GCM check, and **a lost passphrase cannot be recovered**. Keep it in the organisation's password manager. The zip inside contains:

- `database.dump` - `pg_dump --format=custom --no-owner --no-privileges` of the whole database (all tables, including help-KB embeddings and Sector Insight data).
- `files/` - `.env` **with credentials decrypted** (the at-rest DPAPI seal only works on this computer, so the backup carries plain values under the passphrase and the restore re-seals them), `OAuth.json`, the Google service-account JSON, `centre-contact-list.xlsx`, `uploads/` (all media the app stores: task attachments, AI images, info sheet photos including the one kept for Revert), `docs/One Pager/` (the original info sheet PDFs, which hold photos of real children and staff and so are git-ignored and travel here instead), `INFOCARE/`, `META/`, `logs/` (landing-feed snapshots, Infocare audit log).
- `MANIFEST.json` - timestamp and the file list.

Not included (rebuilt or re-downloaded): `node_modules`, `dist`, `generated/prisma` (`npm run build`), and the Ollama models in `.local/` (~6.6 GB, `npm run ai:setup`). Everything else is in git.

`npm run backup` (`scripts/backup.ts`) makes the identical file from the command line, which works while the server is stopped (use this at cutover). It asks for the passphrase without echoing it, or reads `MH_BACKUP_PASSPHRASE` for unattended use.

`pg_dump` is found via `PG_BIN`, then the newest `C:\Program Files\PostgreSQL\<ver>\bin`, then `PATH`. The inner zip is written with Windows' bundled `tar.exe -a` to a staging file that is deleted once the encrypted copy exists.

To restore on a new machine:

1. Install PostgreSQL (same or newer major version, currently 18), Node.js, and Git; clone the repo; `npm install`.
2. With the app stopped, run `powershell -ExecutionPolicy Bypass -File scripts\restore-backup.ps1 -Backup C:\path\to\marketing-helper-backup-....mhbak`. It:
   1. Asks for the passphrase (hidden) and decrypts with `scripts/backup-decrypt.ts`. The passphrase reaches the decryptor only through its environment, never the command line.
   2. Copies `files/` back into the project, saving any existing `.env` as `.env.before-restore`.
   3. Creates the role and database named in the restored `DATABASE_URL` if missing. It prompts for the `postgres` superuser password; override the superuser with `-PostgresSuperuser`.
   4. Runs `pg_restore --clean --if-exists --no-owner` as the app's own login.
   5. Runs `scripts/seal-secrets.ts` to encrypt the credentials for the new computer.
3. `npm run build`, `npm run ai:setup`, then `npm run transfer:check`, then start with `scripts\open-marketing-helper.ps1` (and `npm run server:install` for the persistent scheduled task).

Verified 2026-10-30: a backup restored into a scratch database reproduced all 57 tables and 110,262 rows exactly. An encrypted backup made through the app decrypted with the right passphrase, failed with a wrong one, and contained no plain text. The full `restore-backup.ps1` run has not yet been exercised on a second computer.

### Transferring to a new machine

The full step-by-step checklist (account ownership checks, cutover order, post-move verification, retiring the old machine) is **[docs/TRANSFER-PLAN.md](docs/TRANSFER-PLAN.md)**.

How settings and credentials move:

- **All settings live in `.env`** (git-ignored), loaded by `dotenv` with `override: true`. `.env.example` is the complete, commented list of every key the app reads; the authoritative list with the purpose and source of each key is `SETTINGS` in `scripts/transfer-check.ts`. Keep the two in step when adding a setting.
- **On a transfer, `.env` travels inside the passphrase-encrypted backup**, alongside the Google OAuth client file. None of the credentials are tied to this machine at the service end, so the integrations keep working from the new one without being re-issued:
  - **Infocare** - username/password API login. Not known to be IP-restricted; `transfer:check` proves it from the new machine.
  - **Google Analytics** - installed-app OAuth client (`OAuth.json`) + refresh token (encrypted `GOOGLE_ANALYTICS_REFRESH_TOKEN`). Portable; if it ever stops working, `npm run google:oauth` issues a new token. It writes `google-oauth-token.json`, which the next app start moves into `.env` (encrypted) and deletes.
  - **Meta** - System User access token (non-expiring).
  - **Postmark** - Postmark posts webhooks to the **Cloudflare Worker**, not to this machine (the app listens on `127.0.0.1` only), so no Postmark/Blacksheep change is needed. Events sent while the app is down queue in the Worker; the pull cursor lives in the database (`SyncCursor`), so the restored app resumes exactly where the old one stopped.
  - **Cloudflare, Mailchimp, Formstack** - static tokens; portable.
- **Machine-bound pieces** are re-created rather than copied: Ollama + models (`npm run ai:setup`), the `Marketing Helper AI Server` scheduled task (`npm run server:install`), the desktop shortcut, and GitHub push access (per-repo SSH deploy key via local `core.sshCommand`; the new machine needs its own key).
- **Do not run two copies.** Both would pull the Cloudflare buffer and write to separate databases. Stop and disable the old scheduled task at cutover.

`npm run transfer:check` (`scripts/transfer-check.ts`) is the readiness gate. It:

1. Lists every setting as OK / MISSING (required) / not set (optional) **without printing values**, with where to obtain each missing one. This doubles as the requirements-gathering list if `.env` has to be rebuilt from scratch.
2. Checks the git-ignored files, Node, `pg_dump`, the built `dist/`, the scheduled task, the database connection and that every Prisma migration is applied.
3. Makes one small read-only call per service: Infocare `get_centre_list`, Ollama models present, a one-day GA report, Meta `debug_token` (validity and days to expiry), the Cloudflare Worker with the sync token, Postmark (if a server token is set), Mailchimp `/ping`, Formstack `/forms`, and `git ls-remote origin`. `--offline` skips this step.

It exits non-zero if anything required fails. It also fails if any file under `src/`, `test/`, `scripts/` or `prisma/` is hidden by `.gitignore`. Root-level ignore rules must be anchored with `/`, because `core.ignorecase` on Windows made the old unanchored `INFOCARE-*`/`META-*` rules silently exclude `src/ai/infocare-live.ts` and the `src/storage/meta-*.ts` stores from git until 2026-10-30.

## Credentials And Secrets

Rules: credential values never reach the browser and never reach the AI.

- **Infocare login is write-only from the UI.** `GET /settings/infocare` (`src/ui/infocare-login-page.ts`) renders only "Set / Not set" and the last-changed time (`INFOCARE_LOGIN_UPDATED_AT`), with empty, non-prefilled inputs. `POST /api/settings/infocare` takes `{ username, password }` and:
  1. Checks each value can be stored in `.env` and read back identically (`formatDotenvLine` picks a quote character the value doesn't contain and round-trips it through `dotenv.parse`).
  2. Tests the candidate login with a read-only `get_centre_list` call through `createInfocareClient({ env })`. If Infocare rejects it, nothing is written, and the response is a fixed message: Infocare's own error text is never relayed, because it could echo the submitted details.
  3. Writes both keys with `setDotenvValues` (BOM-safe, so line 1 is replaced rather than duplicated) and updates `process.env`. Infocare clients read `process.env` per request, so the change is live without a restart.
  4. Appends `{ event: "infocare_login_change", outcome }` (no values) to `logs/infocare-audit.log`. Responses carry only `ok`/`error`.
- **Backups are passphrase-encrypted and disk-only.** See above; `/actions/backup` returns the saved path, never the file, and its error response is generic (details go to the server log).
- **The AI has no route to the environment.** Nothing under `src/ai/` reads `process.env` (except `LOCALAPPDATA` to locate Ollama), the `.env` file, or names any credential key; the help knowledge base indexes only `knowledge/`, `docs/metric-contracts.md` and one `INFOCARE/` notes file. Infocare live chat calls run server-side through the client, and the model only ever sees returned data. `test/secrets-isolation.test.ts` enforces all of this and that the Infocare page never contains the current login.
- **At rest, credentials in `.env` are encrypted with Windows DPAPI** (`src/secrets.ts`). The keys in `SECRET_KEYS` (Infocare user and password, Meta token, Google refresh token, Postmark tokens, Cloudflare sync token, Mailchimp key, Formstack token, OpenAI key) are stored as `dpapi:<base64>` and only decrypt **on this computer**.
  - **Scope is LocalMachine, not CurrentUser.** The app runs under the work (Azure AD) sign-in while admin terminals use a local account, and per-user sealing locked the server out of its own settings. Any account on this computer that can read the folder can decrypt; a copy of `.env` on any other computer cannot.
  - **`src/load-env.ts` must be the first import** of anything that reads the environment (it is in `server.ts`, `db.ts` and the scripts). On every start it:
    1. Seals any credential typed in as plain text, and moves a fresh `google-oauth-token.json` into `.env`, deleting the file only after the sealed copy is proven to decrypt.
    2. Loads `.env`.
    3. Decrypts the sealed values into `process.env` for that process only.
    4. Re-seals at machine scope any value still sealed per-user. A DPAPI blob's `dwFlags` at byte 40 carries `CRYPTPROTECT_LOCAL_MACHINE`.
  - **`setDotenvValues` (`src/env-file.ts`) always seals `SECRET_KEYS`**, so the Infocare Login page saves an encrypted login. `npm run secrets:seal` seals by hand; `transfer:check` reports each credential as encrypted, plain text, or per-user.
  - The DPAPI call is one `powershell.exe` per batch, with values passed over stdin/stdout, never the command line.
  - **Not encrypted:** `DATABASE_URL` (Prisma CLI and the pg tools read it directly; the database only listens on localhost), `OAuth.json` (an installed-app client secret, which Google does not treat as confidential), and the Google service-account JSON (not used by the app at runtime).
  - **Not protected against** software already running on this computer with access to the folder, since the app itself must decrypt. **BitLocker** protects the stolen-disk case for everything including the database; `transfer:check` warns when it is off.
- `test/secrets-encryption.test.ts` covers backup round-trip, wrong passphrase and tampering, machine-scope sealing, BOM-safe writes, and awkward password characters.

## Environment

The app reads `.env` through `dotenv`. Required core values are:

- `DATABASE_URL` - PostgreSQL connection string.
- `INFOCAREUSER` and `INFOCAREPASS` - Infocare credentials.
- `INFOCARE_BASE_URL` - Infocare API URL, with a default in the server config.

Optional integrations:

- `META_USER_ID`, `META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`. Generate the token via Graph API Explorer (`developers.facebook.com/tools/explorer`, scopes `ads_read` and `business_management`), then extend it to 60 days in the Access Token Debugger.
- `GOOGLE_ANALYTICS_PROPERTY_ID`.
- `GOOGLE_ANALYTICS_OAUTH_PATH`, `GOOGLE_ANALYTICS_TOKEN_PATH`, or `GOOGLE_ANALYTICS_REFRESH_TOKEN`.
- `POSTMARK_SERVER_TOKEN`, `POSTMARK_WEBHOOK_BASIC_AUTH` - Postmark email send token and the basic-auth password Postmark presents to the live webhook endpoint. The webhook itself is configured in Postmark by the web host (Blacksheep), not by us — see [Postmark Webhook Alerts](#postmark-webhook-alerts-amber--red).
- `CLOUDFLARE_SYNC_URL`, `CLOUDFLARE_SYNC_TOKEN` - Cloudflare Worker that buffers Postmark webhook events while the app is offline, and the `X-Sync-Token` used to read from it. See [Postmark Event Sync](#postmark-event-sync).
- `OPENAI_API_KEY`, and optionally `AI_IMAGE_MODEL` and `AI_TRANSCRIBE_MODEL` - OpenAI, for AI images. See [AI Images](#ai-images).

## Postmark Event Sync

Postmark delivery, open, click, and bounce events are captured two ways:

- **Live webhook** - Postmark posts events to `/webhooks/postmark/events` whenever the app is running and reachable. These are authenticated by basic auth (`POSTMARK_WEBHOOK_BASIC_AUTH`) and a source-IP allowlist, then stored in the `PostmarkMessageEvent` table.
- **Cloudflare Worker buffer** - a Cloudflare Worker receives the same webhooks and stores them in its own database continuously, including while this app is turned off. This guarantees no events are lost during downtime.

On `/comms`, the Centre Activity panel (`comms-funnel`) carries the same email window filter as Webmail (`renderWebmailWindowActions` in `src/ui/comms-app-shell.ts`, links to `/comms?window=…&panel=comms-funnel`). Its counts are Postmark Delivery and Open events per matched centre within that window (default `3M`), not an all-time total.

On `/comms`, Recent messages shows each message's **Sent** date (its Delivery event, `sentAt`) and **Read** date (its first Open event, `openedAt`) as separate date-only columns. Last Sent in Email Count by Service also uses Delivery events, so the two tables agree. `latestOccurredAt` (latest event of any type) is still used for AI context and the RSS feed, not for display.

When the app starts, and then **once every hour** while it runs, it pulls any new events from the Worker and ingests them into the local database. The flow is:

1. Read the persisted cursor (`SyncCursor` table, key `postmark:cloudflare`) holding the highest Worker event id already ingested.
2. `GET {CLOUDFLARE_SYNC_URL}/api/postmark/events?after_id={lastSeenId}` with header `X-Sync-Token: {CLOUDFLARE_SYNC_TOKEN}`.
3. For each returned row, parse its `payload` (the raw Postmark webhook body) and ingest it through the same path the live webhook uses, so centre matching and de-duplication behave identically.
4. Advance the cursor to the highest id seen.

The sync is safe to run repeatedly: ingestion de-duplicates against the existing `PostmarkMessageEvent` rows, and the cursor only moves forward, so an overlapping pull stores nothing twice. A failed pull is logged and retried on the next hourly tick; the cursor means nothing is missed in the meantime. If `CLOUDFLARE_SYNC_URL` or `CLOUDFLARE_SYNC_TOKEN` is unset, the loop logs a warning and stays idle.

A one-off CSV export from Postmark can also be imported via `importPostmarkActivityCsv` in `src/postmark/csv-import.ts`, which writes through the same de-duplicated storage path.

## Postmark Webhook Alerts (amber / red)

The landing page shows a banner at the top when Postmark webhook events stop arriving:

| Alert | Trigger | Meaning |
| --- | --- | --- |
| **Amber** — "Postmark webhooks look quiet" | No event received for **3+ days** | Possibly just a quiet period with no email sent. Worth checking. |
| **Red** — "Postmark webhooks have stopped" | No event received for **7+ days**, or none ever received | Something is almost certainly broken. Act on it. |

No banner appears while events are current. The banner links to the Webmail panel at `/comms?panel=postmark`.

Thresholds are `POSTMARK_ALERT_AMBER_DAYS` / `POSTMARK_ALERT_RED_DAYS` in `src/ui/landing-page.ts`; the level is derived in `getPostmarkAlert()` in `src/server.ts` from the `latestReceivedAt` of `readPostmarkWebhookCheck()`.

**Why this matters:** there is no Postmark server token for this deployment, so webhooks are the *only* source of email event data, and **Postmark does not backfill** — events missed while the webhook is misconfigured are lost permanently (only a manual CSV export can recover them). A red alert is genuinely urgent.

### Access constraint — Postmark changes go through Blacksheep

**We do not have permission to edit the webhook in Postmark ourselves.** The Postmark account is administered by the web host, **Blacksheep**. Any change to the webhook URL, the events subscribed, or the stream it is attached to must be requested from them.

Everything on the Cloudflare side (tunnel, DNS, Worker) is ours and can be changed without them.

### Diagnosing a red alert

Work through these in order — most are ours to fix, and only the last needs Blacksheep.

**1. Is the app actually running and reachable?**

```powershell
Get-Service Cloudflared              # expect Status = Running
Invoke-WebRequest http://127.0.0.1:3000/ -UseBasicParsing   # expect HTTP 200
```

If the service is stopped: `Start-Service Cloudflared`. The tunnel ("Beep Beep", id `37b734c8-4768-480f-a043-b9c978953b0d`, `cloudflared` 2026.5.0) is installed as a Windows service, auto-starts on boot, and is outbound-only — no inbound firewall rule is involved.

**2. Is the public endpoint answering through the tunnel?**

```bash
curl -i https://webhooks.inspiredkindergartens.net/webhooks/postmark/events
```

Expected results, from outside the network:

- **401** with no credentials — correct, the endpoint is alive and auth is enforced.
- **403** with correct credentials but from a non-Postmark IP — also correct; the source-IP allowlist is doing its job.
- **Connection failure / 502 / 530** — the tunnel or DNS is broken. This is ours to fix in the Cloudflare dashboard: check the tunnel is healthy and the public hostname still maps to `http://127.0.0.1:3000`.

**3. Has the Cloudflare Worker buffer also gone quiet?**

```bash
curl -H "X-Sync-Token: $CLOUDFLARE_SYNC_TOKEN" \
  "$CLOUDFLARE_SYNC_URL/api/postmark/events?after_id=0" | head
```

This distinguishes the two failure modes, because the Worker receives the same webhooks independently of this app:

- **Worker has recent events, local database does not** — the tunnel/live webhook is fine and the *hourly sync* is failing. Check the app log for "Cloudflare Postmark sync failed" and confirm `CLOUDFLARE_SYNC_URL` / `CLOUDFLARE_SYNC_TOKEN` in `.env`. No Blacksheep involvement; the buffered events will ingest once the sync works, and nothing is lost.
- **Worker is empty too** — Postmark has stopped sending altogether. Continue to step 4.

**4. Confirm email was actually sent.** If no transactional email went out in the alert window, there is nothing wrong — the alert is doing its job on a genuinely quiet period. Verify before escalating.

**5. Escalate to Blacksheep.** If the endpoint answers correctly, the Worker is empty, and mail *was* sent, the webhook configuration in Postmark has been changed, disabled, or moved to another stream.

### What to ask Blacksheep for

Give them all of this — it is what they need to restore the webhook without a follow-up round trip:

> On the **Inspired Kindergartens** Postmark server, under the **Default Transactional Stream** (`outbound`), please confirm/restore the webhook:
>
> **URL:** `https://webhooks:<POSTMARK_WEBHOOK_BASIC_AUTH>@webhooks.inspiredkindergartens.net/webhooks/postmark/events`
>
> **Events to tick:** Delivery, Bounce, Open, Click
> (Spam Complaint and Subscription Change are also supported if suppression visibility is wanted.)

**Send the password out-of-band** — it is the `POSTMARK_WEBHOOK_BASIC_AUTH` value in `.env`. Never paste it into a ticket, PR, or email thread alongside the URL.

Ask them to confirm which stream the webhook ended up on. A webhook saved against the wrong stream looks correctly configured in Postmark but sends nothing for transactional mail — a silent failure this alert would keep flagging.

### After it is fixed

1. Trigger one real transactional email.
2. Watch for the event to arrive — either wait for the hourly sync or restart the app to force an immediate pull.
3. The landing-page banner clears on its own once an event lands (it is computed per page load, so just refresh).
4. Any events missed while the webhook was down are **not** recoverable through the Worker if Postmark never sent them. Request a CSV activity export from Blacksheep and import it via `importPostmarkActivityCsv` in `src/postmark/csv-import.ts`.

If the source-IP allowlist is the problem (a 403 in the logs for genuine Postmark traffic), Postmark's sending IPs are hardcoded in `POSTMARK_WEBHOOK_IPS` in `src/postmark/webhook.ts` — currently `3.134.147.250`, `50.31.156.6`, `50.31.156.77`, `18.217.206.57`. If Postmark adds an IP, that set needs updating.

## Dashboard Panels

The app is split into five panels:

- **Infocare Analytics** - the main centre-by-centre operational table.
- **Enrolment Quality** - % full roll by month per centre, with trend lines, flags and operating capacities.
- **Waitlist Quality** - waitlist age, staleness, and age-profile checks.
- **META Ads** - active and recent advertising coverage, delivery state, spend, and recommendations.
- **Google Analytics** - website traffic totals and page-level interest.
- **Notes** - notes kept against Meta recommendations.
- **AI Chat** - selected-centre guidance and follow-up questions grounded in the current dashboard context and the help knowledge base.

## Infocare Analytics

This is the primary table. Each row is one centre. The default sort is the app's urgency ranking, with the highest-priority centres first. You can also sort the service name A-Z or Z-A.

The window buttons (`1W`, `2W`, `3W`, `1M`, `2M`, `3M`, `6M`, `12M`) change the time horizon used for forward-looking counts such as children leaving and children turning five. The default is `3M`.

The filter row (`renderAnalyticsToolbar`) is the first row of the panel body, above the table, as in Enrolment Quality; the panel header holds only the refresh, print, fullscreen and open-window buttons. After the window and sort buttons comes the **SLT filter** (`?slt=<name>`): `All SLT` plus one button per Senior Teacher. The names come from the contact list's "Key Senior Teacher" column (`centre-contact-list.xlsx`, `src/analytics/slt-filter.ts`), by first name, so "Marion Dekker" is Marion and a shared centre ("Haylee/Vilna") is listed for both. Centres are matched to the contact list by name (`matchCentreContact`); one with no match shows only under `All SLT`. Window, sort, row and PDF links keep `slt`; choosing an SLT drops `centre`, so the first of that SLT's centres is selected. Without a contact list there is no SLT filter. The filter only narrows this table (and its PDF), not the other panels or Beep Beep's context.

### Service

The centre name from Infocare. Clicking a row selects that centre and updates the AI summary panel.

### ENROL/MAX

Format:

```text
enrolled children / licensed capacity utilisation%
```

Example:

```text
42/50 84%
```

The first number is **enrolled headcount**, not FTE. It is the number of currently enrolled children returned by Infocare.

The second number is the centre's **licensed maximum child capacity**. The app uses Infocare licence `max_children` when available. If Infocare does not provide a usable capacity, the app can use the manual capacity table.

When the centre has am / pm places set in **Enrolment Quality**, that operating capacity (the busier session, applicable to the snapshot's month via `capacityEntryForMonth`) replaces the licence on screen: `withOperatingCapacity` swaps `licensedCapacity`, the under-2 / over-2 split (`under2Capacity`, else the licence's under-2) and recomputes `enrolmentRatio` and `bookedUtilisationRatio`. It runs at read time in `withRollSignals` (latest set: dashboard, PDF, both chat endpoints, `/fragments/ai-chat`) and `readCentreAnalyticsHistory` (centre history), so the stored snapshot keeps Infocare's licence and a save shows at once. After a Save in the editor, the Enrolment Quality script re-fetches the current `/app` URL and swaps the `[data-panel-id='analytics']` section in place. EST, U2/O2, the urgency score and Meta recommendations all follow, as they read `licensedCapacity`. The JD intro chat keeps the raw Infocare licence.

The percentage after `ENROL/MAX` is **booked daily utilisation**, not enrolled FTE. It is calculated as:

```text
average booked children per day / licensed capacity
```

`average booked children per day` is built from booking records. If 45 child-days are booked across 5 distinct booking dates, the average booked children per day is `9`.

Interpretation:

- `42/50 84%` means 42 enrolled children, 50 licensed places, and average booked daily attendance equal to about 84% of licensed capacity.
- The percentage can differ from `42 / 50` because enrolled children may attend different day patterns.
- This percentage is **not FTE**. FTE is calculated separately as weekly booked minutes divided by a 50-hour full-time week.
- A centre can look full by headcount while still having usable gaps on specific days, or look below max by headcount while booked utilisation is high.

### EST

Estimated open places based on bookings, not just enrolled headcount.

Calculation:

```text
licensed capacity - average booked children per day
```

The result is rounded and never shown below zero. `-` means the app does not have enough booking/capacity data to estimate this.

Interpretation:

- A higher `EST` suggests there may be practical room in the weekly booking pattern.
- Treat this as a planning signal, not a promise of available licence places on every day.
- `EST` is also used as a small factor in the default priority listing, but it is weighted below known Leaving pressure.

### U2

Under-2 enrolment against under-2 capacity.

Format:

```text
enrolled under-2 children / licensed under-2 capacity
```

Example:

```text
8/10
```

The enrolled count is based on each enrolled child's birth date at the snapshot date. The capacity comes from Infocare licence `max_u2` or a manual capacity override. If capacity is unknown, the table shows the enrolled count against `-`.

Interpretation:

- `8/10` means two apparent under-2 places remain by headcount.
- Age-band capacity should be checked operationally because staffing, ratios, rooms, and booked days can still constrain availability.

### O2

Over-2 enrolment against over-2 capacity.

Format and interpretation match `U2`, but for children aged two or older.

### Waitlist

Format:

```text
estimated actionable waitlist / total waitlist
```

Example:

```text
12/30
```

The total is the raw Infocare waiting list count for the centre.

The first number estimates entries in the short-to-typical wait range. The current estimate uses the observed waitlist profile constants in `src/analytics/waitlist-profile.ts`: 212 short-or-typical entries out of 549 dated entries. That is about 38.6% of the eligible waitlist. For centres with no under-2 (`U2`) capacity, under-two waitlist children are first removed from the eligible count before this estimate is applied, because those children are not currently serviceable by that centre.

Interpretation:

- `12/30` means 30 total waitlist records, with roughly 12 estimated to be more actionable based on the wait-age distribution and age-band eligibility.
- A big raw waitlist is not automatically strong demand. Older, stale, duplicated, or no-longer-relevant entries can inflate it.
- The Waitlist Quality panel gives more detail about whether the queue looks fresh or stale.

### Age 5+

Number of currently enrolled children who are already five or older at the snapshot date.

Interpretation:

- These children may create near-term replacement pressure, because they are at or past the age where transition to school is expected.
- This is not window-based. It is a current count.
- This column is independent of `Leaving`, so the same child can appear in both `Age 5+` and `Leaving`.

### Near 5

Number of enrolled children who will turn five within the selected time window.

Example: if `3M` is selected, `Near 5` counts children whose fifth birthday falls within the next 90 days.

Interpretation:

- Higher values mean future vacancies may be coming even if the centre looks full now.
- Read this with `Leaving` and `Waitlist`; high near-five pressure plus low actionable waitlist is a warning sign.
- This column is independent of `Leaving`, so the same child can appear in both `Near 5` and `Leaving`.

### Leaving

Number of enrolled children with a known future leaving date inside the selected time window.

Interpretation:

- This is based on explicit Infocare `leaving_date` values.
- It only counts future leaving dates. Past leaving dates are ignored.
- A high value means the centre may need follow-up or marketing before spaces open.
- This column is independent of `Age 5+` and `Near 5`, so a child can appear in `Leaving` as well as one of the age columns.

### Replacement Pressure Overlap

The `Age 5+`, `Near 5`, and `Leaving` table columns are source-signal counts, not mutually exclusive child lists. They are useful for seeing why pressure exists, but they can overlap.

The AI Chat panel and Meta recommendation detail use **replacement pressure**, which deduplicates those signals by child for the selected window. For example, one enrolled child who is turning five soon and has a known future leaving date counts once in replacement pressure, even though they can appear in both `Near 5` and `Leaving` in the table.

### Email

Shows an email action when the centre has an email address (its Info Sheet's; see [Kindergarten Contacts](#kindergarten-contacts)). It is intended for quickly emailing the centre about Facebook advertising or enrolment follow-up.

## Kindergarten Contacts

Who to contact at a kindergarten (`CentreContact`: head teacher, administrator, senior teacher, email) is put together by `readCentreContacts` in `src/storage/centre-people-store.ts` from what the app already holds. Every page that emails or lists a kindergarten uses it: the Marketing page's Email column and Meta recommendations, Info Sheets (list columns and **Email kindergarten**), the job description approval email, and the task email address suggestions. No uploaded file is needed for any of it.

- **Head teacher and administrator**: the people whose `job` is exactly `Head Teacher` / `Administrator` in the newest stored Infocare staff list for the centre (`ExternalApiCapture`, `get_staff_list`; `readNewestStaffLists`), who have started and not yet left on the day in New Zealand (`currentHolders`, `src/infocare/staff-roles.ts`). Two people in the job are joined with ", ". A kindergarten with nobody in the job has an empty name: another job is never used instead (an administrator entered in Infocare as `Reliever` stays unnamed until that is changed in Infocare). The name is shown as Infocare holds it. Infocare is only read.
- **Greeting**: the head teacher and administrator by first name; the head teacher alone when there is no administrator; the service's own name when there is neither ("Kia ora Papamoa Kindergarten,"). All three greeting builders take the service name as the fallback: `joinGreetingNames(names, serviceName)` in `src/one-pager/email.ts` and in `src/ui/app-shell.ts` (server and browser copies), and `buildJdApprovalEmailText(..., serviceName)`.
- **Email**: `OnePager.email`, the address on the kindergarten's Info Sheet. A centre without one gets no email action.
- **Senior teacher**: the `Key Senior Teacher` column of the uploaded workbook (`centre-contact-list.xlsx`, `readSeniorTeacherList` in `src/storage/centre-contact-store.ts`), matched to the centre by name (`matchCentreContact`). This is the only thing the workbook is read for, and the only columns the upload checks for are `Kindergarten` and `Key Senior Teacher`. Without the workbook the senior teacher is empty and there is no SLT filter; nothing else changes.
- **Daily staff list fetch** (`src/infocare/staff-list-sync.ts`, `startStaffListSyncLoop` in `src/server.ts`): 4 minutes after startup and then hourly, `runStaffListSync` calls `get_staff_list` (read-only, 650 ms apart, the last 12 months to the end of this month) for each open centre whose newest stored list was not received today in New Zealand. So it is the first check of the day that fetches (26 calls), later checks make no calls, a centre whose fetch failed is tried again at the next check, and a check is skipped while the Enrolment Quality fetch is running. Enrolment Quality's own fetches also store staff lists.
- **Centre Staff dialog** (`renderCentreStaffDialog` in `src/ui/landing-page.ts`, opened by the footer's **Centre Staff** button; the app's standard `<dialog class="wiki-modal">`):
  - **Upload** opens a file picker and posts the workbook to `POST /api/centre-staff/senior-teachers` (multipart field `contacts`). The reply is JSON, `{ ok: true, kindergartens }` or `400 { ok: false, error }`, and is shown in the dialog; nothing reloads. The file is checked (`.xlsx`, both columns present) before it replaces `centre-contact-list.xlsx`.
  - **Download** is `GET /api/centre-staff/pdf` (`src/ui/centre-staff-pdf.ts`, shared report layout, file `Centre-Staff-<date>.pdf`): one block per open kindergarten, kept on one page, with its email, its senior teacher and a Name / Job table from `readCentreStaff` → `currentStaff`. That lists everyone current on the day, head teacher first, then administrator, teachers, and the other jobs A to Z, and leaves out the rows that are not people (the kindergarten's own row and "Discretionary Staff"). It uses the print icon, as every PDF download does.
  - The old `/contacts/upload` page is gone; the address redirects to the landing page.
- Tests: `test/staff-roles.test.ts`, `test/centre-contact-store.test.ts`, `test/landing-page.test.ts`.

## Urgency Ranking

The default table order is not alphabetical. The Infocare Analytics priority listing is weighted toward centres with known children leaving and low actionable waitlist cover. The current priority-listing weights are:

- **65%** - Leaving vs actionable waitlist gap. This is the number of selected-window `Leaving` children not covered by the estimated actionable waitlist.
- **20%** - Raw selected-window `Leaving` count.
- **10%** - `EST`, the estimated booked-day open places. This is capped at 20 estimated places so it can influence the list without dominating it.
- **5%** - Low waitlist signal. The estimated actionable waitlist is the main input, with total raw waitlist also considered when it is low.

The selected window (`1W` through `12M`) changes the Leaving count used in this priority listing.

Separately, each centre has an **urgency score** from 0 to 100 (`calculateUrgencyScore` in `src/analytics/compute.ts`). It is recomputed for the selected window whenever it is read, never stored, so the table, the AI chat and the band always agree. It adds four parts:

- **Uncovered leavers** (up to 40) - children leaving in the window minus the actionable waitlist, measured against 10% of licensed capacity.
- **Empty places** (up to 35) - the empty share of the newest complete month's % full roll (Enrolment Quality: placements against operating capacity); a quarter empty scores the full 35. Centres without roll data use available places (licence minus enrolled children) as a share of licensed capacity.
- **Falling roll** (up to 10) - the newest complete month's % full roll against the same month a year earlier (so seasonality cancels out); a fall of 10% or more scores the full 10. A rise scores nothing.
- **No resilience** (15) - added when the actionable waitlist is zero.

The roll figures (`rollMonth`, `rollPercent`, `rollYearAgoPercent`) are attached to each snapshot at read time by `withRollSignals` in `src/server.ts` (via `rollSignalForRow`), for the dashboard and both dashboard chat endpoints; they are never stored, and a failure falls back to the licence-based score. The opening summary names *low roll* (under 80%) and *falling roll* (3% or more down on a year ago) as reasons, and drops the licence-based over-2 gap reason when roll data exists. Beep Beep's centre context carries `roll {month, percent, yearAgoPercent}`.

Bands are:

- **Critical** - 70 or above.
- **High** - 45 to 69.
- **Moderate** - 20 to 44.
- **Stable** - below 20.

The score is absolute, not a ranking: every centre can be Stable in a healthy week or Critical in a bad one, and nothing depends on how other centres are doing.

## FTE Meaning

FTE is used in the centre narrative, not directly displayed as the `ENROL/MAX` percentage.

The app defines one full-time equivalent child place as:

```text
50 hours per week
```

Calculation:

```text
sum of enrolled children's booked weekly minutes / 3,000 minutes
```

Example:

- A child booked 25 hours per week counts as `0.5` FTE.
- A child booked 50 hours per week counts as `1.0` FTE.
- Two children booked 25 hours each count as `1.0` FTE.

Use FTE to understand booked-hours load. Use `ENROL/MAX` to understand headcount and daily booked utilisation.

## Enrolment Quality

An accordion panel below Infocare Analytics (`/app`, or on its own at `/app?panel=enrolment-quality`). It shows each centre's **% full roll** month by month for the selected period, and replaces the hand-highlighted "Roll Returns" spreadsheet (`docs/20261110090648858.pdf`).

### Definitions

- **Open day**: a day whose Infocare licence `max_children` is above 0 and that has at least one booked child.
- **Placements**: for each open day, the larger of the morning and afternoon counts (the day's busier session; the day's children if no booking falls in either), averaged over the month's open days. Part-week children share a place (Kimmy Tue/Wed/Fri + Joe Mon/Thu = 1), and so do a morning-only and an afternoon-only child. Counting distinct children per day instead over-counted centres with afternoon-only children (Wairakei: 39.5 vs the PDF's 37.2). The PDF's percentages divide this figure by a steady capacity in every centre.
- **Am / pm**: children whose booking starts before 12:00 / ends after 13:00, averaged per open day (a full-day child is both). Matches the PDF's "Avg enrolments for month (am/pm)": all 7 months of Arataki (Jan-Jul 2026) are within ±1 child.
- **% full roll** = placements / capacity for that month. Over 100% is expected.
- **Capacity**: the user's **am / pm places** for the month (`capacityEntryForMonth` / `resolveCapacityForMonth`): the entry with the latest `effectiveFrom` (`YYYY-MM`) on or before the month, and for the same month the latest save (`createdAt`, then `id`). A centre's first figure has no From month: the editor sends `FIRST_FIGURE_MONTH` (`2000-01`, before any roll history) when the centre has no entries, and the history shows the earliest entries (`isFirstFigure`) as "from the start"; migration `20261111050000_enrolment_quality_first_figure` moved existing earliest entries to it. Months before the earliest `effectiveFrom` still use that entry as a safety net. Later figures only apply forwards. `RollPoint.placesAm`/`placesPm` carry the places in force each month; the table shows them as **Places am / pm** (with the edit pencil) beside **Booked am / pm** (Infocare averages) and **Capacity** (`capacity {licence}`), in the panel, the month table and the PDF. With no entries, the month's average licence `max_children`. The user enters morning and afternoon places (`amCapacity`, `pmCapacity`); `capacity` = `capacityFromAmPm(am, pm)` = the busier session, matching placements (the busier session per day). Rows saved before am/pm (`amCapacity`/`pmCapacity` null) use `capacity` for both. `ResolvedCapacity.am`/`.pm` carry them for tooltips and the AI grounding. Each save is a new history row (no unique month constraint), shown as "from Mon-yy, changed d Mon yyyy" (NZ time) with its note; the editor's From month defaults to the current month. User-entered only: the only writer is `POST /api/enrolment-quality/capacity`; the editor's boxes are empty until a figure is saved (the licence is never prefilled). % full roll is worked out when displayed, so a change re-colours the history without refetching. Migrations `20261111020000_enrolment_quality_am_pm_capacity`, `20261111030000_enrolment_quality_capacity_history` and `20261111040000_enrolment_quality_capacity_from_month`. The Infocare am/pm booking averages are display only and never edited.
- **Panel header buttons**: **Update from Infocare** (download icon, `bi-download`, like every other button that pulls new data; `bi-arrow-repeat` spins while it runs) and the PDF (print icon, `bi-printer`, no text) sit in the panel header like the other panels' actions, not in the filter row. `renderEnrolmentQualityHeaderActions` renders them and `buildPanelActions` takes them as `panelOwnActions`. They are outside the swappable fragment, so the panel script's `syncHeader()` updates the PDF link's `rollWindow`/`rollSort` and the fetch button's disabled/spinner state (from `data-roll-fetching="done/total"`) after every swap. A panel with its own print icon drops the generic Print window / Print console button.
- **All kindergartens row**: `buildOrganisationRollRow` (in `src/analytics/enrolment-quality.ts`) adds up each month's placements, am, pm and capacity across the centres with a % that month, so % full roll = total placements / total capacity, and a centre that has not opened yet adds to neither side. Start, Latest, Change and direction are worked out as for a centre; Capacity is the sum of current capacities (`operating` if any centre has one) and the tooltip shows the summed licences. `centreKey` 0 (`ORGANISATION_ROW_KEY`), so `rollOpen=0` keeps it open after a fragment swap. It is `EnrolmentQualityView.organisation`, rendered first whatever the sort (class `enrolment-quality__total-row`, background token `--color-row-total`: dark grey in Default and Dark, mid grey in Light so dark text stays readable), with the month table but no capacity editor; first in the PDF summary and charts (not in the change chart); the first line of the AI grounding.
- **Under-2 places**: licence `max_u2` sits inside `max_children` (OPEYS 60 of which up to 18; Maunganui All Day 30/8; Tai o Fenua 30/5), stored per month as `avgLicenceU2`. `CentreOperatingCapacity.under2Capacity` is the optional under-2 part of an operating capacity (0 to `capacity`); the editor shows the field only where the licence has under-2 places. % full roll stays combined (all placements / total); the under-2 figure drives the staffing suggestion and is shown in the tooltip, the PDF (`total {licence}, U2 n {licence u2}`) and the AI grounding. Migration `20261110020000_add_enrolment_quality_under2`.
- **Staffing suggestion**: the most common daily count (ties go to the higher count) of staff on a roster `Contact` entry covering 10:00 on open days, excluding staff whose job is `Other`, with the centre's under-2 places covered at 1:5 and the rest of the team at 1:10 (all-day) or 1:15 (licence `sessional`): `u2 + (staff - u2/5) x ratio`, where `u2` is the current under-2 capacity (operating if set, else licence `max_u2`, and never more than 5 per teacher); capped at the licence. Taken from the newest complete month with a roster. Arataki and Matua: 4 staff = 40, the same capacity the PDF used.
- **Change**: latest month minus the first month in the period, shown as `%` (percentage points). The current month is shown "to date".
- **Direction** (`trendDirection`): rise when Change ≥ +3, fall when ≤ −3, otherwise steady. It colours the trend line, its arrow (`bi-arrow-up-right` / `-down-right` / `-right`) and the Change cell with the `--color-active` / `--color-wait-very-long` / `--color-muted` tokens.
- **Trend line**: scaled to the centre's own months, at least 20 points tall (so a 1-2 point wobble stays flat); a dashed 100% line when 100% is in range.
- **Worst change** sort (default, `rollSort=interest`): Change ascending (biggest fall first), then the lowest latest %; centres with no Change go last. **Worst latest** (`rollSort=latest`): Latest ascending, then Change. A-Z and Z-A sort by name. There is no flag column.
- **SLT filter** (`rollSlt=<name>`, the same names and matching as Infocare Analytics' `slt`, see `src/analytics/slt-filter.ts`): `loadEnrolmentQualityView` keeps only that SLT's centres, builds the total row from them and names it e.g. "Marion's kindergartens". The fragment root carries `data-roll-slt`; every filter link carries the whole view (period, order, SLT), and polls, saves and the PDF link keep the SLT on screen. The urgency score and Beep Beep's grounding call the view without the filter and always see every centre.
- **Bands** (`rollBand`, on the rounded %): `good` at 90%+ (`--color-active`), `watch` 80-89% (`--color-muted`), `low` under 80% (`--color-wait-very-long`). They colour Start, Latest and the monthly % in the panel and the PDF.
- **Capacity cell**: `capacity {licence}` in the centre rows, the All kindergartens row (summed) and the month table (`RollPoint.licence`, the month's average licence); the tooltip gives the am / pm places or says licence; the pencil (`data-roll-edit-capacity`, in the Places am / pm cell) opens the row and un-hides its am / pm places editor (`data-roll-capacity-editor`, rendered `hidden`; Cancel, closing the row or a fragment swap hides it again). Opening a centre row (not All kindergartens) dispatches a `centre-selected` event; the AI chat script fetches `GET /fragments/ai-chat?centre=&window=&sort=` (`renderAiChatMessages`, the same opening summary and Meta notes as `/app?centre=`), swaps it into `.chat-shell__messages`, sets `data-centre-key`, clears the chat history, updates `centre` in the URL and the Infocare Analytics row highlight, without reloading. Operating capacities live in `CentreOperatingCapacity` and never change Infocare's licence data or `ManualCentreCapacity`. The PDF shows `operating {licence}`, with a note under the summary table.

Periods are `3M`, `6M`, `12M` (default), `2Y`, `3Y` and `5Y`, counted back from the current month. They are separate from the Infocare Analytics `1W`-`12M` buttons, which look forward.

### Data

- Infocare read-only modes `get_attendance_list` (a whole centre's daily bookings for a date range; `booked_from`/`booked_to` are used, not actual attendance), `get_license_list` (per-day licence, fetched per calendar year), `get_roster_list` and `get_staff_list`. Infocare keeps these back to at least November 2021.
- `src/infocare/roll-history.ts` fetches every month in the last 60 that is not yet stored as complete, newest month first, at the extraction pace (650 ms between requests). That is about 2 requests per centre-month: the first run reads 1,560 centre-months, and later runs read the current month plus the month just finished. A month that fails is not stored, so the next run tries it again. As with every Infocare call, the raw replies are appended to `ExternalApiCapture`.
- `CentreMonthlyRoll` holds one summary per centre-month (`openDays`, `avgPlacements`, `avgAm`, `avgPm`, `avgLicence`, `contactStaff`, `sessional`, `complete`). It is upserted, because the current month is recalculated until it ends.
- `CentreOperatingCapacity` holds the user's am / pm places history (`id`, `centreKey`, `effectiveFrom` `YYYY-MM`, `capacity`, `amCapacity`, `pmCapacity`, `under2Capacity`, `note`, `createdAt` = when changed; indexed on `centreKey, effectiveFrom`). Both tables are in the database backup.

### Schedule and routes

- **Monthly, automatic**: `startRollHistorySyncLoop` checks 3 minutes after startup and then daily (only when Infocare credentials are configured), calling `runRollHistorySync` with `includeCurrentMonth: false`. It fetches only finished months not yet stored as complete, so on any day but the first after a month ends it makes no Infocare calls and shows no progress; after a month ends it fetches that month for each centre (26 centre-months). Failed months are retried at the next check.
- **Update from Infocare** in the panel runs it at once with the current month included (month to date).
- `GET /fragments/enrolment-quality?rollWindow=&rollSort=&rollOpen=` returns the panel body. The panel's script swaps it in place for the period and sort buttons, capacity edits, and every 20 s while a fetch is running. The URL keeps `rollWindow`/`rollSort`, so a reload shows the same view.
- `POST /api/enrolment-quality/sync`, `GET /api/enrolment-quality/sync/status`.
- `GET /api/enrolment-quality/pdf?rollWindow=&rollSort=` (`src/ui/enrolment-quality-pdf.ts`): A4 PDF built with the shared report layout (see **Printable PDF reports**). Cover label "12 MONTHS INFOCARE SNAPSHOT" (the chosen period). Then the summary table in the panel's order, a diverging bar chart of Change, then one SVG line chart per centre (six to a page: round-10 y-axis, dashed 100%, shaded area, coloured by direction, first and latest values labelled up to 24 months). The panel has no explanatory text: column meanings are in the header tooltips and this README.
- `POST /api/enrolment-quality/capacity` `{ centreKey, removeIds: number[], add: { amCapacity, pmCapacity (0-500, at least one 1+), under2Capacity?, effectiveFrom "YYYY-MM", note } | null }` is the editor's Save: `applyOperatingCapacityChanges` deletes the removed history rows and adds the new one in one transaction. There is no separate delete endpoint: the editor's × only marks an entry (`aria-pressed`, wrapped in `<del>`), `add` is sent only when a box differs from its `defaultValue`, Cancel (`type="reset"`) un-marks everything, and nothing is written before Save. After Save the fragment swaps in place with the centre still open (`rollOpen`) and scrolls its row into view.

### AI chat

When a dashboard chat question mentions roll, enrolment, occupancy, capacity, placements, attendance or a trend, `findEnrolmentQualityGrounding` adds the 12-month figures to the shared `extraGrounding` seam. Because the chat model's window is 4,096 tokens, only the 10 most concerning centres (plus the selected centre) and their last 6 months are sent, about 60 tokens a line. It fails soft, and it uses `AI_CHAT_MODEL` like everything else.

`knowledge/infocare/enrolment-quality-weekdays.md` is an in-house help guide (indexed into the `infocare` source) that explains why % full roll does not separate quieter weekdays (one monthly average against one capacity), what roster evidence can and cannot show about a centre running fewer places on some days, and the proposed weekday profile and per-weekday operating capacity (not built).

The chat panel's opening summary (`renderSelectedCentreNarrative`) adds one sentence from `buildRollGuidance` in `src/ui/app-shell.ts`: the selected centre's latest % full roll ("so far" for the current month), its band (good / watch / low), the current capacity and its source (operating or licensed), and the change over the panel's period. It is built from the same `EnrolmentQualityView` as the panel on that page load (`rollWindow`, default 12M), so the two always agree. No AI call is involved.

## Meta advert reviews

After a centre's Meta advert run has ended, the app counts the families who applied while it ran, split into enrolled and still waiting, against the centre's usual number of applications. Over time it declares whether the centre responds well to Meta adverts.

### Runs (`buildAdvertRuns`, `src/analytics/meta-advert-review.ts`)

- The unit is the **ad set**, because the "Enrolment" campaign runs one ad set per centre. A centre's ad sets that overlap or are less than 14 days apart merge into one run (they can't be measured apart). Only ad sets with a `centreKey` are used. An ad set whose own name matches a *different* centre (it was matched through its campaign name) is skipped as uncertain.
- Skipped: names (ad set or campaign) matching `NON_ENROLMENT_ADVERT_PATTERN` (recruitment, teacher, educator, job, survey, home based), runs under 7 days (event posts) and over 183 days.
- Dates: where `MetaInsightSnapshot` (`level = 'adset'`, newest pull per day) covers the ad set, each stretch of spending is a run. A pause in spend of more than 14 days (`RUN_MERGE_GAP_DAYS`) starts a new one, so an ad set reused for a later period gives a separate run per period. A run lasts from its first to last day with spend, and its spend and link clicks are summed. An ad set already spending when delivery data begins keeps its own `startTime` for its first run. If the data covers the ad set and it never spent, it never ran and is dropped. Before the data begins (2023-10-13 after the backfill), the ad set's `startTime`/`endTime` are used.
- **Ongoing**: the run is still spending at the latest insight date and its `endTime` is unset or in the future. Ongoing runs are not reviewed.

### Review (`assessAdvertRun`)

- Due at end + 14 days (`SETTLE_DAYS`), so applications entered late in Infocare are in.
- **Applicants** (`fetchCentreApplicants`, `src/infocare/applicants.ts`): live `get_child_list` per centre, one centre at a time, deduplicated by `child_key`. Each child's `application_date` is the day the family applied.
  - `Left` from the earliest usual-rate window start to today. Over a range, Infocare returns every child enrolled at any time in it, current children included. These count as enrolled.
  - `Current enrolments` today: enrolled.
  - `Waiting list` today: waiting. A child on both lists counts as enrolled.
  - `Not started` returns the same list as `Current enrolments`, so it is not requested.
  - Withdrawn waitlist entries are gone from Infocare and can't be counted.
  - If Infocare fails for a centre, its runs are tried at the next tick.
- **During**: applicants with `application_date` from the run's start to its end, inclusive. `enrolments` and `waitlisted` split them by where the child is now.
- **Usual** (`usualApplicationsPerDay`): applications per day over the 182 days before the start (`USUAL_LOOKBACK_DAYS`), leaving out days covered by the centre's other runs. It needs 56 such days (`USUAL_MIN_QUIET_DAYS`), otherwise it is null. `usualApplications` = per day × run days.
- **Verdict** (`advertVerdict`), judged on the rounded usual that the note shows:
  - `well`: applications ≥ 1.5 × usual (`SPIKE_RATIO`) and at least 2 more (`SPIKE_MIN_EXTRA`);
  - `no-spike`: otherwise;
  - `no-history`: usual is null.
- Note (`formatAdvertReviewNote`): "Meta advert that ran from 13 May to 11 Jun 2026 did well with 3 enrolments and 1 on the waitlist during that period, against a usual 2. ($221 spent, 813 clicks)".

### Storage (`src/storage/meta-advert-review-store.ts`)

- `MetaAdvertReview` (migration `20261110030000_add_meta_advert_review`) holds one row per run, keyed by `reviewId` = `meta-advert-review:{centreKey}:{start YYYY-MM-DD}`. Migration `20261111010000_meta_advert_review_applications` replaced the % full roll and waitlist-total columns with `enrolments`, `waitlisted` and `usualApplications`. It deleted the old reviews and their generated notes (none had been added by hand), so every run was reviewed again.
- In the same transaction the note goes into the existing Meta notes, so it shows in Notes, the notification history and the chat's latest notes:
  - a `MetaRecommendationNotification` under the review id (`recommendation` "Advert review", `windowKey` "review", `priority` 0);
  - a `MetaRecommendationNote` with the text from `formatAdvertReviewNote`.
- Both are dated `measuredAt` (capped at now), so backfilled old runs sort into history. Editing the note text does not change the stored verdict.

### Schedule (`src/meta/advert-review.ts`)

`tickMetaAdvertReviews` runs at startup, after every Meta refresh (forced), and on `/app` loads at most every 6 hours, in the background. Reviewed runs are skipped.

Out-of-date reviews are redone (`findOutdatedAdvertReviews`, `deleteMetaAdvertReview`). A review is out of date when:

- the runs on its days no longer match it (a different start or end, or the run is now ongoing);
- spend became known for a review made without it;
- delivery data now covers its days and no run is found there.

A review with no run on its days from before the delivery data starts is kept. Deleting removes the review row and its own note (matched on the generated text). The notification goes too, unless a note added by hand is still on it. On 2026-11-10, after the backfill and the run split, this took the review count from 10 to 24. On 2026-11-11, with the switch to counting applicants, 29 runs were reviewed.

### Centre verdict, intro and chat

- `summariseMetaResponse` ignores `no-history` runs. Fewer than 2 runs is `early`. Otherwise it is `well` when 2/3 or more of the runs brought a spike, `not-well` at 1/3 or less, and `mixed` in between.
- `describeMetaResponse` gives one sentence, which the chat panel's opening summary (`renderSelectedCentreNarrative`) adds for the selected centre (`metaResponseSummary` render option). No AI call is involved.
- `findMetaResponseGrounding` adds to the shared `extraGrounding` seam of both dashboard chat endpoints:
  - the selected centre's verdict and its last 5 review notes whenever it has reviews;
  - every centre's verdict when the prompt is about Meta, ads, campaigns or spend.
- It fails soft and uses `AI_CHAT_MODEL`.

## Budget

Replaces the yearly `Budget Calculator 20xx-xx.xlsx` workbooks. Page `/budget` (`src/ui/budget-app-shell.ts`), calculations `src/analytics/budget.ts` (pure, `test/budget.test.ts`), storage `src/storage/budget-store.ts`.

### Calculations (`src/analytics/budget.ts`)

They match the workbook, and each year's figures were checked against its own Totals sheet.

- **Subscription yearly cost** = amount × {week 52, fortnight 26, month 12, quarter 4, year 1}. The yearly total is divided by 1.15 (excl. GST). Purchases and desire spends are used as entered. **Desire spends** are what the code, routes and tables call future spends (`BudgetFutureSpend`, `futureSpends`, `/api/budget/future`); only the wording the user sees was renamed.
- **Inc %** = this year's yearly cost vs the same `BudgetSubscription` last year. It is calculated; the sheet typed it in by hand.
- **Ended subscriptions** = amount × `tally` (payments made). Shown in Totals, not counted in them. On the page and in the PDF an ended subscription is a row of the one Subscriptions table (after the active ones) with its Ended date and no yearly cost; there is no separate Ended table. The one known difference from a sheet: 2024-25 actual spend is 16,336.17 vs the sheet's 18,896.17, because that sheet counted Unbound (ended, 2,560).
- **Actual** = subscriptions + purchases. **Remaining** = budget − actual, also shown as a % of the budget.
- **Predicted purchases** (`predictYearPurchases`) are opt-in per purchase category. A category ticked **In predictions** (`BudgetProjectedCategory`, by name, the same for every year; `BudgetYearData.projectedCategories`) is carried forward: YTD + YTD ÷ months elapsed × months remaining. Every other category counts only what was spent. Nothing is ticked by default, so until the user ticks a category predicted purchases = purchases to date. Months are counted inside *that* financial year (`monthsElapsedInYear`), so a closed year uses 12. This fixes the sheet's `TODAY()` bug that predicted $203k for a closed year.
- **Additional budget** (`BudgetAdditional`, `oneOffCategories`): extra budget given for one purchase category in one year (2026-27: $20,000 for Office Signage). It is part of `operatingBudget`, not on top of it (`baseBudget` = budget − additional). Its category is a one-off: those purchases (`oneOffPurchases`) are left out of the report's next-year expected purchases. Whether they are carried forward this year is the category's **In predictions** tick, like any other category.
- **Report** (`buildBudgetReport`): the year's report as plain text, written from these figures with no AI call, so every number is the page's own. Sections: Budget (change on last year, additional budget, spend, prediction), Subscriptions (price increases and decreases in yearly cost, new, no longer paid), Purchases (largest categories; a finished year is also compared with the year before), Desire Spends (with their likelihood in an unfinished year), and Next financial year (carried-on subscriptions excl. GST + this year's predicted purchases, without the one-offs, against `baseBudget`). Layout: a heading line ending in `:` with `  • ` points under it, the layout of the notes in the old workbooks.
- **Predicted spend** = subscriptions + predicted purchases. Desire spends are never part of it (the workbook added them). **Surplus/deficit** = budget − predicted. Status `on-track` within ± the threshold, otherwise `surplus`/`deficit`, shown with the Enrolment Quality band colours.
- **Threshold** (`budgetThresholdPercent` in `src/analytics/budget.ts`) is calculated on every render, never typed in and never shown (page, PDF and AI grounding all leave it out). It is the prediction error (`budgetPredictionError`, in dollars, also `BudgetTotals.predictionError`) as a % of predicted spend. The error is one standard error of the only guessed part of the prediction, the months left of the categories ticked In predictions:
  - `sd` = sample standard deviation of those categories' monthly purchase totals for the months elapsed (dated purchases only; undated ones can't be placed in a month).
  - `error = sd × sqrt(left × (1 + left / elapsed))`: each month left varies by `sd`, and the average is only as good as the months behind it.
  - Under 3 months elapsed: `error` = half of the guessed (carried-forward) purchases.
  - `threshold = clamp(error / predictedSpend × 100, 2, 10)`, rounded to 0.1. A closed year, or one with nothing ticked (nothing left to guess), is 2, the workbook's old fixed figure.
  - `BudgetYear.thresholdPercent` is still in the schema but is no longer read or written.
- **Desire Spend likelihood** (`desireSpendLikelihood`, `BudgetTotals.desireLikelihood` / `desireRemaining`): the chance the predicted surplus covers every desire spend not yet bought. `margin = predictedDifference − desire total`; `spread = sqrt(predictionError² + (tbc / 2)²)` (half of the spends still `tbc`, whose price is not settled); likelihood = `Φ(margin / spread) × 100` (normal CDF), or 100 / 0 when the spread is 0. Null with no budget or nothing to buy.
- **Year Over Year panel** (`buildYearComparison`, rendered by `renderBudgetYearOverYear`; rows shared with the PDF through `yearComparisonRows`): whole-year figures only. Columns are the two latest finished financial years and the current one (by today's date, not the selected year). Rows: Budget and Spend (each with the $ and % change from the column before) and Surplus / deficit (with its % of the budget). A finished year's spend is `actualSpend` (= `predictedSpend` at 12 months); the current year's column is the predicted figures. Tiles above the table track the current year: budget change on last year, spent to date, predicted spend, predicted surplus/deficit (status band), Desire Spends (and what the surplus leaves after them) and the Desire Spend likelihood (bands: ≥ 75 good, ≥ 40 watch, else low). Further rows: **Year type** (`BudgetYear.outlook`: `bullish`, `bearish` or `""`; the user's own label, set per column from a pencil that opens the `outlook` modal and posts to `/api/budget/years/:targetYear/settings`, which answers with the fragments for the page's year; it changes no figure), **Budget / Spend without one-offs** (`baseBudget`, `basePredictedSpend`; only when a column has additional budget), **Subscriptions share of budget** (`subscriptionsPercent`), **Purchases to end of <month>** (`purchasesToPoint`: purchases dated up to the last complete month of the current year; a year with undated purchases has no figure, except the import year once the point reaches `BUDGET_IMPORTED_THROUGH`) and **Desire Spends bought** (`desireBought` of `desireListed`). The **Usual surplus** tile is `usualSurplusPercent`, the finished years' average surplus as a % of budget. A second table, **Marketing results** (`yearMarketingRows`, `buildYearOutcomes`), sets the spend against the outcomes read by `src/budget/outcomes.ts` (`readBudgetOutcomeMonths`, read-only, fails soft to no table): children enrolled (sum of `CentreMonthlyRoll.avgPlacements` per month, complete months only, averaged over the year), budget spend per child, and from `MetaInsightSnapshot` (newest pull per campaign per day) the Meta spend, `landing_page_view` and `lead` actions with the cost of each. Only the `lead` action is counted: `onsite_web_lead` and `offsite_conversion.fb_pixel_lead` repeat the same leads. The current year's column is to date, so its running totals carry no change note. `buildYearOverYear` (each subscription's and purchase group's cost per year) is no longer on the page; the AI grounding and the PDF's detail tables still use it.

### Page and routes (`src/server.ts`)

- `POST /api/budget/categories/predict` (`category`, `on`) ticks or unticks a purchase category's **In predictions** (`setBudgetCategoryProjected`). The tick box is on each purchase card and above its full list (`data-budget-predict`); it saves on change and the fragments are swapped. Renaming a category moves its tick.
- `GET /budget?year=&panel=`: Purchases, Subscriptions, Desire Spends and Year Over Year panels. Purchases is a 3-wide grid of category cards (`renderBudgetPurchases`): running total, an **Add purchase** button and the last three purchases. Add and edit both use the one purchase modal (`renderBudgetDialog`, a `wiki-modal` `<dialog>` holding the only `data-budget-form="expense"`); Add prefills the supplier and category (the card's title) and today's date. The modal's Category is a `<select>` rebuilt from the cards on the page each time it opens, so new, still-empty categories are included. Desire Spends is the same design, sharing the code (`categoryGrid`, `categorySide`, `categoryTitleRow`; kinds `expense` and `future`): its category is the spend's `project`, the card total counts what is still to buy, the full lists are the `futureCategories` fragment, and rename/delete go to `POST /api/budget/future-categories/rename|delete` (selected year; delete leaves bought spends). **Bought** asks for its date in a third modal. Dates use the app's standard date combo (`.date-combo`: typed box, calendar button, native picker), never a bare `type="date"` or `window.prompt`. The Purchases and Subscriptions title rows carry their totals as the `purchasesTotal` / `subscriptionsTotal` fragments, so they follow every save. Card rows are 44px high and drop to 30px once the grid has a seventh card (CSS `:has(> .budget-purchase-card:nth-child(7))`). Clicking a card shows its full list (`renderBudgetCategories`, the `categories` fragment) in the side panel in place of Totals. That list has **Rename** (`POST /api/budget/categories/rename`, every year) and **Delete** (`POST /api/budget/categories/delete`, the selected year's purchases); both are refused for a category holding Meta rows. The **New category** title-row button copies the empty `<template data-budget-card-template>` card; categories are derived from purchases, so an empty one lives client-side until its first purchase is saved. Totals is the side panel, with the year picker, **New year** and the print icon. Saves return the re-rendered fragments (`renderBudgetFragments`), which are swapped in place; no reload.
- `POST /api/budget/years/new` creates the next year after the latest and copies the subscriptions that have not ended. `readBudgetPageData` does the same copy when it first creates the current financial year (the automatic 1 July year), from the latest earlier year. `POST /api/budget/years/:year/settings` saves the budget (from the Budget tile's pencil, a modal) and the report.
- `GET /api/budget/years/:year/report[?fresh=1]` returns the saved report, or `buildBudgetReport` when none is saved or `fresh=1`; it stores nothing. The Totals **Generate report** action opens it in the `report` modal (a wide `wiki-modal` with a textarea and **Generate again**); **Save** posts `report` to the settings route, and saving it empty returns the year to a generated report. There is no year notes box on the page.
- `POST /api/budget/additional` (`year`, `category`, `amount`) sets a purchase category's additional budget for the year (`setBudgetAdditional`: one row per category and year; blank or 0 removes it). The **Additional budget** button sits above a purchase category's full list in the side panel, Meta categories included. The card shows the amount and Totals gets an **Additional budget** row. Renaming a category renames its additional budget; deleting a category in a year deletes that year's.
- `POST /api/budget/subscriptions[/:id[/end|/delete]]`: add, edit, end, delete. Add and edit use one modal (`renderBudgetDialog("subscription")`, the only `data-budget-form="subscription"`), opened by the panel's **Add subscription** action or a row's pencil; `startedOn` / `endedOn` use the standard date combo (`dateField`). A name used in another year links to that subscription; a duplicate in the same year is refused. `/end` sets `status` ended and the payments, and stamps today's NZ date as `endedOn` when none is stored.
- `POST /api/budget/expenses[/:id[/delete]]`: a purchase is placed in the financial year of its `spentOn` date. Meta rows are refused.
- **Purchase currency** (`currency`: `BUDGET_CURRENCIES` = NZD, USD, AUD, in that order; anything else is NZD). The Add/Edit purchase modal has the drop-down beside **Amount** (`.money-combo`). `amount` is always NZD, so no calculation, PDF or report changed. For USD/AUD, `budgetMoneyFields` converts the typed amount with `fetchNzdRate` (`src/budget/exchange-rate.ts`: Frankfurter daily rates, `https://api.frankfurter.dev/v1/<date|latest>?base=<currency>&symbols=NZD`, the `spentOn` date, or `latest` when there is none or it is in the future; only the currency and date are sent) and stores what was typed in `originalAmount` and the rate in `exchangeRate`. `updateBudgetExpense` converts again only when the typed amount, the currency or (USD/AUD) the date changes. A rate that can't be fetched throws `BudgetRateError`: the route answers 502 and nothing is saved. Rows show the NZD amount with the typed one under it; the edit button's values carry the typed amount and currency. Desire spends, subscriptions, Meta rows and imports are NZD only.
- `POST /api/budget/future[/:id[/delete|/bought]]`: **Bought** creates a purchase of amount × qty and links it.
- `GET /api/budget/pdf?year=` (`src/ui/budget-pdf.ts`, shared `renderReportPdf`): titled and named `Marketing Budget <year>`. Totals, then the report (`BudgetYear.report` if one was saved, otherwise `buildBudgetReport` at that moment; `reportContent` turns its headings, bullet points and paragraphs into PDF blocks), subscriptions (one table with Started / Ended, ended ones last), purchases by group, purchases, desire spends, and year over year (the same comparison table as the page, then the subscriptions and purchase groups by year as detail).

### Meta spend (`src/budget/meta-sync.ts`)

`syncBudgetMetaSpend` sums the stored campaign-level daily Meta results (newest pull per day) by NZ month. It writes one `source = meta` purchase per month (group Facebook, supplier Meta), for months after `BUDGET_IMPORTED_THROUGH` (`2026-09`, when the 2026-27 workbook was last saved). Earlier months keep the imported figures, so nothing is counted twice. It runs at startup and after both Meta refreshes, and fails soft. The Meta data itself is read-only.

### History import (`scripts/budget-import.ts`)

`data/budget-history.json` was extracted once from the three workbooks (openpyxl, outside the app; no xlsx dependency). `npx tsx scripts/budget-import.ts` prints a dry run of each year's totals to compare with the Totals sheets; `--apply` saves. It is idempotent, so a second run changes nothing. The sheets' side tallies (Facebook, Kale Print, MediaWorks, …) became one purchase each, in their group. Imported purchases have no dates (`spentOn` null).

### Landing reminder

`budgetReminderMonth` shows the reminder from the 3rd-to-last day of an NZ month when no `manual` expense was *added* that month (`createdAt`), or dated in it (`spentOn`). It carries into the next month until one is added or the month is dismissed (`POST /actions/dismiss-budget-reminder` stores `BudgetReminderDismissal` with its timestamp and returns the reminder strip). It is part of `readLandingReminders`, uses the `landing-reminder` card, and fails soft.

### AI chat

`findBudgetGrounding(prompt)` adds `buildBudgetGrounding` text only for budget-shaped prompts (`isBudgetPrompt`). The text covers current-year totals, subscriptions with inc %, group totals, which categories are in predictions, desire spends and their likelihood, each year's type and marketing results (roll and Meta), additional budget, the year's report (the saved one, else the old notes), and every year's totals and subscription costs. It is passed through `joinGrounding` in `/api/ai/chat`, `/api/ai/chat/stream` and the General Chat stream, and fails soft. No new model or AI call: it uses `AI_CHAT_MODEL`.

### Storage (`src/storage/budget-store.ts`, migration `20261112010000_add_budget`)

- A financial year runs 1 July - 30 June and is keyed by the year it starts (`BudgetYear.startYear`, 2026 = 2026-27). Months are NZ calendar months (`nzMonthOf`). `operatingBudget` is typed in by the user only; `thresholdPercent` is an unused legacy column (the threshold is calculated). `report` is the saved year-end report (empty = generate it); `notes` holds the old typed year notes, kept but no longer shown or edited. Migration `20261113020000_budget_report_additional` added `report`, copied the notes of the years before 2026-27 into it, and created `BudgetAdditional`.
- `BudgetAdditional` is additional budget for one purchase category in one year (`budgetYearId`, `category` = the purchase group name, `amount`).
- `BudgetSubscription` is one subscription across years (`name`, `category`, `startedOn`, `endedOn` - nullable dates, migration `20261113010000_budget_subscription_dates`). `BudgetSubscriptionYear` is that subscription in one year (`amount`, `frequency` week/fortnight/month/quarter/year, `status` active/ended, `tally` = payments made, `note`; unique per subscription and year). A rename updates the parent, so the year-over-year history stays linked. `copyActiveBudgetSubscriptions` carries the ones that have not ended (`status` active, and `endedOn` empty or on/after the new year's 1 July) into a new year and skips any already there.
- `BudgetExpense` is a purchase (`supplier`, `group`, `amount` (always NZD), `currency`, `originalAmount` and `exchangeRate` (null for NZD), `note`, `spentOn` (null for imported history), `source` manual/import/meta). Meta rows are unique per (`source`, `sourceMonth`), so `upsertMetaBudgetExpense` updates a month in place; the store refuses to edit or delete them. The landing reminder reads `createdAt` of `manual` rows only.
- `BudgetFutureSpend` is a planned spend (`project`, `supplier`, `amount`, `qty`, `status` planned/tbc/bought). `markBudgetFutureSpendBought` creates a purchase of `amount × qty` in the same year and links it (`expenseId`).
- `BudgetReminderDismissal` stores a dismissed reminder per month (`month` unique, `dismissedAt`).
- Money is `Decimal(12,2)` and is returned as numbers. All the tables are in the database backup (whole-database `pg_dump`). No new environment variables.

## Info Sheets

The one-page A4 PDF for each kindergarten, made from one template (the 2023 design in `docs/One Pager`). Page `/one-pager` (`src/ui/one-pager-app-shell.ts`), routes `src/one-pager/routes.ts` (`registerOnePagerRoutes`, registered in `src/server.ts`), template rules `src/one-pager/template.ts` and `src/one-pager/prefill.ts` (pure), PDF `src/ui/one-pager-pdf.ts`, storage `src/storage/one-pager-store.ts`, tests `test/one-pager.test.ts` (routes run against an in-memory `OnePagerStore`).

### Template

- **Shared for all**: logo, teal name band, tagline on the orange brush stroke, butterfly, fern, teal half-circle, column rule, and the text of *How much does it cost?*, *Are the teachers trained?* and *How do I enrol my child?* (`OnePagerTemplate`, one row; `DEFAULT_ONE_PAGER_TEMPLATE` seeds it).
- **Service model** (`OnePager.serviceModel`, `ONE_PAGER_SERVICE_MODELS`): `kindergarten` (sessions, donations) or `all-day` (long days, fees). It picks which shared cost and enrolment text a service uses (`sharedTextKeys`: `costText` / `enrolText`, or `allDayCostText` / `allDayEnrolText`). A new sheet starts as `all-day` when the centre's name says "All Day" (`defaultOnePagerServiceModel`), and the Text panel's **Service type** changes it. **Hours have no shared text**: they differ for every service and are always its own field.
- **Per kindergarten** (`OnePager`): About us, address, phone, email, hours, team caption, and an optional override of each shared section (`""` = use the shared text). `resolveOnePagerContent` merges the two; a section with no text is left off the page. A right-hand section typed entirely as bullet lines (the All Day fees) is set as a list.
- **The one exception: Tai o Fenua's own artwork.** `resolveOnePagerContent` sets `ownLogo: "tai-o-fenua"` for that centre, and the PDF then places `tai-o-fenua-header.png` (its logo beside ours) where the logo goes and `tai-o-fenua-hibiscus.png` (the hibiscus outline, on a clear background) in the teal half-circle at the foot. Both are cut from its original by `scripts/one-pager-tai-artwork.ts`. Nothing else in the layout varies by kindergarten, and a test holds it to that one use.
- **About us** is plain text: a blank line starts a paragraph, lines starting `-`, `•` or `*` are a bullet list (`parseAboutUs`).
- **Artwork** is in `src/assets/one-pager` (`logo.png`, `band.png`, `brush.png`, `butterfly.png`, `fern.png`). All but the logo were pulled out of the Avenues 2023 PDF: `scripts/one-pager-extract.ts` writes a PDF's pictures and text positions, and `scripts/one-pager-assets.ts` copies them and mirrors the fern left to right (it sits hard against the left and bottom page edges, stems coming in from the edge). `logo.png` is the newer logo with *Ngā Kōhungahunga Manawanui* under it, drawn from the vector artwork in Matua's 2024 sheet by `scripts/one-pager-logo-artwork.ts`; its box there is the `LOGO` constant in the PDF. The callout cloud of the Avenues sheet was dropped from the template on 2026-11-17 (migration `20261117030000_one_pager_drop_callout`). Both use `@napi-rs/canvas`, which pdfjs-dist installs; the running app does not need it. Replace the files with original artwork if it turns up; the names and proportions are all the code depends on.
- **Fonts**: the text is Calibri; the name in the band, the tagline, *About us* and the right-hand headings are Arial Bold (`HEADING_FONT`), the heavier style of the newer sheets (Matua, Gwen Rogers, Otamarakau, Tai o Fenua and others), used on every sheet since 2026-11-17. Both are read from the Windows fonts folder (`FONTS` in `src/ui/jd/jd-pdf.ts`).

### PDF

`renderOnePagerPdf(content, images)` builds the page with pdfmake. Positions and sizes are the originals', measured in points (constants at the top of the file). The artwork, name, photos and tagline are a background layer at fixed positions; the two columns are the page content.

- **Always one page.** Each column is measured alone (`columnFits`: does it stay on one page?). The left column steps through `LEFT_LEVELS` (team photo height 194 down to 100 pt, then text 10 down to 8.5 pt); the right through `RIGHT_LEVELS` (line spacing, then text size). The first level that fits is used.
- **Too long.** When the tightest level still overflows, `overflowLines` finds by how many lines (a binary search on page height). The result carries `fits` and `fit` (`leftOverflowLines`, `rightOverflowLines`); `describeOnePagerFit` words it. The draft PDF then runs to a second, plain page.
- pdfmake changes the content it is given, so every measurement builds its column again; reusing one fails with "Access to local file denied".
- Photos are placed with `cover`, so one is cropped to its slot and never stretched. Slot shapes are `ONE_PAGER_SLOT_RATIO`.
- `scripts/one-pager-sample.ts <folder>` renders all 26 reviewed originals from `scripts/one-pager-reference.ts` without the database, as a PDF and a PNG each, to compare with the originals. All 26 fit on one page, including the ones whose original file ran to two (a test checks this).

### Routes

Every change answers `{ ok, fragments }` with only the panel bodies it touched, which the page swaps in place (`data-one-pager-fragment`), so unsaved text in another panel is not lost. The Text and Shared Text panels have no Save button: `saveForm(kind)` runs 800 ms after the typing stops (`input`) and at once when a box is left (`change`), posts only the boxes that differ from what is saved (`defaultValue`, or `defaultSelected` for Service type) with `keepalive`, and does not redraw the panel being typed in (only the list, and the shared-wording placeholders when Service type or the shared text changes). An emptied Shared Text box is not sent and gets its saved words back when left. **Use shared text**, **Fill from what we know** and **Draft with AI** call `saveForm("text")` after filling the boxes.

- `GET /one-pager[?centre=<centreKey>&panel=<id>]` - the page. The Kindergartens panel is a GET form of standard buttons, one a kindergarten (`name="centre"`), with no links. Opening a kindergarten for the first time creates its `OnePager` with the contact details held (`contactFromKnown`).
- `POST /api/one-pager/template` - save the shared text; an empty value is refused. Registered before `/:centreKey`.
- `POST /api/one-pager/:centreKey` - save the fields sent (`cleanOnePagerFields`: tidied, cut to `ONE_PAGER_FIELD_MAX`). The Text panel's form sends every text field; the team caption has its own small form on the Team photo card (`data-one-pager-form="caption"`), whose save leaves the Text panel's unsaved typing alone. That form has no button (its label is **Photo caption**, `field-label--sentence`): the caption saves itself, 800 ms after the typing stops (an `input` listener) and at once when its box is left (`change`), both through `saveCaptionIfChanged`, which submits the form only when the box differs from what is saved (`defaultValue`, moved on after each save). `swap()` also puts back and saves a caption that was typed but not saved whenever the Photos fragment is redrawn (an upload, a regeneration, the AI generated tick), since that redraw replaces the Team photo card.
- `POST /api/one-pager/:centreKey/prefill` - `{ contact }` from the `SectorCentre` whose `eceId` is the centre's `licenseNumber` (address + suburb or city, landline as `07 578 4481`). Not saved: the page puts it in the boxes.
- `POST /api/one-pager/:centreKey/draft-about` `{ notes }` - an About us draft. Not saved. See below.
- `POST /api/one-pager/:centreKey/images/:slot` (multipart) and `.../delete` - `slot` is `photo1`, `photo2`, `photo3` or `team`. The file must be a JPEG or PNG by its first bytes (`sniffOnePagerImage`), up to 12 MB, and is stored under a name the app generates. The page crops the photo in the browser before it uploads, so files stay small and no image library is needed: the crop dialog (`[data-one-pager-crop]`) draws the whole photo on a canvas with a crop box on it, dragged by its corners (`resizeCrop`) or moved whole. A tick box in the dialog (`[data-one-pager-crop-fixed]`, on each time it opens) fixes the box to the shape the PDF gives the slot (`ONE_PAGER_SLOT_RATIO`, `data-ratio` on the upload button), for all four slots alike; unticked, the box is any shape, and ticking it again trims the box to the PDF's shape about its middle. The PDF places a top photo of another shape with `cover` and shows a team photo of another shape whole. What is uploaded is the box's own pixels as a JPEG, at most 2400 px wide and never enlarged. The reply carries `upscale: true` when those pixels are too few to print sharply in the slot; see [Upscaling a tight crop](#upscaling-a-tight-crop). A file dropped on a slot's card (`[data-one-pager-slot]`, document-level `dragover`/`drop` handlers) goes into the same crop dialog as one chosen with **Replace**; a file dropped anywhere else on the page is ignored instead of opening in the tab.
- `POST /api/one-pager/:centreKey/images/:slot/generate` `{ prompt }` - an AI generated picture for the slot. See [AI generated images](#ai-generated-images).
- `POST /api/one-pager/:centreKey/images/:slot/revert` - swaps the slot's photo with the one it replaced (`store.revertImage`); 404 when nothing was replaced. Every replacement (upload, generate, regenerate) moves the old row to `OnePagerPreviousImage` and drops the one kept before it, so one earlier photo is kept per slot and a second Revert undoes the first. A row moves with its own `aiGenerated`, `aiPrompt` and `createdAt`; nothing is sent anywhere. `.../delete` removes both. The **Revert** button shows only when the slot has a previous photo.
- `GET /api/one-pager/images/:id/file` - the photo. The **Download** button on a slot saves it through a link with a `download` name (`<Name> <Slot label>.jpg|png`); there is no separate download route.
- `GET /api/one-pager/:centreKey/pdf[?inline=1]` - the PDF as it stands. `X-One-Pager-Fit` carries the too-long message (URL-encoded, empty when it fits). The preview fetches it with `inline=1` and shows it in an iframe from a blob URL.
- Downloads are named `<Name> Info Sheet <Mon YYYY>.pdf` (`onePagerFilename`). Saved versions were removed on 2026-11-18 (migration `20261118020000_one_pager_drop_versions` drops `OnePagerVersion` and `OnePager.version`).
- The Kindergartens list shows each service's senior leader, then its head teacher and administrator. `people` in `src/server.ts` reads the kindergartens' contacts once (`readCentreContacts`, see [Kindergarten Contacts](#kindergarten-contacts): head teacher and administrator from Infocare's stored staff list, senior leader from the uploaded workbook) and hands the routes `{ seniorLeader, headTeacher, administrator }` by `centreKey` (`OnePagerPageData.people`); the senior leader is the sheet's `Key Senior Teacher` column. It fails soft: without the list, or for an unmatched service, the columns are empty.
- **In use** (`OnePager.inUse`, default true; migration `20261124010000_one_pager_in_use`): a tick box beside each kindergarten's button (`[data-one-pager-in-use]`, in a `.one-pager-list__line` with the button, as a tick box cannot sit inside one). A change opens the reason dialog (`[data-one-pager-in-use-dialog]`), prefilled with `ONE_PAGER_IN_USE_REASON`; nothing is saved until **Save**, and closing the dialog any other way puts the box back (`undoInUse` on the dialog's `close`). `POST /api/one-pager/:centreKey/in-use` `{ inUse, reason, selected }` needs a boolean and a reason (400), and the notes storage (503); it then starts the sheet if there is none, calls `store.setInUse` (which leaves `updatedAt` alone) and keeps `onePagerInUseNote` ("Marked not in use: <reason>") with `notes.add`. It answers with the `list` fragment, plus `notes` and `photos` when `selected` (the kindergarten the page has open) is the one ticked. A sheet that is not in use is left out of team photo upkeep: `staffPhotoStore.listCentres` and `readOpenStaffPhotoTasks` read only `inUse: true`, the list and the Team photo card draw no badge or task button, and `previewBadges` returns none. An open task is not closed.

### About us draft

`src/ai/one-pager-context.ts` builds the prompt. Sources, all for that kindergarten only: the text in the About us box when the button is pressed (`notes`), its website text (`JdKnowledgeDoc`, labels `current` and `old`), and its Job Description intro (`JdCentreProfile.introParagraph`). No other kindergarten's About us is given as an example: when it was, the model carried their values and lists into the draft. The Enviroschool line comes from `JdCentreProfile.isEnviroschool`, never from the model. With no source at all the route answers 422 and calls nothing.

It runs on the app's one chat model (`AI_CHAT_MODEL`), called the way the Job Description intro is: `runLocalChat(..., { think: false })` with a 120-second wait, handed to the routes as `runChat`. No model is named and none is added. As of 2026-11-15 no kindergarten has stored website text, so the notes are the source in practice.

### Hours from Infocare

`src/one-pager/hours.ts` (pure) works a service's Hours text out of its Infocare bookings (`get_attendance_list`: one row per child per day, `booked_from` to `booked_to`). `npx tsx scripts/one-pager-hours.ts` prints what Infocare shows beside what is stored; `--apply` saves it. It reads the replies already stored in `ExternalApiCapture` (the newest month per centre) and calls Infocare for nothing. Infocare data is never changed; only the info sheet's own `hours` text is.

- **Sessions** (`inferDayHours`): per weekday, a booked session counts when it is at least 8% of that day's bookings, at most three; a weekday counts as open when it has at least a quarter of the busiest weekday's bookings.
- **Wording** (`describeOperatingHours`): weekdays with the same sessions share a line, e.g. `8:30am - 1pm or 8:30am - 2:30pm, Monday to Thursday.` then `8:30am - 12:45pm, Friday.`
- **Sessional or not.** A service is sessional when its set sessions hold 85% or more of each day's bookings. Only then are the bookings its hours. Where families book their own hours (the All Day services) bookings can be shorter than opening hours, so the stored hours are kept and the booked span is only reported.
- **Notes are kept** (`keepHoursNotes`, `mergeHours`): sentences Infocare cannot know (holiday programmes, closures, playgroup, OSCAR) stay under the new times; the old session times are dropped.
- Run on 2026-11-17 from November 2026 bookings: 22 sheets updated; Te Puke already matched; Karamuramu (mixed Thursday and Friday bookings), Maunganui and OPEYS kept their stored hours.

### Team photo upkeep

`src/one-pager/staff-photo.ts` (pure, deps injected) raises a task when a kindergarten's teaching team has changed, so its team photo is out of date. Storage side: `src/storage/staff-photo-store.ts`.

- **Signs of a change** (`findStaffPhotoReasons`), each dated after `since` and no later than today:
  - a teaching staff member (`isTeachingJob`: job contains "teacher", not a reliever) has a `starting_date` or `leaving_date` in the newest stored `get_staff_list` reply for the centre (`ExternalApiCapture`; the daily staff list fetch stores these, see [Kindergarten Contacts](#kindergarten-contacts), as do the Enrolment Quality monthly check and **Update from Infocare**). Infocare is not called.
  - a `JobDescription` for the centre that is a full-time teacher job (`isFullTimeTeacherAdvert`), one month (`ADVERT_SETTLE_MONTHS`) after its `closingAt`.
- **`since`** is the newest of: the team photo's `createdAt`, the sheet's `createdAt`, and `OnePager.staffPhotoCheckedAt`. So a change is raised once, and changes from before the current photo are not raised.
- **The task** (`checkStaffPhotos`): `createTask` with title `Update the team photo: <name>`, the reasons (no staff names) and what to do, the centre, due in 14 days. Its id is kept in `OnePager.staffPhotoTaskId`. While that task is not done, a further change only moves `staffPhotoCheckedAt`; no second task.
- **When it runs**: on `GET /one-pager` (so the list is current) and daily from `src/server.ts` (90 seconds after start, then every 24 hours), failing soft.
- **Page**: `pageData.photoTasks` (centreKey → open task id, `readOpenStaffPhotoTasks`) puts a **Team photo due** badge on the kindergarten's button (`teamPhotoListBadge` in `src/one-pager/email.ts`: **Team photo due email sent** when `pageData.photoEmails` also marks the kindergarten, and **Staff photo email sent** when it is marked with no task open; `photoEmails` is `staffPhotoEmailSent` over each info sheet's notes, a Staff photo email note newer than the photo in the team slot, so a new team photo clears it; `email-note` answers with the `list` fragment too; `pageData.photoMissing` marks an in-use info sheet with no team photo, `teamPhotoMissing` in `src/one-pager/routes.ts`: the team slot is empty or its file is gone from disk, and it counts as due with no task open; removing the team photo (`images/team/delete`) calls `staffPhoto.photoRemoved`, which is `raiseMissingTeamPhotoTask` in `src/one-pager/staff-photo.ts`: it raises the team photo task as `in_progress` unless one is open, and fails soft; uploading a team photo (`images/team`) calls `staffPhoto.photoAdded`, which is `completeStaffPhotoTask` in `src/storage/staff-photo-store.ts`: it sets the kindergarten's open team photo task to `done`, so the list badge, the card's button and the preview's **Staff photo needed** all go, and it fails soft too; `scripts/one-pager-missing-team-photo-tasks.ts` does the same for every sheet already without one) and a button on its Team photo card that opens `/tasks?task=<id>`.
- `npx tsx scripts/one-pager-staff-peek.ts` shows what the check sees per kindergarten and what it would raise, without raising anything.
- **One-off audit of the imported photos** (`scripts/one-pager-team-photo-audit.ts`, `--apply` to raise the tasks; applied 2026-11-17). The daily check ignores changes from before a photo went on, so the photos imported from the old sheets were checked once by name: `captionNames` reads the people out of `teamCaption`, and `compareCaptionWithStaff` matches them against the current people in the stored staff list (`readNamedStaff`), giving `notOnStaff` and `notNamed` (teachers only). A difference, or no team photo, raises the same *Update the team photo* task and sets `staffPhotoTaskId`. A kindergarten that has ever had a task is skipped, so a second run raises nothing. A photo with no caption cannot be checked and gets no task. Matching is rough by design (first three letters of a first name, bracketed preferred names), so a task says "check", not "wrong".

### Nav rail order

Each page writes its own `.nav-rail`. The items run in the landing page's order (`tiles`, then `secondaryTiles`, in `src/ui/landing-page.ts`), after the Landing icon. A page's rail may show fewer items, never a different order; `test/one-pager.test.ts` ("every page's nav rail runs in the landing page's order") holds all twelve rails to it, so a change to the landing order has to be made in the rails too.

### Emailing the kindergarten

**Email kindergarten** in the preview panel's actions follows the Marketing page's email flow (`email-confirm-dialog` classes): choose a type, edit subject and body, a `mailto:` link opens the mail app, then "Did you send the email?".

- `src/one-pager/email.ts` (pure): `buildOnePagerEmail("approve" | "staff-photo", …)` writes the two ready-made emails, with a reply-by date three working days on (`addBusinessDays`); **New** starts with the greeting only. `joinGreetingNames` gives first names, each once, or "there".
- **To**: the email in the Text panel as it stands, else `pageData.emailContact.to` (`OnePager.email`). **Greeting**: `contactNames` in `src/server.ts`, the head teacher and administrator from Infocare's stored staff list (`readCentreContacts`), as the Marketing emails use; the head teacher alone when there is no administrator, and the kindergarten's name when there is neither (`joinGreetingNames(names, serviceName)`).
- **Approve changes** downloads `/api/one-pager/:centreKey/pdf` first, to be attached by hand.
- **The note**: on "Yes", `POST /api/one-pager/:centreKey/email-note { subject, body }` → `notes.add`, which keeps it in the Meta notes storage under the notification id `info-sheet-<centreKey>` (`upsertMetaRecommendationNotification` + `createMetaRecommendationNote`), so it shows with the kindergarten's other notes. No new table. The reply carries the `notes` fragment, so the Notes panel shows it at once.

### Preview badges

The Preview panel shows up to two badges in a row above the PDF: **Staff photo needed** and **Email sent**. They are the page's own `badge badge--warning` elements, never part of the PDF, so nothing printed has them: not the print button's download, not the **Approve changes** attachment, and not a print made from the preview frame itself (changed 2026-12-09; before that they were drawn into the preview PDF over the team photo, and printing the preview printed them).

- The preview fetches `/api/one-pager/:centreKey/pdf?inline=1&badges=1`. With `badges` the reply carries the `X-One-Pager-Badges` header (URI-encoded JSON list of the badge words); the PDF is the same with or without it. The page script fills `[data-one-pager-badges]` from the header on every `refreshPreview`. A test holds that the PDF renderer cannot draw a badge.
- `teamPhotoBadges` (`src/one-pager/email.ts`, pure) decides: **Staff photo needed** when the kindergarten's team photo task is open (`staffPhoto.openTasks`) or the sheet has no team photo (`teamPhotoMissing`: slot empty, or the file gone); **Email sent** when a Staff photo email note is newer than the photo in the team slot (or the slot is empty). Both fail soft to no badge.
- A Staff photo email's note is the one short line "Email sent for staff photo update" (`onePagerEmailNote(email, kind)`; the page posts `kind` with `email-note`), not its subject and words. Notes kept before that are recognised by the ready-made subject, "Updated team photo for …".
- `renderOnePagerPdf(content, images)` takes no badges. The row is laid out by `.one-pager-preview__badges` in `app.css` (layout only; the badges are the standard ones).

### Notes panel

The **Notes** panel (`one-pager-notes`, fragment `notes`, `renderOnePagerNotes`) shows the selected kindergarten's notes and a box to add one. It has no storage of its own: `src/one-pager` is handed `notes: { list, add, edit }` from `src/server.ts`.

- `list` reads every note on the centre from the Meta notes storage (`readMetaNotificationHistoryPage({ centreKey, kind: "Note", pageSize: 100 })`), newest first, whatever page it was written on (advert reviews, recommendation notes, info sheet emails). Each shows its date and the heading it is filed under. It fails soft: the page opens with an empty panel.
- `POST /api/one-pager/:centreKey/notes { text }` (cut to `ONE_PAGER_NOTE_MAX`) → `add`, the same `info-sheet-<centreKey>` row the emails use; answers 201 with the `notes` fragment only. The preview is not reloaded, as a note is not on the sheet.
- Each note is a textarea (`data-one-pager-note-edit="<note id>"`, the Tasks page's `task-notes__edit` pattern) that saves on blur when its words changed: `POST /api/one-pager/:centreKey/notes/:noteId { text }` → `edit` (`updateMetaRecommendationNote`). The id is the `MetaRecommendationNote` id, carried as `noteId` on the history rows; the route answers 404 unless `list` gives that id for the centre. The reply carries the saved `text` and the `list` fragment only (the Staff photo email badge is read from the notes), so the Notes panel is not redrawn. An emptied box gets its saved words back.
- Notes are not removed here; the Marketing page's Latest notes table does that.

### AI generated images

**Rule: an image of real children is never uploaded to OpenAI.** Before a picture is sent, the user is asked "Does this image contain real children?" (`REAL_CHILDREN_QUESTION`); it goes only on "no". A picture flagged AI generated skips the question.

- `OnePagerImage.aiGenerated` is the flag, shown on each photo slot as the **AI generated** tick box. It is set two ways. Automatically, in one place: `storeAiPicture` in the routes, which stores a picture OpenAI returned (`aiPrompt` keeps the description sent). And by the user: the tick box posts `POST .../images/:slot/ai-generated` `{ aiGenerated: boolean }` (`store.setImageAiGenerated`, same image row and id; 400 unless a boolean, 404 for an empty slot), which answers with the Photos fragment. Uploads and the seed always store `false`, and an upload over a flagged picture makes the slot `false` again.
- **The gate** is `assertNoRealChildren(image, answer)` in `src/image-ai/photo-slot.ts`: it passes for a flagged picture or the answer `"no"`, throws 403 on `"yes"` and 400 on anything else. It runs twice per regeneration: in the route before the file is handed over, and inside the regenerator on the line before the upload.
- **Regenerating** (`POST .../images/:slot/regenerate` `{ containsRealChildren, request, option }`, slots `photo1`-`photo3` only; the team photo is of real staff) uploads the slot's picture with a description to `/images/edits` (`editImage` in `src/image-ai/openai.ts`, the only function that uploads an image; `createSlotImageRegenerator` is its only caller). The result replaces the slot's picture, flagged. The page's **Regenerate with AI** button opens a dialog that asks the question first (Yes closes it and posts nothing), then shows a request box and an **If left empty** list. On submit the dialog closes at once and the request runs in the background: the page keeps a `regenerating` set of slots, and `markRegenerating()` dims each one's photo under a turning icon (`.is-regenerating`, `.one-pager-photo__working`) and turns its card's buttons off. Several slots can be in flight together, one request per slot. The marks are reapplied after every fragment swap, since a swap redraws all the photo cards. The set lives in the page only, so a reload loses the marks, not the requests.
- **The description** (`buildRegenerationPrompt`): fixed scene guidance (keep the place, camera angle and light; a real documentary photograph), then the user's request or the chosen `REGENERATION_OPTIONS` entry (default `same-children`: every child replaced by a new one, the same number, each in the same position, pose and activity; two or three children added if the picture has none), then fixed replace guidance (`REPLACE_GUIDANCE`: nobody in the original remains; a request that gives no number keeps the original's number, one that gives no activity keeps the original's poses), then fixed children guidance (ages two to four; a mix of New Zealand children, about half Polynesian New Zealanders, in ordinary modern play clothes). The word "Māori" is never sent, and is replaced in a typed request: image models answer it with historical costume.
- **Generating sends words only.** `POST .../images/:slot/generate` passes the typed description to `options.generateImage`, which `src/server.ts` fills with `createSlotImageGenerator(env)` from `src/image-ai/photo-slot.ts` (`SLOT_IMAGE_SIZE` 3456x2400, the largest picture of the photo slots' shape the image model makes, for print; medium quality, JPEG, to `/images/generations`; Regenerate asks `/images/edits` for the same size; OpenAI is given up to 10 minutes). Without `OPENAI_API_KEY` the route answers 503.
- <a id="upscaling-a-tight-crop"></a>**Upscaling a tight crop.** `onePagerPhotoDpi(slot, width, height)` (`src/ui/one-pager-pdf.ts`) gives how many of a photo's pixels land on an inch of paper where its slot puts it (the top photos fill their box; the team photo at its largest); under `ONE_PAGER_PRINT_DPI` (300) it is too small (`onePagerPhotoIsTooSmall`). An upload of such a photo into `photo1`-`photo3` answers `upscale: true` when AI images are set up, and the page then opens the Regenerate dialog on its question step with the form's `action` set to `upscale` (`openRedraw`). "Yes" posts nothing; "No" posts `POST .../images/:slot/upscale` `{ containsRealChildren: "no" }`. The route is the regenerate route's own code (`redraw(..., upscale)`): the same gate, the same single `editImage` caller, with `upscale: true` so the regenerator sends `UPSCALE_PROMPT` (the same photograph, nothing changed, only sharper) at high quality and `SLOT_IMAGE_SIZE` in place of a regeneration request. It answers 409 for a photo that is already large enough and 404 for the team photo, which is of real staff. The result is stored by `storeAiPicture`, so it is flagged AI generated and the cropped upload is kept for **Revert**.
- **The info sheet code cannot reach OpenAI.** `src/one-pager` holds the photos and is only handed the generator and regenerator. All OpenAI calls stay in `src/image-ai`, as the AI model design requires. `test/ai-model-design.test.ts` pins its endpoints to `/images/generations`, `/images/edits` and `/audio/transcriptions`.
- **Not yet run against OpenAI.** The edit request's shape (multipart `model`, `prompt`, `image`, `size`, `quality`, `output_format`, answer in `data[0].b64_json`) follows the generations call and is tested against a stand-in only: on 2026-11-17 OpenAI answered 401 to the configured key.
- Tests (`test/one-pager.test.ts`, "AI images: ...", "Regenerate: ...", "Upscale: ..." and "Crop: ..."): a tight crop is offered an upscale and a large photo or the team photo is not; an upscale sends nothing without the answer "no"; a generated picture is flagged and an upload starts unflagged; the user's tick sets and clears the flag, and a ticked photo skips the question; "yes" or no answer sends nothing and leaves the photo as it was; "no" sends and flags; a flagged picture needs no answer; the info sheet files contain no OpenAI address or key; `editImage` has one caller, behind the gate.

### Storage

- `OnePagerTemplate` (id 1): `tagline`, `website`, `costText`, `teachersText`, `enrolText`, `allDayCostText`, `allDayEnrolText`.
- `OnePager`: `centreKey` (unique, → `CentreReference`), `serviceModel`, the fields above. Centre names are tidied when listed (`listCentres`), because Infocare names can carry a double space.
- `OnePagerImage`: one per (`onePagerId`, `slot`), with `aiGenerated` and `aiPrompt`; the file is under `uploads/one-pager`.
- `OnePagerPreviousImage`: the same fields, at most one per (`onePagerId`, `slot`): the photo the slot held before its last replacement, for **Revert**. Its file stays in `uploads/one-pager` until a further replacement or a removal drops it.
- The tables are in the database backup and the files are in its `uploads` folder. No new environment variables.

### Seed

`npx tsx scripts/one-pager-seed.ts` starts every open kindergarten off from its existing sheet in `docs/One Pager`: its words and four photos (`scripts/one-pager-reference.ts` for Avenues and Arataki, `scripts/one-pager-import-data.json` for the other 24, read by `scripts/one-pager-reference-photos.ts`). It only fills fields and slots that are empty, so it is safe to run again; a contact line still exactly as the directory gave it is replaced by the sheet's own wording. Run on 2026-11-17: all 26 kindergartens have text and photos.

- **OPEYS** comes from `OPEYS Kindergarten 1 Pager v2 18.2.21.pdf`. The other file named for it (`OPEYS Kindergarten Infosheet A4_PRINT.pdf`) is Matua's sheet and is not used. OPEYS has three photos and no team photo: the one on its sheet is another kindergarten's team, captioned "Team photo to come!". Its sheet has "What ages do you care for?" where the others have cost, so it lists no fees and shows the All Day shared fees.
- **Two-page originals** (for example Maunganui, whose second page is a leftover Maungaarangi draft): only page 1 is read.
- **All Day text is shared, not copied.** Maunganui's fees and enrolment wording became the All Day shared text, so Maunganui has no override and OPEYS shows the same wording until it gets its own.
- **Where the sheet and the directory disagree, the sheet won** (for example Whangamata: 200 Port Road on the sheet, 202 in the directory; Otamarakau's phone area code).

## Printable PDF reports

Enrolment Quality, Infocare Analytics, Waitlist Quality and Budget (see [Budget](#budget)) each have a print icon (`bi-printer`, no text) in the panel header that downloads an A4 PDF. They share `src/ui/report-pdf.ts` (`renderReportPdf`), built with pdfmake and the JD PDF's Arial fonts and logo (`ensureFontsConfigured`, `getLogoDataUri`):

- **Cover** (page 1, no header or footer; page numbering starts after it): deliberately bare so a printed copy left lying around shows no internal figures. "Marketing" on its own line above the title (`coverKicker`; the Budget PDF's cover title is `coverTitle` "Budget 2026-27", so its cover reads Marketing / Budget 2026-27 while its page header keeps "Marketing Budget 2026-27"), the title, a short label (`coverLabel`, e.g. "INFOCARE SNAPSHOT"; with an SLT filter it ends "· SLT MARION"), "document created Tuesday November 10 2026" in small text, and the logo.
- **Pages**: a header with the title, a subtitle line and the logo; a footer with the generated date, a short note and "Page n of m". Print colours are the Light theme's tokens (`INK`, `MUTED`, `GRID`, `ZEBRA`, `WAIT_COLOUR`; long-running wait is a lighter orange so it stands apart from very long in print, and typical wait is `#2fa9c4`, the app teal `#4bc2c3` adjusted for print (less yellow, more density) so it stays clear of the short-wait green on paper). `renderStackedBarSvg` draws a white divider where one segment meets the next. Shared pieces: `dataTable` (zebra table, dark header, optional grey total row), `renderStackedBarSvg` + `chartLegend`, `sectionTitle`, `noteText`.
- **Print settings** are stored in the PDF's `ViewerPreferences` (`PRINT_PREFERENCES`): A4 portrait, actual size (`PrintScaling /None`), single-sided (`Duplex /Simplex`), 7 copies. pdfmake has no option for these, so `displayTitle: true` makes pdfkit create the dictionary and the keys are added before the document ends. Adobe Acrobat/Reader applies them; browser viewers mostly ignore them. Stapling and page order are not PDF settings and must be chosen in the printer dialog.
- **SLT filter**: the Infocare Analytics and Enrolment Quality PDFs take the panel's SLT (`slt` / `rollSlt`). The SLT is named on the cover label, in the page header subtitle ("SLT Marion") and in the file name (`Infocare-Analytics-3M-Marion-2026-11-13.pdf`, `Enrolment-Quality-12M-Marion-2026-11-13.pdf`).
- `GET /api/analytics/pdf?window=&sort=&slt=` (`src/ui/analytics-pdf.ts`): the Infocare Analytics table for the chosen window, order and SLT, with the panel's columns except Note and Email, an All kindergartens total row, and a column note. Figures use the panel's own exported helpers in `app-shell.ts` (`sortAnalyticsRows`, `formatEnrolmentCapacity`, `formatEstimatedPlaces`, ...). Cover label "INFOCARE SNAPSHOT" (the window only sets the Near 5 / Leaving look-ahead, shown in the header). 404 when there is no snapshot. Replaces the dashboard's Print console button.
- `GET /api/waitlist/pdf` (`src/ui/waitlist-pdf.ts`): the latest waitlist report: the five headline figures, waitlist by distribution days (stacked bars), the quality hierarchy table (with Waitlist added, and a note under it explaining Longest wait), the age distribution (counts and shares), the DOB profile, and recent demand for the last one, two and three months. Every centre is listed (the panel shows the top eight). Same sorting as the panel (`mergeWaitlistReportRows`, `getLongAndVeryLongCount`). 404 and no print icon when there is no report.

## Waitlist Quality

The Waitlist Quality panel checks whether raw waitlist totals are reliable demand signals.

For centres that do not offer under-2 (`U2`) places, under-two waitlist children are excluded from the actionable waitlist estimate before the short-plus-typical wait profile is applied. The raw total remains visible as the denominator.

### `<163d/Total`

Estimated or reported count of entries under 163 days old, shown against total waitlist.

The 163-day threshold comes from the short-plus-typical wait profile. Entries below this threshold are treated as more likely to be current/actionable.

### `163+d/Total`

Estimated or reported count of entries 163 days or older, shown against total waitlist.

Interpretation:

- A high `163+d` share can mean the waitlist is stale or needs cleaning.
- It does not mean every older entry is invalid, but it makes the raw total less reliable.

### Starting Date

When a full waitlist report is available, this shows how many waitlist records had usable starting-date information. In snapshot fallback mode it shows `snapshot`, meaning the panel is using stored analytics snapshots rather than the full waitlist discovery report.

For waitlist age, the preferred source is `application_date`. `starting_date` is only a fallback when `application_date` is unavailable.

### Oldest

The oldest waitlist entry age in days.

Interpretation:

- Very high values suggest stale records or families that may no longer be active prospects.
- Use this with the long-running wait table, not as a standalone decision.

### Median

Median waitlist age in days when a full waitlist report is available. A lower median means the list is generally fresher.

### Waitlist By Distribution Days

Chart of short, typical, long-running, and very-long-running waitlist entries.

When the full report is not available, the app falls back to an estimated split using the observed short-plus-typical share.

### Waitlist Quality Hierarchy

Ranks centres by long-running and very-long-running waitlist pressure.

Columns:

- **Centre** - centre name.
- **Long-running wait** - older waitlist entries.
- **Very long-running wait** - the oldest/stalest waitlist category where report data is available.
- **Longest wait** (was Max days) - days the longest-waiting single child at that centre has been on the waitlist (the oldest entry). The PDF repeats this as a note under the table.

### DOB Profile By Wait Category

Shows the age profile of waitlist records by wait category:

- **Under 5** - likely still age-relevant for early childhood enrolment.
- **of which Aged 2** - children aged 2 (2.0-2.99 years). They are already counted in Under 5, so this column is not part of the Total. Reports made before the column existed show `-` until the next waitlist refresh.
- **Turning 5** - turns five in the current calendar year.
- **Aged 5+** - already five or older.
- **Unknown DOB** - no usable birth date.
- **Total** - all records in that wait category.

Interpretation:

- A waitlist with many aged-five-plus children may overstate real younger-child demand.
- Unknown DOB counts reduce confidence because age relevance cannot be checked.

### Recent Demand

Compares recent new enrolments with new waitlist entries over one, two, and three-month views when the report data is available.

Interpretation:

- More new waitlist entries than enrolments can signal rising demand.
- More enrolments than waitlist entries can signal the centre is filling places but may need future pipeline building.

## META Ads

The Meta Ads panel compares advertising activity with centre demand.

### Stored results (`src/meta/refresh.ts`, `src/meta/insight-window.ts`)

- A refresh runs when the Meta panel is opened and the last pull is over 24 hours old, or on the panel's refresh button. It upserts accounts, campaigns, ad sets and ads, then appends daily results (`time_increment=1`) at campaign, ad set and ad level to `MetaInsightSnapshot`. Rows are never updated or deleted; readers take the newest pull per day.
- Days asked for (`planMetaInsightRanges`, dates in the ad account's time zone, falling back to this computer's): the last 30 days every time, plus every older day after the newest one already stored for the account, in 30-day `time_range` chunks. So a gap of more than 30 days between refreshes no longer loses results. A chunk with no campaign-level rows skips the ad set and ad levels.
- Meta keeps daily results for 37 months; requests start no earlier (`earliestMetaHistoryDate`, plus a 3-day margin). An account with nothing stored gets its full history on the first refresh.
- `npm run meta:backfill [YYYY-MM-DD]` re-pulls every day from that date (default: as far back as Meta keeps) to fill gaps further back. Run on 2026-11-10, it filled 2023-10-13 to 2026-04-04 and 17-18 Jul 2026.
- Ad set `startTime`/`endTime` hold only the current dates, so reusing an ad set for a new period loses the old dates. Daily results keep each period's delivery, and advert reviews split runs from those (below). Going forward, each new advert period gets its own ad set.

### Summary Cards

- **Active** - ads considered healthy and currently delivering.
- **Learning** - active ads still in Meta's optimisation period or with insufficient lead volume.
- **Learning Limited** - delivery is constrained and usually needs review.
- **Completed** - ads/ad sets that have ended.
- **Not Delivering** - something is preventing spend or delivery.
- **Rejected** - policy/disapproval issue.
- **Amount spent** - spend for the selected dashboard period.

### Ads In Period

Columns:

- **Centre** - matched centre name. If no centre match exists, the app falls back to ad set, campaign, or ad name.
- **Advert** - ad name plus optimisation/ad type where available.
- **Delivery** - normalised Meta delivery state.
- **Results** - primary result count, preferring landing page views, link clicks, leads, website leads, or pixel leads depending on what Meta returns.
- **Impressions** - number of times ads were shown.
- **Amount spent** - spend in NZD for the selected period.
- **CPR** - cost per result, calculated as spend divided by result count.
- **Budget** - daily or lifetime ad set budget, converted from Meta's minor units.
- **Ends** - ad set end date.

Interpretation:

- `Learning` is not automatically bad, especially for newer ads.
- `Learning Limited`, `Not Delivering`, and `Rejected` are stronger review signals.
- High spend with strong waitlist coverage may mean spend should be reviewed.
- No active ads with open places and low actionable waitlist may mean a campaign is needed.

### Recommendations

Recommendations combine Infocare demand with matched Meta coverage.

Labels include:

- **Needs ads** - open places, very low actionable waitlist, and no active campaign.
- **Ads active, monitor** - open places and active spending are present.
- **Review spend** - demand appears covered while ads are still active.
- **Prepare campaign** - upcoming replacement pressure exists but no active campaign is present.
- **Covered by ads** or **Watch** - lower-priority states.

Recommendation detail shows:

```text
open places, actionable waitlist / total waitlist, replacement pressure, active campaigns, spend
```

Replacement pressure is:

```text
deduplicated count of children in Age 5+, Near 5 in selected window, or Leaving in selected window
```

The visible table columns can overlap; replacement pressure counts each child once.

### Notification History

Stores generated recommendation notifications and their status. Notes can be added to recommendations, and dismissed recommendations are retained in history.

## Google Analytics

The Google Analytics panel reports website traffic for the selected date range. The default range is the current month to today.

### Summary Cards

- **Active users** - distinct active users in the selected range.
- **Sessions** - visits/sessions in the selected range.
- **Engaged sessions** - sessions that met Google Analytics engaged-session criteria.
- **Views** - page/screen views.
- **Conversions** - configured conversion events.
- **Revenue** - total revenue reported by GA, if any.
- **Engagement rate** - engaged sessions divided by sessions.
- **Avg session** - average session duration.

When multiple stored snapshots are aggregated, counts are summed and rate/duration metrics are weighted by sessions.

### Most Visited Pages

Columns:

- **Page** - page title/path.
- **Views** - page views.
- **Users** - active users for the page.
- **Sessions** - sessions for the page.
- **Volume** - a visual bar showing relative traffic compared with other listed pages.

Interpretation:

- High views on centre pages can indicate family interest.
- Low users with high views may mean repeated viewing by a smaller audience.

### Meta Ad Centre Pages

Matches active Meta ad centres to Google Analytics pages using centre/ad text tokens.

Columns:

- **Centre** - centre matched from Infocare/Meta.
- **Ads** - count of active/relevant ads.
- **Delivery** - delivery states for those ads.
- **Matched page** - GA page matched to the centre/ad.
- **Views** - page views.
- **Users** - active users.
- **Engagement** - page engagement rate.

Interpretation:

- Ads with matched page traffic suggest families are reaching relevant pages.
- Active ads with little matched traffic may need creative, link, targeting, or landing-page review.

## When the AI Runs

Ollama starts with the server, but the chat model (`AI_CHAT_MODEL`) does not load at startup: `start()` calls `ensureAiRunning(aiConfig, app.log, { loadModel: false })`. The model loads on first use, or when `/chat`, `/jd`, `/snippets` or `/wiki` is opened, and unloads after `AI_KEEP_ALIVE` (15 minutes) without a request. When a streamed chat reply has to wait for the load, `announceModelLoad` sends a `status` SSE event and the panel shows that message until the first chunk arrives.

| Job | Trigger | Model |
| --- | --- | --- |
| Beep Beep chats | The user asks | Chat model |
| JD intro paragraphs and blurbs | The user asks | Chat model, with `think: false` so hidden reasoning can't time out a long draft |
| Things To Know category, tags and summary | An article is saved | Chat model |
| Sector Insight extraction | Daily check; runs when the last complete run is over 30 days old, or on **Update now** | Chat model |
| Help knowledge base embeddings | Daily check for changed documents, each Things To Know change, plus each chat question | `AI_EMBED_MODEL`, CPU only |
| AI images and their speech-to-text | A page calls `/api/image-ai/...` | `AI_IMAGE_MODEL` / `AI_TRANSCRIBE_MODEL` at OpenAI; nothing loads on this computer |

The landing feed uses no AI.

## AI Chat Panel

The panel shows a generated summary for the selected centre and includes an interactive local AI composer named Beep Beep. The summary combines:

- urgency band,
- open places,
- booked-hours/FTE guidance,
- waitlist strength,
- waitlist age quality,
- selected-window leaving and near-five pressure,
- annual/centre history when available,
- manual capacity notes,
- latest stored Meta Ads notes for the selected centre.

The composer streams from `/api/ai/chat/stream`, sends the selected centre and selected window, and keeps a short in-browser history so follow-up questions have conversational context. Answers are grounded in a fresh dashboard context built on each request from Infocare analytics, Meta Ads, Google Analytics, and centre-level recommendation data, plus excerpts from the [help knowledge base](#help-knowledge-base-rag) (Infocare, Meta, Google Analytics and Things To Know sources). A **Sources** line under each answer names the help pages used.

### Member email lists (live Infocare)

Asking any Beep Beep chat (Marketing, General Chat) for member parent / caregiver email lists, for example *"Give me the member parents email list for every kindergarten"*, runs a read-only Infocare lookup in `src/ai/infocare-live.ts` and answers directly, without the AI model.

- **Trigger**: `isMemberEmailListPrompt` - "member(s)/membership", plus a family or kindergarten word (parents, caregivers, whānau, kindergarten, centre, Infocare, association), plus a list word (email, list, To field, Outlook, recipients). It is checked before centre resolution, so no centre is needed.
- **Who is a member**: a contact from `get_contact_list` whose `Association Membership` field is `true`. Email is `email`, falling back to `email_other`. Contacts are de-duplicated by email within a kindergarten (siblings share caregivers).
- **Which children**: `Current enrolments` for today, per centre.
- **Which kindergartens**: every open, non-ignored centre except `MEMBER_LIST_EXCLUDED_CENTRES` (Arataki, Avenues, Brookfield, Gwen Rogers, Karamuramu, Katikati, Maungaarangi, Maunganui All Day), matched on the leading words of the Infocare name.
- **Output**: one block per kindergarten, A-Z: `**Name** (count)` then `"First Last" <email>; ...`, ready for an email To field. Members with no email are counted, not listed. Contact lookups run 4 at a time; the whole run (~850 lookups) takes seconds.

## General Chat Page

`/chat` is a standalone general-help chat page for Beep Beep. It is not grounded in a selected centre or marketing dashboard context. Use it for general writing, planning, explanation, troubleshooting, and technical help.

General Chat persists its data in Postgres:

- `GeneralChatGroup` stores conversation groups.
- `GeneralChatConversation` stores each saved conversation and its group assignment.
- `GeneralChatMessage` stores user and assistant messages.

The page supports:

- creating conversations,
- continuing existing conversations,
- creating, renaming, filtering by, and deleting groups,
- deleting individual messages,
- live message-count updates while a streamed answer is saved.

Deleting a group keeps its conversations and moves them out of that group. Deleting a message removes only that message from the retained conversation.

The installed local model currently reports a `131,072` token context length for `llama3.1:8b`. The app stores full conversations, but it does not send every retained message forever. For long threads, it sends a conservative latest working window of about `24,000` characters plus the system prompt so the local model remains responsive and avoids context-limit failures.

Local AI configuration is controlled through `.env`:

- `AI_PROVIDER=builtin`
- `AI_BASE_URL=http://127.0.0.1:11434`
- `AI_CHAT_MODEL=qwen3:8b`
- `AI_TIMEOUT_MS=60000`
- `AI_EMBED_MODEL=nomic-embed-text` - the embedding model for the help knowledge base (see below).
- `OPENAI_API_KEY`, `AI_IMAGE_MODEL`, `AI_TRANSCRIBE_MODEL` - AI images only (see [AI Images](#ai-images)); these are OpenAI, not local.

### Landing news and weather feed refresh

`src/landing-intelligence.ts` rebuilds the feed on server start and then every 15 minutes (`startLandingIntelligenceFeedLoop`). Page loads only read the in-memory feed. Headlines and briefs are shown as the publisher supplied them, with no AI rewriting. Adding or removing a search text forces a rebuild. Only one refresh runs at a time (`refreshInFlight`). The whole refresh races `REFRESH_DEADLINE_MS` (10 min), so an await that never settles can't hold that slot for ever (that happened on 2026-10-28 and froze the feed for a day). On timeout, the previous items stay, status becomes `error`, and the log line names the sources still pending (`news`, `weather`, `brand mentions`) or the stage it stopped at. The next tick starts a fresh refresh. Each run appends to `logs/landing-intelligence-feed.jsonl`, so a stale last-write time on that file means no refresh has finished.

**Google News is asked once an hour, slowly** (`src/landing-news-cache.ts`). The feed used to send every Google News search (about 80) on each 15 minute refresh, many at once. Google rate-limited this computer's address, and the `news.google.com` links in the feed opened on "We're sorry... your computer or network may be sending automated queries" (2026-12-08). Now each search's RSS is kept for `RSS_TTL_MS` (1 hour, set by the user), requests go one at a time with `RSS_GAP_MS` (5 s) between them, at most `RSS_MAX_PER_WINDOW` (20) per 15 minute refresh (the rest are asked on the next refresh, so all of them are asked within the hour), and a 429 stops all of them for `RSS_COOL_DOWN_MS` (30 minutes) while the kept answers are used. The first version had no per-refresh limit and a 6 hour cool-down: Google answered 429 about 50 requests into the first fill and the feed showed no news. The kept answers are stored in `.local/landing-news-rss-cache.json`, so a restart doesn't ask again. The scraped publisher pages and the weather still refresh every 15 minutes. Google News links are still `news.google.com` redirects; only the scraped items link straight to the publisher.

**Stories are kept while they are relevant** (`mergeFeedItems`). The user's rule (2026-12-08): "show the most relevant feed and retain those that are relevant during a given time period". Each refresh merges what it found with the stories already in the feed. A kept story stays until it ages out (14 days, or 30 for a mention of us) or 12 more relevant stories take the places, so a refresh that finds less (a source down, Google refusing) can't empty the feed. Each story carries its `score` from `assessNewsCandidate`; order is urgent first, then weather, then score, then date. Weather is always the newest forecast only. On start the feed is rebuilt from the snapshot plus the news in the last 400 lines of `logs/landing-intelligence-feed.jsonl` (`readLoggedNewsItems`).

How news is judged relevant (`assessNewsCandidate`):
- **NZ/AU check uses the publisher, not the link.** Google News links all go to `news.google.com`, so `parseRss` keeps the `<source url>` as `sourceUrl`, and `publisherHostname` uses it. Without this, 1News, SunLive and Stuff results were rejected as "not NZ/AU".
- **ECE relevance doesn't have to be in the headline.** Results of the user's saved search texts are marked `eceConfirmed`. Results of `ECE_TERMS` queries are not: Google matches those on page chrome, which let in cricket and election stories (tried and reverted on 2026-10-29). Scraped listing headlines that fail the ECE check but hint at children or teaching (`ECE_HEADLINE_HINT_PATTERN`) get the article fetched. The meta description and first 8 paragraphs are checked (`articleHtmlMentionsEce`), and the result is cached per URL. The whole page isn't checked because site navigation mentions ECE everywhere.
- **Scraped sections:** RNZ Education and Crime and Justice; NZ Herald Education, NZ and **Bay of Plenty Times**; Stuff NZ and Education; SunLive news.
- **Headlines lose the publisher suffix.** Google News titles end in ` - <publisher>`; `parseRss` strips it with `stripPublisherSuffix` (exact match on the `<source>` name only), because the publisher is shown separately. The card's publisher text is capped at 40% of the width so a long name (e.g. ABC's) can't hide the headline.
- **Saved search texts** (`logs/landing-intelligence-search-texts.json`, managed from the landing page) score +100 and skip the 80-candidate cap.
- **Brand queries** (`BRAND_QUERIES`, `SECTOR_WATCH_QUERIES`, and one per owned centre) still require the term in the headline or summary (`isGroundedMatch`), because Google's phrase matching is loose.

The ticker is a CSS animation (`landing-feed-scroll`). Dragging it scrubs: the landing-page script sets the animation's `currentTime` from the drag distance (Web Animations API), so the ticker carries on from where it was dropped. A drag of 4px or more swallows the following click, so dropping on a story doesn't open it. Listeners are delegated on `document` because the feed fragment is swapped in place on refresh.

### The AI model design

The app has one AI model, held in the `AI_CHAT_MODEL` variable. Every feature uses that variable, and no function may ask for a particular model.

1. Claude recommends a model by changing `RECOMMENDED_AI_MODEL` in `src/ai/config.ts`, the only place a chat model is named.
2. The user installs it with **Update AI model**, and it becomes the model everywhere.
3. The model it replaced is kept as the rollback model (`AI_CHAT_MODEL_FALLBACK`), so **Rollback AI model** can restore it if performance is poor.
4. The model before that is permanently deleted to free storage.

So at most two chat models are ever installed: the current one and the rollback one. There are two named exceptions, each in its own variable and neither able to stand in for the chat model:

- The help search model (`AI_EMBED_MODEL`): it cannot chat, runs on the CPU only, and does a job chat models can't.
- AI images: the image model (`AI_IMAGE_MODEL`) and the speech-to-text model (`AI_TRANSCRIBE_MODEL`). Both are OpenAI models reached with `OPENAI_API_KEY`, not installed on this computer, and do jobs the chat model can't: draw a picture and hear a recording. They are named only in `src/image-ai/config.ts`. See [AI Images](#ai-images).

All models are stored once in `.local/ollama-models`. `src/server.ts` and `scripts/open-marketing-helper.ps1` set `OLLAMA_MODELS` so that Ollama never falls back to its per-account default folder. To turn a model's thinking off for one task, pass `{ think: false }` to `runLocalChat` rather than using a different model. `test/ai-model-design.test.ts` fails if a model is hard-coded, if an OpenAI model is named outside `src/image-ai/config.ts`, or if the image feature calls anything but OpenAI's image and transcription endpoints. `aiConfig` is changed in place by update and rollback, so read it at call time and never copy it at startup.

### Updating the local AI model

A recommendation appears as a card in the landing page reminders strip when `RECOMMENDED_AI_MODEL` differs from `AI_CHAT_MODEL`. The card stays until the user updates or dismisses it, including across restarts. **Dismiss** stores the model in `AI_MODEL_RECOMMENDATION_DISMISSED`, so a later recommendation shows again. It is not part of the news feed.

The landing page footer also has **Update AI model** (shown whenever the recommended model isn't installed, so a dismissed update can still be installed) and **Rollback AI model**. An update pulls the recommended model with `ollama pull`, then asks it for a real reply (`assertModelAnswers`). If it doesn't answer, the update stops: nothing is switched, the rollback model is kept, the new download is removed, and the reason stays on the button. If it answers, the current model moves to `AI_CHAT_MODEL_FALLBACK` and `AI_CHAT_MODEL` switches. It then runs `ollama rm` on the model that was the fallback *before* the update, since it is no longer needed, unless it is still in use as the active model, the new fallback or the embedding model (`AI_EMBED_MODEL`). A removal failure is logged and never fails the update. Rollback swaps `AI_CHAT_MODEL` and `AI_CHAT_MODEL_FALLBACK`, and rolling back from the recommended model also dismisses that recommendation. When changing `RECOMMENDED_AI_MODEL`, update `RECOMMENDED_AI_MODEL_SIZE` and `RECOMMENDED_AI_MODEL_REASON` too, because the card and confirmation show them.

Leave `AI_PROVIDER` unset, or set it to `builtin`, when you want Beep Beep to run with no external model dependency. Set `AI_PROVIDER=ollama` only when you want the optional local LLM path. `npm run ai:setup` downloads Ollama's standalone Windows runtime into `.local/ollama`, stores model files under `.local/ollama-models`, starts the local runtime, and pulls the configured model. Use `npm run ai:doctor` if the Ollama-backed chat path reports that the local AI is unavailable.

## AI Images

Makes an image from a description that is typed or spoken. This is a backend only: JSON routes with no page of their own, so any page can plug in to them. It is the one feature that sends content off this computer to an AI service: the description and any recording go to OpenAI.

### Settings (`src/image-ai/config.ts`)

- `OPENAI_API_KEY` - required; encrypted in `.env` like the other credentials (`SECRET_KEYS`). Without it every OpenAI route answers `503` with `missingKeys`, and nothing else in the app is affected. Read at start, so restart after adding it.
- `AI_IMAGE_MODEL`, `AI_TRANSCRIBE_MODEL` - optional; blank uses `DEFAULT_AI_IMAGE_MODEL` / `DEFAULT_AI_TRANSCRIBE_MODEL`, the only place an OpenAI model is named. They are the second named exception in [The AI model design](#the-ai-model-design).

### Routes (`src/image-ai/routes.ts`, `registerImageAiRoutes`)

| Route | Takes | Answers |
| --- | --- | --- |
| `GET /api/image-ai/status` | - | `isConfigured`, `missingKeys`, the two models, and what is accepted: `promptMaxLength`, `defaultSize`, `qualities`, `formats`, `backgrounds`, `audioTypes` |
| `POST /api/image-ai/transcribe` | multipart form with the recording as a file | `{ text }` |
| `POST /api/image-ai/images` | JSON `{ prompt, size?, quality?, format?, background? }`, or a multipart form with the recording as a file plus the same fields | `201 { image, transcript }` |
| `GET /api/image-ai/images?limit=` | - | `{ images }`, newest first (50 by default, 200 at most) |
| `GET /api/image-ai/images/:id` | - | `{ image }` |
| `GET /api/image-ai/images/:id/file` | `?download=1` to save rather than show | the picture |
| `POST /api/image-ai/images/:id/delete` | - | `{ ok: true }`; removes the row and the file |

- `GET /api/image-ai/images/:id/thumbnail` answers the small copy the Image Generator keeps beside a picture (`<file>.thumb.png`), or the picture itself when it has none.
- `image` is `{ id, prompt, source, model, size, quality, style, dpi, mimeType, sizeBytes, createdAt, url, thumbnailUrl, downloadUrl }`. `source` is `typed`, `spoken`, or `photo` (the Image Generator, from an uploaded photo). `style` and `dpi` are `""` and `0` for a picture made through these routes.
- **Typed or spoken.** A page that wants to show the words first posts the recording to `/transcribe` and then the text to `/images`. A page that wants one step posts the recording straight to `/images`: it is transcribed, and its words become the prompt (after any typed `prompt` sent with it). The answer carries the `transcript`.
- **The microphone** is the page's job: `navigator.mediaDevices.getUserMedia({ audio: true })` asks for permission and `MediaRecorder` records. Post the resulting blob as the form's file. Browsers record webm, ogg or mp4; `audioFilename` gives OpenAI a file name with the right extension, since browsers name the upload `blob`. Recordings are limited to 25 MB (the app's multipart limit, also OpenAI's) and are never stored.
- **Options** (`parseImageOptions`): `size` is `auto` or `WIDTHxHEIGHT` (default `2880x2880`, the largest square, for print; each side a multiple of 16, at most 3840, no more than 3:1, 655,360 to 8,294,400 pixels: `isValidImageSize`); `quality` is `auto`, `low`, `medium`, `high`, `xhigh` or `max`; `format` is `png`, `jpeg` or `webp`; `background` is `auto`, `opaque` or `transparent` (not with `jpeg`). `auto` values are left out of the OpenAI request.
- **Errors** are `{ error }`: `400` for something the caller can fix (no description, a wrong option, a file that is not a recording, a description OpenAI refused), `422` when no speech was heard, `502` when OpenAI fails (a rejected key, rate limit or no credit), `503` when not set up, `504` on a timeout (image 180 s, transcription 60 s). The API key is never in an answer.

### OpenAI calls (`src/image-ai/openai.ts`)

`generateImage` posts to `/v1/images/generations` (one image, returned as base64) and `transcribeAudio` to `/v1/audio/transcriptions`. Both take the `fetch` to use, so the tests (`test/image-ai.test.ts`) run the routes against a stand-in for OpenAI. The code is outside `src/ai` on purpose: that folder may never name a credential (`test/secrets-isolation.test.ts`).

### Storage (`src/storage/ai-image-store.ts`, migration `20261114030000_add_ai_image`)

One `AiImage` row per image, and the picture as a file in `uploads/ai-images`, the same layout as task attachments, so it is covered by the backup's `uploads` folder. A failed row insert removes the file again. `storeAiImage` and `deleteAiImage` (`src/image-ai/routes.ts`) are the one way in and out, for these routes and the Image Generator. Migration `20261125010000_ai_image_style_dpi` added `style` and `dpi`.

## Prompt tools

The microphone and **Improve prompt** buttons at the bottom right of every AI input. Script `src/ui/prompt-tools.ts` (`renderPromptToolsScript`), rewrite rules `src/prompt-tools/improve.ts` (pure), route `src/prompt-tools/routes.ts` (`registerPromptToolsRoutes`, registered in `src/server.ts`), tests `test/prompt-tools.test.ts`.

- **Adding them to an input**: put `data-prompt-tools="<context>"` on the `<textarea>` and include `${renderPromptToolsScript()}` once before `</body>`. The script wraps each marked textarea in `.prompt-tools` and adds `.prompt-tools__buttons` (absolute, bottom right; standard `button-sm` buttons; layout-only CSS in `app.css`). It runs on load; `window.attachPromptTools()` attaches to inputs added later. Eleven inputs carry it: the six Beep Beep chats, General Chat, and the two picture boxes on each of the Image Generator and the Info Sheets. A test fails if a `chat-shell__prompt-input` is added without it.
- **Microphone**: `MediaRecorder` records until the button is pressed again, then the recording is posted to the existing `POST /api/image-ai/transcribe` and the words are appended to the input. This is the app's one speech-to-text (`AI_TRANSCRIBE_MODEL`, OpenAI), doing its one job of hearing a recording; no new model, endpoint or route. It means a recording made in any chat leaves the computer, where typed chat does not: the user guide says so.
- **Improve prompt**: `POST /api/prompt-tools/improve { text, context }` → `{ ok, text, context }`. It runs the app's one chat model through the `runChat` handed in from `src/server.ts` (`runLocalChat` with `{ think: false }` and the Info Sheets' 120 s wait). `400` for empty or over `PROMPT_IMPROVE_MAX` (4000) characters, `503` with no AI, `502` when the model fails or answers nothing; the input is left as it was.
- **Context** (`PROMPT_CONTEXTS`): each input names what its prompt is for, and the system message is built from that. `general` has no setting; `marketing`, `comms`, `tasks`, `wiki`, `sector` and `snippets` say what that chat answers from, and all tell the model to keep names, numbers and dates and not to answer the question; `image` ("Describe the picture") asks for a visual description for the image model and tells it not to pick a style, medium or shape, which have their own controls; `image-people` ("What would you like to see?") asks for who to show and what they are doing, not the place. An unknown context is treated as `general`.
- **Children in pictures**: both image contexts carry the rule from [Images of real children never go to OpenAI](#ai-generated-images) (describe the children, never the word "Māori"), and `cleanImprovedPrompt` replaces the word in their output whatever the model wrote. Chat contexts are left alone.
- `cleanImprovedPrompt` also strips shown thinking, a lead-in such as "Improved prompt:" and quotation marks round the whole answer. The page keeps the old words for **Undo** until the new ones are edited by hand, and fires `input` and `change` so a form that remembers its fields (the Image Generator) saves the result.

## Image Generator

The page for AI images: `/image-generator` (`src/ui/image-generator-app-shell.ts`), routes `src/image-ai/generator-routes.ts` (`registerImageGeneratorRoutes`, registered in `src/server.ts`), rules `src/image-ai/generator.ts` (pure), pixels `src/image-ai/raster.ts`, tests `test/image-generator.test.ts`. It adds no model and no OpenAI endpoint: it uses `generateImage` and the Info Sheets' regenerator, and keeps its pictures in the same `AiImage` rows and folder as the plain API, which serves and deletes them.

| Route | Takes | Answers |
| --- | --- | --- |
| `GET /image-generator` | - | the page: **Generate** and **Images** in the accordion, **Preview** in the right-hand column |
| `POST /api/image-generator/images` | JSON `{ prompt, style, output, width, height, units }`, or a multipart form with the photo as a file plus `containsRealChildren`, `replace`, `request`, `option` and the size fields | `201 { ok, image, generatedSize, resampled, fragments }` |
| `GET /api/image-generator/fragments?selected=<id>` | - | `{ ok, fragments: { gallery, preview } }` |
| `POST /api/image-generator/settings` | JSON, the form's fields | `{ ok }`; the form as it was last left |
| `POST /api/image-generator/templates` | JSON `{ name, settings }` | `{ ok, id, templates }`; a name already there is replaced |
| `POST /api/image-generator/templates/:id/delete` | - | `{ ok, templates }` |

The page swaps `fragments` in place (`data-image-generator-fragment`); **View** and **Delete** refetch them. Delete posts to `/api/image-ai/images/:id/delete`. On this page the preview is the wide column and the accordion the narrow one (`.app-shell:has(.panel--image-generator-preview)` in `app.css`), the reverse of the other pages.

### Settings and templates (`ImageGeneratorSettings`, `cleanImageGeneratorSettings`)

- **Transparent background** is a tick box beside the description's label (`transparent`: `"1"` or `""`). Ticked, the description route sends `background: "transparent"` to OpenAI; unticked, it sends no background. The picture is always PNG, and `decodePng`, `resampleCover` and `encodePng` keep the alpha channel, so a resampled print size stays see-through. It does not apply to a picture made from a photo. The words matter as much as the parameter: the first real transparent picture (2026-11-25, Watercolour) came back with an alpha channel but cream paper painted across all of it, because the style asked for "paper texture". So when ticked, `buildStyledPrompt` uses a style's `cutout` wording (no paper, canvas, white background, or a photograph's light and depth) and ends the prompt with `TRANSPARENT_GUIDANCE`. A test holds every style to that.
- **3 Images** is a tick box beside Transparent background (`three`: `"1"` or `""`; description mode only). Ticked, the route calls `generateImage` three times at once with the same options (`Promise.allSettled`, each still `n: 1`), so one failure does not lose the others; all three failing answers with the first error. The pictures made are stored with one shared `groupId` (`AiImage.groupId`, migration `20261125040000_ai_image_group`; `""` for a picture alone) and the reply carries `images` (all of them), `image` (the first) and `failed`. `renderImageGeneratorPreview` shows every picture of the selected one's group side by side (`.image-generator-preview__set`, three columns, each with its own buttons), so **View** on any of a set shows the set.
- `ImageGeneratorSettings` is every field of the form as text: `prompt`, `transparent`, `three`, `style`, `output`, `width`, `height`, `units`, `request`, `option`, `fileName`, `centre`, `template`. There is no `mode` and no `replace` (the user removed the **Make** and **Replace** lists on 2026-11-25): the page is in photo mode exactly while a photo is uploaded (`showMode` reads `chosenPhotos()`), and a stored `replace: "children"` is read as `option: "replace-children"`. `IMAGE_GENERATOR_DEFAULTS` is what the form starts with and what Template **None** puts back (it also clears the chosen photo). `cleanImageGeneratorSettings` turns anything posted or stored into a full valid set, and everything read from storage goes through it.
- **Last settings**: the page posts the form to `/settings` 400 ms after any change, and `GET /image-generator` renders the form from it. One row, `ImageGeneratorLastSetting`. The chosen photo is not part of it.
- **Saved templates**: `ImageGeneratorTemplate` (`name` unique, `settings` JSON), storage `src/storage/image-generator-store.ts`, migration `20261125020000_image_generator_templates`. Choosing one fills every field in.
- **Ready-made sizes**: `IMAGE_SIZE_PRESETS` in `generator.ts`, each tagged `print` or `screen`. The Template list shows None, then the presets for the Resolution chosen (`Print sizes` or `Screen sizes`), then `Saved`; the page rebuilds it when Resolution changes (`listTemplates`). Choosing one sets only `output`, `units`, `width` and `height`. The four website sizes were read from inspiredkindergartens.nz on 2026-11-25: the centre pages' gallery photos (`.gallery-image`, `FocusFill` to 875 × 580; first in the website list), the home banner (`1920x620` in its file name), the page background (`FocusFill` to 1366 × 768) and the home page's category photos (`340x235` in their file names).
- `template` in the settings is a saved template's id, a preset's key, or `""`.

### Resolution (`planImage`, `generationSizeFor`, `finishImage`)

- `output` is `print` (300 dpi, the default, drawn at quality `high`) or `screen` (72 dpi, `medium`): `IMAGE_OUTPUTS`. `units` is `px` (the default), `mm`, `cm` or `in`: `IMAGE_UNITS`. Pixels are `round(value / perInch * dpi)`; the page works the same sum out for its readout, and converts a typed width and height when Units changes so the pixels stay the same (`convertUnits`).
- **Width and height are optional.** Both given: that size. One given: the other follows the uploaded photo's shape (`photoSize` reads it from the PNG or JPEG header, allowing for a JPEG stored on its side), or makes a square when there is no photo. Neither: the photo's own size, brought down to the most the model makes in the same shape; with no photo the plan has no size, the model is asked for nothing (`auto`), and the picture is kept at the size it comes back with only its dpi set.
- The finished picture is limited to 64 to 10,000 pixels a side and 50 million pixels. There is no limit on its shape (the user removed a 4:1 limit on 2026-11-25). The model draws nothing longer than 3:1, so a longer shape is asked for at 3:1 and the extra cut off evenly by `resampleCover`; for a description, `cropGuidance` then adds a line to the prompt telling the model to keep what matters in the middle band.
- **The size asked of the model** (`generationSizeFor`): the picture's own size when the model makes it (both sides multiples of 16, within `isValidImageSize`); otherwise the nearest size of the same shape that it does make, the largest one when the picture has more pixels than the model's 8,294,400 (A4 at 300 dpi already has), the smallest when it has fewer than 655,360.
- **Afterwards** (`finishImage`): a picture that came back at exactly the planned size only has its dpi set (`stampPngDpi` writes the PNG `pHYs` chunk; the pixels are untouched). Any other is resampled to the planned pixels (`resampleCover`: bicubic, scaled to cover and cropped evenly, never stretched; the curve widens when shrinking) and written with the dpi (`encodePng`). This is the "72 dpi resampled to 300 dpi" step. A 480-pixel thumbnail is made at the same time.
- `raster.ts` reads and writes PNG with `node:zlib` only, so there is no image library to install. It reads 8 and 16-bit greyscale, RGB, palette and alpha PNGs that are not interlaced; anything else is a `502`. The generator always asks the model for PNG and stores PNG.

### Style (`IMAGE_STYLES`, `buildStyledPrompt`)

The first style, **Photo real**, is the default. The prompt sent is the description, a blank line, then `Style: <the style's text>`; `none` sends the description alone. The row keeps the description as typed and the style's key, so **Use again** can refill the form. The description is sent as typed, as **Generate with AI** on the Info Sheets does.

### From an uploaded photo

The same rule as the Info Sheets: [Images of real children never go to OpenAI](#ai-generated-images).

- The page asks `REAL_CHILDREN_QUESTION` in a dialog when **Generate** is pressed. **Yes** shows `REAL_CHILDREN_REFUSAL` and posts nothing, so the photo does not even reach this app's server. **No** posts the form with `containsRealChildren: "no"`.
- The route calls `assertNoRealChildren({ aiGenerated: false }, answer)` before it looks at the photo, then hands it to `createSlotImageRegenerator`'s function, which checks again on the line before `editImage`. That is still the only call to `editImage` in the app; the generator's routes never upload anything themselves. An upload is never flagged AI generated, so the question is never skipped here.
- **Uploading.** **Upload an image** opens the file input; photo files dropped anywhere on the form go the same way (`takePhotos`: JPEG and PNG only, put into the file input with a `DataTransfer`; the form carries `.one-pager-photo--drop` while files are over it, and a file dropped elsewhere on the page is ignored rather than opened). The photos show as thumbnails beside the button (`showPhotos`, object URLs, never the file name), with **Clear**. A photo and a **Use this** picture replace each other.
- **If no Prompt Above then use this option instead** (called "If left empty" until 2026-12-10) is shown whenever a picture is present (the user, 2026-12-10): an uploaded photo, or a generated picture (`showOption()`: a photo chosen, `baseId` set, or a picture in the preview). It hides only when there is none. With no description typed and a generated picture present, the page posts `{ baseId, option }` with an empty `prompt`: `baseId` is the "Use this" picture, or the single picture in the preview (`targetPicture()`; a set of three needs "Use this" first). The route then applies `photoRequestChoice` to that stored picture exactly as it does to an uploaded photo (ready-written prompt, replace, or upscale), through the same regenerator and `assertNoRealChildren`; the picture is the AI's own, so no question is asked. An empty `prompt` without both `baseId` and `option` is still `400`. It lists `NO_PHOTO_REQUEST_OPTION` (`none`, "(No Option)"), then `PHOTO_REQUEST_OPTIONS` (`photo-slot.ts`): the five `REGENERATION_OPTIONS`, then `replace-people` and `replace-children` ("Replace all people", "Replace children only"). `photoRequestChoice(option, replace)` turns the posted `option` into the regenerator's `option` and `replace`: a Replace choice asks for the first ready-made request and says who is replaced, with a typed request too. A posted `replace: "children"` is still honoured. The Info Sheets list `REGENERATION_OPTIONS` alone.
- **(No Option)** (the user, 2026-12-10): the blank choice, first in the list and never the default (`IMAGE_GENERATOR_DEFAULTS.option` is still `same-children`). The page's `followRequest()` moves the list to it when a request is typed into an empty box, and puts back the choice it replaced when the box is emptied; the list can still be changed by hand afterwards. With `none` and no request there is nothing to ask for: the page says `NO_PHOTO_REQUEST` before the children question, and the route answers `400` with the same words before anything is sent.
- **Remove** (the user, 2026-12-10): `remove-people`, `remove-children` and `remove-adults` ("Remove all people", "Remove all children", "Remove all adults") follow the Replace choices. Each sends a ready-written `prompt` (`REMOVE_PEOPLE_PROMPT`, `REMOVE_CHILDREN_PROMPT`, `REMOVE_ADULTS_PROMPT`, looked up in `READY_PROMPTS`): the people named are taken out and what was behind them filled in, nobody is added, and whoever stays is unchanged, so no children are described. Like the kept-as-it-is choices they apply only when the request is empty, and the real children question and `assertNoRealChildren` are unchanged.
- **Kept as it is** (the user, 2026-11-25): the list ends with `improve-realism`, `upscale-2` and `upscale-4`. They apply only when the request is empty, and replace nobody. `improve-realism` sends `REALISM_PROMPT` as the regenerator's ready-written `prompt`. An upscale (`scale` 2 or 4 on the option) sets `upscale: true`, so the regenerator sends `UPSCALE_PROMPT` at its own `high` quality, and the plan is the photo's own size times the scale in pixels, whatever Width and Height say (`planImage` limits still apply, so too big is a `400` before anything is sent). The model draws at most 8,294,400 pixels, so a larger upscale is finished by `resampleCover`. The page's size readout follows the same sum (`SCALES` in `showPixels`). The real children question and `assertNoRealChildren` are unchanged for all three.
- The regenerator takes the generator's `size`, `quality` and `format`, and `replace`: `people` (the default, `REPLACE_GUIDANCE`, what the Info Sheets always use) or `children` (`REPLACE_CHILDREN_GUIDANCE`: the adults stay as they are). The request is built by `buildRegenerationPrompt`, so it keeps the scene, describes the children, and never uses the word "Māori".
- The uploaded photo is not stored. The row's `source` is `photo` and its `prompt` is the typed request, or the chosen option's label.
- **Use this** (was "Use again"; the user, 2026-11-25). The button on a picture sets it as the one the next Generate starts from (`setBase` in the page; shown under the description with **Clear**; not part of the remembered settings). The description request then carries `baseId`. The route reads that picture from the store and its file, treats it as `{ aiGenerated: true }`, and sends it through the same regenerator with a ready-written `prompt` (`buildFromPicturePrompt`: `FROM_PICTURE_GUIDANCE`, the description, the style, and the transparent wording when ticked), so there is still one `editImage(` call and `assertNoRealChildren` still runs twice. It passes without the question because every `AiImage` row is the image model's own output: `storeAiImage` is only ever given what `generateImage` or the regenerator returned, and an uploaded photo is never stored. A test holds both halves of that. The row's `source` is `image`; with no size given the new picture keeps the base's size; **3 Images** makes three versions from the one base.
- **Batches.** The file input is `multiple`. There is no batch route: the page sends the chosen photos to `POST /api/image-generator/images` one at a time (`sendPhotos`), each as its own request with `containsRealChildren: "no"` and its own `name`, so every photo passes `assertNoRealChildren` on the server exactly as a single one does. One that fails does not stop the rest; the failures are listed in one alert at the end. The button's label counts ("Generating 2 of 5").
- **The group question.** With more than one photo chosen the dialog asks `REAL_CHILDREN_GROUP_QUESTION` ("Do any of these images contain real children?") once for the group. **Yes** shows `REAL_CHILDREN_GROUP_REFUSAL` and posts none of them.
- **Names.** `name` is the picture's file name without its extension (`AiImage.name`, migration `20261125030000_ai_image_name`, cleaned by `cleanImageFileName`). The page builds it (`pictureName`): the **File name** field, plus a space and the photo's number when there is more than one; with File name empty, the photo's own name. Choosing a **Centre** copies its name into File name. The centre list is handed in from `src/server.ts` (`centres`, the Info Sheets' `listCentres`) and fails soft to an empty list. `fileName` and `centre` are part of `ImageGeneratorSettings`, so they are remembered and saved in templates. `GET /api/image-ai/images/:id/file` saves a named picture under its name (`filename*` carries macrons).
- `test/image-generator.test.ts` ("Image Generator: a photo of real children can NEVER be sent to OpenAI") holds this. Never loosen it to get a change through.

## Things To Know

`/wiki` is the team's marketing wiki. Each article has a title and rich-text body; on save the local model assigns one category from the managed list (never free text), writes 3-8 tags and a one-sentence summary. Categories are managed (renamed, re-ordered, deleted) from the Categories modal; deleting one moves its articles to General. Archived articles are hidden and excluded from AI grounding. No article is pinned into every chat: each one is found by search, like any other document.

The editor toolbar (`src/ui/wiki/wiki-rich-text.ts`) runs `document.execCommand` for H2/H3/paragraph, bold, italic, underline, strikethrough, bullet/numbered lists, indent/outdent and links. The sanitiser stores `<b>`, `<i>`, `<strike>` and `<del>` as `<strong>`, `<em>` and `<s>`; struck text renders muted with a line through (`.rich-text s`) and keeps `text-decoration:line-through` when copied to the clipboard.

Paragraph spacing comes only from the `.rich-text p` margin. `normaliseWikiParagraphs` (`src/storage/wiki-paragraphs.ts`) runs after the sanitiser on save and again when an article is read (so older bodies display evenly too). It wraps loose top-level text in a `<p>` and drops empty `<p>`/heading blocks (`<p></p>`, `<p><br></p>`). In the editor, an empty article starts as `<p><br></p>` so the caret sits inside a paragraph, and Enter on an empty paragraph outside a list is swallowed, so a double Enter can't add a blank line. Shift+Enter still inserts a `<br>`.

Links to local folders: the shared sanitiser (`src/storage/jd-sanitize-html.ts`) turns a Windows or UNC path typed into the link prompt into a `file:///` href. Browsers won't follow `file:` links from an http page, so the wiki page script posts the href to `POST /api/wiki/open-local`, which opens a folder in Explorer, or for a file only selects it in its folder (it never runs anything). In the editor, a plain click on a link opens the hyperlink dialog (`data-wiki-link-dialog` in `wiki-rich-text.ts`, the same one the toolbar button opens) to change the address or remove the link, and Ctrl+click opens any link. A `beforeinput` handler moves text typed at the very end of a link to just after it, because Chrome otherwise extends the link (and its colour) over everything typed next.

Every live article with a body is indexed in the [help knowledge base](#help-knowledge-base-rag) as source `wiki` (URL `wiki:<id>`, built by `src/help-kb/wiki-source.ts`; summary and tags open the first chunk). Any successful `POST /api/wiki*`, and every AI tagging pass, schedules `indexWikiArticles` 3 seconds later (debounced, so a burst of autosaves embeds once); unchanged articles are skipped by content hash, and archived or deleted ones are removed. The daily sync also re-indexes the wiki.

## Code Snippets and Links

Two list pages share one design (the wiki's list, modal and editor styles):

- **Code Snippets** (`/snippets`, tables `CodeSnippet` / `CodeSnippetCategory`) - clicking a row copies the code. The AI snippet helper sees the snippet open in the editor, and any fenced code block it writes gets a **Save as snippet** button.
- **Links** (`/subscriptions`, tables `Subscription` / `SubscriptionCategory`) - titled links; clicking a row opens the link in a new tab. No chat; the single panel uses the layout's full-width focus mode. Categories render as an exclusive `<details name="subscription-groups">` accordion; only the category of the most recently used link starts open. `Subscription.lastUsedAt` is set on create, edit and duplicate, and by `POST /api/subscriptions/:id/used` when a link is opened or copied from the list. Never-used links fall back to `updatedAt`. Deleting a link removes its row in place, so the open category stays open. The former Panui Tools page (`/panui`, tables `PanuiTool` / `PanuiToolCategory`, and its newsletter-drafting chat) was retired on 2026-10-20: migration `20261020010000_merge_panui_tools_into_links` moved its links here under the "Panui Tools" category and dropped its tables.

Each has a protected **General** category. Categories are stored by name on the item, so a rename re-files items in one transaction. Link URLs are normalised by `src/storage/link-url.ts` (http/https only; a bare domain gets `https://`).

## Help Knowledge Base (RAG)

The dashboard, Communications and General chats are grounded on a shared help knowledge base (tables `HelpArticle` / `HelpChunk`):

| Source | Content | Refresh |
| --- | --- | --- |
| `mailchimp` | Mailchimp help centre, from the `mailchimp.com/main.xml` sitemap (~650 articles) | weekly |
| `google-analytics` | GA4 articles from `support.google.com/analytics`, found by following links (no sitemap; `[UA]` articles skipped) | monthly |
| `infocare` | In-house guide `knowledge/infocare/`, `docs/metric-contracts.md`, `INFOCARE/INFOCARE-LICENSE.md` | daily check |
| `meta` | In-house guide `knowledge/meta/` | daily check |
| `wiki` | Every live Things To Know article, read from `WikiArticle` | on every wiki change, plus daily check |

Meta's help centre and developer docs refuse automated requests, and Infocare has no public help centre, so those two are built from local documents. Any `.md`, `.txt`, `.html` or `.pdf` dropped into `knowledge/<source>/` is indexed (see `knowledge/README.md`).

How it works:

- **Chunking** - documents are split at their headings (`src/help-kb/parse.ts`); short sections are merged, long ones split, so each chunk is one topic.
- **Embeddings** - Ollama `nomic-embed-text`, always with `num_gpu: 0` so it runs on the CPU and never evicts the 8B chat model from the 4 GB GPU. If the embedder is down, chunks are stored for full-text search and embedded on the next sync.
- **Retrieval** - `buildHelpGrounding` in `src/storage/help-kb-store.ts` merges four ranked lists by weighted reciprocal rank fusion: vector similarity (2), Postgres full-text (0.5), an in-house-guide hybrid list (1), and exact-phrase matches such as "Review spend" (1.5). Help is only added when the best match reaches 0.68 cosine similarity or the question matches the source's topic pattern. Wiki articles are in-house, so they get the in-house vote and no link. Short wiki notes score 0.59-0.65 even when they are the right article, about the same as unrelated questions, so the wiki also has its own small keyword search: below the gate, a wiki keyword hit still lets wiki excerpts (only) through.
- **Budgets** - the chat model runs with Ollama's default 4,096-token window. The dashboard chat (also used on the Things To Know page) gets three excerpts (~3,000 characters) from Infocare, Meta, Google Analytics and the wiki. Communications gets two (~2,000 characters), or four when its prompt carries no Postmark data. General Chat gets up to four wiki excerpts (~6,000 characters).
- **Sync** - `startHelpKbSyncLoop` runs 60 seconds after startup and then daily: local documents are re-read every time, and a help centre is re-crawled when its last *complete* crawl (`SyncCursor` key `help-kb:<source>:completed-at`) is older than its refresh period, so a crawl cut short by a restart resumes. Crawls fetch one page at a time with a pause between.
- **Tuning** - `scripts/help-kb-eval.mts` runs questions with known answers through retrieval. Re-run it after changing the fusion weights, the chunking, or a guide (`npx tsx scripts/help-kb-eval.mts`).

The launcher (`scripts/open-marketing-helper.ps1`) pulls the embedding model in the background if it is missing, and `npm run ai:setup` pulls it alongside the chat model.

## Website Wiki (RAG)

A second, separate knowledge base about the public website (inspiredkindergartens.nz): what the site is, what each health audit found, and where its data is stored. Everything lives in `website/` (see `website/README.md`):

| Path | Content |
| --- | --- |
| `website/wiki/**/*.md` | The wiki pages (the master copy). The top folder is the category: `audit`, `site`, `data`, `reference`. |
| `website/pages/*.md` | The text of every page of the live site, one file per page with its `Address:` line. Written by `syncWebsitePages` (`src/website-kb/site-pages.ts`). Git-ignored; re-read from the site. |
| `website/rag/website-wiki.sqlite` | The search index. Its own SQLite file (Node's built-in `node:sqlite`), **not** in the app's Postgres database. Git-ignored; rebuilt from the wiki and the page copies. |
| `website/audit/<date>/` | Raw results of one audit: `report.txt`, `site.json`, `pages.json`, `resources.json`, `speed.json`, phone screenshots. |

How it works:

- **Index** - `indexWebsiteWiki` in `src/website-kb/store.ts` reuses the help knowledge base's Markdown chunking (`src/help-kb/parse.ts`) and the same embedding model (`AI_EMBED_MODEL`, CPU). Tables: `article`, `chunk` (text + embedding BLOB), `meta`. Unchanged pages are skipped by content hash; if the embedder is down the text is stored and embedded on the next run; a changed embedding model re-embeds everything.
- **Retrieval** - `searchWebsiteWiki` merges three ranked lists by weighted reciprocal rank fusion: vector similarity (2), BM25 keywords (1), exact two-word phrases (1.5). Node's SQLite has no FTS5 module, so BM25 is computed in memory; the wiki is under a hundred chunks. Nothing is returned when the best match is under 0.6 cosine and no keyword hits.
- **Live pages** - `syncWebsitePages` reads the sitemap, fetches each page once (GET only, one at a time, 250 ms apart), keeps the text inside `<main>` and writes it to `website/pages`. A file is rewritten only when the page's text changed; files are pruned only after a read with no failures. Indexed pages have category `page` and their address in `article.url`.
- **Grounding** - `buildWebsiteGrounding` returns one string, the shape the chats take as `extraGrounding`: excerpts from the wiki (`[Website wiki]`) and the live pages (`[Live page]`, with the address). It answers when the question matches `WEBSITE_TOPIC` or the best match reaches 0.7; with `requireTopic` only when the question names a website subject.
- **"Which pages ..." questions** - a question matching `PAGE_LIST_QUESTION` ("show me all of the webpages that show our fees") cannot be answered from a few excerpts. `findWebsitePages` reads every live page's text for the question's words and their `WORD_GROUPS` relatives (fee/cost/price/donation ...), and returns every match with the matching line and any dollar amounts. In General Chat `answerWebsitePageList` writes the complete list as the answer without the chat model (as live Infocare answers are), because the model's 4,096-token window cannot be trusted to copy 20+ addresses. An audit-style list question ("which pages have no meta description") is left to the model and the wiki.
- **Chat wiring** (`src/server.ts`) - `findKnowledgeGrounding` joins website and help grounding for General Chat (7,000 characters of website text) and both dashboard chat endpoints (2,000 characters, `requireTopic`). When website text is present the help excerpts drop to one of 1,000 characters so the prompt stays inside the window. `startWebsiteKbSyncLoop` runs 3 minutes after startup and daily: it re-reads the live pages when the last full read (`meta.pages_read_at`) is over 7 days old, then re-indexes, which also picks up edited wiki pages.
- **Picture audit** - `npx tsx scripts/website-images.mts <output markdown> <output json>` fetches every live page listed in `website/pages` and records every `<img>` tag: its kind (banner, gallery, bottom photo, editor picture ...), file, line and alt state. The result is `website/wiki/audit/<date>-evidence-pictures-alt.md`.
- **CMS (read-only)** - `npx tsx scripts/website-cms.mts check | probe | snapshot <folder> | get <admin path> <file> | getschema <admin path> <file> | getmany <folder> <admin path>...` logs in to the site's Silverstripe admin with `WEBSITE_USER_NAME` / `WEBSITE_PASSWORD` (the password is in `SECRET_KEYS`, so it is sealed in `.env`). The only form it submits is the login form; everything else is a GET, and addresses matching `CHANGES_THE_SITE` (publish, delete, save ...) are refused. `snapshot` writes the page tree and every page's edit screen to `website/cms/<date>/` (git-ignored, not indexed). It has no command that edits the site.
- **Commands** - `npx tsx scripts/website-kb.mts pages | index | status | search "<q>" | list "<q>" | answer "<q>" | ground "<q>" | eval`. Re-run `eval` after changing a wiki page or the search.
- **Audits** - `npx tsx scripts/website-audit.mts crawl` reads every page, file and outside link (GET/HEAD only, one page at a time, never submits a form) plus headers, TLS, DNS and email records; `report` rebuilds `report.txt` from the saved JSON; `psi` asks Google PageSpeed Insights (the keyless quota is often used up); `evidence` writes the `audit/<date>-evidence-*.md` wiki pages, which list the exact address, link text or picture behind every finding. `npx tsx scripts/website-speed.mts <outDir> <origin> <paths...>` measures LCP, CLS and TBT in headless Chrome over the DevTools protocol as a throttled phone and a desktop. Findings are written up as dated wiki pages, then indexed. They follow the "Facts only" rules in `website/wiki/reference/health-checks.md`: only what was observed in public code or measured from outside, with the address; nothing about where or by whom it is fixed; unchecked items in a "Not verified:" line. The chat grounding carries the same instruction.

## Important Interpretation Rules

- **Do not treat raw waitlist as clean demand.** Use actionable waitlist, waitlist age, DOB profile, and oldest/median wait.
- **Do not treat `ENROL/MAX` percentage as FTE.** It is booked daily utilisation. FTE is weekly booked minutes divided by 50 hours.
- **Do not treat estimated places as a booking guarantee.** It is a mathematical estimate from average booked child-days and licence capacity.
- **Use the selected window deliberately.** `Near 5` and `Leaving` change when the selected window changes.
- **Read advertising against demand.** An ad is not good or bad by itself; it matters whether the centre has open places, future pressure, and enough waitlist cover.
- **Check data freshness.** Each panel shows pull/snapshot timestamps. Old snapshots can make the recommendations stale.

## Data Quality Notes

- Waitlist age should use `application_date` where available.
- Waitlist `starting_date` is only a fallback and should not be treated as equivalent without saying so.
- The waitlist report is intended to cover every open, non-ignored centre. Partial source data should not be treated as complete truth.
- Centres with missing licence capacity may require manual capacity overrides before they appear correctly in analytics.

## Development Map

- `src/server.ts` - Fastify server, routes, refresh actions, local-host safety.
- `src/analytics/compute.ts` - Infocare analytics calculations.
- `src/analytics/waitlist-profile.ts` - actionable waitlist estimate constants.
- `src/analytics/windows.ts` - selectable time windows.
- `src/analytics/enrolment-quality.ts` - Enrolment Quality calculations; `src/infocare/roll-history.ts` - its Infocare fetch; `src/storage/enrolment-quality-store.ts` - its storage; `src/ui/enrolment-quality-panel.ts` - its panel.
- `src/ui/report-pdf.ts` - the shared PDF report layout (cover, header, footer, print settings); `src/ui/enrolment-quality-pdf.ts`, `src/ui/analytics-pdf.ts`, `src/ui/waitlist-pdf.ts` - the three panel PDFs.
- `src/ui/app-shell.ts` - dashboard HTML rendering and panel logic.
- `src/storage/*` - Prisma-backed persistence and view models.
- `src/infocare/*` - Infocare client, extraction, sync, and waitlist reports.
- `src/meta/*` - Meta API config, refresh, and centre matching.
- `src/google-analytics/*` - GA config, refresh, and client.
- `src/ui/wiki-app-shell.ts`, `src/ui/wiki/*` - Things To Know pages; `src/storage/wiki-store.ts` - wiki storage; `src/help-kb/wiki-source.ts` - wiki articles as knowledge base documents.
- `src/ui/snippets-app-shell.ts`, `src/ui/subscriptions-app-shell.ts` - the list pages; matching stores in `src/storage/`.
- `src/help-kb/*` - help knowledge base sources and parsers; `src/storage/help-kb-store.ts` - its sync and retrieval.
- `src/ai/embeddings.ts` - Ollama embedding client.
- `knowledge/*` - in-house help guides and drop folders for the knowledge base.
- `docs/USER-GUIDE.md` - the user guide shown at `/readme`.
- `docs/metric-contracts.md` - metric rules that should be treated as data contracts.
