import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, relative, resolve } from "node:path";
import { runInNewContext } from "node:vm";
import { test } from "node:test";

const fixture = name => readFileSync(new URL(`../../scripts/js/${name}`, import.meta.url), "utf8");
const main = fixture("main.js");
const links = fixture("links.js");
const ROOT_URL = "http://127.0.0.1:8765/";
const MIRROR_URL = "https://example.test/unclebrickgaming/";
const SITE_ROOT = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const COMPONENT_FILES = ["header.html", "sidebar.html", "footer.html"];
const GAME_PATH = "games/swtor/tython-battle-tested/index.html";
const SELECTOR = Object.freeze({
  configuredLink: "[data-link]", sidebar: ".sidebar", menu: ".mobile-nav",
  masthead: ".masthead", navigation: "#site-nav", footer: ".footer",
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

function componentFixture({ failFile = null, missingFile = null, baseUrl = ROOT_URL } = {}) {
  const location = new URL(GAME_PATH, baseUrl);
  const menu = element({ "aria-expanded": "false" });
  const aside = element();
  const video = element({}, { link: "swtorVentures" });
  const header = element({}, { componentSrc: "../../../header.html" });
  const sidebar = element({}, { componentSrc: "../../../sidebar.html" });
  const footer = element({}, { componentSrc: "../../../footer.html" });
  const group = { open: false, parentElement: { closest: () => null } };
  const matching = element({ href: GAME_PATH, "aria-current": "page" });
  matching.closest = () => group;
  const anchor = element({ href: GAME_PATH + "#enemy", "aria-current": "page" });
  anchor.closest = () => null;
  const image = element({ src: "assets/images/guides/swtor/factions/republic.webp" });
  const sharedNavigation = {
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
  const banner = element({ src: "assets/images/pc/ubg-header.png" });
  const homeLink = element({ href: "index.html" });
  const socialLink = element({ href: "https://www.youtube.com/@unclebrick6169" });
  const version = element();
  version.textContent = "Example version notation";
  const sharedHeader = { childNodes: [banner, homeLink, socialLink], querySelectorAll: () => [banner, homeLink, socialLink] };
  const sharedFooter = { childNodes: [version], querySelectorAll: () => [] };
  const components = {
    [SELECTOR.masthead]: header, [SELECTOR.navigation]: sidebar, [SELECTOR.footer]: footer
  };
  const fragments = {
    "header.html": { [SELECTOR.masthead]: sharedHeader },
    "sidebar.html": { [SELECTOR.navigation]: sharedNavigation },
    "footer.html": { [SELECTOR.footer]: sharedFooter }
  };
  for (const component of Object.values(components)) {
    component.replaceChildren = (...nodes) => { component.loaded = nodes; };
  }
  class Parser {
    parseFromString(name) {
      return { querySelector: selector => name === missingFile ? null : fragments[name]?.[selector] };
    }
  }
  const document = {
    baseURI: location.href,
    querySelector: selector => ({ [SELECTOR.sidebar]: aside, [SELECTOR.menu]: menu, ...components }[selector]),
    querySelectorAll: selector => ({ [SELECTOR.configuredLink]: [video], [SELECTOR.button]: [button] }[selector] || []),
    getElementById: () => dialog
  };
  const requested = [];
  const sandbox = {
    document, location, URL, DOMParser: Parser, window: {},
    fetch: async url => {
      const name = COMPONENT_FILES.find(file => url === baseUrl + file);
      assert.ok(name, `Unexpected component request: ${url}`);
      requested.push(name);
      return { ok: name !== failFile, text: async () => name };
    }
  };
  runInNewContext(links, sandbox);
  runInNewContext(main, sandbox);
  return { sandbox, menu, aside, header, sidebar, footer, banner, homeLink, socialLink, version, requested, matching, anchor, group, image, video, button, picture, title, dialog, close };
}

test("shared sidebar resolves assets, opens parent groups and highlights only the page", async () => {
  const state = componentFixture();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.matching.getAttribute("aria-current"), "page");
  assert.equal(state.anchor.getAttribute("aria-current"), null);
  assert.equal(state.group.open, true);
  assert.equal(state.image.getAttribute("src"), ROOT_URL + "assets/images/guides/swtor/factions/republic.webp");
  assert.equal(state.sidebar.loaded.length, 3);
  assert.equal(state.video.href, state.sandbox.window.UBG_LINKS.swtorVentures);
  assert.equal(state.sandbox.window.UBG_LINKS.inferno, state.sandbox.window.UBG_LINKS.swtorUprisings);
});

test("shared header, sidebar and footer use one loader on a nested mirror URL", async () => {
  const state = componentFixture({ baseUrl: MIRROR_URL });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(state.requested.sort(), [...COMPONENT_FILES].sort());
  assert.equal(state.header.loaded.length, 3);
  assert.equal(state.banner.getAttribute("src"), MIRROR_URL + "assets/images/pc/ubg-header.png");
  assert.equal(state.homeLink.getAttribute("href"), MIRROR_URL + "index.html");
  assert.equal(state.socialLink.getAttribute("href"), "https://www.youtube.com/@unclebrick6169");
  assert.equal(state.footer.loaded[0], state.version);
  assert.equal(state.matching.getAttribute("aria-current"), "page");
});

test("failed requests and missing component markup preserve each fallback independently", async () => {
  const state = componentFixture({ failFile: "sidebar.html", missingFile: "footer.html" });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(state.sidebar.loaded, undefined);
  assert.equal(state.footer.loaded, undefined);
  assert.equal(state.header.loaded.length, 3);
  const headerFailure = componentFixture({ failFile: "header.html" });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(headerFailure.header.loaded, undefined);
  assert.equal(headerFailure.sidebar.loaded.length, 3);
  assert.equal(headerFailure.footer.loaded.length, 1);
});

test("mobile menu and map dialog remain interactive", () => {
  const state = componentFixture();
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

// The published files themselves are checked, not just mocked browser behavior.
// Every content page must use the three canonical sources, with only a fallback
// link inside each component placeholder. This rejects copied site-wide markup.
const COMPONENT_MARKUP = [
  { file: "header.html", tag: "header", identity: 'class="masthead"' },
  { file: "sidebar.html", tag: "nav", identity: 'id="site-nav"' },
  { file: "footer.html", tag: "footer", identity: 'class="footer"' }
];
const FALLBACK = /^\s*<a\b[^>]*>[^<]+<\/a>\s*$/;
const VERIFICATION_FILE = /^google[0-9a-f]+\.html$/i;
const PUBLIC_PAGE_EXTENSION = ".html";

function pagesIn(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const path = join(directory, entry.name);
    if (entry.name.startsWith(".") || entry.name.startsWith("_")) return [];
    if (entry.isDirectory()) return pagesIn(path);
    if (!entry.name.endsWith(PUBLIC_PAGE_EXTENSION)) return [];
    if (directory === SITE_ROOT && (COMPONENT_FILES.includes(entry.name) || VERIFICATION_FILE.test(entry.name))) return [];
    return [path];
  });
}

function extractComponent(html, { tag, identity }) {
  const pattern = new RegExp(`<${tag}\\b(?=[^>]*${identity})([^>]*)>([\\s\\S]*?)<\\/${tag}>`, "g");
  return [...html.matchAll(pattern)];
}

test("all content pages consume exactly one shared header, sidebar and footer without duplicated markup", () => {
  const pages = pagesIn(SITE_ROOT);
  assert.ok(pages.length > 0, "No content pages found");
  for (const component of COMPONENT_MARKUP) {
    const sourcePath = join(SITE_ROOT, component.file);
    const source = readFileSync(sourcePath, "utf8");
    assert.equal(extractComponent(source, component).length, 1, component.file);
    assert.doesNotMatch(source, /data-component-src=/);
    for (const page of pages) {
      const html = readFileSync(page, "utf8");
      const label = `${relative(SITE_ROOT, page)} (${component.file})`;
      const matches = extractComponent(html, component);
      assert.equal(matches.length, 1, label);
      const [, attributes, contents] = matches[0];
      const reference = attributes.match(/data-component-src="([^"]+)"/);
      assert.ok(reference, `Missing shared source: ${label}`);
      assert.equal(new URL(reference[1], pathToFileURL(page)).href, pathToFileURL(sourcePath).href, label);
      assert.match(contents, FALLBACK, `Duplicated markup: ${label}`);
    }
  }
});

test("the visible website version is maintained only in the shared footer", () => {
  const version = /Website v\d+\.\d+\.\d+/g;
  const footer = readFileSync(join(SITE_ROOT, "footer.html"), "utf8");
  assert.equal([...footer.matchAll(version)].length, 1);
  const nonFooterFiles = COMPONENT_FILES.filter(file => file !== "footer.html").map(file => join(SITE_ROOT, file));
  for (const page of [...pagesIn(SITE_ROOT), ...nonFooterFiles]) {
    assert.equal([...readFileSync(page, "utf8").matchAll(version)].length, 0, page);
  }
});
