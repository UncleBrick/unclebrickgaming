(() => {
  "use strict";

  const IDS = Object.freeze({
    section: "latest-video",
    title: "latest-video-title",
    player: "latest-video-player",
    link: "latest-video-link",
    status: "latest-video-status"
  });
  const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
  const EMBED_BASE = "https://www.youtube-nocookie.com/embed/";
  const WATCH_BASE = "https://www.youtube.com/watch?v=";
  const AUTOPLAY_OFF = "?autoplay=0";
  const NO_STORE = "no-store";
  const section = document.getElementById(IDS.section);
  const title = document.getElementById(IDS.title);
  const player = document.getElementById(IDS.player);
  const link = document.getElementById(IDS.link);
  const status = document.getElementById(IDS.status);

  function usableVideo(video) {
    return video && typeof video.videoId === "string" &&
      VIDEO_ID.test(video.videoId) && typeof video.title === "string" &&
      video.title.trim() && typeof video.published === "string" &&
      Number.isFinite(Date.parse(video.published));
  }

  async function refreshLatestVideo() {
    if (!section?.dataset.feedUrl || !title || !player || !link || !status) return;
    try {
      const response = await fetch(section.dataset.feedUrl, { cache: NO_STORE });
      if (!response.ok) return;
      const video = await response.json();
      if (!usableVideo(video)) return;

      const embedUrl = EMBED_BASE + video.videoId + AUTOPLAY_OFF;
      title.textContent = video.title;
      player.title = video.title;
      if (player.src !== embedUrl) player.src = embedUrl;
      link.href = WATCH_BASE + video.videoId;
      status.textContent = "Published " + new Date(video.published).toLocaleDateString();
    } catch {
      // The supplied recent guide remains playable during network/feed outages.
    }
  }

  void refreshLatestVideo();
})();
