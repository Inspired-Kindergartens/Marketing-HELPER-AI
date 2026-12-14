// Page speed lab test for the public website, run in headless Chrome on this
// computer through the DevTools protocol. Each page is loaded twice with an
// empty cache: once as a mid-range phone on a slow 4G connection (the same
// throttling Lighthouse uses for its mobile score) and once as a desktop.
//
//   npx tsx scripts/website-speed.mts <outDir> <origin> <path> [<path>...]
//
// Paths are given without the leading slash ("" or "home" is the home page),
// so Git Bash does not rewrite them. Writes speed.json and phone screenshots.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const OUT = resolve(process.argv[2] ?? "website/audit/speed");
const ORIGIN = (process.argv[3] ?? "https://inspiredkindergartens.nz").replace(/\/$/, "");
const PATHS = process.argv.slice(4).length ? process.argv.slice(4) : ["home"];

const CHROME = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
].find((path) => existsSync(path));
if (!CHROME) throw new Error("Chrome or Edge was not found.");

const PORT = 9333 + Math.floor(Math.random() * 400);
const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

type Profile = {
  name: "phone" | "desktop";
  width: number;
  height: number;
  scale: number;
  mobile: boolean;
  cpuSlowdown: number;
  latencyMs: number;
  downloadKbps: number;
  uploadKbps: number;
  userAgent: string;
};

const PROFILES: Profile[] = [
  {
    name: "phone",
    width: 412,
    height: 823,
    scale: 1.75,
    mobile: true,
    cpuSlowdown: 4,
    latencyMs: 150,
    downloadKbps: 1638,
    uploadKbps: 750,
    userAgent: "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  },
  {
    name: "desktop",
    width: 1350,
    height: 940,
    scale: 1,
    mobile: false,
    cpuSlowdown: 1,
    latencyMs: 40,
    downloadKbps: 10240,
    uploadKbps: 10240,
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
  },
];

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
      } else {
        for (const handler of this.handlers.get(message.method) ?? []) handler(message.params);
      }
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

  close() {
    this.socket.close();
  }
}

// Installed before the page's own scripts: records the Core Web Vitals inputs.
const OBSERVERS = `(() => {
  const m = (window.__speed = { lcp: 0, lcpElement: "", cls: 0, longTasks: [], fcp: 0, shifts: [] });
  const watch = (type, each) => { try { new PerformanceObserver((list) => list.getEntries().forEach(each)).observe({ type, buffered: true }); } catch {} };
  watch("largest-contentful-paint", (entry) => {
    m.lcp = entry.startTime;
    const el = entry.element;
    m.lcpElement = el ? el.tagName.toLowerCase() + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\\s+/).join(".") : "") + (entry.url ? " " + entry.url : "") : entry.url || "";
  });
  watch("layout-shift", (entry) => {
    if (entry.hadRecentInput) return;
    m.cls += entry.value;
    const node = entry.sources && entry.sources[0] && entry.sources[0].node;
    m.shifts.push({ value: entry.value, at: entry.startTime, node: node && node.tagName ? node.tagName.toLowerCase() + (typeof node.className === "string" && node.className ? "." + node.className.trim().split(/\\s+/).join(".") : "") : "" });
  });
  watch("longtask", (entry) => m.longTasks.push({ start: entry.startTime, duration: entry.duration }));
  watch("paint", (entry) => { if (entry.name === "first-contentful-paint") m.fcp = entry.startTime; });
})();`;

