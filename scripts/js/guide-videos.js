/* One catalog for guide URLs, video IDs, and collection selections. */
(() => {
  "use strict";

  const DATA_PATH = "../../data/latest-guide.json";
  const NO_STORE = "no-store";
  const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
  const PLAYLIST_ID = /^[A-Za-z0-9_-]+$/;
  const EMBED_BASE = "https://www.youtube-nocookie.com/embed/";
  const WATCH_BASE = "https://www.youtube.com/watch?v=";
  const SELECTORS = Object.freeze({
    guide: "[data-guide-key]",
    player: "iframe",
    frame: ".video-player",
    link: ".video-actions a"
  });
  const source = new URL(DATA_PATH, document.currentScript.src);
  const root = new URL("../", source);
  let request;

  async function fetchJson(url) {
    try {
      const response = await fetch(url, { cache: NO_STORE });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  function load() {
    request ??= fetchJson(source.href);
    return request;
  }

  function ownEntry(entries, key) {
    return typeof key === "string" && entries && Object.hasOwn(entries, key) ? entries[key] : null;
  }

  function validVideoId(value) {
    return typeof value === "string" && VIDEO_ID.test(value);
  }

  function validGuideUrl(value) {
    if (typeof value !== "string" || !value.trim() ||
        /^(?:[\/\\]|[A-Za-z][A-Za-z0-9+.-]*:)|\\/.test(value)) return null;
    try {
      const target = new URL(value, root);
      return target.origin === root.origin && target.pathname.startsWith(root.pathname) ? target.href : null;
    } catch {
      return null;
    }
  }

  function getGuide(catalog, key) {
    const entry = ownEntry(catalog?.guides, key);
    if (!entry || typeof entry.title !== "string" || !entry.title.trim() || !validGuideUrl(entry.url)) return null;
    return { ...entry, collection: ownEntry(catalog.collections, entry.collection) };
  }

  function latestGuide(catalog) {
    return getGuide(catalog, catalog?.latestGuide);
  }

  function collectionGuide(catalog, key) {
    const collection = ownEntry(catalog?.collections, key);
    const guide = ownEntry(catalog?.guides, collection?.latestGuide);
    return collection && guide && guide.collection === key ? getGuide(catalog, collection.latestGuide) : null;
  }

  function setVideo(player, link, videoId, { title, playlistId } = {}) {
    if (!player || !link || !validVideoId(videoId)) return false;
    if (playlistId !== undefined && (typeof playlistId !== "string" || !PLAYLIST_ID.test(playlistId))) return false;
    const list = playlistId ? "&list=" + playlistId : "";
    const params = playlistId ? "?listType=playlist" + list + "&autoplay=0" : "?autoplay=0";
    const embed = EMBED_BASE + videoId + params;
    if (player.src !== embed) player.src = embed;
    if (title) player.title = title;
    link.href = WATCH_BASE + videoId + list;
    link.textContent = "Watch & comment on YouTube ↗";
    const frame = player.closest(SELECTORS.frame);
    if (frame) frame.hidden = false;
    return true;
  }

  window.UBG_GUIDES = Object.freeze({
    load, getGuide, latestGuide, collectionGuide, validGuideUrl, validVideoId, fetchJson, setVideo
  });

  async function loadGuidePlayers() {
    const containers = document.querySelectorAll(SELECTORS.guide);
    if (!containers.length) return;
    const catalog = await load();
    for (const container of containers) {
      const guide = getGuide(catalog, container.dataset.guideKey);
      if (!guide) continue;
      setVideo(container.querySelector(SELECTORS.player), container.querySelector(SELECTORS.link),
        guide.videoId, { title: guide.title + " — full walkthrough" });
    }
  }

  void loadGuidePlayers();
})();
