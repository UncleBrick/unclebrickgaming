(() => {
  "use strict";

  const SELECTORS = Object.freeze({
    configuredLink: "[data-link]",
    sidebarContainer: ".sidebar",
    mobileMenu: ".mobile-nav",
    masthead: ".masthead",
    footer: ".footer",
    navigation: "#site-nav",
    relativeAsset: "[href], [src]",
    navigationLink: "a[href]",
    collapsibleGroup: "details",
    dialogImage: "img",
    dialogTitle: "strong",
    mapButton: ".map-button",
    dialogClose: ".dialog-close"
  });
  const ATTRIBUTES = Object.freeze({
    href: "href",
    src: "src",
    expanded: "aria-expanded",
    current: "aria-current"
  });
  const DOM = Object.freeze({
    click: "click",
    page: "page",
    mapDialogId: "map-dialog",
    trueValue: "true",
    htmlType: "text/html",
    functionType: "function",
    stringType: "string",
    noCache: "no-cache"
  });
  const MESSAGES = Object.freeze({
    watchVideo: "Watch on YouTube",
    componentUnavailable: "Shared component unavailable",
    componentMissing: "Shared component markup missing"
  });
  const PATHS = Object.freeze({
    secureUrl: /^https:\/\//i,
    indexSuffix: /\/index\.html$/,
    trailingSlash: /\/$/,
    root: "/"
  });

  function normalizePagePath(path) {
    return path.replace(PATHS.indexSuffix, PATHS.root).replace(PATHS.trailingSlash, "") || PATHS.root;
  }

  function applyConfiguredLinks(links) {
    document.querySelectorAll(SELECTORS.configuredLink).forEach(anchor => {
      const value = links[anchor.dataset.link];
      if (typeof value === DOM.stringType && PATHS.secureUrl.test(value.trim())) {
        anchor.href = value.trim();
        anchor.textContent = anchor.dataset.directLabel || MESSAGES.watchVideo;
      }
    });
  }

  function setupMobileMenu() {
    const navigation = document.querySelector(SELECTORS.sidebarContainer);
    const menu = document.querySelector(SELECTORS.mobileMenu);
    if (!menu || !navigation) {
      return;
    }
    menu.addEventListener(DOM.click, () => {
      const expanded = menu.getAttribute(ATTRIBUTES.expanded) !== DOM.trueValue;
      menu.setAttribute(ATTRIBUTES.expanded, String(expanded));
      navigation.dataset.expanded = String(expanded);
    });
  }

  function resolveRelativeAssets(component, source) {
    component.querySelectorAll(SELECTORS.relativeAsset).forEach(element => {
      for (const attribute of [ATTRIBUTES.href, ATTRIBUTES.src]) {
        if (element.hasAttribute(attribute)) {
          element.setAttribute(attribute, new URL(element.getAttribute(attribute), source).href);
        }
      }
    });
  }

  function markCurrentPage(navigation) {
    navigation.querySelectorAll(SELECTORS.navigationLink).forEach(link => {
      link.removeAttribute(ATTRIBUTES.current);
      const target = new URL(link.getAttribute(ATTRIBUTES.href));
      if (target.origin !== location.origin || target.hash ||
          normalizePagePath(target.pathname) !== normalizePagePath(location.pathname)) {
        return;
      }
      link.setAttribute(ATTRIBUTES.current, DOM.page);
      let group = link.closest(SELECTORS.collapsibleGroup);
      while (group) {
        group.open = true;
        group = group.parentElement?.closest(SELECTORS.collapsibleGroup);
      }
    });
  }

  async function loadSharedComponent(selector, prepare = null) {
    const component = document.querySelector(selector);
    const relativeSource = component?.dataset.componentSrc;
    if (!relativeSource) {
      return;
    }
    try {
      const source = new URL(relativeSource, document.baseURI);
      const response = await fetch(source.href, { cache: DOM.noCache });
      if (!response.ok) {
        throw new Error(MESSAGES.componentUnavailable);
      }
      const html = await response.text();
      const shared = new DOMParser().parseFromString(html, DOM.htmlType)
        .querySelector(selector);
      if (!shared) {
        throw new Error(MESSAGES.componentMissing);
      }
      resolveRelativeAssets(shared, source);
      prepare?.(shared);
      component.replaceChildren(...shared.childNodes);
    } catch {
      // Preserve the component's usable fallback link when a request fails.
    }
  }

  function setupMapDialog() {
    const dialog = document.getElementById(DOM.mapDialogId);
    const buttons = document.querySelectorAll(SELECTORS.mapButton);
    const picture = dialog?.querySelector(SELECTORS.dialogImage);
    const title = dialog?.querySelector(SELECTORS.dialogTitle);
    const closeButton = dialog?.querySelector(SELECTORS.dialogClose);
    if (!dialog || typeof dialog.showModal !== DOM.functionType || !picture || !title || !closeButton) {
      buttons.forEach(button => { button.hidden = true; });
      return;
    }
    buttons.forEach(button => {
      button.addEventListener(DOM.click, () => {
        picture.src = button.dataset.src;
        picture.alt = button.dataset.alt;
        title.textContent = button.dataset.title;
        dialog.showModal();
      });
    });
    closeButton.addEventListener(DOM.click, () => dialog.close());
    dialog.addEventListener(DOM.click, event => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  }

  applyConfiguredLinks(window.UBG_LINKS || Object.create(null));
  setupMobileMenu();
  void loadSharedComponent(SELECTORS.masthead);
  void loadSharedComponent(SELECTORS.navigation, markCurrentPage);
  void loadSharedComponent(SELECTORS.footer);
  setupMapDialog();
})();
