import assert from "node:assert/strict";
import { test } from "node:test";
import { config, latestId, fixture, playerFixture, settle, channelFeed, read } from "./guide-fixture.mjs";

const video = { videoId: "abcdefghijk", title: "Another game's episode", published: "2026-12-26T15:30:00Z" };
function homepage(data, options = {}) {
  const { player, link, frame } = playerFixture();
  const elements = {
    "latest-video": { dataset: { feedUrl: channelFeed } },
    "latest-video-title": { textContent: "Latest upload" },
    "latest-video-player": player,
    "latest-video-link": link,
    "latest-video-status": { textContent: "Latest uploads are available on the YouTube channel." }
  };
  const state = fixture({ scripts: ["latest-video", "latest-guide"], elements, feed: { [channelFeed]: data }, ...options });
  return { elements, frame, ...state };
}
test("homepage has one latest-video section and no fixed guide ID", () => {
  const page = read("index.html");
  assert.equal([...page.matchAll(/id="latest-video"/g)].length, 1);
  assert.doesNotMatch(page, /id="latest-video-player" src=/);
  assert.ok(page.includes(channelFeed));
});
test("channel feed overrides guide fallback regardless of game", async () => {
  const { elements, frame } = homepage(video);
  await settle();
  assert.equal(elements["latest-video-title"].textContent, video.title);
  assert.equal(elements["latest-video-player"].title, video.title);
  assert.equal(elements["latest-video-player"].src, "https://www.youtube-nocookie.com/embed/abcdefghijk?autoplay=0");
  assert.equal(elements["latest-video-link"].href, "https://www.youtube.com/watch?v=abcdefghijk");
  assert.equal(frame.hidden, false);
});
test("malformed or unavailable channel feed falls back to the configured latest guide", async () => {
  const cases = [null, {...video, videoId: "invalid"}, {...video, published: "invalid"}].map(data => homepage(data));
  await settle();
  for (const { elements } of cases) {
    assert.equal(elements["latest-video-title"].textContent, config.guides[config.latestGuide].title);
    assert.equal(elements["latest-video-player"].src, "https://www.youtube-nocookie.com/embed/" + latestId + "?autoplay=0");
    assert.equal(elements["latest-video-link"].href, "https://www.youtube.com/watch?v=" + latestId);
  }
});
test("channel feed still works when guide catalog fails", async () => {
  const { elements } = homepage(video, { offline: true });
  await settle();
  assert.equal(elements["latest-video-player"].title, video.title);
});
test("without either source, the YouTube channel link remains usable", async () => {
  const { elements, frame } = homepage(null, { offline: true });
  await settle();
  assert.equal(frame.hidden, true);
  assert.equal(elements["latest-video-link"].href, "https://www.youtube.com/@unclebrick6169");
});
test("today's Prologue structure remains in place for both factions", () => {
  const sidebar = read("sidebar.html");
  for (const title of ["Prologue", "Chapter I", "Chapter II", "Chapter III"]) {
    assert.equal(sidebar.split("<summary>" + title + "</summary>").length - 1, 2);
  }
});
