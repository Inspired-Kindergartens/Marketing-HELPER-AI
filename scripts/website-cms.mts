// Read-only access to the website's CMS (Silverstripe admin).
//
//   npx tsx scripts/website-cms.mts probe                      log in and say what answered
//   npx tsx scripts/website-cms.mts get <admin path> <file>    save one admin page's HTML to a file
//
// Paths are given without a leading slash, for example "admin/pages".
// The only form this script ever submits is the login form. Every other
// request is a GET, and addresses that could change the site are refused.
// The password is read from .env (WEBSITE_USER_NAME, WEBSITE_PASSWORD) and is
// never printed or written to a file.
import "../src/load-env.js";
import { mkdir, writeFile } from "node:fs/promises";

const ORIGIN = "https://inspiredkindergartens.nz";
const USER_AGENT = "MarketingHelper-website-cms/1.0 (read-only)";
// Addresses that act on the site rather than show it.
const CHANGES_THE_SITE = /publish|unpublish|delete|archive|rollback|restore|revert|duplicate|save|doadd|add-to|logout|flush|dev\/|batchactions|reorder|savetreenode|upload|remove/i;

const jar = new Map<string, string>();

function storeCookies(response: Response) {
  for (const line of response.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const index = pair.indexOf("=");
    if (index > 0) jar.set(pair.slice(0, index).trim(), pair.slice(index + 1).trim());
  }
}

async function request(url: string, init: RequestInit = {}): Promise<{ response: Response; url: string; body: string; hops: string[] }> {
  const hops: string[] = [];
  let current = url;
  let options = init;
  for (let hop = 0; hop < 8; hop++) {
    const response = await fetch(current, {
      ...options,
      redirect: "manual",
      headers: {
        "User-Agent": USER_AGENT,
        Cookie: [...jar.entries()].map(([name, value]) => `${name}=${value}`).join("; "),
        ...(options.headers ?? {}),
      },
    });
    storeCookies(response);
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      current = new URL(location, current).toString();
      hops.push(`${response.status} -> ${current}`);
      // A redirect is always followed with a GET.
      options = {};
      continue;
    }
    return { response, url: current, body: await response.text(), hops };
  }
  throw new Error(`Too many redirects from ${url}`);
}

function hiddenFields(formHtml: string): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const tag of formHtml.match(/<input[^>]*>/gi) ?? []) {
    const name = /name="([^"]*)"/i.exec(tag)?.[1];
    const type = /type="([^"]*)"/i.exec(tag)?.[1]?.toLowerCase();
    const value = /value="([^"]*)"/i.exec(tag)?.[1] ?? "";
    if (name && (type === "hidden" || type === "submit")) fields[name] = value.replace(/&amp;/g, "&");
  }
  return fields;
}

async function login(): Promise<{ ok: boolean; detail: string }> {
  const user = process.env.WEBSITE_USER_NAME?.trim();
  const password = process.env.WEBSITE_PASSWORD;
  if (!user || !password) return { ok: false, detail: "WEBSITE_USER_NAME or WEBSITE_PASSWORD is not set in .env" };

  const page = await request(`${ORIGIN}/Security/login?BackURL=%2Fadmin%2Fpages`);
  const form = /<form[^>]*>[\s\S]*?<\/form>/gi.exec(page.body)?.[0] && (page.body.match(/<form[^>]*>[\s\S]*?<\/form>/gi) ?? []).find((html) => /name="Password"/i.test(html));
  if (!form) return { ok: false, detail: `No login form with a Password field at ${page.url} (status ${page.response.status})` };
  const action = /<form[^>]*action="([^"]*)"/i.exec(form)?.[1]?.replace(/&amp;/g, "&");
  if (!action) return { ok: false, detail: "The login form has no action address" };
  const userField = /name="(Email|Username|Login)"/i.exec(form)?.[1] ?? "Email";

  const body = new URLSearchParams({ ...hiddenFields(form), [userField]: user, Password: password });
  const result = await request(new URL(action, page.url).toString(), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Referer: page.url },
    body,
  });
  const stillOnLogin = /\/Security\/login/i.test(result.url) && /name="Password"/i.test(result.body);
  const message = /<p[^>]*class="[^"]*message[^"]*"[^>]*>([\s\S]*?)<\/p>/i.exec(result.body)?.[1]?.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return {
    ok: !stillOnLogin && result.response.status === 200 && /\/admin/i.test(result.url),
    detail: `user field "${userField}"; after login: status ${result.response.status} at ${result.url}; hops: ${result.hops.join(" | ") || "none"}${message ? `; page message: "${message}"` : ""}`,
  };
}

