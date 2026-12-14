import { readdir, readFile, mkdir } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { AiConfig } from "../ai/config.js";
import { dot, embedTexts } from "../ai/embeddings.js";
import {
  chunkEmbeddingText,
  chunkHelpArticle,
  hashHelpArticle,
  parseMarkdownDocument,
  reciprocalRankFusion,
} from "../help-kb/parse.js";

// The website wiki knowledge base (RAG). The wiki is the Markdown under
// website/wiki; this file turns it into a searchable index held in its own
// SQLite file, website/rag/website-wiki.sqlite. Nothing here touches the
// marketing app's Postgres database: the index can be deleted and rebuilt from
// the Markdown at any time.
//
// It reuses the help knowledge base's chunking and rank fusion (help-kb/parse)
// and the same embedding model, so both behave alike.

type Logger = {
  info: (payload: object, message?: string) => void;
  warn: (payload: object, message?: string) => void;
};

export type WebsiteKbConfig = {
  ai: Pick<AiConfig, "AI_PROVIDER" | "AI_BASE_URL">;
  embedModel: string;
  // The repo root; the wiki and its index live under <rootDir>/website.
  rootDir: string;
};

export const WEBSITE_DIR = "website";
// The two folders the index is built from: the hand-written wiki, and the
// copy of the live site's page text (written by site-pages.ts).
const INDEXED_FOLDERS = ["wiki", "pages"] as const;
export const WEBSITE_KB_FILE = join("website", "rag", "website-wiki.sqlite");
// The category of a page of the live site, as opposed to a wiki page.
export const PAGE_CATEGORY = "page";

function openDatabase(config: WebsiteKbConfig): DatabaseSync {
  const file = resolve(config.rootDir, WEBSITE_KB_FILE);
  const db = new DatabaseSync(file);
  // An index from before live pages were added has no url column. It is only
  // a copy of the Markdown, so it is dropped and rebuilt on the next index run.
  const columns = db.prepare("PRAGMA table_info(article)").all() as Array<{ name: string }>;
  if (columns.length > 0 && !columns.some((column) => column.name === "url")) {
    db.exec("DROP TABLE IF EXISTS chunk; DROP TABLE IF EXISTS article;");
  }
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS article (
      id INTEGER PRIMARY KEY,
      path TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      url TEXT NOT NULL DEFAULT '',
      content_hash TEXT NOT NULL,
      indexed_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS chunk (
      id INTEGER PRIMARY KEY,
      article_id INTEGER NOT NULL REFERENCES article(id) ON DELETE CASCADE,
      ordinal INTEGER NOT NULL,
      anchor TEXT NOT NULL,
      heading TEXT NOT NULL,
      text TEXT NOT NULL,
      embedding BLOB
    );
    CREATE INDEX IF NOT EXISTS chunk_article ON chunk(article_id);
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);
  return db;
}

function toBlob(vector: Float32Array): Uint8Array {
  return new Uint8Array(vector.buffer, vector.byteOffset, vector.byteLength);
}

function fromBlob(blob: Uint8Array): Float32Array {
  // Copied, so the vector is aligned whatever offset SQLite handed back.
  return new Float32Array(blob.slice().buffer);
}

// --- Indexing ---------------------------------------------------------------

async function listWikiFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listWikiFiles(path)));
    else if (/\.(md|markdown)$/i.test(entry.name)) files.push(path);
  }
  return files.sort();
}

export type WebsiteIndexResult = {
  seen: number;
  updated: number;
  unchanged: number;
  removed: number;
  failed: number;
  chunks: number;
  embedded: boolean;
};

/**
 * Brings the index up to date with the wiki's Markdown: new and edited pages
 * are chunked and embedded, unchanged ones skipped by content hash, deleted
 * ones removed. If the embedder is unavailable the text is still stored, so
 * keyword search works, and the vectors are filled in on the next run.
 */
