import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const fixture = name => readFileSync(new URL(`../../scripts/js/${name}`, import.meta.url), "utf8");
const main = fixture("main.js");
const links = fixture("links.js");
const ROOT_URL = "http://127.0.0.1:8765/";
const GAME_PATH = "games/swtor/tython-battle-tested/index.html";
const SELECTOR = Object.freeze({
  configuredLink: "[data-link]", sidebar: ".sidebar", menu: ".mobile-nav",
  source: "#site-nav[data-sidebar-src]", navigation: "#site-nav",
  relative: "[href], [src]", navLink: "a[href]", group: "details",
  button: ".map-button", image: "img", title: "strong", close: ".dialog-close"
});

function element(attributes = {}, dataset = {}) {
  const properties = new Map(Object.entries(attributes));
  const handlers = new Map();
  return {
    dataset,
    textContent: "",
    hidden: false,
    open: false,
    getAttribute: name => properties.get(name) ?? null,
    setAttribute: (name, value) => properties.set(name, value),
    removeAttribute: name => properties.delete(name),
    hasAttribute: name => properties.has(name),
    addEventListener: (name, action) => handlers.set(name, action),
    click() { handlers.get("click")?.({ target: this }); }
  };
}

function sidebarFixture({ fetchOk = true } = {}) {
  const location = new URL(GAME_PATH, ROOT_URL);
  const menu = element({ "aria-expanded": "false" });
  const aside = element();
  const video = element({}, { link: "swtorVentures" });
  const sidebar = element({}, { sidebarSrc: "../../../sidebar.html" });
  const group = { open: false, parentElement: { closest: () => null } };
  const matching = element({ href: GAME_PATH, "aria-current": "page" });
  matching.closest = () => group;
  const anchor = element({ href: GAME_PATH + "#enemy", "aria-current": "page" });
  anchor.closest = () => null;
  const image = element({ src: "assets/images/guides/swtor/factions/republic.webp" });
  const shared = {
    childNodes: [matching, anchor, image],
    querySelectorAll(selector) {
      if (selector === SELECTOR.relative) return [matching, anchor, image];
      if (selector === SELECTOR.navLink) return [matching, anchor];
      return [];
    }
  };
  const button = element({}, { src: "map.webp", alt: "Map", title: "Enemy" });
  const picture = element();
  const title = element();
  const close = element();
  const dialog = element();
  dialog.querySelector = selector => ({ [SELECTOR.image]: picture, [SELECTOR.title]: title, [SELECTOR.close]: close }[selector]);
  dialog.showModal = () => { dialog.open = true; };
  dialog.close = () => { dialog.open = false; };
  sidebar.replaceChildren = (...nodes) => { sidebar.loaded = nodes; };
  class Parser {
    parseFromString() { return { querySelector: () => shared }; }
  }
  const document = {
    baseURI: location.href,
    querySelector: selector => ({ [SELECTOR.sidebar]: aside, [SELECTOR.menu]: menu, [SELECTOR.source]: sidebar }[selector]),
    querySelectorAll: selector => ({ [SELECTOR.configuredLink]: [video], [SELECTOR.button]: [button] }[selector] || []),
    getElementById: () => dialog
  };
  const sandbox = {
    document, location, URL, DOMParser: Parser, window: {},
    fetch: async url => {
      assert.equal(url, ROOT_URL + "sidebar.html");
      return { ok: fetchOk, text: async () => "shared" };
    }
  };
  runInNewContext(links, sandbox);
  runInNewContext(main, sandbox);
  return { sandbox, menu, aside, sidebar, matching, anchor, group, image, video, button, picture, title, dialog, close };
}

test("shared sidebar resolves assets, opens parent groups and highlights only the page", async () => {
  const state = sidebarFixture();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.matching.getAttribute("aria-current"), "page");
  assert.equal(state.anchor.getAttribute("aria-current"), null);
  assert.equal(state.group.open, true);
  assert.equal(state.image.getAttribute("src"), ROOT_URL + "assets/images/guides/swtor/factions/republic.webp");
  assert.equal(state.sidebar.loaded.length, 3);
  assert.equal(state.video.href, state.sandbox.window.UBG_LINKS.swtorVentures);
  assert.equal(state.sandbox.window.UBG_LINKS.inferno, state.sandbox.window.UBG_LINKS.swtorUprisings);
});

test("a failed sidebar request preserves the fallback navigation", async () => {
  const state = sidebarFixture({ fetchOk: false });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.sidebar.loaded, undefined);
});

test("mobile menu and map dialog remain interactive", () => {
  const state = sidebarFixture();
  state.menu.click();
  assert.equal(state.menu.getAttribute("aria-expanded"), "true");
  assert.equal(state.aside.dataset.expanded, "true");
  state.menu.click();
  assert.equal(state.aside.dataset.expanded, "false");
  state.button.click();
  assert.equal(state.picture.src, "map.webp");
  assert.equal(state.picture.alt, "Map");
  assert.equal(state.title.textContent, "Enemy");
  assert.equal(state.dialog.open, true);
  state.close.click();
  assert.equal(state.dialog.open, false);
});
