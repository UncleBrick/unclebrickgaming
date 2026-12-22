(() => {
  const links = window.UBG_LINKS || {};
  document.querySelectorAll("[data-link]").forEach(a => {
    const value = links[a.dataset.link];
    if (typeof value === "string" && /^https:\/\//i.test(value.trim())) {
      a.href = value.trim();
      a.textContent = a.dataset.directLabel || "Watch on YouTube";
    }
  });
  const nav = document.querySelector(".sidebar");
  const menu = document.querySelector(".mobile-nav");
  if (menu && nav) menu.addEventListener("click", () => {
    const expanded = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(expanded));
    nav.dataset.expanded = String(expanded);
  });
  // Load the single shared site navigation. Keep the fallback link if it cannot load.
  const sidebar = document.querySelector("#site-nav[data-sidebar-src]");
  if (sidebar) {
    const source = new URL(sidebar.dataset.sidebarSrc, document.baseURI);
    const pagePath = path => path.replace(/\/index\.html$/, "/").replace(/\/$/, "") || "/";
    fetch(source.href, { cache: "no-cache" })
      .then(response => {
        if (!response.ok) throw new Error("Sidebar unavailable");
        return response.text();
      })
      .then(html => {
        const doc = new DOMParser().parseFromString(html, "text/html");
        const shared = doc.querySelector("#site-nav");
        if (!shared) throw new Error("Sidebar navigation missing");
        // Shared markup uses paths relative to sidebar.html, not to the current page.
        shared.querySelectorAll("[href], [src]").forEach(element => {
          for (const attr of ["href", "src"]) {
            if (element.hasAttribute(attr)) {
              element.setAttribute(attr, new URL(element.getAttribute(attr), source).href);
            }
          }
        });
        // Highlight only the actual page, not the links to sections of that page.
        shared.querySelectorAll("a[href]").forEach(link => {
          link.removeAttribute("aria-current");
          const target = new URL(link.getAttribute("href"));
          if (target.origin === location.origin && !target.hash &&
              pagePath(target.pathname) === pagePath(location.pathname)) {
            link.setAttribute("aria-current", "page");
            let group = link.closest("details");
            while (group) {
              group.open = true;
              group = group.parentElement.closest("details");
            }
          }
        });
        sidebar.replaceChildren(...shared.childNodes);
      })
      .catch(() => {
        // The existing Browse all pages link remains usable, including when opened locally.
      });
  }
  const dialog = document.getElementById("map-dialog");
  if (dialog && typeof dialog.showModal === "function") {
    const picture = dialog.querySelector("img");
    const title = dialog.querySelector("strong");
    document.querySelectorAll(".map-button").forEach(button => {
      button.addEventListener("click", () => {
        picture.src = button.dataset.src;
        picture.alt = button.dataset.alt;
        title.textContent = button.dataset.title;
        dialog.showModal();
      });
    });
    dialog.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", event => {if(event.target === dialog) dialog.close()});
  } else {
    document.querySelectorAll(".map-button").forEach(b => b.hidden = true);
  }
})();
