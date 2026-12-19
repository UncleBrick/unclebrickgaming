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
