(() => {
  "use strict";

  const IDS = Object.freeze({
    container: "venture-playlist",
    player: "venture-playlist-player",
    link: "venture-playlist-link"
  });
  const NO_STORE = "no-store";
  const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
  const PLAYLIST_ID = /^[A-Za-z0-9_-]+$/;
  const EMBED_BASE = "https://www.youtube-nocookie.com/embed/";
  const WATCH_BASE = "https://www.youtube.com/watch?v=";
  const LIST_PARAMETER = "&list=";
  const container = document.getElementById(IDS.container);
  const player = document.getElementById(IDS.player);
  const link = document.getElementById(IDS.link);

  async function refreshPlaylist() {
    if (!container?.dataset.feedUrl || !player || !link) return;
    const playlistId = container.dataset.playlistId;
    if (!playlistId || !PLAYLIST_ID.test(playlistId)) return;
    try {
      const response = await fetch(container.dataset.feedUrl, { cache: NO_STORE });
      if (!response.ok) return;
      const video = await response.json();
      if (video?.playlistId !== playlistId || typeof video.videoId !== "string" ||
          !VIDEO_ID.test(video.videoId)) return;
      const list = LIST_PARAMETER + playlistId;
      const embed = EMBED_BASE + video.videoId + "?listType=playlist" + list + "&autoplay=0";
      if (player.src !== embed) player.src = embed;
      link.href = WATCH_BASE + video.videoId + list;
    } catch {
      // Keep the supplied Ord Mantell playlist entry playable until a cache is available.
    }
  }

  void refreshPlaylist();
})();
