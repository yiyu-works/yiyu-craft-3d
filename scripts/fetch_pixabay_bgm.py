"""Download royalty-free Pixabay Music MP3 candidates, analyze energy arcs,
and optionally generate side-by-side 10s sample MP4 previews for user selection.

Usage:
  # 1. Download curated serene Chinese presets (or upbeat / fairytale)
  uv run --with playwright --with numpy python fetch_pixabay_bgm.py \
      --preset chinese-serene --out-dir ./promo/music

  # 2. Download explicit Pixabay Music page URLs
  uv run --with playwright --with numpy python fetch_pixabay_bgm.py \
      --urls "https://pixabay.com/music/china-moonlit-blossoms-traditional-chinese-style-music-348548/" \
             "https://pixabay.com/music/china-chinese-traditional-tune-12312/" \
      --out-dir ./promo/music

  # 3. Also auto-mix candidate previews onto a rendered SFX-only 10s sample video
  uv run --with playwright --with numpy python fetch_pixabay_bgm.py \
      --preset chinese-serene --out-dir ./promo/music \
      --preview-video ./outputs/sample-10s-sfx-only.mp4 \
      --preview-sfx ./promo/_audio/sfx_only_10s.wav \
      --preview-out-dir ./outputs
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright

# Verified Pixabay Content License tracks (no Content ID Registered at time of curation)
PRESETS: dict[str, list[dict[str, str]]] = {
    "chinese-serene": [
        {
            "slug": "moonlit-blossoms-348548",
            "title": "Moonlit Blossoms（清雅古筝竹笛·书香雅韵）",
            "mood": "安静雅致、温柔有流动感，最贴东方书卷绘本",
            "url": "https://pixabay.com/music/china-moonlit-blossoms-traditional-chinese-style-music-348548/",
        },
        {
            "slug": "chinese-flute-guzheng-618302",
            "title": "Chinese Bamboo Flute & Guzheng（竹笛古筝空灵慢板）",
            "mood": "清幽留白、水墨禅意",
            "url": "https://pixabay.com/music/china-chinese-bamboo-flute-amp-guzheng-relaxing-zen-music-618302/",
        },
        {
            "slug": "chinese-zen-487436",
            "title": "Chinese Zen（古风禅韵静谧版）",
            "mood": "柔和沉静、舒缓娓娓道来",
            "url": "https://pixabay.com/music/world-chinese-zen-487436/",
        },
    ],
    "chinese-lively": [
        {
            "slug": "chinese-traditional-tune-12312",
            "title": "Chinese Traditional Tune（轻快古筝竹笛喜庆风）",
            "mood": "轻快活泼、古筝竹笛配喜庆小打击乐",
            "url": "https://pixabay.com/music/china-chinese-traditional-tune-12312/",
        },
        {
            "slug": "winding-day-170110",
            "title": "Winding Day（古风宫廷舞乐强律动）",
            "mood": "明快舞乐节奏感强，适合快切转场",
            "url": "https://pixabay.com/music/upbeat-winding-day-ancient-music-chinese-court-dance-background-music-170110/",
        },
        {
            "slug": "chinese-summer-waves-117889",
            "title": "Chinese Summer Waves（二胡竹笛欢快民乐）",
            "mood": "明朗欢快、二胡与竹笛交织",
            "url": "https://pixabay.com/music/folk-trygve-larsen-chinese-summer-waves-chinese-style-music-117889/",
        },
    ],
    "chinese-mix": [
        {
            "slug": "moonlit-blossoms-348548",
            "title": "Moonlit Blossoms（安静雅致·古筝竹笛书香风）",
            "mood": "清雅温润、书卷画卷感（默认推荐）",
            "url": "https://pixabay.com/music/china-moonlit-blossoms-traditional-chinese-style-music-348548/",
        },
        {
            "slug": "chinese-traditional-tune-12312",
            "title": "Chinese Traditional Tune（轻快灵动·民俗故事风）",
            "mood": "俏皮轻快、适合闹市与活泼剧情",
            "url": "https://pixabay.com/music/china-chinese-traditional-tune-12312/",
        },
        {
            "slug": "chinese-zen-487436",
            "title": "Chinese Zen（极简静谧·水墨留白风）",
            "mood": "空灵舒缓、偏冥想与绘本晚安氛围",
            "url": "https://pixabay.com/music/world-chinese-zen-487436/",
        },
    ],
}


def slug_from_url(url: str) -> str:
    m = re.search(r"/([^/]+?)/?$", url.strip())
    raw = m.group(1) if m else "pixabay-track"
    return re.sub(r"[^a-zA-Z0-9_-]+", "-", raw).strip("-")[:64]


def analyze_mp3(mp3: Path, preview_dur: float = 10.0) -> dict:
    info = json.loads(
        subprocess.check_output(
            [
                "ffprobe", "-v", "error",
                "-show_entries", "format=duration,bit_rate",
                "-show_entries", "stream=sample_rate,channels",
                "-of", "json", str(mp3),
            ]
        )
    )
    dur = float(info["format"]["duration"])
    sr = int(info["streams"][0]["sample_rate"])
    br = int(info["format"].get("bit_rate", 0)) // 1000

    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", str(mp3), "-ac", "1", "-ar", "4000", "-f", "f32le", "-"]
    )
    sig = np.frombuffer(raw, dtype=np.float32)
    win = int(4000 * preview_dur)
    best_s, best_e = min(12, max(0, int(dur - preview_dur - 1))), -1.0
    max_s = min(int(dur - preview_dur - 2), 60)
    for s in range(min(10, max(0, max_s)), max(1, max_s)):
        seg = sig[s * 4000 : s * 4000 + win]
        if len(seg) < win:
            break
        e = float(np.sqrt(np.mean(seg * seg)))
        if e > best_e:
            best_e, best_s = e, s

    # Coarse 1-second RMS profile for first 60s (helps align 38s film acts to melodic bloom!)
    profile = [
        round(float(np.sqrt(np.mean(sig[i * 4000 : (i + 1) * 4000] ** 2))), 3)
        for i in range(0, min(60, len(sig) // 4000))
    ]
    return {
        "duration_sec": round(dur, 2),
        "sample_rate": sr,
        "bitrate_kbps": br,
        "recommended_preview_start_sec": best_s,
        "rms_profile_first_60s": profile,
    }


def download_tracks(items: list[dict[str, str]], out_dir: Path) -> list[dict]:
    out_dir.mkdir(parents=True, exist_ok=True)
    results: list[dict] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome",
            headless=True,
            args=["--disable-blink-features=AutomationControlled"],
        )
        ctx = browser.new_context(
            user_agent=(
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
            )
        )
        page = ctx.new_page()

        for item in items:
            slug = item["slug"]
            url = item["url"]
            dst = out_dir / f"{slug}.mp3"

            if dst.exists() and dst.stat().st_size > 100_000:
                print(f"[CACHED] {slug} -> {dst}")
                meta = analyze_mp3(dst)
                results.append({**item, "file": str(dst), "content_id_warning": False, **meta})
                continue

            audio_urls: list[str] = []

            def on_resp(r):
                if ".mp3" in r.url and "cdn.pixabay.com" in r.url:
                    audio_urls.append(r.url)

            page.on("response", on_resp)
            page.goto(url, wait_until="domcontentloaded", timeout=30000)
            page.wait_for_timeout(2000)

            page_text = page.inner_text("body")
            has_cid = "Content ID Registered" in page_text

            try:
                play_btn = page.locator("button[aria-label*='Play' i], button[class*='play' i]").first
                if play_btn.count() > 0:
                    play_btn.click()
                    page.wait_for_timeout(2200)
            except Exception:
                pass

            if not audio_urls:
                html = page.content()
                audio_urls = re.findall(r'https://cdn\.pixabay\.com/audio/[^"\'\\<>]+\.mp3', html)

            page.remove_listener("response", on_resp)

            if not audio_urls:
                print(f"[MISS] Could not extract MP3 stream for {url}")
                continue

            resp = ctx.request.get(audio_urls[0])
            if not resp.ok:
                print(f"[FAIL] HTTP {resp.status} downloading {audio_urls[0]}")
                continue

            dst.write_bytes(resp.body())
            meta = analyze_mp3(dst)
            print(
                f"[SAVED] {slug} ({dst.stat().st_size // 1024} KB, {meta['duration_sec']}s, "
                f"{meta['bitrate_kbps']}kbps, CID={has_cid}) -> best 10s @ {meta['recommended_preview_start_sec']}s"
            )
            results.append(
                {
                    **item,
                    "file": str(dst),
                    "stream_url": audio_urls[0],
                    "content_id_warning": has_cid,
                    **meta,
                }
            )
        browser.close()

    catalog = out_dir / "music_catalog.json"
    catalog.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Wrote music catalog: {catalog}")
    return results


def mix_previews(
    records: list[dict],
    video_path: Path,
    sfx_wav: Path | None,
    preview_out_dir: Path,
    duration: float = 10.0,
    sfx_vol: float = 0.58,
) -> None:
    preview_out_dir.mkdir(parents=True, exist_ok=True)
    for idx, rec in enumerate(records, 1):
        mp3 = Path(rec["file"])
        start = rec["recommended_preview_start_sec"]
        dst = preview_out_dir / f"sample-{int(duration)}s-opt{idx}-{rec['slug']}.mp4"
        if sfx_wav and sfx_wav.exists():
            fc = (
                f"[1:a]atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS,"
                f"afade=t=in:st=0:d=0.6,afade=t=out:st={duration - 1.1}:d=1.1,"
                f"loudnorm=I=-16:TP=-2:LRA=8[bgm];"
                f"[2:a]volume={sfx_vol}[sfx];"
                f"[bgm][sfx]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,"
                f"alimiter=limit=0.95[aout]"
            )
            cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(video_path), "-i", str(mp3), "-i", str(sfx_wav),
                "-filter_complex", fc,
                "-map", "0:v:0", "-map", "[aout]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-shortest", "-movflags", "+faststart", str(dst),
            ]
        else:
            fc = (
                f"[1:a]atrim=start={start}:duration={duration},asetpts=PTS-STARTPTS,"
                f"afade=t=in:st=0:d=0.6,afade=t=out:st={duration - 1.1}:d=1.1,"
                f"loudnorm=I=-16:TP=-2:LRA=8[aout]"
            )
            cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-i", str(video_path), "-i", str(mp3),
                "-filter_complex", fc,
                "-map", "0:v:0", "-map", "[aout]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-shortest", "-movflags", "+faststart", str(dst),
            ]
        subprocess.run(cmd, check=True)
        print(f"  [PREVIEW {idx}] {dst}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Fetch Pixabay Music candidates & generate audio previews.")
    ap.add_argument("--preset", choices=list(PRESETS.keys()), help="Curated royalty-free Pixabay preset pack")
    ap.add_argument("--urls", nargs="+", help="Explicit Pixabay Music track page URLs")
    ap.add_argument("--out-dir", required=True, help="Output directory for downloaded MP3s & catalog")
    ap.add_argument("--preview-video", help="Optional SFX-only sample MP4 to mux preview variants")
    ap.add_argument("--preview-sfx", help="Optional standalone SFX WAV to mix under BGM")
    ap.add_argument("--preview-out-dir", help="Directory for preview comparison MP4s")
    ap.add_argument("--preview-duration", type=float, default=10.0)
    ap.add_argument("--sfx-volume", type=float, default=0.58)
    args = ap.parse_args()

    items: list[dict[str, str]] = []
    if args.preset:
        items.extend(PRESETS[args.preset])
    if args.urls:
        for u in args.urls:
            items.append({"slug": slug_from_url(u), "title": slug_from_url(u), "mood": "custom", "url": u})
    if not items:
        raise SystemExit("Provide --preset or --urls.")

    records = download_tracks(items, Path(args.out_dir))
    if args.preview_video and records:
        out_p = Path(args.preview_out_dir) if args.preview_out_dir else Path(args.preview_video).parent
        mix_previews(
            records,
            Path(args.preview_video),
            Path(args.preview_sfx) if args.preview_sfx else None,
            out_p,
            duration=args.preview_duration,
            sfx_vol=args.sfx_volume,
        )


if __name__ == "__main__":
    main()
