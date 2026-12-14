// Writes a keywords tag into the "Custom Meta Tags" field of the 25 kindergarten pages the user named on 2026-12-11.
//
//   npx tsx scripts/website-cms-keywords.mts plan <out json>            read only: what would be written to each page
//   npx tsx scripts/website-cms-keywords.mts apply <out json> <id>...   write to the page ids given (or "all")
//
// Limits built in:
// - Only the 25 page ids in ALLOWED can be written. Te Puna (20) is not in the list.
// - The only field changed is ExtraMeta ("Custom Meta Tags"). Every other field is sent back exactly as the
//   CMS's own page gives it (jQuery serializeArray on the edit form), and the script checks that exactly one
//   field differs before it sends anything.
// - A page whose Custom Meta Tags field already holds something is left alone.
// - After each write the page is loaded again and every other field is compared with what it was before.
//   The run stops at the first page where anything else differs.
// It drives a headless Chrome that logs in with WEBSITE_USER_NAME / WEBSITE_PASSWORD from .env.
// The password is never printed or written to a file.
import "../src/load-env.js";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ORIGIN = "https://inspiredkindergartens.nz";
const ALLOWED = [145, 313, 23, 280, 42, 176, 43, 44, 251, 45, 290, 46, 32, 47, 252, 36, 48, 49, 40, 51, 119, 58, 475, 56, 57];
const FIELD = "ExtraMeta";

const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
].find((path) => existsSync(path));
if (!CHROME) throw new Error("Chrome or Edge was not found.");
const PORT = 9800 + Math.floor(Math.random() * 150);
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

class Session {
  private nextId = 1;
  private pending = new Map<number, { done: (value: any) => void; fail: (error: Error) => void }>();
  private handlers = new Map<string, Array<(params: any) => void>>();
  private constructor(private readonly socket: WebSocket) {
    socket.addEventListener("message", (event) => {
      const message = JSON.parse(String(event.data));
      if (message.id) {
        const waiter = this.pending.get(message.id);
        this.pending.delete(message.id);
        if (message.error) waiter?.fail(new Error(message.error.message));
        else waiter?.done(message.result);
      } else for (const handler of this.handlers.get(message.method) ?? []) handler(message.params);
    });
  }
  static async open(url: string): Promise<Session> {
    const socket = new WebSocket(url);
    await new Promise<void>((done, fail) => {
      socket.addEventListener("open", () => done());
      socket.addEventListener("error", () => fail(new Error("DevTools socket failed")));
    });
    return new Session(socket);
  }
  send(method: string, params: object = {}): Promise<any> {
    const id = this.nextId++;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((done, fail) => this.pending.set(id, { done, fail }));
  }
  on(method: string, handler: (params: any) => void) {
    this.handlers.set(method, [...(this.handlers.get(method) ?? []), handler]);
  }
}

type Pair = { name: string; value: string };
type PageState = { ready: boolean; title: string; pairs: Pair[]; publishButtonClass: string; saveButtonClass: string; action: string; url: string };

let session: Session;
let lastActivity = Date.now();

async function evaluate<T>(expression: string): Promise<T> {
  const result = await session.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(`Page script failed: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`);
  return result.result.value as T;
}

async function go(url: string) {
  let loaded = false;
  const mark = () => (loaded = true);
  session.on("Page.loadEventFired", mark);
  await session.send("Page.navigate", { url });
  const started = Date.now();
  while (!loaded && Date.now() - started < 60_000) await sleep(200);
  // Then until the network has been quiet for two seconds, so the admin's own scripts have finished.
  const settle = Date.now();
  while (Date.now() - lastActivity < 2000 && Date.now() - settle < 30_000) await sleep(200);
}