const READ_METRICS = `(() => {
  const m = window.__speed || {};
  const nav = performance.getEntriesByType("navigation")[0] || {};
  const blocking = (m.longTasks || []).filter((task) => task.start >= (m.fcp || 0)).reduce((sum, task) => sum + Math.max(0, task.duration - 50), 0);
  const small = [...document.querySelectorAll("a, button, input, select, textarea")].filter((el) => {
    const box = el.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && (box.width < 24 || box.height < 24);
  }).length;
  return JSON.stringify({
    firstByteMs: Math.round(nav.responseStart || 0),
    firstContentfulPaintMs: Math.round(m.fcp || 0),
    largestContentfulPaintMs: Math.round(m.lcp || 0),
    largestContentfulElement: (m.lcpElement || "").slice(0, 200),
    cumulativeLayoutShift: Math.round((m.cls || 0) * 1000) / 1000,
    biggestShifts: (m.shifts || []).sort((a, b) => b.value - a.value).slice(0, 3).map((s) => ({ value: Math.round(s.value * 1000) / 1000, node: s.node })),
    totalBlockingTimeMs: Math.round(blocking),
    domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd || 0),
    loadEventMs: Math.round(nav.loadEventEnd || 0),
    domElements: document.getElementsByTagName("*").length,
    pageWiderThanScreen: document.documentElement.scrollWidth > window.innerWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    tapTargetsUnder24px: small,
    smallestBodyFontPx: Math.min(...[...document.querySelectorAll("p, li, a, span, label")].filter((el) => el.textContent.trim() && el.getClientRects().length).slice(0, 400).map((el) => parseFloat(getComputedStyle(el).fontSize))),
  });
})()`;

async function measure(pagePath: string, profile: Profile) {
  const url = `${ORIGIN}/${pagePath === "home" ? "" : pagePath}`;
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
  const session = await Session.open(target.webSocketDebuggerUrl);
  const requests = new Map<string, { url: string; type: string; status: number; bytes: number; failed: string }>();
  const consoleErrors: string[] = [];
  let lastActivity = Date.now();
  let loaded = false;

  session.on("Network.requestWillBeSent", (params) => {
    requests.set(params.requestId, { url: params.request.url, type: params.type ?? "", status: 0, bytes: 0, failed: "" });
    lastActivity = Date.now();
  });
  session.on("Network.responseReceived", (params) => {
    const entry = requests.get(params.requestId);
    if (entry) {
      entry.status = params.response.status;
      entry.type = params.type ?? entry.type;
    }
  });
  session.on("Network.loadingFinished", (params) => {
    const entry = requests.get(params.requestId);
    if (entry) entry.bytes = params.encodedDataLength;
    lastActivity = Date.now();
  });
  session.on("Network.loadingFailed", (params) => {
    const entry = requests.get(params.requestId);
    if (entry && !params.canceled) entry.failed = params.errorText ?? "failed";
    lastActivity = Date.now();
  });
  session.on("Runtime.exceptionThrown", (params) => consoleErrors.push(`Uncaught: ${(params.exceptionDetails?.exception?.description ?? params.exceptionDetails?.text ?? "").slice(0, 200)}`));
  session.on("Log.entryAdded", (params) => {
    if (params.entry?.level === "error") consoleErrors.push(`${params.entry.text?.slice(0, 160)} ${params.entry.url?.slice(0, 120) ?? ""}`);
  });
  session.on("Page.loadEventFired", () => (loaded = true));

  try {
    await session.send("Page.enable");
    await session.send("Network.enable");
    await session.send("Runtime.enable");
    await session.send("Log.enable");
    await session.send("Network.setCacheDisabled", { cacheDisabled: true });
    await session.send("Network.setUserAgentOverride", { userAgent: profile.userAgent });
    await session.send("Emulation.setDeviceMetricsOverride", { width: profile.width, height: profile.height, deviceScaleFactor: profile.scale, mobile: profile.mobile });
    if (profile.mobile) await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    await session.send("Emulation.setCPUThrottlingRate", { rate: profile.cpuSlowdown });
    await session.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: profile.latencyMs,
      downloadThroughput: (profile.downloadKbps * 1024) / 8,
      uploadThroughput: (profile.uploadKbps * 1024) / 8,
    });
    await session.send("Page.addScriptToEvaluateOnNewDocument", { source: OBSERVERS });

    const started = Date.now();
    await session.send("Page.navigate", { url });
    while (!loaded && Date.now() - started < 90_000) await sleep(250);
    // Then until the network has been quiet for three seconds (a banner video keeps downloading).
    const settleStart = Date.now();
    while (Date.now() - lastActivity < 3000 && Date.now() - settleStart < 30_000) await sleep(250);

    const evaluated = await session.send("Runtime.evaluate", { expression: READ_METRICS, returnByValue: true });
    const metrics = JSON.parse(evaluated.result.value);
    if (profile.name === "phone") {
      const shot = await session.send("Page.captureScreenshot", { format: "jpeg", quality: 60 });
      await writeFile(join(OUT, `phone-${pagePath.replace(/[^a-z0-9]+/gi, "-") || "home"}.jpg`), Buffer.from(shot.data, "base64"));
    }

    const all = [...requests.values()].filter((entry) => !entry.url.startsWith("data:"));
    const byType: Record<string, { requests: number; kb: number }> = {};
    for (const entry of all) {
      const bucket = (byType[entry.type || "Other"] ??= { requests: 0, kb: 0 });
      bucket.requests++;
      bucket.kb += entry.bytes / 1024;
    }
    for (const bucket of Object.values(byType)) bucket.kb = Math.round(bucket.kb);
    const hostOf = (value: string) => {
      try {
        return new URL(value).hostname;
      } catch {
        return "";
      }
    };
    const firstParty = hostOf(ORIGIN);
    const thirdPartyKb: Record<string, number> = {};
    for (const entry of all) {
      const host = hostOf(entry.url);
      if (host && host !== firstParty) thirdPartyKb[host] = Math.round(((thirdPartyKb[host] ?? 0) * 1024 + entry.bytes) / 1024);
    }
    return {
      url,
      profile: profile.name,
      loaded,
      ...metrics,
      requests: all.length,
      transferKb: Math.round(all.reduce((sum, entry) => sum + entry.bytes, 0) / 1024),
      byType,
      thirdPartyKb,
      largest: [...all].sort((left, right) => right.bytes - left.bytes).slice(0, 6).map((entry) => `${Math.round(entry.bytes / 1024)} KB ${entry.type} ${entry.url.slice(0, 140)}`),
      failedRequests: all.filter((entry) => entry.failed || entry.status >= 400).map((entry) => `${entry.status || entry.failed} ${entry.url.slice(0, 160)}`),
      consoleErrors: [...new Set(consoleErrors)].slice(0, 10),
    };
  } finally {
    session.close();
    await fetch(`http://127.0.0.1:${PORT}/json/close/${target.id}`).catch(() => {});
  }
}

