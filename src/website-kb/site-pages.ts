import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { decodeEntities, helpHtmlToText, splitHtmlOnHeadings } from "../help-kb/parse.js";

// The words on the public website's pages, kept as one Markdown file per page
// under website/pages so the website knowledge base can answer "which pages
// say X". The files are a copy of the live site: never edit them by hand, the
// next read overwrites them.

type Logger = {
  info: (payload: object, message?: string) => void;
  warn: (payload: object, message?: string) => void;
};

export const WEBSITE_ORIGIN = "https://inspiredkindergartens.nz";
export const WEBSITE_PAGES_DIR = join("website", "pages");

const USER_AGENT = "MarketingHelperAI/1.0 (site owner's own knowledge base; one request at a time)";
const FETCH_TIMEOUT_MS = 25_000;
const PAUSE_MS = 250;
const MAX_PAGES = 400;

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function fetchPage(url: string): Promise<{ status: number; finalUrl: string; type: string; body: string }> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xml;q=0.9,*/*;q=0.8" },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  return {
    status: response.status,
    finalUrl: response.url || url,
    type: response.headers.get("content-type") ?? "",
    body: response.ok ? await response.text() : "",
  };
}

/** Every page address in the site's sitemap (following a sitemap index). */
async function readSitemapUrls(origin: string): Promise<string[]> {
  const queue = [`${origin}/sitemap.xml`];
  const seen = new Set<string>();
  const urls = new Set<string>();
  while (queue.length > 0 && seen.size < 30) {
    const url = queue.shift()!;
    if (seen.has(url)) continue;
    seen.add(url);
    const { body } = await fetchPage(url);
    const locations = [...body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => decodeEntities(match[1]));
    if (/<sitemapindex/i.test(body)) queue.push(...locations);
    else locations.filter((location) => location.startsWith(origin)).forEach((location) => urls.add(location));
  }
  return [...urls];
}

export type WebsitePage = { url: string; title: string; markdownBody: string };

/**
 * One page's HTML as Markdown: the text of its <main>, split at its headings.
 * Menus, the footer, scripts and form drop-down options are left out.
 */
export function websitePageToMarkdown(html: string, url: string): WebsitePage | null {
  const rawTitle = helpHtmlToText(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "").replace(/\s+/g, " ").trim();
  const main = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html)?.[1] ?? "";
  const h1 = helpHtmlToText(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i.exec(main)?.[1] ?? "").replace(/\s+/g, " ").trim();
  // "Page name - Site name": the site name is the same on every page.
  const title = rawTitle.replace(/\s+[-|]\s+[^-|]+$/, "").trim() || h1 || url;

  const content = main
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<select\b[\s\S]*?<\/select>/gi, " ")
    .replace(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi, " ")
    // Lower headings become their own line, so a heading is never glued to its text.
    .replace(/<h([4-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi, "<p>$2</p>");
  const sections = splitHtmlOnHeadings(content);
  const lines: string[] = [];
  for (const section of sections) {
    // A line of page text that starts with "#" would read as a Markdown heading.
    const text = section.text.replace(/^#/gm, "\\#");
    if (section.heading) lines.push(`## ${section.heading}`, "");
    lines.push(text, "");
  }
  const markdownBody = lines.join("\n").trim();
  if (!markdownBody && !h1) return null;
  return { url, title, markdownBody: markdownBody || h1 };
}

function pageFilePath(url: string): string {
  const segments = new URL(url).pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => segment.toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "page");
  return `${segments.length ? segments.join("/") : "home"}.md`;
}

const DATE_LINE = /^Read from the live website on \d{4}-\d{2}-\d{2}\.$/m;

function renderPageFile(page: WebsitePage, date: string): string {
  return [`# ${page.title}`, "", `Address: ${page.url}`, `Read from the live website on ${date}.`, "", page.markdownBody, ""].join("\n");
}

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await listFiles(path)));
    else if (entry.name.endsWith(".md")) files.push(path);
  }
  return files;
}

export type WebsitePagesSyncResult = { listed: number; pages: number; written: number; unchanged: number; removed: number; failed: number };

let syncRunning: Promise<WebsitePagesSyncResult> | null = null;

/**
 * Reads every page in the site's sitemap, one at a time, and brings
 * website/pages up to date: a file is rewritten only when the page's words
 * changed, and removed when the page is gone. If the site could not be read
 * properly, nothing is removed.
 */
export function syncWebsitePages(rootDir: string, log: Logger, origin = WEBSITE_ORIGIN): Promise<WebsitePagesSyncResult> {
  syncRunning ??= syncWebsitePagesOnce(rootDir, log, origin).finally(() => {
    syncRunning = null;
  });
  return syncRunning;
}

async function syncWebsitePagesOnce(rootDir: string, log: Logger, origin: string): Promise<WebsitePagesSyncResult> {
  const pagesDir = resolve(rootDir, WEBSITE_PAGES_DIR);
  const result: WebsitePagesSyncResult = { listed: 0, pages: 0, written: 0, unchanged: 0, removed: 0, failed: 0 };
  const listed = [origin + "/", ...(await readSitemapUrls(origin))].slice(0, MAX_PAGES);
  result.listed = listed.length;

  // Several sitemap addresses redirect to one page: each real page is kept once.
  const pages = new Map<string, WebsitePage>();
  for (const url of listed) {
    try {
      const fetched = await fetchPage(url);
      const finalUrl = fetched.finalUrl.replace(/#.*$/, "");
      if (fetched.status !== 200 || !/html/i.test(fetched.type) || !finalUrl.startsWith(origin) || pages.has(finalUrl)) continue;
      const page = websitePageToMarkdown(fetched.body, finalUrl);
      if (page) pages.set(finalUrl, page);
    } catch (error) {
      result.failed++;
      log.warn({ error: String(error), url }, "Website pages: page could not be read");
    }
    await sleep(PAUSE_MS);
  }
  result.pages = pages.size;

  // A sub-page called "Hours and Fees" says nothing alone: add its parent's name.
  for (const page of pages.values()) {
    const parentUrl = page.url.replace(/\/[^/]+\/?$/, "");
    const parent = pages.get(parentUrl);
    if (parent && parent !== page && new URL(page.url).pathname.split("/").filter(Boolean).length >= 4 && !page.title.includes(parent.title)) {
      page.title = `${page.title} (${parent.title})`;
    }
  }

  const date = new Date().toLocaleDateString("en-CA");
  const kept = new Set<string>();
  for (const page of pages.values()) {
    const file = join(pagesDir, pageFilePath(page.url));
    kept.add(file);
    const next = renderPageFile(page, date);
    const previous = await readFile(file, "utf8").catch(() => null);
    if (previous !== null && previous.replace(DATE_LINE, "") === next.replace(DATE_LINE, "")) {
      result.unchanged++;
      continue;
    }
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, next, "utf8");
    result.written++;
  }

  const existing = await listFiles(pagesDir);
  // Only prune after a healthy read: a site that is down must not empty the folder.
  if (result.failed === 0 && pages.size >= Math.max(5, Math.floor(existing.length * 0.7))) {
    for (const file of existing) {
      if (kept.has(file)) continue;
      await rm(file, { force: true });
      result.removed++;
    }
  }
  log.info({ ...result, dir: relative(rootDir, pagesDir).split(sep).join("/") }, "Website pages read");
  return result;
}
