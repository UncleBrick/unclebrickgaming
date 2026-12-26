import importlib.util
from pathlib import Path
import unittest

MODULE = Path(__file__).resolve().parents[2] / ".github" / "scripts" / "latest_video.py"
spec = importlib.util.spec_from_file_location("latest_video", MODULE)
latest_video = importlib.util.module_from_spec(spec)
spec.loader.exec_module(latest_video)
CHANNEL = "UC" + "a" * 22
OTHER_CHANNEL = "UC" + "b" * 22


def make_feed(*entries, channel=CHANNEL):
    items = "".join(
        f"<entry><yt:videoId>{vid}</yt:videoId><yt:channelId>{owner}</yt:channelId>"
        f"<title>{title}</title><published>{published}</published></entry>"
        for vid, owner, title, published in entries
    )
    return (f'<feed xmlns="http://www.w3.org/2005/Atom" '
            f'xmlns:yt="http://www.youtube.com/xml/schemas/2015"><yt:channelId>{channel}</yt:channelId>'
            f'{items}</feed>').encode()


class FeedTests(unittest.TestCase):
    def test_channel_metadata(self):
        self.assertEqual(latest_video.resolve_channel_id(
            f'<meta itemprop="channelId" content="{CHANNEL}">'), CHANNEL)
        self.assertEqual(latest_video.resolve_channel_id(
            f'<script>var ytInitialData = {{"metadata":{{"channelMetadataRenderer":{{"externalId":"{CHANNEL}"}}}}}};</script>'), CHANNEL)
        self.assertEqual(latest_video.resolve_channel_id(
            f'<link rel="alternate" type="application/rss+xml" href="https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL}">'), CHANNEL)

    def test_unknown_or_ambiguous_channel(self):
        with self.assertRaises(ValueError):
            latest_video.resolve_channel_id("<html>Unavailable</html>")
        with self.assertRaises(ValueError):
            latest_video.resolve_channel_id(f'<meta itemprop="channelId" content="{CHANNEL}"><meta itemprop="channelId" content="{OTHER_CHANNEL}">')

    def test_latest_by_publication_not_feed_order(self):
        xml = make_feed(
            ("aaaaaaaaaaa", CHANNEL, "Old SWTOR video", "2026-12-25T10:00:00Z"),
            ("bbbbbbbbbbb", CHANNEL, "New Final Fantasy &amp; guide", "2026-12-26T10:00:00Z"),
            ("ccccccccccc", OTHER_CHANNEL, "Not our channel", "2026-12-27T10:00:00Z")
        )
        result = latest_video.latest_from_feed(xml, CHANNEL)
        self.assertEqual(result["videoId"], "bbbbbbbbbbb")
        self.assertEqual(result["title"], "New Final Fantasy & guide")

    def test_empty_wrong_or_invalid_feed(self):
        for xml in [make_feed(), make_feed(channel=OTHER_CHANNEL), make_feed(("bad", CHANNEL, "Bad", "2026-12-26T10:00:00Z"))]:
            with self.assertRaises(ValueError):
                latest_video.latest_from_feed(xml, CHANNEL)

    def test_playlist_selects_latest_member(self):
        playlist = "PLdjChOLreDxg"
        xml = make_feed(
            ("aaaaaaaaaaa", CHANNEL, "Earlier guide", "2026-12-25T10:00:00Z"),
            ("bbbbbbbbbbb", CHANNEL, "Latest guide", "2026-12-26T10:00:00Z")
        ).replace(f"<yt:channelId>{CHANNEL}</yt:channelId>".encode(),
                  f"<yt:playlistId>{playlist}</yt:playlistId>".encode(), 1)
        result = latest_video.latest_from_playlist(xml, playlist)
        self.assertEqual(result["videoId"], "bbbbbbbbbbb")
        self.assertEqual(result["playlistId"], playlist)
        with self.assertRaises(ValueError):
            latest_video.latest_from_playlist(xml, "PLanother")

    def test_playlist_canonical_id(self):
        playlist = "PLdjChOLreDxg"
        xml = make_feed(("aaaaaaaaaaa", CHANNEL, "Guide", "2026-12-25T10:00:00Z"))
        xml = xml.replace(f"<yt:channelId>{CHANNEL}</yt:channelId>".encode(),
                          f"<id>yt:playlist:{playlist}</id>".encode(), 1)
        self.assertEqual(latest_video.latest_from_playlist(xml, playlist)["playlistId"], playlist)


if __name__ == "__main__":
    unittest.main()
