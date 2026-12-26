"""Read Uncle Brick Gaming's public YouTube Atom feed and write a small JSON cache."""
from __future__ import annotations

import argparse
import json
import re
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, urlparse
from urllib.request import Request, urlopen

CHANNEL_HANDLE = "https://www.youtube.com/@unclebrick6169"
FEED_URL = "https://www.youtube.com/feeds/videos.xml?"
CHANNEL_QUERY = "channel_id="
PLAYLIST_QUERY = "playlist_id="
PLAYLIST_ID = re.compile(r"[A-Za-z0-9_-]+")
CHANNEL_ID = re.compile(r"UC[A-Za-z0-9_-]{22}")
VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}")
NS = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}
TIMEOUT_SECONDS = 30


def get_bytes(url: str) -> bytes:
    request = Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; UncleBrickGamingFeed/1.0)"})
    with urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        return response.read()


class ChannelMetadata(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.ids: set[str] = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "meta" and attrs.get("itemprop") == "channelId":
            self.add(attrs.get("content", ""))
        if tag == "link":
            parsed = urlparse(attrs.get("href", ""))
            if parsed.hostname not in {"youtube.com", "www.youtube.com"}:
                return
            if attrs.get("rel") == "canonical":
                self.add(parsed.path.removeprefix("/channel/").rstrip("/"))
            if attrs.get("rel") == "alternate" and parsed.path == "/feeds/videos.xml":
                for channel_id in parse_qs(parsed.query).get("channel_id", []):
                    self.add(channel_id)

    def add(self, value: str) -> None:
        if CHANNEL_ID.fullmatch(value):
            self.ids.add(value)


def resolve_channel_id(html: str) -> str:
    parser = ChannelMetadata()
    parser.feed(html)
    # YouTube also embeds the channel's own metadata in a JSON renderer.
    for match in re.finditer(r'"channelMetadataRenderer"\s*:\s*', html):
        try:
            metadata, _ = json.JSONDecoder().raw_decode(html[match.end():])
        except json.JSONDecodeError:
            continue
        if isinstance(metadata, dict):
            parser.add(str(metadata.get("externalId", "")))
    if len(parser.ids) != 1:
        raise ValueError("Could not uniquely resolve the YouTube channel ID. Set YOUTUBE_CHANNEL_ID in repository variables.")
    return parser.ids.pop()


def newest_entry(feed: ET.Element, *, channel_id: str = "", playlist_id: str = "") -> dict[str, str]:
    candidates = []
    for item in feed.findall("atom:entry", NS):
        video_id = item.findtext("yt:videoId", default="", namespaces=NS)
        owner = item.findtext("yt:channelId", default="", namespaces=NS)
        title = item.findtext("atom:title", default="", namespaces=NS).strip()
        published = item.findtext("atom:published", default="", namespaces=NS)
        if (channel_id and owner != channel_id) or not VIDEO_ID.fullmatch(video_id) or not title:
            continue
        try:
            timestamp = datetime.fromisoformat(published.replace("Z", "+00:00"))
        except ValueError:
            continue
        if timestamp.tzinfo is None:
            continue
        data = {
            "channelId": owner,
            "videoId": video_id,
            "title": title,
            "published": timestamp.astimezone(timezone.utc).isoformat(),
        }
        if playlist_id:
            data["playlistId"] = playlist_id
        candidates.append((timestamp, data))
    if not candidates:
        raise ValueError("No usable public uploads found in the feed.")
    return max(candidates, key=lambda entry: entry[0])[1]


def latest_from_feed(xml: bytes, expected_channel: str) -> dict[str, str]:
    feed = ET.fromstring(xml)
    if feed.findtext("yt:channelId", namespaces=NS) != expected_channel:
        raise ValueError("YouTube returned a feed for a different channel.")
    return newest_entry(feed, channel_id=expected_channel)


def latest_from_playlist(xml: bytes, expected_playlist: str) -> dict[str, str]:
    feed = ET.fromstring(xml)
    playlist = feed.findtext("yt:playlistId", namespaces=NS)
    canonical_id = feed.findtext("atom:id", namespaces=NS)
    if playlist != expected_playlist and canonical_id != "yt:playlist:" + expected_playlist:
        raise ValueError("YouTube returned a feed for a different playlist.")
    return newest_entry(feed, playlist_id=expected_playlist)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", required=True, type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--channel-id", default="")
    mode.add_argument("--playlist-id", default="")
    args = parser.parse_args()
    if args.playlist_id:
        playlist_id = args.playlist_id.strip()
        if not PLAYLIST_ID.fullmatch(playlist_id):
            raise ValueError("Invalid YouTube playlist ID.")
        result = latest_from_playlist(get_bytes(FEED_URL + PLAYLIST_QUERY + playlist_id), playlist_id)
    else:
        channel_id = args.channel_id.strip()
        if channel_id and not CHANNEL_ID.fullmatch(channel_id):
            raise ValueError("YOUTUBE_CHANNEL_ID is not a valid YouTube channel ID.")
        if not channel_id:
            channel_id = resolve_channel_id(get_bytes(CHANNEL_HANDLE).decode("utf-8", errors="replace"))
        result = latest_from_feed(get_bytes(FEED_URL + CHANNEL_QUERY + channel_id), channel_id)
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Latest upload: {result['videoId']} ({result['published']})")


if __name__ == "__main__":
    main()
