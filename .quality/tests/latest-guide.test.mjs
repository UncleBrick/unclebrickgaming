import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { config, root, mirror, read, site, fixture, settle, latestId } from "./guide-fixture.mjs";

const fallback = { textContent: "Browse guides by game →", href: "#browse-by-game" };
const future = { ...config, latestGuide: "ffx", guides: { ...config.guides, ffx: {
  title: "New Final Fantasy guide", url: "games/final-fantasy-x/index.html#playthrough", videoId: "abcdefghijk", collection: "ffx"
}}, collections: { ...config.collections, ffx: {
  title: "Final Fantasy Guides", label: "Final Fantasy", description: "Playthrough guides", overviewUrl: "games/final-fantasy-x/index.html", videosUrl: ""
}}};

function home(data = config, options = {}) {
  const handlers = {};
  const base = options.base || root;
  const elements = {
    "latest-guide": {},
    "latest-guide-link": { ...fallback },
    "featured-guide-image": { src: base + "assets/images/pc/ubg-header.png", alt: "Uncle Brick Gaming", addEventListener: (name, fn) => { handlers[name] = fn; } },
    "featured-guide-image-link": { href: "games/swtor/index.html#battle-tested" },
    "featured-guide-label": {},
    "featured-guide-title": {},
    "featured-guide-description": {},
    "featured-guide-overview": { href: "games/swtor/index.html#battle-tested" },
    "featured-guide-videos": { href: "games/swtor/index.html#venture-videos", style: {} }
  };
  const state = fixture({ scripts: ["latest-guide"], elements, data, ...options });
  return { elements, handlers, ...state };
}

test("latest guide is Coruscant and its destination is not hardcoded into the homepage", () => {
  assert.equal(config.latestGuide, "swtor-coruscant-battle-tested");
  const guide = config.guides[config.latestGuide];
  assert.ok(existsSync(new URL(guide.url, site)));
  assert.ok(!read("index.html").includes(guide.url));
  assert.ok(!read("index.html").includes(guide.videoId));
});
test("homepage uses one catalog for featured artwork and individual guide on both domains", async () => {
  for (const base of [root, mirror]) {
    const { elements, requested } = home(config, { base });
    await settle();
    assert.deepEqual(requested, [base + "data/latest-guide.json"]);
    assert.equal(elements["latest-guide-link"].href, base + config.guides[config.latestGuide].url);
    assert.equal(elements["featured-guide-image"].src, "https://i.ytimg.com/vi/" + latestId + "/maxresdefault.jpg");
    assert.equal(elements["featured-guide-image-link"].href, base + "games/swtor/index.html#battle-tested");
    assert.equal(elements["featured-guide-overview"].href, elements["featured-guide-image-link"].href);
    assert.equal(elements["featured-guide-videos"].href, base + "games/swtor/index.html#venture-videos");
  }
});
test("changing catalog latest guide to a different game changes its title, links, and feature", async () => {
  const { elements } = home(future);
  await settle();
  assert.equal(elements["latest-guide-link"].textContent, "New Final Fantasy guide →");
  assert.equal(elements["latest-guide-link"].href, root + future.guides.ffx.url);
  assert.equal(elements["featured-guide-title"].textContent, "Final Fantasy Guides");
  assert.equal(elements["featured-guide-image"].src, "https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg");
  assert.equal(elements["featured-guide-overview"].href, root + future.collections.ffx.overviewUrl);
  assert.equal(elements["featured-guide-videos"].hidden, true);
  assert.equal(elements["featured-guide-videos"].style.display, "none");
});
test("missing thumbnail tries standard thumbnail and then neutral branding", async () => {
  const { elements, handlers } = home();
  await settle();
  handlers.error();
  assert.equal(elements["featured-guide-image"].src, "https://i.ytimg.com/vi/" + latestId + "/hqdefault.jpg");
  handlers.error();
  assert.equal(elements["featured-guide-image"].src, root + "assets/images/pc/ubg-header.png");
});
test("invalid guide destinations, unknown guide or catalog failure preserve the fallback", async () => {
  const cases = [
    ...["https://example.com/", "../outside/", "javascript:alert(1)", "//example.com", ""].map(url => home({
      ...future, guides: { ...future.guides, ffx: { ...future.guides.ffx, url } }
    }, {base: mirror})),
    home({ ...config, latestGuide: "missing" }),
    home(config, { offline: true }), home(config, { badCatalog: true })
  ];
  await settle();
  for (const { elements } of cases) assert.deepEqual(elements["latest-guide-link"], fallback);
});
