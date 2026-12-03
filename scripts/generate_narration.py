#!/usr/bin/env python3
"""Universal dual-engine storybook narration synthesizer (edge-tts & Fish Audio).

Features:
  - Supports `--engine edge-tts` (zero-config, free, ready to use) and `--engine fish` (requires FISH_API_KEY).
  - Synthesizes each spoken title & paragraph individually with content-hash caching.
  - Trims leading/trailing silence, joins segments with natural storybook pauses,
    applies ffmpeg loudnorm, and measures exact `paraStartsSec` timestamps via ffprobe.
  - Writes `page01.mp3 ... pageNN.mp3` + `manifest.json` for 100% synced paragraph highlighting.
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import shutil
import ssl
import subprocess
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RECOMMENDED_VOICES = {
    "edge-tts": [
        ("zh-CN-YunjianNeural", "温暖稳重故事叔叔（默认推荐，历史成语/传统故事）", "-4%"),
        ("zh-CN-XiaoxiaoNeural", "亲切温柔绘本姐姐（亲子共读/睡前童话）", "-5%"),
        ("zh-CN-XiaoyiNeural", "轻快活泼童趣女声（低幼动物/趣味科普）", "-2%"),
        ("zh-CN-YunxiNeural", "清朗阳光叙事男声（少年成长/冒险故事）", "-3%"),
    ],
    "fish": [
        ("974cff79957e4b96b13256d90df4ff11", "温暖柔和绘本旁白（s2.1-pro, speed=0.96，默认推荐）", "0.96"),
    ],
}

EDGE_AUDITION_FILENAMES = {
    "zh-CN-YunjianNeural": "edge-yunjian-uncle.mp3",
    "zh-CN-XiaoxiaoNeural": "edge-xiaoxiao-sister.mp3",
    "zh-CN-XiaoyiNeural": "edge-xiaoyi-lively.mp3",
    "zh-CN-YunxiNeural": "edge-yunxi-youth.mp3",
}

DEFAULT_AUDITION_TEXT = "翻开这本立体微缩画卷，光影缓缓亮起，让我们一起走进纸雕与手艺的世界吧。"

LEAD_SEC = 0.22
TITLE_GAP_SEC = 0.65
PARA_GAP_SEC = 0.45


def load_fish_api_key(cli_key: str | None) -> str | None:
    if cli_key:
        return cli_key.strip()
    if os.environ.get("FISH_API_KEY"):
        return os.environ["FISH_API_KEY"].strip()
    candidates = [
        Path.cwd() / ".env",
        Path.home() / ".env",
        Path.home() / ".codex" / "skills" / "video-use" / ".env",
    ]
    for env_path in candidates:
        if not env_path.is_file():
            continue
        for line in env_path.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = line.strip()
            if line.startswith("FISH_API_KEY="):
                val = line.split("=", 1)[1].strip().strip('"').strip("'")
                if val:
                    return val
    return None


def make_ssl_context() -> ssl.SSLContext:
    try:
        import certifi  # type: ignore

        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def trim_silence(src: Path, dst: Path) -> float:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(src),
            "-af",
            "silenceremove=start_periods=1:start_duration=0.05:start_threshold=-45dB,"
            "areverse,silenceremove=start_periods=1:start_duration=0.05:start_threshold=-45dB,areverse",
            "-ar",
            "44100",
            "-ac",
            "1",
            str(dst),
        ],
        check=True,
    )
    dur = ffprobe_duration(dst)
    if dur < 0.25:
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(src), "-ar", "44100", "-ac", "1", str(dst)],
            check=True,
        )
        dur = ffprobe_duration(dst)
    return dur


def make_silence_wav(duration: float, dst: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            "anullsrc=r=44100:cl=mono",
            "-t",
            f"{duration:.4f}",
            str(dst),
        ],
        check=True,
    )


def synth_edge_tts(text: str, out_mp3: Path, voice: str, rate: str) -> None:
    try:
        import edge_tts  # type: ignore
    except ImportError as exc:
        raise RuntimeError(
            "Missing package 'edge-tts'. Run with: uv run --with edge-tts python generate_narration.py ..."
        ) from exc

    async def _run() -> None:
        comm = edge_tts.Communicate(text=text, voice=voice, rate=rate)
        await comm.save(str(out_mp3))

    for attempt in range(4):
        try:
            asyncio.run(_run())
            if out_mp3.exists() and out_mp3.stat().st_size > 200:
                return
        except Exception:
            if attempt == 3:
                raise
            time.sleep(1.5 * (attempt + 1))


def synth_fish_audio(
    text: str, out_mp3: Path, api_key: str, voice: str, model: str, speed: float, ssl_ctx: ssl.SSLContext
) -> None:
    payload = json.dumps(
        {
            "text": text,
            "reference_id": voice,
            "format": "mp3",
            "mp3_bitrate": 192,
            "prosody": {"speed": speed, "volume": 0},
        }
    ).encode("utf-8")

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "model": model,
    }

    for attempt in range(4):
        req = urllib.request.Request("https://api.fish.audio/v1/tts", data=payload, headers=headers, method="POST")
        try:
            with urllib.request.urlopen(req, context=ssl_ctx, timeout=90) as resp:
                data = resp.read()
            if len(data) < 400:
                raise RuntimeError(f"Fish Audio returned unexpectedly small payload ({len(data)} bytes)")
            out_mp3.write_bytes(data)
            return
        except urllib.error.HTTPError as err:
            body = err.read().decode("utf-8", errors="ignore")
            if err.code in (401, 403):
                raise RuntimeError(f"Fish Audio authentication failed (HTTP {err.code}): {body}") from err
            if attempt == 3:
                raise RuntimeError(f"Fish Audio HTTP {err.code}: {body}") from err
            time.sleep(2.0 * (attempt + 1))
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2.0 * (attempt + 1))


def synthesize_segment(
    text: str,
    cache_dir: Path,
    engine: str,
    voice: str,
    rate: str,
    model: str,
    speed: float,
    api_key: str | None,
    ssl_ctx: ssl.SSLContext,
) -> Path:
    sig = f"{engine}|{voice}|{rate}|{model}|{speed}|{text}"
    h = hashlib.sha256(sig.encode("utf-8")).hexdigest()[:16]
    cached = cache_dir / f"{h}.mp3"
    if cached.exists() and cached.stat().st_size > 200:
        return cached
    tmp = cache_dir / f".tmp_{h}.mp3"
    if engine == "edge-tts":
        synth_edge_tts(text, tmp, voice, rate)
    else:
        assert api_key is not None
        synth_fish_audio(text, tmp, api_key, voice, model, speed, ssl_ctx)
    tmp.replace(cached)
    return cached


def print_voices() -> None:
    print("Recommended voices for 3D Pop-Up Storybooks:\n")
    print("[edge-tts] (Free, zero-config, no API key needed)")
    for vid, desc, rate in RECOMMENDED_VOICES["edge-tts"]:
        print(f"  - {vid:<24} {desc} (rate: {rate})")
    print("\n[fish] (Expressive human-like narration, requires FISH_API_KEY)")
    for vid, desc, spd in RECOMMENDED_VOICES["fish"]:
        print(f"  - {vid}  {desc} (speed: {spd})")


def generate_edge_auditions(audition_dir: Path, text: str, workers: int = 4) -> list[dict]:
    """Synthesize audition MP3s for all 4 recommended edge-tts Chinese voices in parallel."""
    audition_dir.mkdir(parents=True, exist_ok=True)
    jobs = RECOMMENDED_VOICES["edge-tts"]
    print(f"[edge-tts audition] Generating {len(jobs)} voice samples -> {audition_dir}")

    def _run_one(item: tuple[str, str, str]) -> dict:
        vid, desc, rate = item
        fname = EDGE_AUDITION_FILENAMES.get(vid, f"{vid}.mp3")
        raw_mp3 = audition_dir / f".raw_{fname}"
        out_mp3 = audition_dir / fname
        synth_edge_tts(text, raw_mp3, vid, rate)
        if shutil.which("ffmpeg"):
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error",
                    "-i", str(raw_mp3),
                    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                    "-c:a", "libmp3lame", "-b:a", "192k",
                    str(out_mp3),
                ],
                check=True,
            )
            raw_mp3.unlink(missing_ok=True)
        else:
            raw_mp3.replace(out_mp3)
        dur = round(ffprobe_duration(out_mp3), 2) if shutil.which("ffprobe") else 0.0
        return {"voice": vid, "desc": desc, "rate": rate, "file": str(out_mp3.resolve()), "durationSec": dur}

    results: list[dict] = []
    with ThreadPoolExecutor(max_workers=max(1, workers)) as pool:
        futs = [pool.submit(_run_one, item) for item in jobs]
        for fut in futs:
            rec = fut.result()
            results.append(rec)
            print(f"  - {rec['voice']:<22} ({rec['durationSec']:.2f}s) -> {rec['file']}")

    manifest_path = audition_dir / "audition_manifest.json"
    manifest_path.write_text(
        json.dumps({"text": text, "samples": results}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate paragraph-synced narration MP3s for a 3D Pop-Up Storybook.")
    parser.add_argument("--list-voices", action="store_true", help="Print recommended voices and exit.")
    parser.add_argument(
        "--audition-dir",
        type=Path,
        default=None,
        help="Generate 4 recommended edge-tts voice audition MP3s into this directory and exit.",
    )
    parser.add_argument(
        "--audition-text",
        type=str,
        default=DEFAULT_AUDITION_TEXT,
        help="Custom Chinese sample text used with --audition-dir.",
    )
    parser.add_argument("--engine", choices=["edge-tts", "fish"], default="edge-tts", help="TTS backend engine.")
    parser.add_argument("--script", type=Path, help="Path to narration_script.json.")
    parser.add_argument("--out-dir", type=Path, help="Output directory for pageXX.mp3 and manifest.json.")
    parser.add_argument("--voice", type=str, default=None, help="Voice name (edge-tts) or reference_id (fish).")
    parser.add_argument("--rate", type=str, default="-4%", help="edge-tts speaking rate (e.g. -4%%, +0%%).")
    parser.add_argument("--model", type=str, default="s2.1-pro", help="Fish Audio model header.")
    parser.add_argument("--speed", type=float, default=0.96, help="Fish Audio prosody speed.")
    parser.add_argument("--api-key", type=str, default=None, help="Fish Audio API key (optional if FISH_API_KEY is set).")
    parser.add_argument("--workers", type=int, default=4, help="Parallel synthesis workers.")
    args = parser.parse_args()

    if args.list_voices:
        print_voices()
        return 0

    if args.audition_dir is not None:
        generate_edge_auditions(args.audition_dir, args.audition_text, workers=args.workers)
        return 0

    if not args.script or not args.out_dir:
        parser.error("--script and --out-dir are required (or pass --list-voices / --audition-dir).")

    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        print("Error: ffmpeg and ffprobe must be installed and available in PATH.", file=sys.stderr)
        return 2

    voice = args.voice or (
        "zh-CN-YunjianNeural" if args.engine == "edge-tts" else "974cff79957e4b96b13256d90df4ff11"
    )

    api_key = None
    if args.engine == "fish":
        api_key = load_fish_api_key(args.api_key)
        if not api_key:
            print(
                "Error: Fish Audio requires FISH_API_KEY.\n"
                "Please set `export FISH_API_KEY=...` (or put it in `.env`), or switch to `--engine edge-tts` "
                "which works immediately without an API key.",
                file=sys.stderr,
            )
            return 2

    pages = json.loads(args.script.read_text(encoding="utf-8"))
    out_dir: Path = args.out_dir
    cache_dir = out_dir / "_cache"
    tmp_dir = out_dir / "_tmp"
    out_dir.mkdir(parents=True, exist_ok=True)
    cache_dir.mkdir(parents=True, exist_ok=True)
    tmp_dir.mkdir(parents=True, exist_ok=True)

    ssl_ctx = make_ssl_context()

    # Collect all unique texts to synthesize in parallel
    all_texts: list[str] = []
    for p in pages:
        if p.get("spoken_title"):
            all_texts.append(p["spoken_title"])
        all_texts.extend(p["paragraphs"])

    unique_texts = list(dict.fromkeys(all_texts))
    print(f"[{args.engine}] Voice={voice} | Synthesizing {len(unique_texts)} unique segments ({len(pages)} pages)...")

    seg_map: dict[str, Path] = {}
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futs = {
            t: pool.submit(
                synthesize_segment, t, cache_dir, args.engine, voice, args.rate, args.model, args.speed, api_key, ssl_ctx
            )
            for t in unique_texts
        }
        for t, fut in futs.items():
            seg_map[t] = fut.result()

    # Pre-generate standard silence clips
    sil_lead = tmp_dir / "sil_lead.wav"
    sil_title = tmp_dir / "sil_title.wav"
    sil_para = tmp_dir / "sil_para.wav"
    make_silence_wav(LEAD_SEC, sil_lead)
    make_silence_wav(TITLE_GAP_SEC, sil_title)
    make_silence_wav(PARA_GAP_SEC, sil_para)

    manifest_pages = []
    total_sec = 0.0

    for idx, p in enumerate(pages):
        pnum = int(p.get("page", idx + 1))
        parts: list[Path] = [sil_lead]
        cursor = LEAD_SEC

        spoken_title = p.get("spoken_title")
        if spoken_title:
            tw = tmp_dir / f"p{pnum:02d}_title.wav"
            tdur = trim_silence(seg_map[spoken_title], tw)
            parts.extend([tw, sil_title])
            cursor += tdur + TITLE_GAP_SEC

        para_starts: list[float] = []
        for pi, ptext in enumerate(p["paragraphs"]):
            para_starts.append(round(cursor, 3))
            pw = tmp_dir / f"p{pnum:02d}_para{pi}.wav"
            pdur = trim_silence(seg_map[ptext], pw)
            parts.append(pw)
            cursor += pdur
            if pi < len(p["paragraphs"]) - 1:
                parts.append(sil_para)
                cursor += PARA_GAP_SEC

        concat_list = tmp_dir / f"p{pnum:02d}_list.txt"
        concat_list.write_text("\n".join(f"file '{pt.resolve()}'" for pt in parts) + "\n", encoding="utf-8")

        out_mp3 = out_dir / f"page{pnum:02d}.mp3"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(concat_list),
                "-af",
                "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-c:a",
                "libmp3lame",
                "-b:a",
                "192k",
                str(out_mp3),
            ],
            check=True,
        )
        final_dur = round(ffprobe_duration(out_mp3), 3)
        total_sec += final_dur
        print(f"  page{pnum:02d}.mp3 ({final_dur:.2f}s) paraStartsSec={para_starts}")
        manifest_pages.append(
            {
                "page": pnum,
                "file": f"./assets/audio/page{pnum:02d}.mp3",
                "durationSec": final_dur,
                "paraStartsSec": para_starts,
            }
        )

    manifest = {
        "engine": args.engine,
        "voice": voice,
        "totalDurationSec": round(total_sec, 2),
        "pages": manifest_pages,
    }
    manifest_path = out_dir / "manifest.json"
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    shutil.rmtree(tmp_dir, ignore_errors=True)
    print(f"Done! Total narration: {total_sec:.1f}s -> {manifest_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
