(() => {
  "use strict";

  const IDS = Object.freeze({
    section: "latest-guide",
    link: "latest-guide-link"
  });
  const NO_STORE = "no-store";
  const RELATIVE_PATH = /^(?![\/\\])(?!(?:[A-Za-z][A-Za-z0-9+.-]*):)[^\\]+$/;
  const section = document.getElementById(IDS.section);
  const link = document.getElementById(IDS.link);

  function validGuideUrl(value) {
    if (typeof value !== "string" || !RELATIVE_PATH.test(value)) return null;
    const siteRoot = new URL(".", document.baseURI);
    const target = new URL(value, siteRoot);
    if (target.origin !== siteRoot.origin || !target.pathname.startsWith(siteRoot.pathname)) {
      return null;
    }
    return target.href;
  }

  async function loadLatestGuide() {
    if (!section?.dataset.guideUrl || !link) return;
    try {
      const response = await fetch(section.dataset.guideUrl, { cache: NO_STORE });
      if (!response.ok) return;
      const guide = await response.json();
      if (typeof guide?.title !== "string" || !guide.title.trim()) return;
      const href = validGuideUrl(guide.url);
      if (!href) return;
      link.textContent = guide.title.trim() + " →";
      link.href = href;
    } catch {
      // Preserve the generic browse link if JSON is unavailable or invalid.
    }
  }

  void loadLatestGuide();
})();