const [command = "probe", path = "", outFile = ""] = process.argv.slice(2);

if (command === "check") {
  // Facts about the stored login that do not reveal it. Makes no request.
  const user = process.env.WEBSITE_USER_NAME ?? "";
  const password = process.env.WEBSITE_PASSWORD ?? "";
  console.log(`User name: ${user.length} characters, ${user.includes("@") ? "has" : "has no"} "@", ${user !== user.trim() ? "has" : "no"} outer spaces, ${/^["']|["']$/.test(user) ? "has" : "no"} outer quote marks.`);
  console.log(`Password: ${password.length} characters, ${password !== password.trim() ? "has" : "no"} outer spaces, ${/^["']|["']$/.test(password) ? "has" : "no"} outer quote marks, ${password.startsWith("dpapi:") ? "is still sealed (not decrypted)" : "is decrypted"}.`);
} else if (command === "probe") {
  const result = await login();
  console.log(`Login ${result.ok ? "succeeded" : "did not succeed"}: ${result.detail}`);
} else if (command === "get") {
  if (!path || !outFile) throw new Error("Usage: get <admin path without leading slash> <output file>");
  if (!/^admin(\/|$|\?)/.test(path)) throw new Error("Only addresses under admin/ are read.");
  if (CHANGES_THE_SITE.test(path)) throw new Error(`Refused: "${path}" looks like an address that changes the site. This script only reads.`);
  const result = await login();
  if (!result.ok) throw new Error(`Login did not succeed: ${result.detail}`);
  const page = await request(`${ORIGIN}/${path}`);
  await writeFile(outFile, page.body, "utf8");
  console.log(`${page.response.status} ${page.url} (${page.response.headers.get("content-type")}); ${page.body.length} characters saved to ${outFile}`);
} else if (command === "getschema") {
  // getschema <admin path> <output file>: a GET that asks the admin for a form's description (fields and values) as JSON.
  if (!path || !outFile) throw new Error("Usage: getschema <admin path without leading slash> <output file>");
  if (!/^admin(\/|$|\?)/.test(path)) throw new Error("Only addresses under admin/ are read.");
  if (CHANGES_THE_SITE.test(path)) throw new Error(`Refused: "${path}" looks like an address that changes the site. This script only reads.`);
  const result = await login();
  if (!result.ok) throw new Error(`Login did not succeed: ${result.detail}`);
  const page = await request(`${ORIGIN}/${path}`, {
    headers: { "X-FormSchema-Request": "auto,schema,state,errors", "X-Requested-With": "XMLHttpRequest", Accept: "application/json" },
  });
  await writeFile(outFile, page.body, "utf8");
  console.log(`${page.response.status} ${page.url} (${page.response.headers.get("content-type")}); ${page.body.length} characters saved to ${outFile}`);
} else if (command === "getmany") {
  // getmany <output folder> <admin path> <admin path> ...: one login, several pages.
  const [, folder, ...paths] = process.argv.slice(2);
  if (!folder || paths.length === 0) throw new Error("Usage: getmany <output folder> <admin path> ...");
  for (const entry of paths) {
    if (!/^admin(\/|$|\?)/.test(entry)) throw new Error(`Only addresses under admin/ are read: ${entry}`);
    if (CHANGES_THE_SITE.test(entry)) throw new Error(`Refused: "${entry}" looks like an address that changes the site. This script only reads.`);
  }
  const result = await login();
  if (!result.ok) throw new Error(`Login did not succeed: ${result.detail}`);
  for (const entry of paths) {
    const page = await request(`${ORIGIN}/${entry}`);
    const file = `${folder}/cms-${entry.replace(/[^a-z0-9]+/gi, "-")}.html`;
    await writeFile(file, page.body, "utf8");
    console.log(`${page.response.status} ${page.url} (${page.response.headers.get("content-type")}); ${page.body.length} characters -> ${file}`);
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
} else if (command === "snapshot") {
  // snapshot <output folder>: one login, then read the CMS page tree and every
  // page's edit screen (GET only), saved for searching on this computer.
  const folder = process.argv[3];
  if (!folder) throw new Error("Usage: snapshot <output folder>");
  const result = await login();
  if (!result.ok) throw new Error(`Login did not succeed: ${result.detail}`);
  await mkdir(`${folder}/forms`, { recursive: true });

  type Node = { id: number; parentId: number; recordType: string; title: string; statuses: string[]; leaf: boolean };
  const nodes = new Map<number, Node>();
  const parse = (html: string, rootParent: number) => {
    const stack: number[] = [];
    const token = /<li id="record-(\d+)"[^>]*class="([^"]*)"|<\/li>|<a href="admin\/pages\/edit\/show\/(\d+)" title="\(Record type: ([^)]*)\) ([^"]*)"/g;
    for (const match of html.matchAll(token)) {
      if (match[1]) {
        const id = Number(match[1]);
        const classes = match[2].split(/\s+/);
        if (id > 0 && !nodes.has(id)) {
          nodes.set(id, { id, parentId: stack.at(-1) ?? rootParent, recordType: "", title: "", statuses: classes.filter((name) => name.startsWith("status-")), leaf: classes.includes("jstree-leaf") });
        }
        stack.push(id);
      } else if (match[3]) {
        const node = nodes.get(Number(match[3]));
        if (node && !node.title) {
          node.recordType = match[4];
          node.title = match[5].replace(/&#039;/g, "'").replace(/&amp;/g, "&").replace(/&quot;/g, '"').trim();
        }
      } else if (stack.length > 0) {
        stack.pop();
      }
    }
  };
  const pause = () => new Promise((resolve) => setTimeout(resolve, 300));
  parse((await request(`${ORIGIN}/admin/pages/treeview`)).body, 0);
  const expanded = new Set<number>();
  for (let round = 0; round < 8; round++) {
    const hasChild = new Set([...nodes.values()].map((node) => node.parentId));
    const pending = [...nodes.values()].filter((node) => !node.leaf && !hasChild.has(node.id) && !expanded.has(node.id));
    if (pending.length === 0) break;
    for (const node of pending) {
      expanded.add(node.id);
      await pause();
      parse((await request(`${ORIGIN}/admin/pages/edit/getsubtree?ID=${node.id}&ajax=1`)).body, node.id);
    }
  }
  if (nodes.size > 500) throw new Error(`The CMS tree has ${nodes.size} pages, more than this command reads in one run.`);
  await writeFile(`${folder}/tree.json`, JSON.stringify([...nodes.values()], null, 1), "utf8");
  console.log(`Page tree: ${nodes.size} pages.`);
  let saved = 0;
  const failed: number[] = [];
  for (const node of nodes.values()) {
    await pause();
    const page = await request(`${ORIGIN}/admin/pages/edit/show/${node.id}`);
    if (page.response.status !== 200) {
      failed.push(node.id);
      continue;
    }
    await writeFile(`${folder}/forms/${node.id}.html`, page.body, "utf8");
    saved++;
  }
  console.log(`Edit screens saved: ${saved}. Not read: ${failed.length ? failed.join(", ") : "none"}.`);
} else {
  console.log("Commands: check | probe | snapshot <folder> | get <admin path> <file> | getmany <folder> <admin path> ...");
}
