// The website wiki knowledge base (RAG) from the command line.
//
//   npx tsx scripts/website-kb.mts pages              read the live site's pages into website/pages, then index
//   npx tsx scripts/website-kb.mts list "question"    every live page that matches a "which pages ..." question
//   npx tsx scripts/website-kb.mts index              rebuild the index from website/wiki and website/pages
//   npx tsx scripts/website-kb.mts status             what the index holds
//   npx tsx scripts/website-kb.mts search "question"  the chunks a question retrieves
//   npx tsx scripts/website-kb.mts ground "question"  the text a chat would be given
//   npx tsx scripts/website-kb.mts eval               questions with known answers
//
// The index is website/rag/website-wiki.sqlite, separate from the app's database.
import "dotenv/config";
import { syncWebsitePages } from "../src/website-kb/site-pages.js";
import {
  answerWebsitePageList,
  buildWebsiteGrounding,
  findWebsitePages,
  getWebsiteKbStatus,
  indexWebsiteWiki,
  markWebsitePagesRead,
  searchWebsiteWiki,
  type WebsiteKbConfig,
} from "../src/website-kb/store.js";

const config: WebsiteKbConfig = {
  ai: { AI_PROVIDER: "ollama", AI_BASE_URL: process.env.AI_BASE_URL ?? "http://127.0.0.1:11434" },
  // The help search model (the app's AI_EMBED_MODEL), which runs on the CPU.
  embedModel: process.env.AI_EMBED_MODEL ?? "nomic-embed-text",
  rootDir: process.cwd(),
};
const log = {
  info: (payload: object, message?: string) => console.log(message ?? "", JSON.stringify(payload)),
  warn: (payload: object, message?: string) => console.warn(message ?? "", JSON.stringify(payload)),
};

const [command = "status", ...rest] = process.argv.slice(2);
const question = rest.join(" ");

if (command === "index") {
  console.log(JSON.stringify(await indexWebsiteWiki(config, log), null, 2));
  console.log(JSON.stringify(getWebsiteKbStatus(config), null, 2));
} else if (command === "status") {
  console.log(JSON.stringify(getWebsiteKbStatus(config), null, 2));
} else if (command === "search") {
  for (const hit of await searchWebsiteWiki(config, question, { maxChunks: 6, log })) {
    console.log(
      `\n[${hit.similarity?.toFixed(3) ?? "no vector"} cos | ${hit.keywordScore.toFixed(2)} bm25] ${hit.path} :: ${hit.title}${hit.heading ? ` - ${hit.heading}` : ""}`,
    );
    console.log(hit.text.slice(0, 400).replace(/\n/g, "\n    "));
  }
} else if (command === "pages") {
  // Read the live site's pages into website/pages, then rebuild the index.
  const read = await syncWebsitePages(config.rootDir, log);
  console.log(JSON.stringify(read, null, 2));
  if (read.pages > 0 && read.failed === 0) markWebsitePagesRead(config);
  console.log(JSON.stringify(await indexWebsiteWiki(config, log), null, 2));
} else if (command === "list") {
  const list = await findWebsitePages(config, question, log);
  if (!list) console.log("(no live pages indexed, or nothing to look for)");
  else {
    console.log(`${list.matches.length} of ${list.pageCount} pages match ${list.terms.join(", ")}`);
    for (const match of list.matches) console.log(`${match.exact ? "exact  " : "related"} ${match.url} ${match.amounts.join(" ")}\n        ${match.snippet}`);
    for (const match of list.related) console.log(`meaning ${match.url} (${match.score.toFixed(3)})`);
  }
} else if (command === "answer") {
  console.log((await answerWebsitePageList(config, question, log)) ?? "(not a page-list question, or no page matches)");
} else if (command === "ground") {
  const grounding = await buildWebsiteGrounding(config, question, { maxChunks: 4, charBudget: 6000, log });
  console.log(grounding ? grounding.text : "(nothing relevant in the website knowledge base)");
  if (grounding) console.log(`\n[${grounding.text.length} characters]`);
} else if (command === "eval") {
  // Each question must retrieve a passage containing its answer within the
  // top three chunks. The last ones must retrieve nothing at all.
  const cases: Array<[string, string | RegExp | null]> = [
    ["Is there anything wrong with our robots.txt?", "iam.groot"],
    ["Which pages have no meta description?", /meta description/i],
    ["Are there any broken links on the website?", /broken/i],
    ["How fast does the home page load on a phone?", /Largest Contentful Paint|LCP/],
    ["Where is the website audit data stored?", "website/audit"],
    ["Where is the wiki search index kept, and is it in the marketing app database?", "website-wiki.sqlite"],
    ["What platform does the website run on?", /Silverstripe/i],
    ["Does our email domain have DMARC?", /DMARC/],
    ["When does the SSL certificate expire?", /certificate/i],
    ["Which images are too large?", /KB|MB/],
    ["Is the enrolment enquiry form protected against spam?", /spam|CAPTCHA/i],
    ["What tracking is on the site?", /Google Tag Manager/],
    ["Which findings affect the most pages?", /most pages affected/i],
    ["What did the audit not verify about the logo typo?", /Not verified: whether this text comes from a CMS setting/],
    ["What is the recipe for pavlova?", null],
  ];
  let passed = 0;
  for (const [text, needle] of cases) {
    const hits = await searchWebsiteWiki(config, text, { maxChunks: 3, log, scope: "wiki" });
    const joined = hits.map((hit) => `${hit.title} ${hit.heading} ${hit.text}`).join("\n");
    const ok = needle === null ? hits.length === 0 : typeof needle === "string" ? joined.includes(needle) : needle.test(joined);
    if (ok) passed++;
    console.log(`${ok ? "PASS" : "MISS"}  ${text}${ok ? "" : `  -> got: ${hits.map((hit) => `${hit.path}#${hit.heading}`).join(" | ") || "nothing"}`}`);
  }
  // A chat question that is not about the website must be given no excerpts.
  const offTopic = ["How many children are enrolled at Katikati this term?", "Write a Facebook post about Matariki"];
  for (const text of offTopic) {
    const grounding = await buildWebsiteGrounding(config, text, { maxChunks: 3, charBudget: 3000, log });
    if (!grounding) passed++;
    console.log(`${grounding ? "MISS" : "PASS"}  (no excerpts expected) ${text}`);
  }
  console.log(`${passed}/${cases.length + offTopic.length}`);
} else {
  console.log("Commands: index | status | search <question> | ground <question> | eval");
}
