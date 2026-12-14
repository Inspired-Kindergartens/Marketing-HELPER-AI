// Reads every live page listed in website/pages and records every picture on it:
// where it is on the page, its file address and its alt text (missing, empty or the words).
// Read-only: it only fetches public pages.
//
//   npx tsx scripts/website-images.mts <output markdown file> <output json file>

import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const PAGES_DIR = path.resolve("website", "pages");
const USER_AGENT = "Mozilla/5.0 (compatible; site-health-check)";

type Picture = {
  page: string;
  line: number;
  src: string;
  alt: "missing" | "empty" | "text";
  altText: string;
  title: string;
  region: "header" | "main" | "footer" | "other";
  container: string;
  inLink: string;
  tag: string;
};

async function pageAddresses(dir: string): Promise<string[]> {
  const found: string[] = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...(await pageAddresses(full)));
    else if (entry.name.endsWith(".md")) {
      const text = await readFile(full, "utf8");
      const address = /^Address:\s*(\S+)/m.exec(text)?.[1];
      if (address) found.push(address);
    }
  }
  return found.sort();
}

function attribute(tag: string, name: string): string | null {
  const match = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);
  if (!match) return null;
  return match[1] ?? match[2] ?? "";
}

function regionAt(html: string, index: number): Picture["region"] {
  const before = html.slice(0, index);
  const inside = (open: RegExp, close: RegExp) => {
    const opened = [...before.matchAll(open)].length;
    const closed = [...before.matchAll(close)].length;
    return opened > closed;
  };
  if (inside(/<header\b/gi, /<\/header>/gi)) return "header";
  if (inside(/<footer\b/gi, /<\/footer>/gi)) return "footer";
  if (inside(/<main\b/gi, /<\/main>/gi)) return "main";
  return "other";
}

function containerAt(html: string, index: number): string {
  const before = html.slice(Math.max(0, index - 1500), index);
  const tags = [...before.matchAll(/<([a-z0-9]+)\b[^>]*\bclass\s*=\s*"([^"]*)"[^>]*>/gi)];
  const last = tags.at(-1);
  return last ? `${last[1].toLowerCase()}.${last[2].trim().split(/\s+/).join(".")}` : "(no class nearby)";
}

function linkAt(html: string, index: number): string {
  const before = html.slice(0, index);
  const open = before.lastIndexOf("<a ");
  const close = before.lastIndexOf("</a>");
  if (open === -1 || close > open) return "";
  const tag = before.slice(open, before.indexOf(">", open) + 1);
  return attribute(tag, "href")?.trim() ?? "";
}

// The kind of picture, from the picture's own class, its file address and the tag it sits in.
function kindOf(picture: { src: string; region: string; container: string; tag: string }): string {
  const ownClass = attribute(picture.tag, "class") ?? "";
  if (picture.src.includes("facebook.com/tr")) return "Facebook tracking pixel (not a picture a visitor sees)";
  if (picture.region === "header") return "Header logo";
  if (picture.region === "footer") return "Footer Facebook icon";
  if (picture.src.trim() === "") return "Picture tag with no file (bottom photo not set)";
  if (picture.container.includes("hero-slider-image")) return "Banner at the top of a kindergarten page";
  if (picture.container.includes("gallery-image")) return "Photo gallery on a kindergarten page";
  if (/\bimg-fluid\b/.test(ownClass)) return "Bottom photo of a page";
  if (ownClass.includes("ss-htmleditorfield-file")) return "Picture placed in page text with the editor";
  if (picture.container.includes("fullimage")) return "Full image content block";
  if (picture.container.includes("values-item")) return "Values picture (Vision Purpose & Values page)";
  if (picture.container.includes("home-introduction-item-link")) return "Home page value icon";
  if (picture.container.includes("home-service_image")) return "Home page service picture";
  if (picture.container.includes("icons__link")) return "Icon link block";
  if (picture.container.includes("button--big")) return "Home page map graphic";
  return "Picture typed into page text";
}

function lineOf(html: string, index: number): number {
  return html.slice(0, index).split("\n").length;
}