export async function indexWebsiteWiki(config: WebsiteKbConfig, log: Logger): Promise<WebsiteIndexResult> {
  const websiteDir = resolve(config.rootDir, WEBSITE_DIR);
  await mkdir(dirname(resolve(config.rootDir, WEBSITE_KB_FILE)), { recursive: true });
  const db = openDatabase(config);
  const result: WebsiteIndexResult = { seen: 0, updated: 0, unchanged: 0, removed: 0, failed: 0, chunks: 0, embedded: true };
  try {
    // A different embedding model makes every stored vector meaningless.
    const storedModel = (db.prepare("SELECT value FROM meta WHERE key = 'embed_model'").get() as { value: string } | undefined)?.value;
    const modelChanged = storedModel !== undefined && storedModel !== config.embedModel;
    let canEmbed = config.ai.AI_PROVIDER === "ollama";
    if (!canEmbed) result.embedded = false;

    const existing = new Map(
      (
        db
          .prepare(
            `SELECT article.id, article.path, article.content_hash AS hash,
                    (SELECT COUNT(*) FROM chunk WHERE chunk.article_id = article.id AND chunk.embedding IS NULL) AS missing
             FROM article`,
          )
          .all() as Array<{ id: number; path: string; hash: string; missing: number }>
      ).map((row) => [row.path, row]),
    );

    const seen = new Set<string>();
    const files = (await Promise.all(INDEXED_FOLDERS.map((folder) => listWikiFiles(join(websiteDir, folder))))).flat();
    for (const absolute of files) {
      const path = relative(websiteDir, absolute).split(sep).join("/");
      seen.add(path);
      result.seen++;
      try {
        const fallbackTitle = path.replace(/\.(md|markdown)$/i, "").replace(/[-_/]+/g, " ");
        const markdown = await readFile(absolute, "utf8");
        const article = parseMarkdownDocument(markdown, path, fallbackTitle);
        if (!article) continue;
        const segments = path.split("/");
        const isPage = segments[0] === "pages";
        // A live page's file records the address it was read from.
        const url = isPage ? (/^Address: (https?:\/\/\S+)$/m.exec(markdown)?.[1] ?? "") : "";
        const hash = hashHelpArticle(article);
        const previous = existing.get(path);
        if (previous && previous.hash === hash && !modelChanged && !(previous.missing > 0 && canEmbed)) {
          result.unchanged++;
          continue;
        }

        const chunks = chunkHelpArticle(article);
        let vectors: Float32Array[] | null = null;
        if (canEmbed) {
          try {
            vectors = await embedTexts(
              config.ai,
              config.embedModel,
              chunks.map((chunk) => chunkEmbeddingText(article.title, chunk)),
              "document",
            );
          } catch (error) {
            canEmbed = false;
            result.embedded = false;
            log.warn({ error: String(error), path }, "Website wiki: embedding failed; storing text for keyword search only");
          }
        }

        const category = isPage ? PAGE_CATEGORY : segments.length > 2 ? segments[1] : "general";
        db.exec("BEGIN");
        try {
          if (previous) db.prepare("DELETE FROM article WHERE id = ?").run(previous.id);
          const inserted = db
            .prepare("INSERT INTO article (path, title, category, url, content_hash, indexed_at) VALUES (?, ?, ?, ?, ?, ?)")
            .run(path, article.title, category, url, hash, new Date().toISOString());
          const insertChunk = db.prepare(
            "INSERT INTO chunk (article_id, ordinal, anchor, heading, text, embedding) VALUES (?, ?, ?, ?, ?, ?)",
          );
          chunks.forEach((chunk, ordinal) => {
            insertChunk.run(inserted.lastInsertRowid, ordinal, chunk.anchor, chunk.heading, chunk.text, vectors ? toBlob(vectors[ordinal]) : null);
          });
          db.exec("COMMIT");
        } catch (error) {
          db.exec("ROLLBACK");
          throw error;
        }
        result.updated++;
      } catch (error) {
        result.failed++;
        log.warn({ error: String(error), path }, "Website wiki: page failed");
      }
    }

    for (const [path, row] of existing) {
      if (seen.has(path)) continue;
      db.prepare("DELETE FROM article WHERE id = ?").run(row.id);
      result.removed++;
    }
    if (canEmbed) {
      db.prepare("INSERT INTO meta (key, value) VALUES ('embed_model', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(config.embedModel);
    }
    result.chunks = (db.prepare("SELECT COUNT(*) AS count FROM chunk").get() as { count: number }).count;
    if (result.updated > 0 || result.removed > 0) log.info(result, "Website wiki indexed");
    return result;
  } finally {
    db.close();
  }
}

export type WebsiteKbStatus = {
  file: string;
  articles: number;
  chunks: number;
  chunksWithoutVectors: number;
  lastIndexedAt: string | null;
  // When the live website's pages were last read in full.
  pagesReadAt: string | null;
};

/** Records that the live website's pages have just been read in full. */
export function markWebsitePagesRead(config: WebsiteKbConfig): void {
  const db = openDatabase(config);
  try {
    db.prepare("INSERT INTO meta (key, value) VALUES ('pages_read_at', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(
      new Date().toISOString(),
    );
  } finally {
    db.close();
  }
}

export function getWebsiteKbStatus(config: WebsiteKbConfig): WebsiteKbStatus {
  const db = openDatabase(config);
  try {
    const counts = db
      .prepare(
        `SELECT (SELECT COUNT(*) FROM article) AS articles,
                (SELECT COUNT(*) FROM chunk) AS chunks,
                (SELECT COUNT(*) FROM chunk WHERE embedding IS NULL) AS missing,
                (SELECT MAX(indexed_at) FROM article) AS last`,
      )
      .get() as { articles: number; chunks: number; missing: number; last: string | null };
    return {
      file: resolve(config.rootDir, WEBSITE_KB_FILE),
      articles: counts.articles,
      chunks: counts.chunks,
      chunksWithoutVectors: counts.missing,
      lastIndexedAt: counts.last,
      pagesReadAt: (db.prepare("SELECT value FROM meta WHERE key = 'pages_read_at'").get() as { value: string } | undefined)?.value ?? null,
    };
  } finally {
    db.close();
  }
}

// --- Retrieval --------------------------------------------------------------

const STOP_WORDS = new Set([
  "the", "and", "for", "are", "but", "not", "you", "our", "with", "that", "this", "what", "when", "where", "which",
  "who", "how", "why", "can", "does", "did", "was", "were", "has", "have", "had", "from", "into", "about", "there",
  "their", "them", "they", "its", "all", "any", "some", "get", "should", "would", "could", "please", "tell", "give",
  "need", "want", "know", "your", "just", "like", "more", "website", "site", "page", "pages",
]);

// A light stem, so "links" finds "link" and "redirected" finds "redirect".
function stem(token: string): string {
  if (token.length > 5 && token.endsWith("ing")) return token.slice(0, -3);
  if (token.length > 4 && token.endsWith("ed")) return token.slice(0, -2);
  if (token.length > 4 && token.endsWith("ies")) return `${token.slice(0, -3)}y`;
  if (token.length > 3 && token.endsWith("s") && !token.endsWith("ss")) return token.slice(0, -1);
  return token;
}

function tokenize(text: string, dropStopWords: boolean): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9āēīōū]+/)
    .filter((token) => token.length > 2 && !(dropStopWords && STOP_WORDS.has(token)))
    .map(stem);
}

