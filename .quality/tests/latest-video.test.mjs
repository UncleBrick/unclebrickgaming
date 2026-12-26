import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const code = readFileSync(new URL("../../scripts/js/latest-video.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const originalId = "QgdYCuCbTPE";
const video = { videoId: "abcdefghijk", title: "A different game & episode", published: "2026-12-26T15:30:00Z" };
const feedUrl = "https://raw.githubusercontent.com/UncleBrick/unclebrickgaming/youtube-feed/latest-video.json";
function fixture(result, { badRequest = false, reject = false } = {}) {
  const elements = {
    "latest-video": { dataset: { feedUrl } },
    "latest-video-title": { textContent: "Ord Mantell Battle-Tested Venture Guide" },
    "latest-video-player": { src: "https://www.youtube-nocookie.com/embed/" + originalId + "?autoplay=0" },
    "latest-video-link": { href: "https://www.youtube.com/watch?v=" + originalId },
    "latest-video-status": { textContent: "Recent guide shown until the automatic upload feed is available." }
  };
  runInNewContext(code, {
    document: { getElementById: id => elements[id] },
    fetch: async (url, options) => {
      assert.equal(url, feedUrl);
      assert.equal(options.cache, "no-store");
      if (reject) throw new Error("offline");
      return { ok: !badRequest, json: async () => result };
    }
  });
  return elements;
}
const settle = () => new Promise(resolve => setImmediate(resolve));

test("homepage has one latest-video section and a safe initial guide", () => {
  assert.equal([...page.matchAll(/id="latest-video"/g)].length, 1);
  assert.match(page, /youtube-nocookie\.com\/embed\/QgdYCuCbTPE\?autoplay=0/);
  assert.match(page, /data-feed-url="https:\/\/raw\.githubusercontent\.com\/UncleBrick\/unclebrickgaming\/youtube-feed\/latest-video\.json"/);
});
test("feed updates title, embed and watch link to newest upload regardless of game", async () => {
  const elements = fixture(video);
  await settle();
  assert.equal(elements["latest-video-title"].textContent, video.title);
  assert.equal(elements["latest-video-player"].src, "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=0");
  assert.equal(elements["latest-video-player"].title, video.title);
  assert.equal(elements["latest-video-link"].href, "https://www.youtube.com/watch?v=abcdefghijk");
});
test("invalid feed or errors preserve initial playable video", async () => {
  const cases = [
    fixture({ ...video, videoId: "https://bad.invalid" }), fixture(video, { badRequest: true }),
    fixture(video, { reject: true }), fixture({ ...video, published: "invalid" })
  ];
  await settle();
  for (const elements of cases) {
    assert.equal(elements["latest-video-player"].src, "https://www.youtube-nocookie.com/embed/" + originalId + "?autoplay=0");
    assert.equal(elements["latest-video-link"].href, "https://www.youtube.com/watch?v=" + originalId);
  }
});
test("planet video embeds are direct; Coruscant still uses its playlist", () => {
  for (const [slug, id] of [["tython", "0QVBFiLxMmg"], ["ord-mantell", originalId]]) {
    const html = readFileSync(new URL("../../games/swtor/" + slug + "-battle-tested/index.html", import.meta.url), "utf8");
    assert.ok(html.includes("youtube-nocookie.com/embed/" + id + "?autoplay=0"));
    assert.ok(html.includes("youtube.com/watch?v=" + id));
    assert.doesNotMatch(html, /video-pending|listType=playlist/);
  }
  const coruscant = readFileSync(new URL("../../games/swtor/coruscant-battle-tested/index.html", import.meta.url), "utf8");
  assert.match(coruscant, /video-pending/);
  assert.match(coruscant, /listType=playlist/);
});
test("today's Prologue structure is preserved for both factions", () => {
  const sidebar = readFileSync(new URL("../../sidebar.html", import.meta.url), "utf8");
  for (const title of ["Prologue", "Chapter I", "Chapter II", "Chapter III"]) {
    assert.equal(sidebar.split("<summary>" + title + "</summary>").length - 1, 2);
  }
});