const READ_STATE = `(() => {
  const form = document.getElementById("Form_EditForm");
  const jq = window.jQuery;
  if (!form || !jq) return JSON.stringify({ ready: false, title: "", pairs: [], publishButtonClass: "", saveButtonClass: "", action: "", url: location.href });
  const pairs = jq(form).serializeArray().map((pair) => ({ name: pair.name, value: String(pair.value) }));
  const cls = (id) => (document.getElementById(id) || { className: "(no button)" }).className;
  return JSON.stringify({ ready: true, title: (form.querySelector('input[name="Title"]') || {}).value || "", pairs, publishButtonClass: cls("Form_EditForm_action_publish"), saveButtonClass: cls("Form_EditForm_action_save"), action: form.action, url: location.href });
})()`;

async function readPage(id: number): Promise<PageState> {
  await go(`${ORIGIN}/admin/pages/edit/show/${id}`);
  for (let attempt = 0; attempt < 30; attempt++) {
    const state = JSON.parse(await evaluate<string>(READ_STATE)) as PageState;
    if (state.ready && state.pairs.some((pair) => pair.name === FIELD) && state.pairs.some((pair) => pair.name === "ID" && pair.value === String(id))) return state;
    await sleep(500);
  }
  throw new Error(`The edit form of page ${id} did not load.`);
}

const valueOf = (state: PageState, name: string) => state.pairs.find((pair) => pair.name === name)?.value ?? "";
const escapeAttribute = (text: string) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function keywordsFor(state: PageState): { tag: string; source: string } {
  const listed = [...new Set(valueOf(state, "MetaDescription").split(/\r?\n/).map((line) => line.trim()).filter(Boolean))];
  let words: string[];
  let source: string;
  if (listed.length >= 3) {
    words = listed;
    source = "the page's own Meta Description list";
  } else {
    const title = state.title.trim();
    const place = title.replace(/\s+(All Day\s+)?Kindergarten.*$/i, "").trim();
    words = [title.replace(/\s+and\s+Whānau Centre$/i, ""), `Kindergarten ${place}`, `Kindy ${place}`, `${place} Kindy`, `Childcare ${place}`, `Child care ${place}`, `${place} Childcare`, `${place} child care`, `early childhood ${place}`, `early childhood education ${place}`, `Kindergarten Teacher ${place}`];
    source = "made from the page title, in the pattern of the Te Puna list";
  }
  return { tag: `<meta name="keywords" content="${escapeAttribute(words.join(", "))}">`, source };
}

// The public page's source, line by line, with the form tokens that differ on every load taken out.
async function publicPage(state: PageState): Promise<string[]> {
  const link = valueOf(state, "LiveLink").replace(/\?stage=Live$/, "");
  if (!link.startsWith(`${ORIGIN}/`)) throw new Error(`No public address found for ${state.title}.`);
  let html = "";
  for (let attempt = 1; ; attempt++) {
    try {
      html = await (await fetch(`${link}?check=${Date.now()}`, { headers: { "User-Agent": "Mozilla/5.0 (compatible; site-health-check)" } })).text();
      break;
    } catch (error) {
      if (attempt >= 4) throw error;
      await sleep(3000);
    }
  }
  return html.replace(/check=\d+/g, "").replace(/name="SecurityID" value="[^"]*"/g, "").split(/\r?\n/);
}

// Pending changes show as a solid (not outline) Publish button in the admin.
const hasPendingChanges = (state: PageState) => !/btn-outline-primary/.test(state.publishButtonClass);

function differences(before: PageState, after: PageState): string[] {
  const skip = new Set([FIELD, "SecurityID"]);
  const key = (pairs: Pair[]) => pairs.filter((pair) => !skip.has(pair.name)).map((pair) => `${pair.name}=${pair.value}`);
  const a = key(before.pairs);
  const b = key(after.pairs);
  const out: string[] = [];
  const countOf = (list: string[]) => list.reduce((map, item) => map.set(item, (map.get(item) ?? 0) + 1), new Map<string, number>());
  const ca = countOf(a);
  const cb = countOf(b);
  for (const [item, count] of ca) if ((cb.get(item) ?? 0) !== count) out.push(`before only: ${item.slice(0, 160)}`);
  for (const [item, count] of cb) if ((ca.get(item) ?? 0) !== count) out.push(`after only: ${item.slice(0, 160)}`);
  return out;
}