type StoredChunk = {
  id: number;
  path: string;
  title: string;
  category: string;
  url: string;
  heading: string;
  text: string;
  vector: Float32Array | null;
};

function loadChunks(config: WebsiteKbConfig): StoredChunk[] {
  const db = openDatabase(config);
  try {
    const rows = db
      .prepare(
        `SELECT chunk.id, article.path, article.title, article.category, article.url, chunk.heading, chunk.text, chunk.embedding
         FROM chunk JOIN article ON article.id = chunk.article_id
         ORDER BY article.path, chunk.ordinal`,
      )
      .all() as Array<{ id: number; path: string; title: string; category: string; url: string; heading: string; text: string; embedding: Uint8Array | null }>;
    return rows.map((row) => ({
      id: row.id,
      path: row.path,
      title: row.title,
      category: row.category,
      url: row.url,
      heading: row.heading,
      text: row.text,
      vector: row.embedding ? fromBlob(row.embedding) : null,
    }));
  } finally {
    db.close();
  }
}

// Okapi BM25 over the chunks; the wiki is a few hundred chunks, so scoring
// them all in memory takes well under a millisecond.
function bm25Ranking(chunks: StoredChunk[], queryTerms: string[]): Array<{ id: number; score: number }> {
  if (queryTerms.length === 0) return [];
  const documents = chunks.map((chunk) => tokenize(`${chunk.title} ${chunk.heading} ${chunk.text}`, false));
  const averageLength = documents.reduce((sum, tokens) => sum + tokens.length, 0) / Math.max(1, documents.length);
  const documentFrequency = new Map<string, number>();
  for (const term of new Set(queryTerms)) {
    documentFrequency.set(term, documents.filter((tokens) => tokens.includes(term)).length);
  }
  const k1 = 1.4;
  const b = 0.75;
  return chunks
    .map((chunk, index) => {
      const tokens = documents[index];
      let score = 0;
      for (const term of new Set(queryTerms)) {
        const frequency = tokens.filter((token) => token === term).length;
        if (frequency === 0) continue;
        const containing = documentFrequency.get(term) ?? 0;
        const idf = Math.log(1 + (documents.length - containing + 0.5) / (containing + 0.5));
        score += (idf * frequency * (k1 + 1)) / (frequency + k1 * (1 - b + (b * tokens.length) / averageLength));
      }
      return { id: chunk.id, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score);
}

// Consecutive word pairs from the question found as-is in a chunk: a named
// thing ("meta description", "broken links") is a much stronger signal than
// the same words scattered through a page.
function phraseRanking(chunks: StoredChunk[], queryTerms: string[]): Array<{ id: number; score: number }> {
  const pairs = new Set<string>();
  for (let index = 1; index < queryTerms.length; index++) pairs.add(`${queryTerms[index - 1]} ${queryTerms[index]}`);
  if (pairs.size === 0) return [];
  return chunks
    .map((chunk) => {
      const text = ` ${tokenize(`${chunk.title} ${chunk.heading} ${chunk.text}`, true).join(" ")} `;
      let score = 0;
      for (const pair of pairs) if (text.includes(` ${pair} `)) score++;
      return { id: chunk.id, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score);
}

const CANDIDATES_PER_METHOD = 20;
// Rank-fusion weights for [vector, keyword (BM25), exact phrase].
const FUSION_WEIGHTS = [2, 1, 1.5];
const MAX_CHUNKS_PER_ARTICLE = 3;
// Below this cosine score, with no keyword hit either, the question is not
// about anything the wiki covers.
export const WEBSITE_MIN_SIMILARITY = 0.6;

export type WebsiteSearchHit = {
  path: string;
  title: string;
  category: string;
  // The live page's address; empty for a wiki page.
  url: string;
  heading: string;
  text: string;
  similarity: number | null;
  keywordScore: number;
  fusedScore: number;
};

export type WebsiteSearchOptions = {
  maxChunks?: number;
  log?: Logger;
  // "wiki" searches only the hand-written wiki, "pages" only the live site's text.
  scope?: "all" | "wiki" | "pages";
};

/**
 * Hybrid search over the website wiki: meaning (vector), keywords (BM25) and
 * exact phrases each rank the chunks, merged by reciprocal rank fusion. Falls
 * back to keywords alone when the embedder is unavailable.
 */
export async function searchWebsiteWiki(
  config: WebsiteKbConfig,
  query: string,
  options: WebsiteSearchOptions = {},
): Promise<WebsiteSearchHit[]> {
  const question = query.trim();
  if (!question) return [];
  const scope = options.scope ?? "all";
  const chunks = loadChunks(config).filter(
    (chunk) => scope === "all" || (scope === "pages") === (chunk.category === PAGE_CATEGORY),
  );
  if (chunks.length === 0) return [];

  const similarity = new Map<number, number>();
  if (config.ai.AI_PROVIDER === "ollama" && chunks.some((chunk) => chunk.vector)) {
    try {
      const [queryVector] = await embedTexts(config.ai, config.embedModel, [question], "query", 15_000);
      for (const chunk of chunks) if (chunk.vector) similarity.set(chunk.id, dot(queryVector, chunk.vector));
    } catch (error) {
      options.log?.warn({ error: String(error) }, "Website wiki vector search unavailable; using keywords only");
    }
  }
  const vectorIds = [...similarity.entries()]
    .sort((left, right) => right[1] - left[1])
    .slice(0, CANDIDATES_PER_METHOD)
    .map(([id]) => id);

  const queryTerms = tokenize(question, true);
  const keyword = bm25Ranking(chunks, queryTerms);
  const keywordScore = new Map(keyword.map((entry) => [entry.id, entry.score]));
  const phrase = phraseRanking(chunks, queryTerms);

  const bestSimilarity = vectorIds.length ? (similarity.get(vectorIds[0]) ?? 0) : 0;
  if (bestSimilarity < WEBSITE_MIN_SIMILARITY && keyword.length === 0) return [];

  const ranked = reciprocalRankFusion(
    [vectorIds, keyword.slice(0, CANDIDATES_PER_METHOD).map((entry) => entry.id), phrase.slice(0, CANDIDATES_PER_METHOD).map((entry) => entry.id)],
    60,
    FUSION_WEIGHTS,
  );
  const byId = new Map(chunks.map((chunk) => [chunk.id, chunk]));
  const perArticle = new Map<string, number>();
  const hits: WebsiteSearchHit[] = [];
  for (const entry of ranked) {
    const chunk = byId.get(entry.id);
    if (!chunk) continue;
    const count = perArticle.get(chunk.path) ?? 0;
    if (count >= MAX_CHUNKS_PER_ARTICLE) continue;
    perArticle.set(chunk.path, count + 1);
    hits.push({
      path: chunk.path,
      title: chunk.title,
      category: chunk.category,
      url: chunk.url,
      heading: chunk.heading,
      text: chunk.text,
      similarity: similarity.get(chunk.id) ?? null,
      keywordScore: keywordScore.get(chunk.id) ?? 0,
      fusedScore: entry.score,
    });
    if (hits.length >= (options.maxChunks ?? 5)) break;
  }
  return hits;
}

// A chat is about many things besides the website, and wiki chunks share words
// with them ("children enrolled", a kindergarten's name). Excerpts are only
// offered when the question names a website subject, or its best match is
// close in meaning. Measured 2026-12-11: website questions scored 0.70-0.78,
// an enrolment question about a named kindergarten 0.68.
export const WEBSITE_TOPIC =
  /\b(?:web ?sites?|web ?pages?|home ?page|site ?map|robots|seo|search engines?|google|meta descriptions?|page titles?|headings?|alt text|broken links?|redirects?|page speed|slow|load(?:s|ing)? time|core web vitals|image sizes?|accessib\w*|screen readers?|wcag|https|ssl|tls|certificate|security headers?|cookies?|tracking|pixel|tag manager|dmarc|spf|dkim|email domain|dns|hosting|silverstripe|cms|audit\w*|wiki|enquiry forms?|enrolment forms?|contact forms?|where .{0,40}(?:stored|kept|saved))\b/i;
const GROUNDING_MIN_SIMILARITY = 0.7;

// --- "Which pages ..." questions ---------------------------------------------

// A question asking for a list of pages ("show me all of the webpages that
// show our fees"). A few excerpts cannot answer "all", so these are answered
// from every live page's text instead.
export const PAGE_LIST_QUESTION =
  /\b(?:which|what|all|every|any|list|show|find|how many)\b.{0,60}\b(?:web ?pages?|pages?|urls?)\b|\b(?:where|anywhere)\b.{0,60}\bon (?:our|the) (?:web ?site|site)\b/i;

// Words that ask for the list rather than say what to look for.
const LIST_STOP_WORDS = new Set(
  [
    "show", "list", "find", "webpage", "webpages", "web", "url", "link", "mention", "contain", "include", "talk", "say", "display",
    "every", "each", "many", "have", "that", "refer", "reference", "about", "anywhere", "inspired", "kindergarten",
    "currently", "info", "information", "detail", "word",
  ].map(stem),
);

// Words a marketer treats as one subject. A page matches a subject when it
// uses any word of the group; the answer says which word it was.
const WORD_GROUPS: string[][] = [
  ["fee", "cost", "price", "pricing", "charge", "donation", "payment"],
  ["enrol", "enrolment", "enroll", "enrollment"],
  ["hour", "open", "session", "timetable"],
  ["job", "vacancy", "career", "employment"],
].map((group) => group.map(stem));

function wordGroup(term: string): string[] {
  return WORD_GROUPS.find((group) => group.includes(term)) ?? [term];
}

export type WebsitePageMatch = {
  url: string;
  title: string;
  path: string;
  // The line of the page that matched, shortened.
  snippet: string;
  // True when the page uses the asked-for word itself, false for a related word.
  exact: boolean;
  // Dollar amounts found on the page, for money questions.
  amounts: string[];
  score: number;
};

export type WebsitePageList = {
  terms: string[];
  matches: WebsitePageMatch[];
  // Pages close in meaning that use none of the words.
  related: WebsitePageMatch[];
  pageCount: number;
  readOn: string | null;
};

const WORD = /[a-z0-9āēīōū]+/gi;
const MONEY_GROUP = WORD_GROUPS[0];
const RELATED_MIN_SIMILARITY = 0.64;

function snippetAround(line: string, start: number, end: number, width = 150): string {
  const from = Math.max(0, start - Math.floor((width - (end - start)) / 3));
  const piece = line.slice(from, from + width).trim();
  return `${from > 0 ? "…" : ""}${piece}${from + width < line.length ? "…" : ""}`;
}

/**
 * Every live page whose text uses the words a question asks about, with the
 * line that matched. Unlike searchWebsiteWiki this is exhaustive: it reads all
 * pages rather than ranking a few chunks, so "all pages that ..." is complete.
 */
export async function findWebsitePages(config: WebsiteKbConfig, query: string, log?: Logger): Promise<WebsitePageList | null> {
  const chunks = loadChunks(config).filter((chunk) => chunk.category === PAGE_CATEGORY);
  if (chunks.length === 0) return null;
  const rawWords = (query.toLowerCase().match(WORD) ?? []).filter(
    (word) => word.length > 2 && !STOP_WORDS.has(word) && !LIST_STOP_WORDS.has(stem(word)),
  );
  const terms = [...new Set(rawWords.map(stem))];
  if (terms.length === 0) return null;
  const groups = terms.map(wordGroup);
  const wantsMoney = terms.some((term) => MONEY_GROUP.includes(term));

  const byPath = new Map<string, StoredChunk[]>();
  for (const chunk of chunks) (byPath.get(chunk.path) ?? byPath.set(chunk.path, []).get(chunk.path)!).push(chunk);

  let readOn: string | null = null;
  const candidates: Array<WebsitePageMatch & { groupsMatched: number }> = [];
  for (const [path, pageChunks] of byPath) {
    const first = pageChunks[0];
    const lines = [first.title, ...pageChunks.flatMap((chunk) => [chunk.heading, ...chunk.text.split("\n")])].filter(
      (line) => line && !/^Address: /.test(line),
    );
    const date = /Read from the live website on (\d{4}-\d{2}-\d{2})/.exec(pageChunks.map((chunk) => chunk.text).join("\n"))?.[1];
    if (date && (!readOn || date > readOn)) readOn = date;

    const matchedGroups = new Set<number>();
    let exact = false;
    let score = 0;
    let snippet = "";
    let snippetIsExact = false;
    for (const line of lines) {
      if (/^Read from the live website on /.test(line)) continue;
      for (const match of line.matchAll(WORD)) {
        const word = stem(match[0].toLowerCase());
        const groupIndex = groups.findIndex((group) => group.includes(word));
        if (groupIndex < 0) continue;
        matchedGroups.add(groupIndex);
        const isExact = terms.includes(word);
        exact ||= isExact;
        score += (isExact ? 2 : 1) + (line === first.title ? 5 : 0);
        if (!snippet || (isExact && !snippetIsExact)) {
          snippet = snippetAround(line, match.index ?? 0, (match.index ?? 0) + match[0].length);
          snippetIsExact = isExact;
        }
      }
    }
    if (matchedGroups.size === 0) continue;
    const amounts = wantsMoney ? [...new Set(lines.join("\n").match(/\$\s?\d[\d,]*(?:\.\d{2})?/g) ?? [])].slice(0, 6) : [];
    candidates.push({ url: first.url, title: first.title, path, snippet, exact, amounts, score: score + amounts.length * 3, groupsMatched: matchedGroups.size });
  }

  // A page must cover every subject asked about; if none does, the pages that cover the most.
  const most = Math.max(0, ...candidates.map((candidate) => candidate.groupsMatched));
  const matches = candidates
    .filter((candidate) => candidate.groupsMatched === most)
    .sort((left, right) => Number(right.exact) - Number(left.exact) || right.score - left.score)
    .map(({ groupsMatched: _groupsMatched, ...match }) => match);

  const related: WebsitePageMatch[] = [];
  if (config.ai.AI_PROVIDER === "ollama") {
    try {
      const [queryVector] = await embedTexts(config.ai, config.embedModel, [rawWords.join(" ")], "query", 15_000);
      const matched = new Set(matches.map((match) => match.path));
      const best = new Map<string, { chunk: StoredChunk; score: number }>();
      for (const chunk of chunks) {
        if (!chunk.vector || matched.has(chunk.path)) continue;
        const score = dot(queryVector, chunk.vector);
        if (score >= RELATED_MIN_SIMILARITY && score > (best.get(chunk.path)?.score ?? 0)) best.set(chunk.path, { chunk, score });
      }
      for (const { chunk, score } of [...best.values()].sort((left, right) => right.score - left.score).slice(0, 5)) {
        const line = chunk.text.split("\n").find((entry) => entry.length > 40 && !/^(Address|Read from)/.test(entry)) ?? chunk.heading;
        related.push({ url: chunk.url, title: chunk.title, path: chunk.path, snippet: snippetAround(line, 0, 0), exact: false, amounts: [], score });
      }
    } catch (error) {
      log?.warn({ error: String(error) }, "Website page list: related-page search unavailable");
    }
  }
  return { terms: [...new Set(rawWords)], matches, related, pageCount: byPath.size, readOn };
}

function formatPageList(list: WebsitePageList, charBudget: number): { text: string; shown: WebsitePageMatch[] } {
  const words = list.terms.map((term) => `"${term}"`).join(" and ");
  const lines = [
    `Website page search. The app read all ${list.pageCount} pages of the live website inspiredkindergartens.nz${list.readOn ? ` (last read ${list.readOn})` : ""} and checked the words on each one for ${words} and closely related words.`,
    list.matches.length
      ? `${list.matches.length} pages match. This is the complete list: give every page below with its address, in this order, and do not add any page that is not listed.`
      : `No page uses ${words} or a related word. Say so plainly.`,
    `Pages marked [related word] do not use ${words} itself but a related word (shown in the quote); list them after the others under their own heading.`,
    "Only words on the page are searched. Words inside pictures and inside PDF files are not, so say that a page could still show this in a picture.",
  ];
  const shown: WebsitePageMatch[] = [];
  let used = lines.join("\n").length;
  const describe = (match: WebsitePageMatch, withSnippet: boolean) =>
    `- ${match.exact ? "" : "[related word] "}${match.title}: ${match.url}${match.amounts.length ? ` [amounts on the page: ${match.amounts.join(", ")}]` : ""}${withSnippet && match.snippet ? ` — "${match.snippet}"` : ""}`;
  // Snippets are dropped before pages are: the list of addresses matters most.
  const full = list.matches.map((match) => describe(match, true));
  const withSnippets = used + full.join("\n").length <= charBudget;
  for (const match of list.matches) {
    const line = describe(match, withSnippets);
    if (used + line.length + 1 > charBudget && shown.length > 0) break;
    lines.push(line);
    shown.push(match);
    used += line.length + 1;
  }
  if (shown.length < list.matches.length) {
    lines.push(`(${list.matches.length - shown.length} more matching pages did not fit here. Say that the list was cut short and how many are missing.)`);
  }
  if (list.related.length > 0 && used < charBudget - 300) {
    lines.push("", `Other pages on the same subject that do not use those words (mention them separately as "possibly related"):`);
    for (const match of list.related) {
      const line = describe(match, false);
      if (used + line.length + 1 > charBudget) break;
      lines.push(line);
      used += line.length + 1;
    }
  }
  return { text: lines.join("\n"), shown };
}

/**
 * The finished answer to a "which pages ..." question, as Markdown, or null
 * when the question is not one or no page matches. A complete list of
 * addresses is copied out by the app rather than by the chat model: the model
 * has a small window and must not drop or invent an address.
 */
export async function answerWebsitePageList(config: WebsiteKbConfig, query: string, log?: Logger): Promise<string | null> {
  if (!PAGE_LIST_QUESTION.test(query)) return null;
  // "Which pages have no meta description" is an audit question: the answer is
  // a finding in the wiki, not a word on a page, so the chat model answers it.
  if (WEBSITE_TOPIC.test(query.replace(/\b(?:web ?sites?|web ?pages?|home ?page)\b/gi, " "))) return null;
  let list: WebsitePageList | null;
  try {
    list = await findWebsitePages(config, query, log);
  } catch (error) {
    log?.warn({ error: String(error) }, "Website page list failed");
    return null;
  }
  if (!list || list.matches.length === 0) return null;
  const words = list.terms.map((term) => `"${term}"`).join(" and ");
  const item = (match: WebsitePageMatch, index: number) =>
    `${index + 1}. [${match.title}](${match.url})${match.amounts.length ? `. Amounts on the page: ${match.amounts.join(", ")}` : ""}${match.snippet && match.snippet !== match.title ? `\n   "${match.snippet}"` : ""}`;
  const exact = list.matches.filter((match) => match.exact);
  const loose = list.matches.filter((match) => !match.exact);
  const lines = [
    `I checked the words on all ${list.pageCount} pages of inspiredkindergartens.nz${list.readOn ? ` (last read on ${list.readOn})` : ""}.`,
  ];
  if (exact.length > 0) lines.push("", `**${exact.length} ${exact.length === 1 ? "page uses" : "pages use"} ${words}:**`, "", ...exact.map(item));
  if (loose.length > 0) {
    lines.push(
      "",
      `**${loose.length} ${exact.length > 0 ? "more " : ""}${loose.length === 1 ? "page does" : "pages do"} not use ${words} but ${loose.length === 1 ? "uses" : "use"} a related word:**`,
      "",
      ...loose.map(item),
    );
  }
  if (list.related.length > 0) {
    lines.push("", "**Possibly related, by meaning only:**", "", ...list.related.map((match, index) => `${index + 1}. [${match.title}](${match.url})`));
  }
  lines.push("", "Only the words on each page are checked. Words inside pictures and PDF files are not.");
  return lines.join("\n");
}

// --- Grounding for a chat ---------------------------------------------------

export type WebsiteGrounding = {
  text: string;
  // Wiki pages (url null) and live pages (url set) the answer drew on.
  sources: Array<{ title: string; path: string; url: string | null }>;
};

export type WebsiteGroundingOptions = {
  maxChunks: number;
  charBudget: number;
  // A chat with its own data (the dashboard) only wants the website when the
  // question names it. A general chat also takes a question that is simply
  // close in meaning to what the wiki and the site's pages say.
  requireTopic?: boolean;
  log?: Logger;
};

function selectHits(hits: WebsiteSearchHit[], maxChunks: number, charBudget: number): WebsiteSearchHit[] {
  const selected: WebsiteSearchHit[] = [];
  let used = 0;
  for (const hit of hits) {
    const cost = hit.text.length + hit.title.length + 120;
    if (selected.length > 0 && used + cost > charBudget) continue;
    if (selected.length === 0 && cost > charBudget) continue;
    selected.push(hit);
    used += cost;
    if (selected.length >= maxChunks) break;
  }
  return selected;
}

/**
 * What the website knowledge base has for a question, as one block of text for
 * a chat prompt (the chats' extra grounding). A "which pages ..." question
 * gets the complete list of matching live pages; any other website question
 * gets the best excerpts from the wiki and the live pages. Fails soft: returns
 * null when nothing relevant is found or the search itself errors.
 */
export async function buildWebsiteGrounding(
  config: WebsiteKbConfig,
  query: string,
  options: WebsiteGroundingOptions,
): Promise<WebsiteGrounding | null> {
  try {
    const onTopic = WEBSITE_TOPIC.test(query);
    const wantsList = PAGE_LIST_QUESTION.test(query);
    if (options.requireTopic && !onTopic && !wantsList) return null;

    const sources: WebsiteGrounding["sources"] = [];
    const addSource = (title: string, path: string, url: string) => {
      if (!sources.some((source) => source.path === path)) sources.push({ title, path, url: url || null });
    };
    const blocks: string[] = [];
    let excerptBudget = options.charBudget;
    let maxChunks = options.maxChunks;

    const list = wantsList ? await findWebsitePages(config, query, options.log) : null;
    if (list && list.matches.length > 0) {
      // The list takes most of the room; the wiki may still hold an audit
      // finding that answers the same question ("which pages have no h1").
      const formatted = formatPageList(list, Math.floor(options.charBudget * 0.75));
      blocks.push(formatted.text);
      formatted.shown.forEach((match) => addSource(match.title, match.path, match.url));
      excerptBudget = options.charBudget - formatted.text.length;
      maxChunks = Math.min(maxChunks, 2);
    }

    const hits = await searchWebsiteWiki(config, query, {
      maxChunks: options.maxChunks * 2,
      log: options.log,
      scope: blocks.length > 0 ? "wiki" : "all",
    });
    const bestSimilarity = Math.max(0, ...hits.map((hit) => hit.similarity ?? 0));
    // Beside a page list, a wiki excerpt must earn its room by meaning.
    const relevant = blocks.length > 0 ? bestSimilarity >= GROUNDING_MIN_SIMILARITY : onTopic || wantsList || bestSimilarity >= GROUNDING_MIN_SIMILARITY;
    const selected = relevant && excerptBudget > 600 ? selectHits(hits, maxChunks, excerptBudget) : [];
    if (selected.length > 0) {
      const lines = [
        "Website knowledge base excerpts retrieved for this question. [Website wiki] is the in-house record of the public website inspiredkindergartens.nz: its audits, known concerns, and where its data is stored. [Live page] is the text of a page on that website.",
        "Answer website questions from these excerpts: use their exact figures, page addresses and dates, and say which page you used. Give a page's full address whenever you name a page.",
        "Each audit finding carries the date it was measured. Say that date, and do not present an old finding as the site's state today.",
        "State only what the excerpts say. Do not add a cause, an effect, who should fix something, where in the CMS it is fixed or how long it takes unless an excerpt says so. Repeat any \"Not verified\" line that applies.",
        "If the excerpts do not cover the question, say so rather than guessing.",
      ];
      for (const hit of selected) {
        const live = hit.category === PAGE_CATEGORY;
        lines.push(
          "",
          `### [${live ? "Live page" : "Website wiki"}] ${hit.title}${hit.heading ? ` - ${hit.heading}` : ""}`,
          live ? `Source: ${hit.url}` : `Source: wiki page website/${hit.path}`,
          hit.text,
        );
        addSource(hit.title, hit.path, hit.url);
      }
      blocks.push(lines.join("\n"));
    }
    return blocks.length > 0 ? { text: blocks.join("\n\n"), sources } : null;
  } catch (error) {
    options.log?.warn({ error: String(error) }, "Website knowledge base search failed");
    return null;
  }
}
