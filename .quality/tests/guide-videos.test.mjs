import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { config, root, mirror, site, fixture, playerFixture, settle, read } from "./guide-fixture.mjs";

const expected = {
  "swtor-tython-battle-tested": "0QVBFiLxMmg",
  "swtor-ord-mantell-battle-tested": "QgdYCuCbTPE",
  "swtor-coruscant-battle-tested": "kgfszgG_NKU",
  "swtor-korriban-battle-tested": "YqNyObGzZpA",
  "swtor-hutta-battle-tested": "HBb3pn27Wtw",
  "swtor-dromund-kaas-battle-tested": "yAC9iECDNk8"
};

function planet(key, data = config, options = {}) {
  const { player, link, frame } = playerFixture();
  link.href = "https://www.youtube.com/playlist?list=PLdjChOLreDxg";
  const container = { dataset: { guideKey: key }, querySelector: selector => ({ iframe: player, ".video-actions a": link })[selector] };
  const state = fixture({ scripts: [], containers: [container], data, ...options });
  return { player, link, frame, ...state };
}
test("all six user-supplied IDs exist exactly once in the runtime catalog and the pages use keys", () => {
  for (const [key, id] of Object.entries(expected)) {
    const guide = config.guides[key];
    assert.equal(guide.videoId, id);
    assert.equal(JSON.stringify(config).split(id).length - 1, 1);
    const html = read(guide.url);
    assert.match(html, new RegExp('data-guide-key="' + key + '"'));
    assert.doesNotMatch(html, /youtube-nocookie\.com\/embed\/|video-pending|Find on YouTube|Watch individual guide/);
    assert.match(html, /guide-videos\.js\?v=0\.2\.2/);
    for (const videoId of Object.values(expected)) assert.ok(!html.includes(videoId));
  }
  const links = read("scripts/js/links.js");
  for (const videoId of Object.values(expected)) assert.ok(!links.includes(videoId));
});
test("each guide renders its own direct video and watch link on both domains", async () => {
  for (const base of [root, mirror]) {
    for (const [key, id] of Object.entries(expected)) {
      const state = planet(key, config, { base });
      await settle();
      assert.equal(state.player.src, "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=0");
      assert.equal(state.link.href, "https://www.youtube.com/watch?v=" + id);
      assert.equal(state.frame.hidden, false);
      assert.deepEqual(state.requested, [base + "data/latest-guide.json"]);
    }
  }
});
test("editing just one catalog ID updates both direct destinations", async () => {
  const key = "swtor-coruscant-battle-tested";
  const data = structuredClone(config);
  data.guides[key].videoId = "abcdefghijk";
  const state = planet(key, data);
  await settle();
  assert.match(state.player.src, /abcdefghijk\?autoplay=0$/);
  assert.match(state.link.href, /abcdefghijk$/);
});
test("missing or malformed IDs preserve the playlist link; no invalid embed", async () => {
  const key = "swtor-coruscant-battle-tested";
  const data = structuredClone(config);
  data.guides[key].videoId = "invalid";
  const cases = [planet("missing"), planet(key, data), planet(key, config, { offline: true })];
  await settle();
  for (const state of cases) {
    assert.equal(state.player.src, "");
    assert.equal(state.frame.hidden, true);
    assert.equal(state.link.href, "https://www.youtube.com/playlist?list=PLdjChOLreDxg");
  }
});
test("Coruscant includes two distinct original access images and enlarge buttons", () => {
  const guide = config.guides["swtor-coruscant-battle-tested"];
  const html = read(guide.url);
  assert.match(html, /X: -3122 · Y: 2935/);
  for (const name of ["01-mezzanine-access-pillar.webp", "01-mezzanine-access-map.webp"]) {
    assert.ok(existsSync(new URL("assets/images/guides/swtor/coruscant/" + name, site)));
    assert.equal(html.split('src="../../../assets/images/guides/swtor/coruscant/' + name + '"').length - 1, 2);
  }
});
