import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const code = readFileSync(new URL("../../scripts/js/latest-guide.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const config = JSON.parse(readFileSync(new URL("../../data/latest-guide.json", import.meta.url), "utf8"));
const guide = { title: "A future Final Fantasy guide", url: "games/final-fantasy-x/index.html" };
const featured = { title: "Upcoming other game", url: "games/final-fantasy-x/index.html#playthrough", videoId: "abcdefghijk", collection: {title: "Final Fantasy Guides", label: "Final Fantasy", description: "Playthrough guides", overviewUrl: "games/final-fantasy-x/index.html", videosUrl: "games/final-fantasy-x/index.html#playthrough"} };
const fallback = { textContent: "Browse guides by game →", href: "#browse-by-game" };
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture(data, baseURI, { reject = false, ok = true } = {}) {
  const section = { dataset: { guideUrl: "data/latest-guide.json" } };
  const link = { ...fallback };
  runInNewContext(code, {
    URL,
    document: { baseURI, getElementById: id => ({ "latest-guide": section, "latest-guide-link": link })[id] },
    fetch: async (url, options) => {
      assert.equal(url, section.dataset.guideUrl);
      assert.equal(options.cache, "no-store");
      if (reject) throw new Error("offline");
      return { ok, json: async () => data };
    }
  });
  return link;
}

test("latest-guide data points to an existing page and is not hardcoded into homepage markup", () => {
  assert.equal(config.title, "SWTOR 8.0 | Ord Mantell Battle-Tested");
  assert.ok(existsSync(new URL("../../" + config.url, import.meta.url)));
  assert.match(page, /data-guide-url="data\/latest-guide\.json"/);
  const markup = page.match(/<section id="latest-guide"[\s\S]*?<\/section>/)[0];
  assert.ok(!markup.includes(config.title));
  assert.ok(!markup.includes(config.url));
});
test("guide name and URL are read from JSON for custom domain and project mirror", async () => {
  for (const base of ["https://unclebrickgaming.com/", "https://unclebrick.github.io/unclebrickgaming/index.html"]) {
    const link = fixture(guide, base);
    await settle();
    assert.equal(link.textContent, guide.title + " →");
    assert.equal(link.href, new URL(guide.url, base).href);
  }
});
test("external or invalid URLs and failed requests preserve browse-by-game fallback", async () => {
  const base = "https://unclebrick.github.io/unclebrickgaming/";
  const cases = [
    fixture({ ...guide, url: "https://example.com/" }, base),
    fixture({ ...guide, url: "../outside/" }, base),
    fixture({ ...guide, url: "javascript:alert(1)" }, base),
    fixture({ ...guide, title: "" }, base),
    fixture(guide, base, { reject: true }),
    fixture(guide, base, { ok: false })
  ];
  await settle();
  for (const link of cases) assert.deepEqual(link, fallback);
});

function featuredFixture(data) {
  const handlers = {};
  const elements = {
    "latest-guide": { dataset: { guideUrl: "data/latest-guide.json" } },
    "latest-guide-link": { ...fallback },
    "featured-guide-image": { src: "https://unclebrickgaming.com/assets/images/pc/ubg-header.png", alt: "Uncle Brick Gaming", addEventListener: (name, fn) => { handlers[name] = fn; } },
    "featured-guide-image-link": { href: "games/swtor/index.html#battle-tested" },
    "featured-guide-label": {},
    "featured-guide-title": {},
    "featured-guide-description": {},
    "featured-guide-overview": { href: "games/swtor/index.html#battle-tested" },
    "featured-guide-videos": { href: "games/swtor/index.html#venture-videos", style: {} }
  };
  runInNewContext(code, {
    URL,
    document: { baseURI: "https://unclebrickgaming.com/", getElementById: id => elements[id] },
    fetch: async () => ({ ok: true, json: async () => data })
  });
  return { elements, handlers };
}

test("featured artwork, collection overview links and individual guide link share one JSON source", async () => {
  const { elements } = featuredFixture(config);
  await settle();
  assert.equal(config.videoId, "QgdYCuCbTPE");
  assert.equal(elements["featured-guide-image"].src, "https://i.ytimg.com/vi/QgdYCuCbTPE/maxresdefault.jpg");
  assert.equal(elements["latest-guide-link"].href, "https://unclebrickgaming.com/games/swtor/ord-mantell-battle-tested/index.html");
  assert.equal(elements["featured-guide-image-link"].href, "https://unclebrickgaming.com/games/swtor/index.html#battle-tested");
  assert.equal(elements["featured-guide-overview"].href, elements["featured-guide-image-link"].href);
  assert.equal(elements["featured-guide-videos"].href, "https://unclebrickgaming.com/games/swtor/index.html#venture-videos");
  assert.doesNotMatch(page, /korriban\/cover\.webp/);
});
test("new game updates featured artwork, collection text and overview separately from the guide destination", async () => {
  const { elements } = featuredFixture(featured);
  await settle();
  assert.equal(elements["featured-guide-image"].src, "https://i.ytimg.com/vi/abcdefghijk/maxresdefault.jpg");
  assert.equal(elements["featured-guide-title"].textContent, "Final Fantasy Guides");
  assert.equal(elements["featured-guide-overview"].href, "https://unclebrickgaming.com/games/final-fantasy-x/index.html");
  assert.equal(elements["latest-guide-link"].href, "https://unclebrickgaming.com/games/final-fantasy-x/index.html#playthrough");
});
test("missing max-resolution thumbnail tries standard artwork, then neutral branding", async () => {
  const { elements, handlers } = featuredFixture(config);
  await settle();
  handlers.error();
  assert.equal(elements["featured-guide-image"].src, "https://i.ytimg.com/vi/QgdYCuCbTPE/hqdefault.jpg");
  handlers.error();
  assert.equal(elements["featured-guide-image"].src, "https://unclebrickgaming.com/assets/images/pc/ubg-header.png");
});
test("no collection video archive hides its old video link", async () => {
  const { elements } = featuredFixture({ ...featured, collection: { ...featured.collection, videosUrl: "" } });
  await settle();
  assert.equal(elements["featured-guide-videos"].hidden, true);
  assert.equal(elements["featured-guide-videos"].style.display, "none");
});