const [command, outFile, ...targets] = process.argv.slice(2);
if (!["plan", "apply"].includes(command ?? "") || !outFile) throw new Error("Usage: plan <out json> | apply <out json> <id>... | apply <out json> all");
const ids = command === "plan" ? ALLOWED : targets[0] === "all" ? ALLOWED : targets.map(Number);
for (const id of ids) if (!ALLOWED.includes(id)) throw new Error(`Page ${id} is not one of the 25 pages this script may write to.`);
if (command === "apply" && ids.length === 0) throw new Error("Give the page ids to write, or all.");

const profileDir = await mkdtemp(join(tmpdir(), "cms-keywords-"));
const chrome = spawn(CHROME, ["--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profileDir}`, "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--window-size=1500,1200", "about:blank"], { stdio: "ignore" });
const report: unknown[] = [];

try {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      await fetch(`http://127.0.0.1:${PORT}/json/version`);
      break;
    } catch {
      await sleep(250);
    }
  }
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  session = await Session.open(target.webSocketDebuggerUrl);
  await session.send("Page.enable");
  await session.send("Network.enable");
  await session.send("Runtime.enable");
  for (const event of ["Network.requestWillBeSent", "Network.loadingFinished", "Network.loadingFailed"]) session.on(event, () => (lastActivity = Date.now()));

  // Log in.
  const user = process.env.WEBSITE_USER_NAME?.trim();
  const password = process.env.WEBSITE_PASSWORD;
  if (!user || !password) throw new Error("WEBSITE_USER_NAME or WEBSITE_PASSWORD is not set in .env");
  await go(`${ORIGIN}/Security/login?BackURL=%2Fadmin%2Fpages`);
  await evaluate(`(() => {
    const password = document.querySelector('input[name="Password"]');
    const form = password.closest("form");
    form.querySelector('input[name="Email"]').value = ${JSON.stringify(user)};
    password.value = ${JSON.stringify(password)};
    (form.querySelector('input[type="submit"], button[type="submit"]') || { click: () => form.submit() }).click();
    return true;
  })()`);
  await sleep(1500);
  const started = Date.now();
  while (Date.now() - started < 40_000) {
    const where = await evaluate<string>("location.href").catch(() => "");
    if (/\/admin/.test(where)) break;
    await sleep(500);
  }
  const where = await evaluate<string>("location.href");
  if (!/\/admin/.test(where)) throw new Error(`Login did not reach the admin (at ${where}).`);

  for (const id of ids) {
    const before = await readPage(id);
    const current = valueOf(before, FIELD);
    const { tag, source } = keywordsFor(before);
    const entry: Record<string, unknown> = { id, title: before.title, fields: before.pairs.length, currentCustomMetaTags: current, pendingChanges: hasPendingChanges(before), keywordsFrom: source, tag };
    report.push(entry);

    if (command === "plan") {
      console.log(`${id} ${before.title}: ${before.pairs.length} fields; Custom Meta Tags ${current ? "has text" : "empty"}; ${hasPendingChanges(before) ? "has unpublished changes" : "published, no pending changes"}; keywords ${source}`);
      continue;
    }

    if (current.trim() === tag) {
      entry.result = "already holds this tag; nothing written";
      console.log(`${id} ${before.title}: already holds this tag; nothing written`);
      continue;
    }
    if (current.trim() !== "") {
      entry.result = "Custom Meta Tags already holds other text; left alone";
      console.log(`${id} ${before.title}: Custom Meta Tags already holds other text; left alone`);
      continue;
    }
    if (!["Title", "URLSegment", "Content", "ID"].every((name) => before.pairs.some((pair) => pair.name === name)) || before.pairs.length < 30) {
      throw new Error(`Page ${id}: the edit form looks incomplete (${before.pairs.length} fields). Nothing written.`);
    }

    // Send the form back with one field changed. Publish only when the page had no other unpublished changes.
    const action = hasPendingChanges(before) ? "action_save" : "action_publish";
    const body = before.pairs.map((pair) => (pair.name === FIELD ? { name: pair.name, value: tag } : pair));
    const changed = body.filter((pair, index) => pair.value !== before.pairs[index].value || pair.name !== before.pairs[index].name);
    if (changed.length !== 1 || changed[0].name !== FIELD) throw new Error(`Page ${id}: expected exactly one changed field, found ${changed.length}. Nothing written.`);
    const liveBefore = await publicPage(before);
    const status = await evaluate<number>(`(async () => {
      const form = document.getElementById("Form_EditForm");
      const params = new URLSearchParams();
      for (const pair of ${JSON.stringify(body)}) params.append(pair.name, pair.value);
      params.append(${JSON.stringify(action)}, "1");
      const response = await fetch(form.action, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "X-Requested-With": "XMLHttpRequest", "X-Pjax": "CurrentForm,Breadcrumbs,ValidationResult" }, body: params.toString() });
      return response.status;
    })()`);
    entry.sent = action === "action_publish" ? "saved and published" : "saved as draft (the page already had unpublished changes)";
    entry.responseStatus = status;

    const after = await readPage(id);
    const others = differences(before, after);
    entry.customMetaTagsAfter = valueOf(after, FIELD);
    entry.otherFieldsChanged = others;
    entry.pendingChangesAfter = hasPendingChanges(after);
    const liveAfter = await publicPage(before);
    const publicLinesChanged = liveBefore.length === liveAfter.length ? liveBefore.flatMap((line, index) => (line !== liveAfter[index] ? [`${line.trim()} -> ${liveAfter[index].trim()}`] : [])) : ["(line count differs)"];
    entry.publicPageLines = liveBefore.length;
    entry.publicPageLinesChanged = publicLinesChanged.map((line) => line.slice(0, 200));
    // The user said on 2026-12-11 to save and publish even where a waiting file move goes live with it:
    // a changed picture address on the public page is reported, not a reason to stop. A changed line count is.
    const ok = status === 200 && valueOf(after, FIELD).trim() === tag && others.length === 0 && liveBefore.length > 100 && liveBefore.length === liveAfter.length && publicLinesChanged.every((line) => /^<img src="\/assets\/[^"]*"[^>]*> -> <img src="\/assets\/[^"]*"[^>]*>$/.test(line));
    entry.result = !ok ? "PROBLEM" : publicLinesChanged.length ? "written; no other field changed; picture address changed on the public page" : "written; no other field changed; public page unchanged";
    console.log(`${id} ${before.title}: response ${status}; ${entry.sent}; Custom Meta Tags ${valueOf(after, FIELD).trim() === tag ? "holds the tag" : "does NOT hold the tag"}; other fields changed: ${others.length}; picture fields sent ${before.pairs.filter((pair) => /\[Files\]\[\]$/.test(pair.name)).length}; public page ${liveBefore.length} lines, changed ${publicLinesChanged.length}`);
    for (const line of [...others, ...publicLinesChanged].slice(0, 12)) console.log(`   ${line.slice(0, 200)}`);
    await writeFile(outFile, JSON.stringify(report, null, 1), "utf8");
    if (!ok) {
      console.log("Stopped: this page did not come back as expected. No further pages were written.");
      break;
    }
    await sleep(800);
  }
} catch (error) {
  console.log(`Stopped: ${String(error)}`);
} finally {
  await writeFile(outFile, JSON.stringify(report, null, 1), "utf8");
  chrome.kill();
  await sleep(500);
  await rm(profileDir, { recursive: true, force: true }).catch(() => {});
  process.exit(0);
}
