import os, re, json, tempfile
from typing import Optional
import yt_dlp
from app.core.config import settings


PLATFORM_MAP = {
    "youtube.com": "YouTube", "youtu.be": "YouTube",
    "twitter.com": "X/Twitter", "x.com": "X/Twitter",
    "bilibili.com": "Bilibili",
    "tiktok.com": "TikTok", "douyin.com": "Douyin",
    "instagram.com": "Instagram",
    "facebook.com": "Facebook",
    "twitch.tv": "Twitch",
    "vimeo.com": "Vimeo",
    "reddit.com": "Reddit",
    "soundcloud.com": "SoundCloud",
}


def detect_platform(url: str) -> str:
    for domain, name in PLATFORM_MAP.items():
        if domain in url:
            return name
    return "Unknown"


def _ydl_opts_base(quiet=True) -> dict:
    return {
        "quiet": quiet,
        "no_warnings": True,
        "noplaylist": True,
    }


def parse_video_info(url: str) -> dict:
    """Extract video metadata without downloading."""
    opts = {**_ydl_opts_base(), "skip_download": True}
    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=False)

    formats = []
    for f in info.get("formats", []):
        h = f.get("height") or 0
        ext = f.get("ext", "")
        vcodec = f.get("vcodec", "none")
        acodec = f.get("acodec", "none")
        if vcodec != "none" and h > 0:
            formats.append({
                "format_id": f["format_id"],
                "quality": f"{h}p",
                "height": h,
                "ext": ext,
                "filesize": f.get("filesize") or f.get("filesize_approx"),
                "is_free": h <= settings.MAX_FREE_QUALITY,
            })

    # deduplicate by height, keep best
    seen = {}
    for fmt in sorted(formats, key=lambda x: x["height"]):
        seen[fmt["height"]] = fmt
    unique_formats = sorted(seen.values(), key=lambda x: x["height"])

    # audio formats
    audio_formats = []
    for f in info.get("formats", []):
        if f.get("vcodec") == "none" and f.get("acodec") != "none":
            audio_formats.append({
                "format_id": f["format_id"],
                "ext": f.get("ext", ""),
                "abr": f.get("abr"),
                "is_free": True,
            })

    return {
        "title": info.get("title", ""),
        "description": (info.get("description") or "")[:300],
        "duration": info.get("duration"),
        "thumbnail": info.get("thumbnail"),
        "uploader": info.get("uploader"),
        "platform": detect_platform(url),
        "formats": unique_formats,
        "audio_formats": audio_formats[:3],
    }


def download_video(url: str, quality: int, output_dir: str) -> dict:
    """Download video at specified quality. Returns file info."""
    os.makedirs(output_dir, exist_ok=True)

    if quality <= settings.MAX_FREE_QUALITY:
        format_str = f"bestvideo[height<={quality}]+bestaudio/best[height<={quality}]"
    else:
        format_str = f"bestvideo[height<={quality}]+bestaudio/best[height<={quality}]"

    out_template = os.path.join(output_dir, "%(title).80s.%(ext)s")
    opts = {
        **_ydl_opts_base(quiet=False),
        "format": format_str,
        "outtmpl": out_template,
        "merge_output_format": "mp4",
        "postprocessors": [{"key": "FFmpegVideoConvertor", "preferedformat": "mp4"}],
    }

    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info)
        # normalize extension
        if not filename.endswith(".mp4"):
            filename = os.path.splitext(filename)[0] + ".mp4"

    size_mb = os.path.getsize(filename) / (1024 * 1024) if os.path.exists(filename) else 0
    return {
        "file_path": filename,
        "title": info.get("title", ""),
        "platform": detect_platform(url),
        "quality": f"{quality}p",
        "format": "mp4",
        "size_mb": round(size_mb, 2),
    }


def download_audio(url: str, output_dir: str) -> dict:
    """Download audio only (free tier)."""
    os.makedirs(output_dir, exist_ok=True)
    out_template = os.path.join(output_dir, "%(title).80s.%(ext)s")
    opts = {
        **_ydl_opts_base(quiet=False),
        "format": "bestaudio/best",
        "outtmpl": out_template,
        "postprocessors": [{
            "key": "FFmpegExtractAudio",
            "preferredcodec": "mp3",
            "preferredquality": "192",
        }],
    }

    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=True)
        filename = ydl.prepare_filename(info)
        mp3_path = os.path.splitext(filename)[0] + ".mp3"

    size_mb = os.path.getsize(mp3_path) / (1024 * 1024) if os.path.exists(mp3_path) else 0
    return {
        "file_path": mp3_path,
        "title": info.get("title", ""),
        "platform": detect_platform(url),
        "format": "mp3",
        "size_mb": round(size_mb, 2),
    }
