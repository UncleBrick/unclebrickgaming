(() => {
  "use strict";

  const IDS = Object.freeze({
    section: "latest-video",
    title: "latest-video-title",
    player: "latest-video-player",
    link: "latest-video-link",
    status: "latest-video-status"
  });
  const catalog = window.UBG_GUIDES;
  const section = document.getElementById(IDS.section);
  const title = document.getElementById(IDS.title);
  const player = document.getElementById(IDS.player);
  const link = document.getElementById(IDS.link);
  const status = document.getElementById(IDS.status);

  function usableVideo(video) {
    return video && catalog.validVideoId(video.videoId) &&
      typeof video.title === "string" && video.title.trim() &&
      typeof video.published === "string" && Number.isFinite(Date.parse(video.published));
  }

  async function refreshLatestVideo() {
    if (!catalog || !section?.dataset.feedUrl || !title || !player || !link || !status) return;

    // The channel feed takes priority over the guide, regardless of game.
    const feedRequest = catalog.fetchJson(section.dataset.feedUrl);
    const guide = catalog.latestGuide(await catalog.load());
    if (guide && catalog.setVideo(player, link, guide.videoId, { title: guide.title })) {
      title.textContent = guide.title;
      status.textContent = "Recent guide shown until the automatic upload feed is available.";
    }

    const video = await feedRequest;
    if (usableVideo(video) && catalog.setVideo(player, link, video.videoId, { title: video.title })) {
      title.textContent = video.title;
      status.textContent = "Published " + new Date(video.published).toLocaleDateString();
    }
  }

  void refreshLatestVideo();
})();
