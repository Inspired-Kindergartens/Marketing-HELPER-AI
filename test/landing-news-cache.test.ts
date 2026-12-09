import assert from "node:assert/strict";
import test from "node:test";

import {
  RSS_COOL_DOWN_MS,
  RSS_GAP_MS,
  RSS_MAX_PER_WINDOW,
  RSS_WINDOW_MS,
  RSS_TTL_MS,
  createNewsRssCache,
  type NewsRssCacheState,
} from "../src/landing-news-cache.js";

function harness(respond: (url: string) => { status: number; text: string } = (url) => ({ status: 200, text: `xml:${url}` })) {
  let clock = 1_000_000;
  const requests: { url: string; at: number }[] = [];
  let active = 0;
  let maxActive = 0;
  const saved: NewsRssCacheState[] = [];
  const cache = createNewsRssCache({
    now: () => clock,
    wait: async (ms) => {
      clock += ms;
    },
    fetcher: async (url) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      requests.push({ url, at: clock });
      await Promise.resolve();
      active -= 1;
      return respond(url);
    },
    save: async (state) => {
      saved.push(JSON.parse(JSON.stringify(state)) as NewsRssCacheState);
    },
  });

  return {
    cache,
    requests,
    saved,
    maxActive: () => maxActive,
    advance: (ms: number) => {
      clock += ms;
    },
  };
}

test("Google News: a search is asked once an hour, not on every refresh", async () => {
  const { cache, requests, advance } = harness();

  assert.equal(RSS_TTL_MS, 60 * 60 * 1000);
  assert.equal(await cache.get("a"), "xml:a");
  advance(15 * 60 * 1000);
  assert.equal(await cache.get("a"), "xml:a");
  advance(30 * 60 * 1000);
  assert.equal(await cache.get("a"), "xml:a");
  assert.equal(requests.length, 1);

  advance(20 * 60 * 1000);
  await cache.get("a");
  assert.equal(requests.length, 2);
});

test("Google News: searches go one at a time with a gap, even when asked for together", async () => {
  const { cache, requests, maxActive } = harness();

  await Promise.all(["a", "b", "c", "d"].map((url) => cache.get(url)));

  assert.equal(requests.length, 4);
  assert.equal(maxActive(), 1);
  for (let index = 1; index < requests.length; index += 1) {
    assert.ok(requests[index].at - requests[index - 1].at >= RSS_GAP_MS);
  }
});

test("Google News: no more than the limit is asked per refresh; the rest are asked next time", async () => {
  const { cache, requests, advance } = harness();
  const urls = Array.from({ length: RSS_MAX_PER_WINDOW + 5 }, (_, index) => `q${index}`);

  const first = await Promise.all(urls.map((url) => cache.get(url)));

  assert.equal(requests.length, RSS_MAX_PER_WINDOW);
  assert.equal(first.filter((xml) => xml === "").length, 5);

  advance(RSS_WINDOW_MS);
  const second = await Promise.all(urls.map((url) => cache.get(url)));

  assert.equal(requests.length, RSS_MAX_PER_WINDOW + 5);
  assert.ok(second.every((xml) => xml.startsWith("xml:")));
});

test("Google News: a 429 stops every search for the cool-down and the kept answer is used", async () => {
  let blocked = false;
  const { cache, requests, advance } = harness((url) => (blocked ? { status: 429, text: "" } : { status: 200, text: `xml:${url}` }));

  await cache.get("a");
  advance(RSS_TTL_MS + 1);
  blocked = true;

  assert.equal(await cache.get("a"), "xml:a");
  assert.equal(requests.length, 2);

  // Nothing more is sent while blocked, for a kept search or a new one.
  assert.equal(await cache.get("a"), "xml:a");
  assert.equal(await cache.get("b"), "");
  assert.equal(requests.length, 2);

  blocked = false;
  advance(RSS_COOL_DOWN_MS + 1);
  assert.equal(await cache.get("b"), "xml:b");
  assert.equal(requests.length, 3);
});

test("Google News: a failed request keeps the last answer and kept answers survive a restart", async () => {
  let fail = false;
  const first = harness((url) => {
    if (fail) throw new Error("network");
    return { status: 200, text: `xml:${url}` };
  });

  await first.cache.get("a");
  await first.cache.flush();
  assert.equal(first.saved.length, 1);
  await first.cache.flush();
  assert.equal(first.saved.length, 1);

  fail = true;
  first.advance(RSS_TTL_MS + 1);
  assert.equal(await first.cache.get("a"), "xml:a");

  let asked = 0;
  const restarted = createNewsRssCache({
    now: () => first.saved[0].entries.a.fetchedAt + 1000,
    fetcher: async () => {
      asked += 1;
      return { status: 200, text: "new" };
    },
    load: async () => first.saved[0],
  });

  assert.equal(await restarted.get("a"), "xml:a");
  assert.equal(asked, 0);
});
