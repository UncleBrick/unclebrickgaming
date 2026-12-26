import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const code = readFileSync(new URL("../../scripts/js/latest-playlist.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../../games/swtor/index.html", import.meta.url), "utf8");
const playlistId = "PLdjChOLreDxg";
const feedUrl = "https://raw.githubusercontent.com/UncleBrick/unclebrickgaming/youtube-feed/latest-venture-playlist.json";
const start = "QgdYCuCbTPE";
const fallback = "https://www.youtube-nocookie.com/embed/" + start + "?listType=playlist&list=" + playlistId + "&autoplay=0";
const settle = () => new Promise(resolve => setImmediate(resolve));
function fixture(data, { fail = false } = {}) {
  const player = { src: fallback };
  const link = { href: "https://www.youtube.com/watch?v=" + start + "&list=" + playlistId };
  const elements = { "venture-playlist": { dataset: { feedUrl, playlistId } }, "venture-playlist-player": player, "venture-playlist-link": link };
  runInNewContext(code, {
    document: { getElementById: id => elements[id] },
    fetch: async (url, options) => {
      assert.equal(url, feedUrl);
      assert.equal(options.cache, "no-store");
      if (fail) throw new Error("offline");
      return { ok: true, json: async () => data };
    }
  });
  return { player, link };
}
test("Venture player starts at Ord Mantell by default and retains original playlist", () => {
  assert.match(page, /id="venture-playlist-player" src="https:\/\/www.youtube-nocookie.com\/embed\/QgdYCuCbTPE\?listType=playlist&amp;list=PLdjChOLreDxg&amp;autoplay=0"/);
  assert.match(page, /data-playlist-id="PLdjChOLreDxg"/);
});
test("playlist feed replaces only the starting video and preserves the list", async () => {
  const { player, link } = fixture({ playlistId, videoId: "abcdefghijk" });
  await settle();
  assert.equal(player.src, "https://www.youtube-nocookie.com/embed/abcdefghijk?listType=playlist&list=" + playlistId + "&autoplay=0");
  assert.equal(link.href, "https://www.youtube.com/watch?v=abcdefghijk&list=" + playlistId);
});
test("missing, unrelated or malformed playlist data preserves Ord Mantell", async () => {
  const invalid = [
    fixture({ playlistId: "PLother", videoId: "abcdefghijk" }),
    fixture({ playlistId, videoId: "not a video" }),
    fixture({}, { fail: true }),
    fixture({ videoId: "abcdefghijk" })
  ];
  await settle();
  for (const { player } of invalid) assert.equal(player.src, fallback);
});
