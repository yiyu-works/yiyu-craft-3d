#!/usr/bin/env python3
"""All-in-one self-hosted Build Orchestrator for yiyu-craft-3d.

Automatically starts an ephemeral HTTP server on 127.0.0.1:<free_port> serving `<project-dir>`,
runs QA + 3:4 posters + offline procedural BGM + 16:9 / 9:16 3D cinema videos + README GIF,
and cleanly shuts down the temporary server afterwards.

Usage:
  uv run --with playwright --with pillow --with numpy python3 scripts/studio_build.py \
    ./examples/yiyu-craft-island \
    --exports qa,posters,video16x9,video9x16,gif \
    --craft woodblock \
    --voiceover ./voiceover.wav
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import shutil
import socketserver
import subprocess
import sys
import threading
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def resolve_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    for c in (
        Path.home() / ".local" / "bin" / "ffmpeg",
        Path("/opt/homebrew/bin/ffmpeg"),
        Path("/usr/local/bin/ffmpeg"),
    ):
        if c.is_file():
            return str(c)
    raise RuntimeError("ffmpeg not found")


def main() -> None:
    ap = argparse.ArgumentParser(description="All-in-one auto-server 3D Craft Studio build orchestrator.")
    ap.add_argument("project_dir", type=Path, help="Project directory containing index.html")
    ap.add_argument("--exports", default="qa,posters,video16x9,video9x16,gif")
    ap.add_argument("--craft", default="", help="Craft override: cardstock|papercut|clay|woodblock")
    ap.add_argument("--theme", default="", help="Theme override")
    ap.add_argument("--duration", type=float, default=0.0, help="Override video duration in sec")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--voiceover", default="", help="Optional narration WAV/MP3 path")
    ap.add_argument("--bgm", default="", help="Optional BGM path (synthesizes offline BGM if omitted)")
    ap.add_argument("--out-prefix", default="studio", help="Filename prefix for exported videos/GIF")
    args = ap.parse_args()

    project_dir = args.project_dir.resolve()
    out_dir = project_dir / "outputs"
    out_dir.mkdir(parents=True, exist_ok=True)
    exports = {e.strip() for e in args.exports.split(",") if e.strip()}

    proj_meta = {}
    meta_path = project_dir / "project.json"
    if meta_path.is_file():
        proj_meta = json.loads(meta_path.read_text(encoding="utf-8"))

    craft = args.craft or proj_meta.get("craftStyle", "cardstock")
    theme = args.theme or proj_meta.get("defaultTheme", "yiyu-paper")
    duration = args.duration if args.duration > 0 else float(proj_meta.get("durationSec", 18.0))

    handler = functools.partial(QuietHandler, directory=str(project_dir))
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    base_url = f"http://127.0.0.1:{port}"
    print(f"Serving {project_dir} temporarily on {base_url}")

    results: dict = {"project": str(project_dir), "craft": craft, "theme": theme, "outputs": {}}
    py = sys.executable

    try:
        if "qa" in exports:
            qa_url = f"{base_url}/index.html?craft={craft}&theme={theme}"
            subprocess.run(
                [py, str(SCRIPTS_DIR / "qa_studio.py"), "--url", qa_url, "--out-dir", str(out_dir / "qa")],
                check=True,
            )
            results["outputs"]["qa"] = str(out_dir / "qa" / "qa-report.json")

        if "posters" in exports:
            shots_path = project_dir / "poster" / "shots.json"
            if shots_path.is_file():
                subprocess.run(
                    [
                        py,
                        str(SCRIPTS_DIR / "render_posters.py"),
                        "--stage-url",
                        f"{base_url}/poster/stage.html",
                        "--shots",
                        str(shots_path),
                        "--out-dir",
                        str(out_dir / "posters"),
                    ],
                    check=True,
                )
                results["outputs"]["posters"] = str(out_dir / "posters" / "_qa_grid.jpg")

        need_video = bool({"video16x9", "video9x16", "gif"} & exports)
        bgm_path = args.bgm
        if need_video and not bgm_path:
            synth_wav = out_dir / f"{args.out_prefix}-bgm.wav"
            subprocess.run(
                [py, str(SCRIPTS_DIR / "synth_bgm.py"), "--craft", craft, "--duration", str(duration + 1.0), "--out", str(synth_wav)],
                check=True,
            )
            bgm_path = str(synth_wav)

        cues_path = project_dir / "video" / "sfx_cues.json"
        cues_args = ["--sfx-cues", str(cues_path)] if cues_path.is_file() else []
        vo_args = ["--narration", str(Path(args.voiceover).resolve())] if args.voiceover else []

        mp4_16 = out_dir / f"{args.out_prefix}-16x9.mp4"
        if "video16x9" in exports or "gif" in exports:
            subprocess.run(
                [
                    py,
                    str(SCRIPTS_DIR / "render_video.py"),
                    "--stage-url",
                    f"{base_url}/video/stage-video.html?aspect=16:9&craft={craft}&theme={theme}",
                    "--aspect",
                    "16:9",
                    "--duration",
                    str(duration),
                    "--fps",
                    str(args.fps),
                    "--bgm",
                    bgm_path,
                    "--bgm-start",
                    "0.0",
                    *cues_args,
                    *vo_args,
                    "--out-prefix",
                    str(out_dir / f"{args.out_prefix}-16x9"),
                ],
                check=True,
            )
            results["outputs"]["video16x9"] = str(mp4_16)

        if "video9x16" in exports:
            subprocess.run(
                [
                    py,
                    str(SCRIPTS_DIR / "render_video.py"),
                    "--stage-url",
                    f"{base_url}/video/stage-video.html?aspect=9:16&craft={craft}&theme={theme}",
                    "--aspect",
                    "9:16",
                    "--duration",
                    str(duration),
                    "--fps",
                    str(args.fps),
                    "--bgm",
                    bgm_path,
                    "--bgm-start",
                    "0.0",
                    *cues_args,
                    *vo_args,
                    "--out-prefix",
                    str(out_dir / f"{args.out_prefix}-9x16"),
                ],
                check=True,
            )
            results["outputs"]["video9x16"] = str(out_dir / f"{args.out_prefix}-9x16.mp4")

        if "gif" in exports and mp4_16.is_file():
            ffmpeg = resolve_ffmpeg()
            out_gif = out_dir / f"{args.out_prefix}-preview.gif"
            clip_dur = min(10.0, duration)
            subprocess.run(
                [
                    ffmpeg,
                    "-y",
                    "-v",
                    "error",
                    "-t",
                    str(clip_dur),
                    "-i",
                    str(mp4_16),
                    "-vf",
                    "fps=12,scale=640:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=96[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3",
                    str(out_gif),
                ],
                check=True,
            )
            results["outputs"]["gif"] = str(out_gif)
    finally:
        httpd.shutdown()
        httpd.server_close()

    print(json.dumps(results, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
