import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const code = readFileSync(new URL("../../scripts/js/latest-guide.js", import.meta.url), "utf8");
const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
const config = JSON.parse(readFileSync(new URL("../../data/latest-guide.json", import.meta.url), "utf8"));
const guide = { title: "A future Final Fantasy guide", url: "games/final-fantasy-x/index.html" };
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
