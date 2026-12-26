(() => {
  "use strict";

  const IDS = Object.freeze({
    container: "venture-playlist",
    player: "venture-playlist-player",
    link: "venture-playlist-link"
  });
  const catalog = window.UBG_GUIDES;
  const container = document.getElementById(IDS.container);
  const player = document.getElementById(IDS.player);
  const link = document.getElementById(IDS.link);

  async function refreshPlaylist() {
    if (!catalog || !container?.dataset.feedUrl || !player || !link) return;
    const playlistId = container.dataset.playlistId;
    const feedRequest = catalog.fetchJson(container.dataset.feedUrl);
    const guide = catalog.collectionGuide(await catalog.load(), container.dataset.collectionKey);
    if (guide) catalog.setVideo(player, link, guide.videoId, { playlistId });

    const video = await feedRequest;
    if (video?.playlistId === playlistId) {
      catalog.setVideo(player, link, video.videoId, { playlistId });
    }
  }

  void refreshPlaylist();
})();
