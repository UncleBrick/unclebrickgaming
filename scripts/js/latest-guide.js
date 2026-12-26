(() => {
  "use strict";

  const IDS = Object.freeze({
    section: "latest-guide",
    link: "latest-guide-link",
    image: "featured-guide-image",
    imageLink: "featured-guide-image-link",
    label: "featured-guide-label",
    title: "featured-guide-title",
    description: "featured-guide-description",
    overview: "featured-guide-overview",
    videos: "featured-guide-videos"
  });
  const NO_STORE = "no-store";
  const RELATIVE_PATH = /^(?![\/\\])(?!(?:[A-Za-z][A-Za-z0-9+.-]*):)[^\\]+$/;
  const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
  const THUMBNAIL_BASE = "https://i.ytimg.com/vi/";
  const LARGE_THUMBNAIL = "/maxresdefault.jpg";
  const SMALL_THUMBNAIL = "/hqdefault.jpg";
  const ERROR_EVENT = "error";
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

  function usableText(value) {
    return typeof value === "string" && Boolean(value.trim());
  }

  function updateThumbnail(image, videoId, title) {
    if (!VIDEO_ID.test(videoId)) return;
    const fallback = image.src;
    const large = THUMBNAIL_BASE + videoId + LARGE_THUMBNAIL;
    const small = THUMBNAIL_BASE + videoId + SMALL_THUMBNAIL;
    image.addEventListener(ERROR_EVENT, () => {
      if (image.src === large) {
        image.src = small;
      } else if (image.src === small) {
        image.alt = "Uncle Brick Gaming";
        image.src = fallback;
      }
    });
    image.alt = title + " video thumbnail";
    image.src = large;
  }

  function updateFeatured(guide) {
    const collection = guide.collection;
    const overviewUrl = validGuideUrl(collection?.overviewUrl);
    const videosUrl = validGuideUrl(collection?.videosUrl);
    if (!overviewUrl || !usableText(collection.title) ||
        !usableText(collection.description) || !usableText(collection.label)) return;

    const image = document.getElementById(IDS.image);
    const imageLink = document.getElementById(IDS.imageLink);
    const label = document.getElementById(IDS.label);
    const title = document.getElementById(IDS.title);
    const description = document.getElementById(IDS.description);
    const overview = document.getElementById(IDS.overview);
    const videos = document.getElementById(IDS.videos);
    if (!image || !imageLink || !label || !title || !description || !overview || !videos) return;

    imageLink.href = overviewUrl;
    overview.href = overviewUrl;
    label.textContent = collection.label;
    title.textContent = collection.title;
    description.textContent = collection.description;
    if (videosUrl) {
      videos.href = videosUrl;
      videos.hidden = false;
      videos.style.display = "";
    } else {
      videos.hidden = true;
      videos.style.display = "none";
    }
    if (typeof guide.videoId === "string") updateThumbnail(image, guide.videoId, guide.title);
  }

  async function loadLatestGuide() {
    if (!section?.dataset.guideUrl || !link) return;
    try {
      const response = await fetch(section.dataset.guideUrl, { cache: NO_STORE });
      if (!response.ok) return;
      const guide = await response.json();
      if (!usableText(guide?.title)) return;
      const href = validGuideUrl(guide.url);
      if (!href) return;
      link.textContent = guide.title.trim() + " →";
      link.href = href;
      updateFeatured(guide);
    } catch {
      // Preserve the guide and overview fallback links if the JSON is unavailable.
    }
  }

  void loadLatestGuide();
})();