const [outMarkdown, outJson] = process.argv.slice(2);
if (!outMarkdown || !outJson) throw new Error("Usage: website-images.mts <output markdown file> <output json file>");

const addresses = await pageAddresses(PAGES_DIR);
const pictures: Picture[] = [];
const backgrounds: { page: string; line: number; url: string; container: string }[] = [];
const svgs: { page: string; line: number; region: string; container: string; named: boolean; inLink: string }[] = [];
const failed: string[] = [];

for (const address of addresses) {
  const response = await fetch(address, { headers: { "User-Agent": USER_AGENT } });
  if (response.status !== 200) {
    failed.push(`${address} answered ${response.status}`);
    continue;
  }
  const html = await response.text();
  for (const match of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = match[0];
    const index = match.index ?? 0;
    const alt = attribute(tag, "alt");
    pictures.push({
      page: address,
      line: lineOf(html, index),
      src: attribute(tag, "src") ?? attribute(tag, "data-src") ?? "",
      alt: alt === null ? "missing" : alt.trim() === "" ? "empty" : "text",
      altText: alt?.trim() ?? "",
      title: attribute(tag, "title") ?? "",
      region: regionAt(html, index),
      container: containerAt(html, index),
      inLink: linkAt(html, index),
      tag: tag.replace(/\s+/g, " "),
    });
  }
  for (const match of html.matchAll(/style\s*=\s*"[^"]*background(?:-image)?\s*:\s*url\(([^)]*)\)[^"]*"/gi)) {
    const index = match.index ?? 0;
    backgrounds.push({ page: address, line: lineOf(html, index), url: match[1].replace(/['"]/g, ""), container: containerAt(html, index + 1) });
  }
  for (const match of html.matchAll(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi)) {
    const index = match.index ?? 0;
    const named = /<title\b/i.test(match[0]) || /aria-label\s*=/i.test(match[0]) || /aria-hidden\s*=\s*"true"/i.test(match[0]);
    svgs.push({ page: address, line: lineOf(html, index), region: regionAt(html, index), container: containerAt(html, index), named, inLink: linkAt(html, index) });
  }
  await new Promise((resolve) => setTimeout(resolve, 250));
}

await writeFile(outJson, JSON.stringify({ addresses, failed, pictures, backgrounds, svgs }, null, 1), "utf8");

const short = (address: string) => address.replace("https://inspiredkindergartens.nz", "") || "/";
const lines: string[] = [];
const today = new Date().toISOString().slice(0, 10);
lines.push(`# Evidence: every picture on the website and its alt text, ${today}`);
lines.push("");
lines.push(`Made by \`scripts/website-images.mts\` on ${today}. It fetched ${addresses.length - failed.length} live pages and recorded every \`<img>\` tag in each page's source: where it sits on the page, its file, and whether it has an \`alt\` attribute.`);
lines.push("");
lines.push(`- Pages read: ${addresses.length - failed.length}.${failed.length ? ` Not read: ${failed.join("; ")}.` : ""}`);
const TRACKING = "Facebook tracking pixel (not a picture a visitor sees)";
const tracking = pictures.filter((p) => kindOf(p) === TRACKING);
const seen = pictures.filter((p) => kindOf(p) !== TRACKING);
lines.push(`- \`<img>\` tags found: ${pictures.length}. ${tracking.length} of them are the Facebook tracking pixel (\`<img>\` inside \`<noscript>\`, line ${tracking[0]?.line ?? "?"} of every page, no alt), which is not a picture a visitor sees. The figures below leave it out.`);
lines.push(`- Pictures: ${seen.length}.`);
lines.push(`- With no \`alt\` attribute: ${seen.filter((p) => p.alt === "missing").length}.`);
lines.push(`- With an empty \`alt=""\`: ${seen.filter((p) => p.alt === "empty").length}.`);
lines.push(`- With alt words: ${seen.filter((p) => p.alt === "text").length}.`);
lines.push("");
lines.push("The kind of picture is worked out from the picture's own class, its file address and the tag it sits in. Each line also gives the page region and the nearest tag with a class before the picture in the source.");
lines.push("");

lines.push("## Totals by kind of picture");
lines.push("");
lines.push("| Kind | Alt | Pictures | Pages |");
lines.push("| --- | --- | --- | --- |");
const groups = new Map<string, Picture[]>();
for (const picture of seen) {
  const key = `${kindOf(picture)} | ${picture.alt}`;
  groups.set(key, [...(groups.get(key) ?? []), picture]);
}
for (const [key, list] of [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
  const [place, alt] = key.split(" | ");
  lines.push(`| ${place} | ${alt} | ${list.length} | ${new Set(list.map((p) => p.page)).size} |`);
}
lines.push("");

lines.push("## Alt words in use");
lines.push("");
const words = new Map<string, Picture[]>();
for (const picture of seen.filter((p) => p.alt === "text")) words.set(picture.altText, [...(words.get(picture.altText) ?? []), picture]);
for (const [text, list] of [...words.entries()].sort((a, b) => b[1].length - a[1].length)) {
  const files = [...new Set(list.map((p) => p.src))];
  lines.push(`- "${text}": ${list.length} pictures on ${new Set(list.map((p) => p.page)).size} pages. File: ${files.slice(0, 3).join(" , ")}${files.length > 3 ? ` and ${files.length - 3} more` : ""}`);
}
lines.push("");

for (const state of ["missing", "empty"] as const) {
  const list = seen.filter((p) => p.alt === state);
  lines.push(state === "missing" ? "## Pictures with no alt attribute, page by page" : "## Pictures with an empty alt, page by page");
  lines.push("");
  const pages = [...new Set(list.map((p) => p.page))];
  for (const page of pages) {
    const onPage = list.filter((p) => p.page === page);
    lines.push(`### ${short(page)} (${onPage.length})`);
    lines.push("");
    lines.push(`Page: ${page}`);
    lines.push("");
    for (const picture of onPage) {
      lines.push(`- line ${picture.line}, ${kindOf(picture)} (${picture.region} / ${picture.container}): ${picture.src || "(no file)"}${picture.title ? ` (title "${picture.title}")` : ""}${picture.inLink ? ` (inside a link to ${picture.inLink})` : ""}`);
    }
    lines.push("");
  }
}

lines.push("## Background pictures set in a style attribute");
lines.push("");
lines.push("These are not `<img>` tags and cannot carry an alt text.");
lines.push("");
const backgroundGroups = new Map<string, Set<string>>();
for (const background of backgrounds) {
  const key = `${background.container}: ${background.url}`;
  backgroundGroups.set(key, (backgroundGroups.get(key) ?? new Set()).add(background.page));
}
for (const [key, pages] of [...backgroundGroups.entries()].sort()) lines.push(`- ${key} on ${pages.size} pages${pages.size <= 2 ? ` (${[...pages].map(short).join(" , ")})` : ""}`);
lines.push("");

lines.push("## Drawings (svg) in the source");
lines.push("");
const svgGroups = new Map<string, Set<string>>();
for (const svg of svgs) {
  const key = `${svg.region} / ${svg.container}, ${svg.named ? "has a title, aria-label or aria-hidden" : "no title, aria-label or aria-hidden"}${svg.inLink ? `, inside a link to ${svg.inLink}` : ""}`;
  svgGroups.set(key, (svgGroups.get(key) ?? new Set()).add(svg.page));
}
for (const [key, pages] of [...svgGroups.entries()].sort()) lines.push(`- ${key}: on ${pages.size} pages`);
lines.push("");

await writeFile(outMarkdown, lines.join("\n"), "utf8");
console.log(`Pages read ${addresses.length - failed.length}, not read ${failed.length}. Pictures ${pictures.length}: no alt ${pictures.filter((p) => p.alt === "missing").length}, empty alt ${pictures.filter((p) => p.alt === "empty").length}, with words ${pictures.filter((p) => p.alt === "text").length}. Backgrounds ${backgrounds.length}. Drawings ${svgs.length}.`);
