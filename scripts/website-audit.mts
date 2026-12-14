// Health audit of the public website. Reads only (GET/HEAD), one page at a
// time, and never submits a form. Writes its raw findings as JSON, plus a
// plain-text report, into website/audit/<date>/.
//
//   npx tsx scripts/website-audit.mts crawl [startUrl] [outDir]
//   npx tsx scripts/website-audit.mts psi   [startUrl] [outDir] [extra page paths...]
//   npx tsx scripts/website-audit.mts report [startUrl] [outDir]
//
// "crawl" checks the site itself (pages, links, files, headers, DNS, TLS).
// "psi" asks Google PageSpeed Insights for speed and accessibility scores.
import { createHash } from "node:crypto";
import { Resolver } from "node:dns/promises";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import tls from "node:tls";

const mode = process.argv[2] ?? "crawl";
const START = new URL(process.argv[3] ?? "https://inspiredkindergartens.nz/");
const today = new Date().toLocaleDateString("en-CA");
const OUT = resolve(process.argv[4] ?? join("website", "audit", today));
const ORIGIN = START.origin;
const HOST = START.hostname;

const USER_AGENT = "SiteHealthAudit/1.0 (site owner's own audit; one request at a time)";
const PAGE_LIMIT = 600;
const PAGE_DELAY_MS = 200;
const TIMEOUT_MS = 25_000;

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

// --- Fetching ---------------------------------------------------------------

type Fetched = {
  url: string;
  status: number;
  headers: Record<string, string>;
  setCookies: string[];
  ttfbMs: number;
  totalMs: number;
  bytes: number;
  body: string;
  error: string;
};

