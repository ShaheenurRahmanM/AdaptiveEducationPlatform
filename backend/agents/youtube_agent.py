"""
YouTube Agent: Fetches relevant video links for course content.
Strategy:
  1. If YOUTUBE_API_KEY is set → use YouTube Data v3 API for real video metadata
  2. Otherwise → construct curated YouTube search URLs that work in browser
"""
import os
import json
import httpx
from urllib.parse import quote_plus
from typing import List, Dict, Optional
from dotenv import load_dotenv

load_dotenv()

YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY", "").strip()
YOUTUBE_SEARCH_API = "https://www.googleapis.com/youtube/v3/search"


def _search_url(query: str) -> str:
    """Construct a YouTube search URL for the given query."""
    return f"https://www.youtube.com/results?search_query={quote_plus(query)}"


def _make_search_queries(topic: str, day_title: str, day_number: int, skill_level: str) -> List[str]:
    """Generate diverse, high-quality search queries for the day's content."""
    queries = [
        f"{topic} {day_title} tutorial",
        f"{topic} for {skill_level.lower()}s complete guide",
        f"{day_title} explained {topic}",
        f"learn {topic} {day_title} crash course",
    ]
    return queries


async def get_youtube_video_links(
    topic: str,
    day_title: str,
    day_number: int,
    skill_level: str = "Intermediate"
) -> List[Dict[str, str]]:
    """
    Fetch YouTube video links for a day's content.
    Returns a list of {label, url, thumbnail, channel, duration} dicts.
    """
    queries = _make_search_queries(topic, day_title, day_number, skill_level)

    if YOUTUBE_API_KEY:
        try:
            return await _fetch_from_youtube_api(queries[:2], topic, day_title)
        except Exception as e:
            print(f"[YouTubeAgent] API error: {e}. Falling back to search URLs.")

    # Fallback: return curated YouTube search URLs
    return _build_search_links(topic, day_title, day_number, skill_level)


async def _fetch_from_youtube_api(
    queries: List[str],
    topic: str,
    day_title: str
) -> List[Dict[str, str]]:
    """Use YouTube Data v3 API to fetch actual video results."""
    videos = []
    seen_ids = set()

    async with httpx.AsyncClient(timeout=10.0) as client:
        for query in queries:
            try:
                resp = await client.get(YOUTUBE_SEARCH_API, params={
                    "key": YOUTUBE_API_KEY,
                    "q": query,
                    "part": "snippet",
                    "type": "video",
                    "maxResults": 3,
                    "relevanceLanguage": "en",
                    "videoDuration": "medium",  # 4-20 minutes
                    "videoDefinition": "high",
                })
                if not resp.is_success:
                    continue

                data = resp.json()
                for item in data.get("items", []):
                    vid_id = item.get("id", {}).get("videoId")
                    if not vid_id or vid_id in seen_ids:
                        continue
                    seen_ids.add(vid_id)
                    snippet = item.get("snippet", {})
                    videos.append({
                        "label": snippet.get("title", f"{topic} Tutorial"),
                        "url": f"https://www.youtube.com/watch?v={vid_id}",
                        "thumbnail": snippet.get("thumbnails", {}).get("medium", {}).get("url", ""),
                        "channel": snippet.get("channelTitle", ""),
                        "type": "youtube",
                        "embed": f"https://www.youtube.com/embed/{vid_id}"
                    })
                    if len(videos) >= 4:
                        break

            except Exception as e:
                print(f"[YouTubeAgent] Query '{query}' failed: {e}")
                continue

            if len(videos) >= 4:
                break

    return videos


def _build_search_links(
    topic: str,
    day_title: str,
    day_number: int,
    skill_level: str
) -> List[Dict[str, str]]:
    """Build curated YouTube search URL cards (no API key needed)."""
    queries_and_labels = [
        (f"{topic} {day_title} tutorial beginner to advanced", f"📺 {day_title} – Full Tutorial"),
        (f"{topic} {skill_level.lower()} crash course", f"🚀 {topic} Crash Course ({skill_level})"),
        (f"{day_title} explained in 10 minutes", f"⚡ Quick Explainer: {day_title}"),
        (f"{topic} project tutorial step by step", f"🛠️ {topic} Project Tutorial"),
    ]

    videos = []
    for query, label in queries_and_labels:
        videos.append({
            "label": label,
            "url": _search_url(query),
            "thumbnail": "",
            "channel": "YouTube Search",
            "type": "youtube_search",
            "embed": None
        })

    return videos
