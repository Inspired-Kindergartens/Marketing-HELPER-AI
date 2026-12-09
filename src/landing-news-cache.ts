// Google News is asked slowly and seldom. The feed used to send every search (about 80)
// each 15 minutes, many at once. Google answered by rate-limiting this computer's address,
// and the news.google.com links in the feed then opened on "We're sorry... your computer or
// network may be sending automated queries" (2026-12-08).
//
// Each search is kept for RSS_TTL_MS and only then asked again, one request at a time with
// a gap between them. A 429 stops all requests for RSS_COOL_DOWN_MS. The kept answers are
// stored on disk so a server restart does not ask for everything again.

// The user set this on 2026-12-08: "check every hour".
export const RSS_TTL_MS = 60 * 60 * 1000;
export const RSS_GAP_MS = 5000;
// Google answered 429 about 50 requests into the first fill, even 2 seconds apart, and
// answered normally again minutes later. So no more than RSS_MAX_PER_WINDOW requests go out
// per RSS_WINDOW_MS (one feed refresh); the rest wait for the next refresh. All the searches
// (about 70) still get asked within the hour. A long cool-down emptied the feed, so it is short.
export const RSS_WINDOW_MS = 15 * 60 * 1000;
export const RSS_MAX_PER_WINDOW = 20;
export const RSS_COOL_DOWN_MS = 30 * 60 * 1000;
const RSS_KEEP_MS = 2 * 24 * 60 * 60 * 1000;

export type NewsRssResponse = { status: number; text: string };

export type NewsRssCacheState = {
  blockedUntil: number;
  entries: Record<string, { fetchedAt: number; xml: string }>;
};

export type NewsRssCacheOptions = {
  fetcher: (url: string) => Promise<NewsRssResponse>;
  now?: () => number;
  wait?: (ms: number) => Promise<void>;
  load?: () => Promise<NewsRssCacheState | null>;
  save?: (state: NewsRssCacheState) => Promise<void>;
  ttlMs?: number;
  gapMs?: number;
  coolDownMs?: number;
  windowMs?: number;
  maxPerWindow?: number;
};

export function createNewsRssCache(options: NewsRssCacheOptions) {
  const now = options.now ?? Date.now;
  const wait = options.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
  const ttlMs = options.ttlMs ?? RSS_TTL_MS;
  const gapMs = options.gapMs ?? RSS_GAP_MS;
  const coolDownMs = options.coolDownMs ?? RSS_COOL_DOWN_MS;
  const windowMs = options.windowMs ?? RSS_WINDOW_MS;
  const maxPerWindow = options.maxPerWindow ?? RSS_MAX_PER_WINDOW;
  let state: NewsRssCacheState = { blockedUntil: 0, entries: {} };
  let loaded: Promise<void> | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let lastRequestAt = 0;
  let recent: number[] = [];
  let dirty = false;

  const ensureLoaded = () => {
    loaded ??= (async () => {
      const stored = await options.load?.().catch(() => null);

      if (stored && typeof stored === "object" && stored.entries && typeof stored.entries === "object") {
        // Never trust a stored block for longer than the cool-down is now.
        const blockedUntil = Math.min(Number(stored.blockedUntil) || 0, now() + coolDownMs);

        state = { blockedUntil, entries: stored.entries };
      }
    })();

    return loaded;
  };

  const fresh = (url: string) => {
    const entry = state.entries[url];

    return entry && now() - entry.fetchedAt < ttlMs ? entry : null;
  };

  const request = async (url: string) => {
    // Another caller may have fetched this search, or been blocked, while we queued.
    const stale = state.entries[url]?.xml ?? "";

    if (fresh(url)) return state.entries[url].xml;
    if (now() < state.blockedUntil) return stale;

    recent = recent.filter((at) => now() - at < windowMs);
    if (recent.length >= maxPerWindow) return stale;

    const sinceLast = now() - lastRequestAt;

    if (lastRequestAt > 0 && sinceLast < gapMs) await wait(gapMs - sinceLast);
    lastRequestAt = now();
    recent.push(lastRequestAt);

    const response = await options.fetcher(url).catch(() => null);

    if (response?.status === 429) {
      state.blockedUntil = now() + coolDownMs;
      dirty = true;
      return stale;
    }
    if (!response || response.status < 200 || response.status >= 300) return stale;

    state.entries[url] = { fetchedAt: now(), xml: response.text };
    dirty = true;

    return response.text;
  };

  return {
    // The RSS for one search: kept, newly fetched, or the last one kept when Google can't be asked.
    async get(url: string): Promise<string> {
      await ensureLoaded();

      const kept = fresh(url);

      if (kept) return kept.xml;

      const result = queue.then(() => request(url));

      queue = result.catch(() => undefined);

      return result;
    },

    // Writes the kept answers to disk, if any changed, dropping the ones no longer asked for.
    async flush() {
      if (!dirty) return;
      dirty = false;

      for (const [url, entry] of Object.entries(state.entries)) {
        if (now() - entry.fetchedAt > RSS_KEEP_MS) delete state.entries[url];
      }

      await options.save?.(state).catch(() => undefined);
    },
  };
}