async function fetchOnce(url: string, method: "GET" | "HEAD" = "GET", keepBody = true): Promise<Fetched> {
  const started = performance.now();
  const result: Fetched = { url, status: 0, headers: {}, setCookies: [], ttfbMs: 0, totalMs: 0, bytes: 0, body: "", error: "" };
  try {
    const response = await fetch(url, {
      method,
      redirect: "manual",
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,application/xhtml+xml,*/*;q=0.8", "Accept-Encoding": "br, gzip" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    result.ttfbMs = Math.round(performance.now() - started);
    result.status = response.status;
    response.headers.forEach((value, key) => (result.headers[key] = value));
    result.setCookies = response.headers.getSetCookie();
    if (method === "GET") {
      const buffer = Buffer.from(await response.arrayBuffer());
      result.bytes = buffer.length;
      if (keepBody) result.body = buffer.toString("utf8");
    }
  } catch (error) {
    result.error = String((error as Error)?.cause ?? error).slice(0, 200);
  }
  result.totalMs = Math.round(performance.now() - started);
  return result;
}

type Followed = { final: Fetched; chain: Array<{ url: string; status: number }> };

async function follow(url: string, method: "GET" | "HEAD" = "GET", keepBody = true): Promise<Followed> {
  const chain: Array<{ url: string; status: number }> = [];
  let current = url;
  for (let hop = 0; hop < 8; hop++) {
    const fetched = await fetchOnce(current, method, keepBody);
    const location = fetched.headers["location"];
    if (fetched.status >= 300 && fetched.status < 400 && location) {
      chain.push({ url: current, status: fetched.status });
      current = new URL(location, current).toString();
      continue;
    }
    return { final: fetched, chain };
  }
  return { final: { ...(await fetchOnce(current, method, false)), error: "Too many redirects" }, chain };
}

async function inParallel<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await work(items[index]);
      }
    }),
  );
  return results;
}

// --- HTML helpers -----------------------------------------------------------

function attrs(tag: string): Record<string, string> {
  const found: Record<string, string> = {};
  const inner = tag.replace(/^<\/?[\w:-]+/, "").replace(/\/?>$/, "");
  for (const match of inner.matchAll(/([\w:@.-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    found[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
  }
  return found;
}

function openTags(html: string, name: string): string[] {
  return [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((match) => match[0]);
}

function decode(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)));
}

function textOf(html: string): string {
  return decode(html.replace(/<(script|style|svg|noscript|template)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function isHttp(url: string): boolean {
  return /^https?:/i.test(url);
}

function resolveUrl(href: string, base: string): string | null {
  const trimmed = decode(href).trim();
  if (!trimmed || /^(mailto:|tel:|javascript:|data:|sms:|#)/i.test(trimmed)) return null;
  try {
    const url = new URL(trimmed, base);
    url.hash = "";
    return isHttp(url.toString()) ? url.toString() : null;
  } catch {
    return null;
  }
}

function isInternal(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === HOST || host === `www.${HOST}`;
  } catch {
    return false;
  }
}

const FILE_EXTENSION = /\.(pdf|docx?|xlsx?|pptx?|zip|jpe?g|png|gif|webp|avif|svg|ico|mp4|webm|mov|mp3|css|js|xml|txt|json|webmanifest|woff2?|ttf)$/i;

// --- Page analysis ----------------------------------------------------------

type LinkRef = { url: string; text: string; rel: string; target: string; nofollow: boolean };
type ImageRef = { url: string; alt: string | null; hasSize: boolean; loading: string };
type FormRef = {
  action: string;
  method: string;
  fields: Array<{ name: string; type: string; required: boolean; labelled: boolean }>;
  hasCsrfToken: boolean;
  spamProtection: string;
};

type PageRecord = {
  url: string;
  requestedUrl: string;
  status: number;
  redirectChain: Array<{ url: string; status: number }>;
  error: string;
  ttfbMs: number;
  totalMs: number;
  htmlBytes: number;
  contentEncoding: string;
  cacheControl: string;
  setsCookie: string[];
  inSitemap: boolean;
  depth: number;
  title: string;
  description: string;
  canonical: string;
  robotsMeta: string;
  lang: string;
  viewport: string;
  h1: string[];
  headingOrder: string;
  headingSkips: string[];
  openGraph: Record<string, string>;
  twitterCard: string;
  jsonLdTypes: string[];
  wordCount: number;
  contentHash: string;
  links: LinkRef[];
  images: ImageRef[];
  backgroundImages: string[];
  videos: string[];
  scripts: Array<{ url: string; inHead: boolean; async: boolean; defer: boolean; integrity: boolean }>;
  inlineScriptBytes: number;
  stylesheets: Array<{ url: string; integrity: boolean }>;
  iframes: string[];
  forms: FormRef[];
  unnamedButtons: number;
  unnamedLinks: string[];
  blankTargetsWithoutNoopener: number;
  mixedContent: string[];
  mailtoLinks: string[];
  telLinks: string[];
  duplicateIds: string[];
  deprecatedTags: string[];
};

function analysePage(requestedUrl: string, followed: Followed, depth: number, inSitemap: boolean): PageRecord {
  const { final, chain } = followed;
  const html = final.body.replace(/<!--[\s\S]*?-->/g, " ");
  const headEnd = html.search(/<\/head>/i);
  const head = headEnd >= 0 ? html.slice(0, headEnd) : html;
  const baseHref = attrs(openTags(head, "base")[0] ?? "").href;
  const base = baseHref ? new URL(baseHref, final.url).toString() : final.url;
  // A relative link on a page with <base href> resolves against the base, but
  // an in-page "#anchor" does too, which is a classic bug: note where the page lives.
  const pageBase = final.url;

  const meta = openTags(head, "meta").map(attrs);
  const metaByName = (name: string) => meta.find((entry) => (entry.name ?? "").toLowerCase() === name)?.content ?? "";
  const openGraph: Record<string, string> = {};
  for (const entry of meta) {
    const property = (entry.property ?? "").toLowerCase();
    if (property.startsWith("og:")) openGraph[property] = entry.content ?? "";
  }
  const linkTags = openTags(html, "link").map(attrs);

  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((match) => ({
    level: Number(match[1]),
    text: textOf(match[2]),
  }));
  const headingSkips: string[] = [];
  for (let index = 1; index < headings.length; index++) {
    if (headings[index].level > headings[index - 1].level + 1) {
      headingSkips.push(`h${headings[index - 1].level} -> h${headings[index].level} ("${headings[index].text.slice(0, 50)}")`);
    }
  }

  const labelFor = new Set(openTags(html, "label").map((tag) => attrs(tag).for).filter(Boolean));

  const links: LinkRef[] = [];
  const unnamedLinks: string[] = [];
  const mailtoLinks = new Set<string>();
  const telLinks = new Set<string>();
  let blankTargetsWithoutNoopener = 0;
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const attributes = attrs(`<a ${match[1]}>`);
    const href = attributes.href ?? "";
    const imageAlt = [...match[2].matchAll(/<img\b[^>]*>/gi)].map((image) => attrs(image[0]).alt ?? "").join(" ");
    const name = (textOf(match[2]) || attributes["aria-label"] || attributes.title || imageAlt).trim();
    if (/^mailto:/i.test(href.trim())) mailtoLinks.add(href.trim().slice(7).split("?")[0]);
    if (/^tel:/i.test(href.trim())) telLinks.add(href.trim().slice(4));
    if (href && !name) unnamedLinks.push(href.trim().slice(0, 120));
    const rel = (attributes.rel ?? "").toLowerCase();
    if (attributes.target === "_blank" && !/noopener|noreferrer/.test(rel)) blankTargetsWithoutNoopener++;
    const url = resolveUrl(href, base);
    if (url) links.push({ url, text: name.slice(0, 100), rel, target: attributes.target ?? "", nofollow: /nofollow/.test(rel) });
  }

  const images: ImageRef[] = [];
  for (const tag of openTags(html.replace(/<noscript[\s\S]*?<\/noscript>/gi, " "), "img")) {
    const attributes = attrs(tag);
    const url = resolveUrl(attributes.src ?? attributes["data-src"] ?? "", base);
    if (!url) continue;
    images.push({
      url,
      alt: "alt" in attributes ? attributes.alt : null,
      hasSize: Boolean(attributes.width && attributes.height),
      loading: attributes.loading ?? "",
    });
  }
  const backgroundImages = [
    ...new Set(
      [...html.matchAll(/background(?:-image)?\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)]
        .map((match) => resolveUrl(match[1], base))
        .filter((url): url is string => Boolean(url)),
    ),
  ];
  const videos = [
    ...new Set(
      [...openTags(html, "source"), ...openTags(html, "video")]
        .map((tag) => resolveUrl(attrs(tag).src ?? "", base))
        .filter((url): url is string => Boolean(url)),
    ),
  ];

  const scripts: PageRecord["scripts"] = [];
  let inlineScriptBytes = 0;
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attributes = attrs(`<script ${match[1]}>`);
    const url = resolveUrl(attributes.src ?? "", base);
    if (url) {
      scripts.push({
        url,
        inHead: (match.index ?? 0) < headEnd,
        async: "async" in attributes,
        defer: "defer" in attributes,
        integrity: Boolean(attributes.integrity),
      });
    } else if (!/ld\+json/i.test(attributes.type ?? "")) {
      inlineScriptBytes += match[2].length;
    }
  }
  const jsonLdTypes: string[] = [];
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    for (const type of match[1].matchAll(/"@type"\s*:\s*"([^"]+)"/g)) jsonLdTypes.push(type[1]);
  }
  const stylesheets = linkTags
    .filter((entry) => /stylesheet/i.test(entry.rel ?? ""))
    .map((entry) => ({ url: resolveUrl(entry.href ?? "", base), integrity: Boolean(entry.integrity) }))
    .filter((entry): entry is { url: string; integrity: boolean } => Boolean(entry.url));

  const forms: FormRef[] = [];
  for (const match of html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
    const attributes = attrs(`<form ${match[1]}>`);
    const inner = match[2];
    const fields = [...inner.matchAll(/<(input|select|textarea)\b[^>]*>/gi)]
      .map((field) => ({ tag: field[1].toLowerCase(), attributes: attrs(field[0]) }))
      .filter((field) => !["hidden", "submit", "button", "image", "reset"].includes((field.attributes.type ?? "").toLowerCase()))
      .map((field) => ({
        name: field.attributes.name ?? "",
        type: field.tag === "input" ? (field.attributes.type ?? "text") : field.tag,
        required: "required" in field.attributes || field.attributes["aria-required"] === "true",
        labelled: Boolean(
          (field.attributes.id && labelFor.has(field.attributes.id)) ||
            field.attributes["aria-label"] ||
            field.attributes["aria-labelledby"] ||
            field.attributes.title,
        ),
      }));
    forms.push({
      action: resolveUrl(attributes.action ?? "", base) ?? "",
      method: (attributes.method ?? "get").toLowerCase(),
      fields,
      hasCsrfToken: /name=["']?(SecurityID|csrf|_token|authenticity_token)/i.test(inner),
      spamProtection:
        [
          /recaptcha/i.test(html) ? "reCAPTCHA" : "",
          /hcaptcha/i.test(html) ? "hCaptcha" : "",
          /turnstile/i.test(html) ? "Turnstile" : "",
          /honeypot|name=["']?(Captcha|website_url|hp_)/i.test(inner) ? "honeypot" : "",
        ]
          .filter(Boolean)
          .join(", ") || "none seen",
    });
  }

  let unnamedButtons = 0;
  for (const match of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
    const attributes = attrs(`<button ${match[1]}>`);
    if (!textOf(match[2]) && !attributes["aria-label"] && !attributes["aria-labelledby"] && !attributes.title) unnamedButtons++;
  }

  const idCounts = new Map<string, number>();
  for (const match of html.matchAll(/\sid=["']([^"']+)["']/gi)) idCounts.set(match[1], (idCounts.get(match[1]) ?? 0) + 1);

  const mixedContent = [
    ...new Set(
      [...html.matchAll(/\b(?:src|href|action|poster)=["'](http:\/\/[^"']+)["']/gi)]
        .map((match) => match[1])
        .filter((url) => !/<a\b[^>]*$/.test(html.slice(0, html.indexOf(url)).slice(-300)) || /\.(js|css|png|jpe?g|gif|svg|mp4|woff2?)(\?|$)/i.test(url)),
    ),
  ].slice(0, 20);

  const mainHtml = /<main\b[^>]*>([\s\S]*?)<\/main>/i.exec(html)?.[1] ?? /<body\b[^>]*>([\s\S]*?)<\/body>/i.exec(html)?.[1] ?? html;
  const mainText = textOf(mainHtml);

  return {
    url: final.url,
    requestedUrl,
    status: final.status,
    redirectChain: chain,
    error: final.error,
    ttfbMs: final.ttfbMs,
    totalMs: final.totalMs,
    htmlBytes: final.bytes,
    contentEncoding: final.headers["content-encoding"] ?? "",
    cacheControl: final.headers["cache-control"] ?? "",
    setsCookie: final.setCookies.map((cookie) => cookie.replace(/=([^;]*)/, "=…")),
    inSitemap,
    depth,
    title: textOf(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(head)?.[1] ?? ""),
    description: decode(metaByName("description")).trim(),
    canonical: linkTags.find((entry) => (entry.rel ?? "").toLowerCase() === "canonical")?.href ?? "",
    robotsMeta: metaByName("robots"),
    lang: attrs(openTags(html, "html")[0] ?? "").lang ?? "",
    viewport: metaByName("viewport"),
    h1: headings.filter((heading) => heading.level === 1).map((heading) => heading.text),
    headingOrder: headings.map((heading) => heading.level).join(""),
    headingSkips,
    openGraph,
    twitterCard: metaByName("twitter:card"),
    jsonLdTypes,
    wordCount: mainText ? mainText.split(" ").length : 0,
    contentHash: createHash("sha1").update(mainText).digest("hex").slice(0, 12),
    links,
    images,
    backgroundImages,
    videos,
    scripts,
    inlineScriptBytes,
    stylesheets,
    iframes: openTags(html, "iframe").map((tag) => attrs(tag).src ?? "").filter(Boolean),
    forms,
    unnamedButtons,
    unnamedLinks: [...new Set(unnamedLinks)],
    blankTargetsWithoutNoopener,
    mixedContent,
    mailtoLinks: [...mailtoLinks],
    telLinks: [...telLinks],
    duplicateIds: [...idCounts.entries()].filter(([, count]) => count > 1).map(([id]) => id).slice(0, 20),
    deprecatedTags: ["font", "center", "marquee"].filter((name) => openTags(html, name).length > 0),
  };
  void pageBase;
}

// --- Site-level checks ------------------------------------------------------

async function readSitemaps(robotsBody: string): Promise<{ declared: string[]; fetched: Array<{ url: string; status: number; urls: number }>; urls: string[] }> {
  const declared = [...robotsBody.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((match) => match[1]);
  const queue = [`${ORIGIN}/sitemap.xml`, ...declared.filter((url) => isInternal(url))];
  const seen = new Set<string>();
  const urls = new Set<string>();
  const fetched: Array<{ url: string; status: number; urls: number }> = [];
  while (queue.length > 0 && seen.size < 30) {
    const url = queue.shift()!;
    if (seen.has(url)) continue;
    seen.add(url);
    const { final } = await follow(url);
    const locations = [...final.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => decode(match[1]));
    if (/<sitemapindex/i.test(final.body)) {
      queue.push(...locations);
      fetched.push({ url, status: final.status, urls: 0 });
    } else {
      locations.forEach((location) => urls.add(location));
      fetched.push({ url, status: final.status, urls: locations.length });
    }
  }
  return { declared, fetched, urls: [...urls] };
}

async function checkTls(): Promise<Record<string, unknown>> {
  const connect = (options: tls.ConnectionOptions) =>
    new Promise<Record<string, unknown>>((done) => {
      const socket = tls.connect({ host: HOST, port: 443, servername: HOST, timeout: 15_000, ...options }, () => {
        const certificate = socket.getPeerCertificate();
        done({
          protocol: socket.getProtocol(),
          cipher: socket.getCipher()?.name,
          authorized: socket.authorized,
          authorizationError: socket.authorizationError ? String(socket.authorizationError) : "",
          subject: certificate.subject?.CN,
          altNames: certificate.subjectaltname,
          issuer: certificate.issuer?.O ?? certificate.issuer?.CN,
          validFrom: certificate.valid_from,
          validTo: certificate.valid_to,
          daysLeft: Math.round((Date.parse(certificate.valid_to) - Date.now()) / 86_400_000),
        });
        socket.end();
      });
      socket.on("error", (error) => done({ error: String(error).slice(0, 160) }));
      socket.on("timeout", () => {
        done({ error: "timeout" });
        socket.destroy();
      });
    });
  const current = await connect({});
  const legacy = await connect({ minVersion: "TLSv1", maxVersion: "TLSv1.1", ciphers: "DEFAULT@SECLEVEL=0" });
  return { ...current, acceptsOldTls: legacy.error ? false : legacy.protocol, oldTlsDetail: legacy.error ?? "" };
}

async function checkDns(): Promise<Record<string, unknown>> {
  const resolver = new Resolver();
  resolver.setServers(["1.1.1.1", "8.8.8.8"]);
  const attempt = async <T>(work: () => Promise<T>): Promise<T | string> => {
    try {
      return await work();
    } catch (error) {
      return `none (${(error as NodeJS.ErrnoException).code ?? String(error)})`;
    }
  };
  const flatten = (records: string[][] | string) => (typeof records === "string" ? records : records.map((parts) => parts.join("")));
  const txt = await attempt(() => resolver.resolveTxt(HOST));
  return {
    a: await attempt(() => resolver.resolve4(HOST)),
    aaaa: await attempt(() => resolver.resolve6(HOST)),
    wwwA: await attempt(() => resolver.resolve4(`www.${HOST}`)),
    ns: await attempt(() => resolver.resolveNs(HOST)),
    mx: await attempt(() => resolver.resolveMx(HOST)),
    caa: await attempt(() => resolver.resolveCaa(HOST)),
    spf: typeof txt === "string" ? txt : flatten(txt).filter((record) => /^v=spf1/i.test(record as string)),
    dmarc: flatten(await attempt(() => resolver.resolveTxt(`_dmarc.${HOST}`))),
    txtCount: typeof txt === "string" ? 0 : txt.length,
  };
}

async function probe(path: string): Promise<{ path: string; status: number; finalUrl: string; type: string; bytes: number; note: string }> {
  const { final, chain } = await follow(`${ORIGIN}${path}`);
  return {
    path,
    status: final.status,
    finalUrl: chain.length ? final.url : "",
    type: final.headers["content-type"] ?? "",
    bytes: final.bytes,
    note: final.error || textOf(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(final.body)?.[1] ?? "").slice(0, 80),
  };
}

// --- Crawl ------------------------------------------------------------------

function crawlKey(url: string): string {
  const parsed = new URL(url);
  parsed.hash = "";
  if (parsed.hostname === `www.${HOST}`) parsed.hostname = HOST;
  return parsed.toString();
}

async function crawl() {
  await mkdir(OUT, { recursive: true });
  console.log(`Auditing ${ORIGIN} -> ${OUT}`);

  const robots = await fetchOnce(`${ORIGIN}/robots.txt`);
  const sitemap = await readSitemaps(robots.body);
  console.log(`Sitemap: ${sitemap.urls.length} URLs`);

  const variants = await Promise.all(
    [`http://${HOST}/`, `http://www.${HOST}/`, `https://www.${HOST}/`, `${ORIGIN}/index.php`, `${ORIGIN}/home`, `${ORIGIN}/HOME/`].map(async (url) => {
      const { final, chain } = await follow(url, "GET", false);
      return { url, chain, finalUrl: final.url, finalStatus: final.status, error: final.error };
    }),
  );
  const notFound = await follow(`${ORIGIN}/this-page-should-not-exist-audit-check`);
  const home = await fetchOnce(START.toString());
  const probes: Awaited<ReturnType<typeof probe>>[] = [];
  for (const path of [
    "/.env",
    "/.git/HEAD",
    "/composer.json",
    "/composer.lock",
    "/dev/build",
    "/dev/tasks",
    "/admin",
    "/Security/login",
    "/_graphql",
    "/phpinfo.php",
    "/.well-known/security.txt",
    "/favicon.ico",
    "/ads.txt",
    "/humans.txt",
    "/images/favicons/site.webmanifest",
  ]) {
    probes.push(await probe(path));
    await sleep(150);
  }

  const site = {
    auditedAt: new Date().toISOString(),
    origin: ORIGIN,
    robots: { status: robots.status, body: robots.body },
    sitemap: { declaredInRobots: sitemap.declared, fetched: sitemap.fetched, urlCount: sitemap.urls.length },
    redirectVariants: variants,
    notFoundPage: {
      status: notFound.final.status,
      bytes: notFound.final.bytes,
      title: textOf(/<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(notFound.final.body)?.[1] ?? ""),
      hasHomeLink: /href=["']\/["']/.test(notFound.final.body),
    },
    homeHeaders: home.headers,
    homeCookies: home.setCookies.map((cookie) => cookie.replace(/=([^;]*)/, "=…")),
    tls: await checkTls(),
    dns: await checkDns(),
    probes,
  };
  await writeFile(join(OUT, "site.json"), JSON.stringify(site, null, 2));

  // Pages: breadth first from the home page and every sitemap URL.
  const sitemapKeys = new Set(sitemap.urls.filter(isInternal).map(crawlKey));
  const queue: Array<{ url: string; depth: number }> = [{ url: START.toString(), depth: 0 }];
  const queued = new Set<string>([crawlKey(START.toString())]);
  const variantsPerPath = new Map<string, number>();
  const pages: PageRecord[] = [];
  const sitemapPending = [...sitemapKeys];

  const enqueue = (url: string, depth: number) => {
    const key = crawlKey(url);
    if (queued.has(key) || queued.size >= PAGE_LIMIT) return;
    const parsed = new URL(key);
    if (FILE_EXTENSION.test(parsed.pathname)) return;
    if (parsed.search) {
      const count = variantsPerPath.get(parsed.pathname) ?? 0;
      if (count >= 3) return;
      variantsPerPath.set(parsed.pathname, count + 1);
    }
    queued.add(key);
    queue.push({ url: key, depth });
  };

  while (queue.length > 0 || sitemapPending.length > 0) {
    if (queue.length === 0) {
      // Sitemap pages nothing links to are still read, at a depth that marks them as orphans.
      const next = sitemapPending.shift()!;
      if (!queued.has(next)) {
        queued.add(next);
        queue.push({ url: next, depth: -1 });
      }
      continue;
    }
    const { url, depth } = queue.shift()!;
    const followed = await follow(url);
    const type = followed.final.headers["content-type"] ?? "";
    if (followed.final.status === 200 && !/html/i.test(type)) continue;
    if (!isInternal(followed.final.url)) continue;
    const page = analysePage(url, followed, depth, sitemapKeys.has(crawlKey(url)));
    pages.push(page);
    if (page.status === 200) {
      for (const link of page.links) if (isInternal(link.url)) enqueue(link.url, depth < 0 ? -1 : depth + 1);
    }
    if (pages.length % 20 === 0) console.log(`  ${pages.length} pages read, ${queue.length} queued`);
    await sleep(PAGE_DELAY_MS);
  }
  console.log(`Pages: ${pages.length}`);
  await writeFile(join(OUT, "pages.json"), JSON.stringify(pages, null, 1));

  // Files the pages use (images, video, CSS, JS, documents).
  const pageKeys = new Set(pages.flatMap((page) => [crawlKey(page.url), crawlKey(page.requestedUrl)]));
  const usedBy = new Map<string, { kind: string; pages: Set<string> }>();
  const note = (url: string, kind: string, page: string) => {
    const entry = usedBy.get(url) ?? { kind, pages: new Set<string>() };
    entry.pages.add(page);
    usedBy.set(url, entry);
  };
  for (const page of pages) {
    page.images.forEach((image) => note(image.url, "image", page.url));
    page.backgroundImages.forEach((url) => note(url, "background image", page.url));
    page.videos.forEach((url) => note(url, "video", page.url));
    page.scripts.forEach((script) => note(script.url, "script", page.url));
    page.stylesheets.forEach((sheet) => note(sheet.url, "stylesheet", page.url));
    for (const link of page.links) {
      if (isInternal(link.url) && !pageKeys.has(crawlKey(link.url))) note(link.url, "linked file or page", page.url);
      if (!isInternal(link.url)) note(link.url, "external link", page.url);
    }
  }

  const checkResource = async (url: string) => {
    const entry = usedBy.get(url)!;
    const textLike = entry.kind === "script" || entry.kind === "stylesheet";
    let followed = await follow(url, textLike ? "GET" : "HEAD", false);
    // Some servers refuse HEAD, or answer it differently: ask again with GET before calling a link broken.
    if (!textLike && (followed.final.status >= 400 || followed.final.status === 0)) {
      await sleep(300);
      followed = await follow(url, "GET", false);
    }
    const headers = followed.final.headers;
    return {
      url,
      kind: entry.kind,
      internal: isInternal(url),
      status: followed.final.status,
      error: followed.final.error,
      redirectedTo: followed.chain.length ? followed.final.url : "",
      contentType: headers["content-type"] ?? "",
      bytes: Number(headers["content-length"] ?? 0) || followed.final.bytes,
      contentEncoding: headers["content-encoding"] ?? "",
      cacheControl: headers["cache-control"] ?? "",
      usedOnCount: entry.pages.size,
      usedOn: [...entry.pages].slice(0, 8),
    };
  };
  const resourceUrls = [...usedBy.keys()];
  console.log(`Files and outside links to check: ${resourceUrls.length}`);
  const resources = await inParallel(resourceUrls, 4, checkResource);
  await writeFile(join(OUT, "resources.json"), JSON.stringify(resources, null, 1));

  await writeFile(join(OUT, "report.txt"), buildReport(site, pages, resources, sitemapKeys));
  console.log("Done.");
}

// --- Report -----------------------------------------------------------------

type Resource = {
  url: string;
  kind: string;
  internal: boolean;
  status: number;
  error: string;
  redirectedTo: string;
  contentType: string;
  bytes: number;
  contentEncoding: string;
  cacheControl: string;
  usedOnCount: number;
  usedOn: string[];
};

function buildReport(site: Record<string, any>, pages: PageRecord[], resources: Resource[], sitemapKeys: Set<string>): string {
  const lines: string[] = [];
  const path = (url: string) => (url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) || "/" : url);
  const section = (title: string, rows: string[], limit = 400) => {
    lines.push("", `## ${title} (${rows.length})`);
    rows.slice(0, limit).forEach((row) => lines.push(`- ${row}`));
    if (rows.length > limit) lines.push(`- ... and ${rows.length - limit} more`);
  };
  // One address can be reached by several links (with and without a trailing
  // slash, through a section redirect): each real page is counted once.
  const seenFinal = new Set<string>();
  const ok = pages.filter((page) => {
    if (page.status !== 200 || seenFinal.has(page.url)) return false;
    seenFinal.add(page.url);
    return true;
  });
  const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

  lines.push(`# Website audit ${site.auditedAt}`, `Origin: ${ORIGIN}`, `Addresses requested: ${pages.length}; distinct pages that answered 200: ${ok.length}`, `Sitemap URLs: ${sitemapKeys.size}`);

  lines.push("", "## Site", JSON.stringify({ sitemap: site.sitemap, notFoundPage: site.notFoundPage, tls: site.tls, dns: site.dns, homeCookies: site.homeCookies }, null, 1));
  lines.push("", "## Home headers", JSON.stringify(site.homeHeaders, null, 1));
  section("Redirect variants", site.redirectVariants.map((entry: any) => `${entry.url} -> ${entry.chain.map((hop: any) => hop.status).join(",") || "no redirect"} -> ${entry.finalUrl} [${entry.finalStatus}] ${entry.error}`));
  section("Probes", site.probes.map((entry: any) => `${entry.path} [${entry.status}] ${entry.finalUrl ? `-> ${entry.finalUrl} ` : ""}${entry.type} ${entry.bytes}b ${entry.note}`));

  section("Pages not 200", pages.filter((page) => page.status !== 200).map((page) => `${path(page.requestedUrl)} [${page.status}] ${page.error}`));
  section("Pages reached through a redirect", pages.filter((page) => page.redirectChain.length > 0).map((page) => `${path(page.requestedUrl)} -> ${page.redirectChain.map((hop) => hop.status).join(",")} -> ${path(page.url)}`));
  section("In sitemap but not 200", pages.filter((page) => page.inSitemap && page.status !== 200).map((page) => `${path(page.requestedUrl)} [${page.status}]`));
  section("Sitemap entries that redirect", pages.filter((page) => page.inSitemap && page.redirectChain.length > 0).map((page) => `${path(page.requestedUrl)} -> ${page.redirectChain.map((hop) => hop.status).join(",")} -> ${path(page.url)}`));
  // Which pages link to which, following redirects to the page that answers.
  const finalOf = new Map(pages.map((page) => [crawlKey(page.requestedUrl), page.url]));
  const inbound = new Map<string, Set<string>>();
  for (const page of ok) for (const link of page.links) {
    if (!isInternal(link.url)) continue;
    const target = finalOf.get(crawlKey(link.url));
    if (!target || target === page.url) continue;
    (inbound.get(target) ?? inbound.set(target, new Set()).get(target)!).add(page.url);
  }
  const reachable = new Set<string>([ok[0]?.url ?? ""]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [target, sources] of inbound) {
      if (!reachable.has(target) && [...sources].some((source) => reachable.has(source))) {
        reachable.add(target);
        grew = true;
      }
    }
  }
  section("Pages no other page links to (found only through the sitemap)", ok.filter((page) => !inbound.has(page.url) && page.depth !== 0).map((page) => `${path(page.url)} "${page.title}"`));
  section("Pages that cannot be reached by following links from the home page", ok.filter((page) => !reachable.has(page.url)).map((page) => `${path(page.url)} "${page.title}" (linked from ${inbound.get(page.url)?.size ?? 0} pages)`));
  const sitemapFinals = new Set(pages.filter((page) => page.inSitemap).map((page) => page.url));
  section("Pages missing from sitemap", ok.filter((page) => !sitemapFinals.has(page.url) && !new URL(page.url).search).map((page) => `${path(page.url)} "${page.title}"`));
  section("Inbound link counts (fewest first)", [...ok].sort((left, right) => (inbound.get(left.url)?.size ?? 0) - (inbound.get(right.url)?.size ?? 0)).slice(0, 60).map((page) => `${inbound.get(page.url)?.size ?? 0} <- ${path(page.url)}`), 60);

  const sourcesOf = new Map<string, Set<string>>();
  for (const page of pages) for (const link of page.links) if (isInternal(link.url)) {
    const key = crawlKey(link.url);
    (sourcesOf.get(key) ?? sourcesOf.set(key, new Set()).get(key)!).add(`${path(page.url)} ("${link.text}")`);
  }
  const from = (url: string) => [...(sourcesOf.get(crawlKey(url)) ?? [])].slice(0, 4).join("; ");
  section("Broken internal page links", pages.filter((page) => page.status >= 400 || page.status === 0).map((page) => `${path(page.requestedUrl)} [${page.status}] linked from: ${from(page.requestedUrl)}`));
  section("Internal links that redirect", pages.filter((page) => page.redirectChain.length > 0 && page.depth !== 0).map((page) => `${path(page.requestedUrl)} -> ${path(page.url)} linked from: ${from(page.requestedUrl)}`));

  const bad = (resource: Resource) => resource.status >= 400 || resource.status === 0;
  section("Broken internal files", resources.filter((resource) => resource.internal && bad(resource)).map((resource) => `${path(resource.url)} [${resource.status}] ${resource.kind} ${resource.error} used on ${resource.usedOnCount}: ${resource.usedOn.map(path).slice(0, 4).join(", ")}`));
  section("Outside links that failed", resources.filter((resource) => !resource.internal && resource.kind === "external link" && bad(resource)).map((resource) => `${resource.url} [${resource.status}] ${resource.error} on ${resource.usedOnCount}: ${resource.usedOn.map(path).slice(0, 3).join(", ")}`));
  section("Outside links that redirect", resources.filter((resource) => !resource.internal && resource.kind === "external link" && resource.redirectedTo && !bad(resource)).map((resource) => `${resource.url} -> ${resource.redirectedTo} on ${resource.usedOnCount}`), 60);

  const titleGroups = new Map<string, string[]>();
  const descriptionGroups = new Map<string, string[]>();
  const hashGroups = new Map<string, string[]>();
  for (const page of ok) {
    (titleGroups.get(page.title) ?? titleGroups.set(page.title, []).get(page.title)!).push(path(page.url));
    if (page.description) (descriptionGroups.get(page.description) ?? descriptionGroups.set(page.description, []).get(page.description)!).push(path(page.url));
    (hashGroups.get(page.contentHash) ?? hashGroups.set(page.contentHash, []).get(page.contentHash)!).push(path(page.url));
  }
  const duplicates = (groups: Map<string, string[]>) => [...groups.entries()].filter(([, urls]) => new Set(urls).size > 1).map(([key, urls]) => `"${key.slice(0, 70)}": ${[...new Set(urls)].slice(0, 8).join(", ")}${urls.length > 8 ? ` (+${urls.length - 8})` : ""}`);

  section("Missing or empty meta description", ok.filter((page) => !page.description).map((page) => path(page.url)));
  section("Meta description over 160 characters", ok.filter((page) => page.description.length > 160).map((page) => `${path(page.url)} (${page.description.length})`));
  section("Meta description under 50 characters", ok.filter((page) => page.description && page.description.length < 50).map((page) => `${path(page.url)} "${page.description}"`));
  section("Duplicate meta descriptions", duplicates(descriptionGroups));
  section("Title missing", ok.filter((page) => !page.title).map((page) => path(page.url)));
  section("Title over 60 characters", ok.filter((page) => page.title.length > 60).map((page) => `${path(page.url)} "${page.title}"`));
  section("Duplicate titles", duplicates(titleGroups));
  section("Duplicate main content", duplicates(hashGroups));
  section("No h1", ok.filter((page) => page.h1.length === 0).map((page) => path(page.url)));
  section("More than one h1", ok.filter((page) => page.h1.length > 1).map((page) => `${path(page.url)}: ${page.h1.map((text) => `"${text.slice(0, 40)}"`).join(" | ")}`));
  section("Heading levels skipped", ok.filter((page) => page.headingSkips.length > 0).map((page) => `${path(page.url)}: ${page.headingSkips.slice(0, 3).join("; ")}`));
  section("No canonical link", ok.filter((page) => !page.canonical).map((page) => path(page.url)), 15);
  section("No Open Graph tags", ok.filter((page) => Object.keys(page.openGraph).length === 0).map((page) => path(page.url)), 15);
  section("No structured data (JSON-LD)", ok.filter((page) => page.jsonLdTypes.length === 0).map((page) => path(page.url)), 15);
  section("Robots meta present", ok.filter((page) => page.robotsMeta).map((page) => `${path(page.url)}: ${page.robotsMeta}`));
  section("No lang attribute", ok.filter((page) => !page.lang).map((page) => path(page.url)), 15);
  section("No viewport", ok.filter((page) => !page.viewport).map((page) => path(page.url)), 15);
  section("Thin pages (under 120 words in main)", ok.filter((page) => page.wordCount < 120).map((page) => `${path(page.url)} (${page.wordCount} words) "${page.title}"`));

  section("Images with no alt attribute", ok.filter((page) => page.images.some((image) => image.alt === null)).map((page) => `${path(page.url)}: ${page.images.filter((image) => image.alt === null).length} of ${page.images.length} e.g. ${path(page.images.find((image) => image.alt === null)!.url)}`));
  section("Images with empty alt", ok.filter((page) => page.images.some((image) => image.alt === "")).map((page) => `${path(page.url)}: ${page.images.filter((image) => image.alt === "").length} of ${page.images.length}`), 40);
  const imageTotals = ok.reduce((sum, page) => ({ all: sum.all + page.images.length, sized: sum.sized + page.images.filter((image) => image.hasSize).length, lazy: sum.lazy + page.images.filter((image) => image.loading === "lazy").length }), { all: 0, sized: 0, lazy: 0 });
  lines.push("", `## Image tags: ${imageTotals.all} total, ${imageTotals.sized} with width+height, ${imageTotals.lazy} with loading=lazy`);
  section("Buttons with no accessible name", ok.filter((page) => page.unnamedButtons > 0).map((page) => `${path(page.url)}: ${page.unnamedButtons}`), 10);
  section("Links with no accessible name", ok.filter((page) => page.unnamedLinks.length > 0).map((page) => `${path(page.url)}: ${page.unnamedLinks.slice(0, 4).join(" , ")}`), 25);
  section("target=_blank without rel=noopener", ok.filter((page) => page.blankTargetsWithoutNoopener > 0).map((page) => `${path(page.url)}: ${page.blankTargetsWithoutNoopener}`), 10);
  section("Duplicate element ids", ok.filter((page) => page.duplicateIds.length > 0).map((page) => `${path(page.url)}: ${page.duplicateIds.slice(0, 6).join(", ")}`), 40);
  section("Mixed content (http:// on an https page)", ok.filter((page) => page.mixedContent.length > 0).map((page) => `${path(page.url)}: ${page.mixedContent.slice(0, 4).join(", ")}`));
  section("Forms", ok.filter((page) => page.forms.length > 0).map((page) => `${path(page.url)}: ${page.forms.map((form) => `${form.method.toUpperCase()} ${path(form.action)} fields=${form.fields.length} unlabelled=[${form.fields.filter((field) => !field.labelled).map((field) => field.name || field.type).join(",")}] csrf=${form.hasCsrfToken} spam=${form.spamProtection}`).join(" || ")}`), 80);
  section("Iframes", [...new Set(ok.flatMap((page) => page.iframes.map((src) => `${src.slice(0, 110)}`)))].map((src) => `${src} on ${ok.filter((page) => page.iframes.some((frame) => frame.startsWith(src.slice(0, 110)))).length} pages`), 40);
  section("Email addresses in mailto links", [...new Set(ok.flatMap((page) => page.mailtoLinks))]);
  section("Phone numbers in tel links", [...new Set(ok.flatMap((page) => page.telLinks))]);

  const slowest = [...ok].sort((left, right) => right.ttfbMs - left.ttfbMs);
  const average = (values: number[]) => Math.round(values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length));
  const sorted = ok.map((page) => page.ttfbMs).sort((left, right) => left - right);
  lines.push("", `## Server response time: average ${average(sorted)} ms, median ${sorted[Math.floor(sorted.length / 2)]} ms, 90th percentile ${sorted[Math.floor(sorted.length * 0.9)]} ms`);
  section("Slowest pages (time to first byte)", slowest.slice(0, 15).map((page) => `${path(page.url)} ${page.ttfbMs} ms, HTML ${kb(page.htmlBytes)}`));
  section("Largest HTML", [...ok].sort((left, right) => right.htmlBytes - left.htmlBytes).slice(0, 10).map((page) => `${path(page.url)} ${kb(page.htmlBytes)}`));
  section("Pages not compressed", ok.filter((page) => !page.contentEncoding).map((page) => path(page.url)), 10);
  section("Pages that set a cookie", ok.filter((page) => page.setsCookie.length > 0).map((page) => `${path(page.url)}: ${page.setsCookie.join(" | ")}`), 5);
  const cacheGroups = new Map<string, number>();
  ok.forEach((page) => cacheGroups.set(page.cacheControl || "(none)", (cacheGroups.get(page.cacheControl || "(none)") ?? 0) + 1));
  section("Page cache-control values", [...cacheGroups.entries()].map(([value, count]) => `${value}: ${count} pages`));

  const blocking = new Map<string, number>();
  ok.forEach((page) => page.scripts.filter((script) => script.inHead && !script.async && !script.defer).forEach((script) => blocking.set(script.url, (blocking.get(script.url) ?? 0) + 1)));
  section("Render-blocking scripts in <head>", [...blocking.entries()].map(([url, count]) => `${url} on ${count} pages`));
  const repeated = ok.filter((page) => new Set(page.scripts.map((script) => script.url)).size < page.scripts.length || new Set(page.stylesheets.map((sheet) => sheet.url)).size < page.stylesheets.length);
  section("Pages loading the same script or stylesheet twice", repeated.map((page) => `${path(page.url)}: ${[...new Set([...page.scripts.map((script) => script.url), ...page.stylesheets.map((sheet) => sheet.url)].filter((url, index, all) => all.indexOf(url) !== index))].join(", ")}`), 10);
  const thirdParty = new Map<string, Set<string>>();
  ok.forEach((page) => [...page.scripts.map((script) => script.url), ...page.stylesheets.map((sheet) => sheet.url), ...page.iframes].forEach((url) => {
    try {
      const host = new URL(url, ORIGIN).hostname;
      if (host !== HOST) (thirdParty.get(host) ?? thirdParty.set(host, new Set()).get(host)!).add(page.url);
    } catch {}
  }));
  section("Third-party hosts loaded", [...thirdParty.entries()].map(([host, users]) => `${host} on ${users.size} pages`));
  const noIntegrity = new Set<string>();
  ok.forEach((page) => {
    page.scripts.filter((script) => !isInternal(script.url) && !script.integrity).forEach((script) => noIntegrity.add(script.url));
    page.stylesheets.filter((sheet) => !isInternal(sheet.url) && !sheet.integrity).forEach((sheet) => noIntegrity.add(sheet.url));
  });
  section("Third-party scripts/styles without integrity check", [...noIntegrity]);

  const files = resources.filter((resource) => resource.kind !== "external link" && !bad(resource));
  section("Scripts and stylesheets", files.filter((resource) => resource.kind === "script" || resource.kind === "stylesheet").map((resource) => `${path(resource.url)} ${kb(resource.bytes)} (uncompressed size) enc=${resource.contentEncoding || "none"} cache="${resource.cacheControl}" on ${resource.usedOnCount}`));
  const media = files.filter((resource) => /image|video/.test(resource.kind) || /^(image|video)\//.test(resource.contentType));
  const mediaTotal = media.reduce((sum, resource) => sum + resource.bytes, 0);
  lines.push("", `## Media: ${media.length} files, ${Math.round(mediaTotal / 1024 / 1024)} MB in total`);
  section("Largest images and videos", [...media].sort((left, right) => right.bytes - left.bytes).slice(0, 40).map((resource) => `${path(resource.url)} ${kb(resource.bytes)} ${resource.contentType} on ${resource.usedOnCount}: ${resource.usedOn.map(path).slice(0, 2).join(", ")}`));
  lines.push("", `Images over 500 KB: ${media.filter((resource) => resource.bytes > 500_000 && /^image\//.test(resource.contentType)).length}; over 1 MB: ${media.filter((resource) => resource.bytes > 1_000_000 && /^image\//.test(resource.contentType)).length}`);
  const formats = new Map<string, number>();
  media.forEach((resource) => formats.set(resource.contentType.split(";")[0], (formats.get(resource.contentType.split(";")[0]) ?? 0) + 1));
  section("Media formats", [...formats.entries()].map(([type, count]) => `${type}: ${count}`));
  const mediaCache = new Map<string, number>();
  files.filter((resource) => resource.internal).forEach((resource) => mediaCache.set(resource.cacheControl || "(none)", (mediaCache.get(resource.cacheControl || "(none)") ?? 0) + 1));
  section("Internal file cache-control values", [...mediaCache.entries()].map(([value, count]) => `${value}: ${count} files`));
  section("Linked documents", files.filter((resource) => resource.kind === "linked file or page").map((resource) => `${path(resource.url)} [${resource.status}] ${resource.contentType} ${kb(resource.bytes)} on ${resource.usedOnCount}`), 80);

  const pageWeight = ok.map((page) => {
    const urls = new Set([...page.images.map((image) => image.url), ...page.backgroundImages, ...page.videos, ...page.scripts.map((script) => script.url), ...page.stylesheets.map((sheet) => sheet.url)]);
    const byUrl = new Map(resources.map((resource) => [resource.url, resource.bytes]));
    return { url: page.url, bytes: page.htmlBytes + [...urls].reduce((sum, url) => sum + (byUrl.get(url) ?? 0), 0), requests: urls.size + 1 };
  });
  section("Heaviest pages (HTML + files it references)", pageWeight.sort((left, right) => right.bytes - left.bytes).slice(0, 20).map((entry) => `${path(entry.url)} ${(entry.bytes / 1024 / 1024).toFixed(1)} MB, ${entry.requests} requests`));

  section("All pages", [...ok].sort((left, right) => left.url.localeCompare(right.url)).map((page) => `${path(page.url)} [${page.status}] d${page.depth} ${page.wordCount}w "${page.title}" desc=${page.description.length} h1=${page.h1.length} img=${page.images.length}`), 700);
  return lines.join("\n");
}

// --- PageSpeed Insights -----------------------------------------------------

async function psi() {
  await mkdir(OUT, { recursive: true });
  const paths = ["/", ...process.argv.slice(5)];
  const summary: unknown[] = [];
  for (const pagePath of paths) {
    for (const strategy of ["mobile", "desktop"]) {
      const target = new URL(pagePath, ORIGIN).toString();
      const api = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
      api.searchParams.set("url", target);
      api.searchParams.set("strategy", strategy);
      for (const category of ["performance", "accessibility", "best-practices", "seo"]) api.searchParams.append("category", category);
      let payload: any = null;
      let failure = "";
      for (let attempt = 0; attempt < 2 && !payload; attempt++) {
        try {
          const response = await fetch(api, { signal: AbortSignal.timeout(120_000) });
          const body = await response.json();
          if (response.ok) payload = body;
          else failure = `HTTP ${response.status}: ${JSON.stringify(body?.error?.message ?? body).slice(0, 200)}`;
        } catch (error) {
          failure = String(error).slice(0, 200);
        }
        if (!payload) await sleep(8000);
      }
      if (!payload) {
        console.log(`${strategy} ${pagePath}: failed (${failure})`);
        summary.push({ url: target, strategy, failure });
        continue;
      }
      const lighthouse = payload.lighthouseResult ?? {};
      const audits = lighthouse.audits ?? {};
      const scores = Object.fromEntries(Object.entries(lighthouse.categories ?? {}).map(([key, value]: [string, any]) => [key, Math.round((value.score ?? 0) * 100)]));
      const metric = (id: string) => audits[id]?.displayValue ?? "";
      const failing = Object.values(audits)
        .filter((audit: any) => typeof audit.score === "number" && audit.score < 0.9 && audit.scoreDisplayMode !== "informative")
        .map((audit: any) => ({
          id: audit.id,
          title: audit.title,
          score: audit.score,
          value: audit.displayValue ?? "",
          items: (audit.details?.items ?? []).slice(0, 6).map((item: any) => {
            const where = item.url ?? item.node?.snippet ?? item.node?.selector ?? item.source?.url ?? "";
            const extra = item.wastedBytes ? ` wasted ${Math.round(item.wastedBytes / 1024)} KB` : item.totalBytes ? ` ${Math.round(item.totalBytes / 1024)} KB` : "";
            return `${String(where).slice(0, 140)}${extra}`;
          }),
        }));
      const field = payload.loadingExperience?.metrics
        ? Object.fromEntries(Object.entries(payload.loadingExperience.metrics).map(([key, value]: [string, any]) => [key, `${value.percentile} (${value.category})`]))
        : null;
      const entry = {
        url: target,
        strategy,
        scores,
        metrics: {
          firstContentfulPaint: metric("first-contentful-paint"),
          largestContentfulPaint: metric("largest-contentful-paint"),
          totalBlockingTime: metric("total-blocking-time"),
          cumulativeLayoutShift: metric("cumulative-layout-shift"),
          speedIndex: metric("speed-index"),
          totalByteWeight: metric("total-byte-weight"),
          serverResponseTime: metric("server-response-time"),
        },
        realUserData: field,
        realUserOverall: payload.loadingExperience?.overall_category ?? "no field data",
        originRealUserData: payload.originLoadingExperience?.metrics
          ? Object.fromEntries(Object.entries(payload.originLoadingExperience.metrics).map(([key, value]: [string, any]) => [key, `${value.percentile} (${value.category})`]))
          : null,
        failing,
      };
      summary.push(entry);
      console.log(`${strategy} ${pagePath}: ${JSON.stringify(scores)}`);
      await writeFile(join(OUT, "pagespeed.json"), JSON.stringify(summary, null, 1));
    }
  }
  await writeFile(join(OUT, "pagespeed.json"), JSON.stringify(summary, null, 1));
}

// Rebuilds report.txt from the saved JSON, without reading the site again.
async function report() {
  const read = async (name: string) => JSON.parse(await readFile(join(OUT, name), "utf8"));
  const pages = (await read("pages.json")) as PageRecord[];
  const sitemapKeys = new Set(pages.filter((page) => page.inSitemap).map((page) => crawlKey(page.requestedUrl)));
  await writeFile(join(OUT, "report.txt"), buildReport(await read("site.json"), pages, await read("resources.json"), sitemapKeys));
  console.log("Report rebuilt.");
}

// --- Evidence pages ---------------------------------------------------------

// Writes the wiki's evidence pages for this audit: for every check, each
// affected address and the exact thing that is wrong there. Generated from the
// saved JSON, so the lists are the crawl's own data and nothing is retyped.
async function evidence() {
  const read = async (name: string) => JSON.parse(await readFile(join(OUT, name), "utf8"));
  const pages = (await read("pages.json")) as PageRecord[];
  const resources = (await read("resources.json")) as Resource[];
  const date = OUT.split(/[\\/]/).pop()!;
  const wikiDir = resolve("website", "wiki", "audit");
  const seenFinal = new Set<string>();
  const ok = pages.filter((page) => {
    if (page.status !== 200 || seenFinal.has(page.url)) return false;
    seenFinal.add(page.url);
    return true;
  });
  const kb = (bytes: number) => (bytes >= 1_000_000 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`);
  const name = (page: PageRecord) => page.title.replace(/\s+-\s+Inspired Kindergartens$/, "");
  const isKindergarten = (page: PageRecord) => /^\/find-a-service\/find-a-center\/[^/]+\/[^/]+$/.test(new URL(page.url).pathname);

  const finalOf = new Map(pages.map((page) => [crawlKey(page.requestedUrl), page.url]));
  const inbound = new Map<string, Set<string>>();
  for (const page of ok) for (const link of page.links) {
    if (!isInternal(link.url)) continue;
    const target = finalOf.get(crawlKey(link.url));
    if (!target || target === page.url) continue;
    (inbound.get(target) ?? inbound.set(target, new Set()).get(target)!).add(page.url);
  }
  const reachable = new Set<string>([ok[0]?.url ?? ""]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [target, sources] of inbound) {
      if (!reachable.has(target) && [...sources].some((source) => reachable.has(source))) {
        reachable.add(target);
        grew = true;
      }
    }
  }

  type Section = { heading: string; intro: string; rows: string[] };
  const write = async (slug: string, title: string, lead: string, sections: Section[]) => {
    const lines = [`# ${title}, ${date}`, "", lead, ""];
    for (const section of sections) {
      lines.push(`## ${section.heading} (${section.rows.length})`, "", `Measured ${date}. ${section.intro}`, "");
      section.rows.forEach((row) => lines.push(`- ${row}`));
      if (section.rows.length === 0) lines.push("None found.");
      lines.push("");
    }
    await writeFile(join(wikiDir, `${date}-evidence-${slug}.md`), lines.join("\n"));
  };
  const lead = (subject: string) =>
    `The exact addresses behind each ${subject} finding of the ${date} audit of inspiredkindergartens.nz. Every list comes straight from the crawl data in \`website/audit/${date}/\`. The lists state what the crawl recorded and nothing else. Each finding is described in the audit page of the same name.`;

  // Search engines
  const titleGroups = new Map<string, string[]>();
  ok.forEach((page) => (titleGroups.get(page.title) ?? titleGroups.set(page.title, []).get(page.title)!).push(page.url));
  await write("search-engines", "Evidence: search engine findings", lead("search engine"), [
    {
      heading: "Kindergarten pages with no h1 main heading",
      intro: "Each of these kindergarten pages has no `<h1>`. Its first heading is an `<h2>`, for example `<h2>Welcome to Te Puna Kindergarten</h2>`.",
      rows: ok.filter((page) => isKindergarten(page) && page.h1.length === 0).map((page) => `${name(page)}: ${page.url}`),
    },
    {
      heading: "Other pages with no h1 main heading",
      intro: "These pages, which are not kindergarten home pages, also have no `<h1>`.",
      rows: ok.filter((page) => !isKindergarten(page) && page.h1.length === 0).map((page) => `${name(page)}: ${page.url}`),
    },
    {
      heading: "Pages with more than one h1 main heading",
      intro: "Each page is listed with the text of every `<h1>` on it.",
      rows: ok.filter((page) => page.h1.length > 1).map((page) => `${page.url} has ${page.h1.length}: ${page.h1.map((text) => `"${text}"`).join(", ")}`),
    },
    {
      heading: "Pages with an empty meta description",
      intro: 'Each of these pages has `<meta name="description" content="">` in its code: the tag is there, with nothing in it.',
      rows: ok.filter((page) => !page.description && !new URL(page.url).search).map((page) => page.url),
    },
    {
      heading: "Page titles longer than 60 characters",
      intro: "Each title is listed with its length and its page.",
      rows: ok.filter((page) => page.title.length > 60).map((page) => `${page.url} (${page.title.length} characters): "${page.title}"`),
    },
    {
      heading: "Different pages that share one title",
      intro: "Each title is listed with every page that uses it.",
      rows: [...titleGroups.entries()].filter(([, urls]) => new Set(urls.map((url) => url.split("?")[0])).size > 1).map(([title, urls]) => `"${title}": ${urls.join(" , ")}`),
    },
    {
      heading: "Sitemap addresses that only redirect",
      intro: "Each of these is listed in `https://inspiredkindergartens.nz/sitemap.xml` but answers with a redirect to another page.",
      rows: pages.filter((page) => page.inSitemap && page.redirectChain.length > 0).map((page) => `${page.requestedUrl} redirects (${page.redirectChain.map((hop) => hop.status).join(", ")}) to ${page.url}`),
    },
    {
      heading: "Pages that no other page links to",
      intro: "The crawl found no link to these on any page of the site. It found them through the sitemap.",
      rows: ok.filter((page) => !inbound.has(page.url) && page.depth !== 0 && !new URL(page.url).search).map((page) => `${name(page)}: ${page.url}`),
    },
    {
      heading: "Pages that cannot be reached by following links from the home page",
      intro: "Starting at the home page and following ordinary `<a href>` links, the crawl did not arrive at these. The number of pages linking to each is shown.",
      rows: ok.filter((page) => !reachable.has(page.url) && !new URL(page.url).search).map((page) => `${name(page)}: ${page.url} (linked from ${inbound.get(page.url)?.size ?? 0} pages${inbound.get(page.url)?.size ? `: ${[...inbound.get(page.url)!].slice(0, 2).join(" , ")}` : ""})`),
    },
    {
      heading: "Pages with fewer than 120 words of text",
      intro: "The word count is of the page's main area, without the menu and footer.",
      rows: ok.filter((page) => page.wordCount < 120 && !new URL(page.url).search).sort((left, right) => left.wordCount - right.wordCount).map((page) => `${page.wordCount} words: ${page.url} ("${name(page)}")`),
    },
  ]);

  // Links
  const bad = (resource: Resource) => resource.status >= 400 || resource.status === 0;
  const linkText = (pageUrl: string, target: string) => {
    const page = ok.find((entry) => entry.url === pageUrl);
    const link = page?.links.find((entry) => entry.url === target);
    return link?.text ? `link text "${link.text}"` : "a link with no text";
  };
  const redirecting: string[] = [];
  for (const page of ok) {
    const seen = new Set<string>();
    for (const link of page.links) {
      if (!isInternal(link.url) || seen.has(link.url)) continue;
      seen.add(link.url);
      const record = pages.find((entry) => crawlKey(entry.requestedUrl) === crawlKey(link.url));
      if (record && record.redirectChain.length > 0) {
        redirecting.push(`On ${page.url}, ${link.text ? `the link "${link.text}"` : "a link with no text"} points to ${link.url} which redirects ${record.redirectChain.length > 1 ? "twice " : ""}to ${record.url}`);
      }
    }
  }
  const menuTargets = new Set(["/find-a-service", "/information", "/employment-and-careers", "/about-us", "/contact-us"].map((path) => `${ORIGIN}${path}`));
  await write("links", "Evidence: link findings", lead("link"), [
    {
      heading: "Broken links to other websites",
      intro: "Each link is listed with the page it is on, its link text and the answer the other website gave.",
      rows: resources.filter((resource) => !resource.internal && resource.kind === "external link" && bad(resource)).flatMap((resource) => resource.usedOn.map((pageUrl) => `On ${pageUrl}, ${linkText(pageUrl, resource.url)} points to ${resource.url} which ${resource.status ? `answers ${resource.status}` : "could not be connected to (no answer)"}`)),
    },
    {
      heading: "Links to other websites that now land somewhere else",
      intro: "Each of these answered, after a redirect to a different address from the one in the link.",
      rows: resources.filter((resource) => !resource.internal && resource.kind === "external link" && resource.redirectedTo && !bad(resource) && !/facebook\.com/.test(resource.url)).flatMap((resource) => resource.usedOn.slice(0, 2).map((pageUrl) => `On ${pageUrl}, ${linkText(pageUrl, resource.url)} points to ${resource.url} which now lands on ${resource.redirectedTo}`)),
    },
    {
      heading: "Top menu links that redirect, on every page",
      intro: "The five top-menu links are on every page of the site. Each answers with a redirect to the address shown.",
      rows: pages.filter((page) => menuTargets.has(page.requestedUrl)).map((page) => `Menu link ${page.requestedUrl} redirects (${page.redirectChain.map((hop) => hop.status).join(", ")}) to ${page.url}`),
    },
    {
      heading: "Links inside page text that redirect",
      intro: "Each is a link in a page's own content that goes through a redirect before reaching its page.",
      rows: redirecting.filter((row) => ![...menuTargets].some((target) => row.includes(`points to ${target} `))),
    },
  ]);

  // Pictures and speed
  const media = resources.filter((resource) => !bad(resource) && /^(image|video)\//.test(resource.contentType));
  const blocking = new Map<string, number>();
  ok.forEach((page) => page.scripts.filter((script) => script.inHead && !script.async && !script.defer).forEach((script) => blocking.set(script.url, (blocking.get(script.url) ?? 0) + 1)));
  const byUrl = new Map(resources.map((resource) => [resource.url, resource.bytes]));
  const weights = ok.map((page) => {
    const urls = new Set([...page.images.map((image) => image.url), ...page.backgroundImages, ...page.videos, ...page.scripts.map((script) => script.url), ...page.stylesheets.map((sheet) => sheet.url)]);
    return { url: page.url, bytes: page.htmlBytes + [...urls].reduce((sum, url) => sum + (byUrl.get(url) ?? 0), 0) };
  });
  await write("pictures-and-speed", "Evidence: picture and speed findings", lead("picture and speed"), [
    {
      heading: "Pictures and videos over 500 KB",
      intro: "Each file is listed with its size, its format and a page that uses it. The footer background `https://inspiredkindergartens.nz/images/footer-bg.png` (957 KB) is not in this list: it is not named in any page's HTML. It was requested on each of the five pages loaded in the test browser.",
      rows: media.filter((resource) => resource.bytes > 500_000).sort((left, right) => right.bytes - left.bytes).map((resource) => `${kb(resource.bytes)} ${resource.contentType.replace("image/", "").replace("video/", "video ")}: ${resource.url} on ${resource.usedOn[0]}${resource.usedOnCount > 1 ? ` and ${resource.usedOnCount - 1} more` : ""}`),
    },
    {
      heading: "Pictures between 250 KB and 500 KB",
      intro: "Each file is listed with its size and a page that uses it.",
      rows: media.filter((resource) => resource.bytes > 250_000 && resource.bytes <= 500_000).sort((left, right) => right.bytes - left.bytes).map((resource) => `${kb(resource.bytes)}: ${resource.url} on ${resource.usedOn[0]}`),
    },
    {
      heading: "Heaviest pages by download size",
      intro: "The page's HTML plus every picture, video, script and stylesheet its code names. Files requested by scripts or stylesheets are not counted.",
      rows: weights.filter((entry) => entry.bytes > 1_000_000).sort((left, right) => right.bytes - left.bytes).map((entry) => `${kb(entry.bytes)}: ${entry.url}`),
    },
    {
      heading: "Scripts in the page head with no async or defer",
      intro: "These `<script>` tags are in the page `<head>` with no `async` or `defer` attribute.",
      rows: [...blocking.entries()].map(([url, count]) => `${url} on ${count} of ${ok.length} pages`),
    },
  ]);

  // Accessibility
  const pathOf = (url: string) => (url.startsWith(ORIGIN) ? url.slice(ORIGIN.length) : url);
  await write("accessibility", "Evidence: accessibility findings", lead("accessibility"), [
    {
      heading: "Pictures with no alt description, page by page",
      intro: "Each `<img>` listed has no `alt` attribute at all, for example `<img src=\"/assets/banners/banner-te-puna.png\">`. Each page is listed with the address of every such picture.",
      rows: ok.filter((page) => page.images.some((image) => image.alt === null) && !new URL(page.url).search).map((page) => `${page.url} has ${page.images.filter((image) => image.alt === null).length}: ${[...new Set(page.images.filter((image) => image.alt === null).map((image) => pathOf(image.url).replace(/__FocusFill[^.]+/, "")))].join(" , ")}`),
    },
    {
      heading: "Pictures with an empty alt description, page by page",
      intro: 'Each `<img>` listed has `alt=""`. The pictures were not opened, so what each one shows is not recorded.',
      rows: ok.filter((page) => page.images.some((image) => image.alt === "") && !new URL(page.url).search).map((page) => `${page.url} has ${page.images.filter((image) => image.alt === "").length}: ${[...new Set(page.images.filter((image) => image.alt === "").map((image) => pathOf(image.url).replace(/__FocusFill[^.]+/, "")))].join(" , ")}`),
    },
    {
      heading: "Heading levels skipped, page by page",
      intro: "Each entry shows the jump and the text of the heading that was jumped to.",
      rows: ok.filter((page) => page.headingSkips.length > 0 && !new URL(page.url).search).map((page) => `${page.url}: ${page.headingSkips.join("; ")}`),
    },
    {
      heading: "Links with no text, other than the header Facebook icon",
      intro: "The header Facebook icon link has no text on every page. These are the other links that contain no text and no label.",
      rows: ok.flatMap((page) => page.unnamedLinks.filter((href) => !/facebook\.com/.test(href)).map((href) => `On ${page.url}: a link to ${href}`)),
    },
    {
      heading: "Form fields with no label",
      intro: "Form fields with no `<label>` tied to them.",
      rows: ok.filter((page) => !new URL(page.url).search).flatMap((page) => page.forms.flatMap((form) => form.fields.filter((field) => !field.labelled).map((field) => `On ${page.url}: the "${field.name || field.type}" ${field.type} field of the form that posts to ${form.action}`))),
    },
  ]);

  // Security and privacy
  const mailPages = new Map<string, string[]>();
  ok.forEach((page) => page.mailtoLinks.forEach((address) => (mailPages.get(address) ?? mailPages.set(address, []).get(address)!).push(page.url)));
  const noIntegrity = new Map<string, number>();
  ok.forEach((page) => [...page.scripts.filter((script) => !script.integrity).map((script) => script.url), ...page.stylesheets.filter((sheet) => !sheet.integrity).map((sheet) => sheet.url)].filter((url) => !isInternal(url)).forEach((url) => noIntegrity.set(url.replace(/key=[^&]+/, "key=…"), (noIntegrity.get(url.replace(/key=[^&]+/, "key=…")) ?? 0) + 1)));
  await write("security-and-privacy", "Evidence: security and privacy findings", lead("security and privacy"), [
    {
      heading: "Private email addresses published on the site",
      intro: "Email addresses in clickable `mailto:` links that are not on the organisation's own domain. Each is shown shortened, with the page it is on.",
      rows: [...mailPages.entries()].filter(([address]) => !/@ikindergartens\.nz$/i.test(address)).map(([address, urls]) => `${address.replace(/^(.{2}).*(@.*)$/, "$1…$2")} on ${[...new Set(urls)].join(" , ")}`),
    },
    {
      heading: "Organisation email addresses published on the site",
      intro: "Each `@ikindergartens.nz` address in a clickable link, with the first page it appears on.",
      rows: [...mailPages.entries()].filter(([address]) => /@ikindergartens\.nz$/i.test(address)).map(([address, urls]) => `${address} on ${urls[0]}${new Set(urls).size > 1 ? ` and ${new Set(urls).size - 1} more` : ""}`),
    },
    {
      heading: "Outside scripts and stylesheets loaded without an integrity check",
      intro: "Each is loaded from another company's server by a tag with no `integrity` attribute.",
      rows: [...noIntegrity.entries()].map(([url, count]) => `${url} on ${count} pages`),
    },
    {
      heading: "Pages with an enquiry form",
      intro: "Each form, the address it posts to, whether it has a hidden token field, and the spam check its page loads. No form was submitted.",
      rows: ok.filter((page) => page.forms.length > 0 && !new URL(page.url).search).flatMap((page) => page.forms.map((form) => `${page.url}: ${form.fields.length} fields (${form.fields.map((field) => field.name).filter(Boolean).join(", ")}), posts to ${form.action}, forgery token ${form.hasCsrfToken ? "present" : "missing"}, spam protection ${form.spamProtection}`)),
    },
  ]);
  console.log("Evidence pages written.");
}

if (mode === "psi") await psi();
else if (mode === "evidence") await evidence();
else if (mode === "report") await report();
else await crawl();