await mkdir(OUT, { recursive: true });
const profileDir = await mkdtemp(join(tmpdir(), "site-speed-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profileDir}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-extensions",
  "--mute-audio",
  "--autoplay-policy=no-user-gesture-required",
  "about:blank",
], { stdio: "ignore" });

try {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      await fetch(`http://127.0.0.1:${PORT}/json/version`);
      break;
    } catch {
      await sleep(250);
    }
  }
  const results: unknown[] = [];
  for (const pagePath of PATHS) {
    for (const profile of PROFILES) {
      try {
        const result = await measure(pagePath, profile);
        results.push(result);
        console.log(`${profile.name} /${pagePath === "home" ? "" : pagePath}: LCP ${result.largestContentfulPaintMs} ms, CLS ${result.cumulativeLayoutShift}, TBT ${result.totalBlockingTimeMs} ms, ${result.transferKb} KB, ${result.requests} requests`);
      } catch (error) {
        results.push({ url: `${ORIGIN}/${pagePath}`, profile: profile.name, error: String(error) });
        console.log(`${profile.name} /${pagePath}: failed ${String(error)}`);
      }
      await writeFile(join(OUT, "speed.json"), JSON.stringify({ measuredAt: new Date().toISOString(), method: "Headless Chrome on the office computer; phone = 4x CPU slowdown, 150 ms latency, 1.6 Mbps down (Lighthouse mobile throttling); desktop = 40 ms, 10 Mbps. Empty cache, one run each.", results }, null, 1));
    }
  }
} finally {
  chrome.kill();
  await sleep(500);
  await rm(profileDir, { recursive: true, force: true }).catch(() => {});
}
