import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

export const site = new URL("../../", import.meta.url);
export const config = JSON.parse(readFileSync(new URL("data/latest-guide.json", site), "utf8"));
export const root = "https://unclebrickgaming.com/";
export const mirror = "https://unclebrick.github.io/unclebrickgaming/";
export const catalogPath = "data/latest-guide.json";
export const channelFeed = "https://raw.githubusercontent.com/UncleBrick/unclebrickgaming/youtube-feed/latest-video.json";
export const playlistFeed = "https://raw.githubusercontent.com/UncleBrick/unclebrickgaming/youtube-feed/latest-venture-playlist.json";
export const playlistId = "PLdjChOLreDxg";
export const collectionKey = "swtor-battle-tested";
export const latestId = config.guides[config.latestGuide].videoId;
export const settle = () => new Promise(resolve => setImmediate(resolve));
export const read = name => readFileSync(new URL(name, site), "utf8");

export function playerFixture() {
  const frame = { hidden: true };
  const player = { src: "", closest: selector => { assert.equal(selector, ".video-player"); return frame; } };
  const link = { href: "https://www.youtube.com/@unclebrick6169" };
  return { frame, player, link };
}

export function fixture({ scripts, elements = {}, containers = [], data = config, base = root, feed = {}, offline = false, badCatalog = false }) {
  const requested = [];
  const sandbox = {
    URL, window: {},
    document: {
      currentScript: { src: base + "scripts/js/guide-videos.js?v=0.2.2" },
      getElementById: id => elements[id],
      querySelectorAll: selector => {
        assert.equal(selector, "[data-guide-key]");
        return containers;
      }
    },
    fetch: async (url, options) => {
      requested.push(url);
      assert.equal(options.cache, "no-store");
      if (url === base + catalogPath) {
        if (offline) throw new Error("catalog unavailable");
        return { ok: !badCatalog, json: async () => data };
      }
      if (Object.hasOwn(feed, url)) {
        if (feed[url] === null) throw new Error("feed unavailable");
        return { ok: true, json: async () => feed[url] };
      }
      throw new Error("Unexpected request: " + url);
    }
  };
  for (const name of ["guide-videos", ...scripts]) runInNewContext(read("scripts/js/" + name + ".js"), sandbox);
  return { requested, api: sandbox.window.UBG_GUIDES };
}
