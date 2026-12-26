import assert from "node:assert/strict";
import { test } from "node:test";
import { config, collectionKey, fixture, playerFixture, settle, playlistFeed, playlistId, latestId, read } from "./guide-fixture.mjs";

function overview(data, { catalog = config, badCatalog = false } = {}) {
  const { player, link, frame } = playerFixture();
  link.href = "https://www.youtube.com/playlist?list=" + playlistId;
  const elements = {
    "venture-playlist": { dataset: { feedUrl: playlistFeed, playlistId, collectionKey } },
    "venture-playlist-player": player, "venture-playlist-link": link
  };
  fixture({ scripts: ["latest-playlist"], elements, data: catalog, feed: { [playlistFeed]: data }, badCatalog });
  return { player, link, frame };
}
function expected(id) {
  return "https://www.youtube-nocookie.com/embed/" + id + "?listType=playlist&list=" + playlistId + "&autoplay=0";
}
test("overview keeps the original playlist but has no initial hardcoded video", () => {
  const page = read("games/swtor/index.html");
  assert.match(page, /data-playlist-id="PLdjChOLreDxg"/);
  assert.match(page, /data-collection-key="swtor-battle-tested"/);
  assert.doesNotMatch(page, /id="venture-playlist-player" src=/);
});
test("playlist feed updates the starting video and keeps the playlist", async () => {
  const { player, link, frame } = overview({ playlistId, videoId: "abcdefghijk" });
  await settle();
  assert.equal(player.src, expected("abcdefghijk"));
  assert.equal(link.href, "https://www.youtube.com/watch?v=abcdefghijk&list=" + playlistId);
  assert.equal(frame.hidden, false);
});
test("missing, unrelated or malformed feed falls back to the catalog's SWTOR latest guide", async () => {
  const cases = [null, { playlistId: "PLother", videoId: "abcdefghijk" }, { playlistId, videoId: "invalid" }, { videoId: "abcdefghijk" }].map(data => overview(data));
  await settle();
  for (const { player, link } of cases) {
    assert.equal(player.src, expected(latestId));
    assert.equal(link.href, "https://www.youtube.com/watch?v=" + latestId + "&list=" + playlistId);
  }
});
test("a latest guide from another game does not change the SWTOR playlist fallback", async () => {
  const catalog = { ...config, latestGuide: "ffx", guides: { ...config.guides, ffx: {
    title: "Final Fantasy guide", url: "games/final-fantasy-x/index.html", videoId: "abcdefghijk"
  }}};
  const { player } = overview(null, { catalog });
  await settle();
  assert.equal(player.src, expected(latestId));
});
test("catalog and feed unavailable retain a functional playlist link", async () => {
  const { player, link, frame } = overview(null, { badCatalog: true });
  await settle();
  assert.equal(player.src, "");
  assert.equal(frame.hidden, true);
  assert.equal(link.href, "https://www.youtube.com/playlist?list=" + playlistId);
});
