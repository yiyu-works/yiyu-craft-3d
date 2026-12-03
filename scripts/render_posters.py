"""Batch HD Poster & Xiaohongshu 3:4 (1242x1656) Carousel Renderer for Handcraft 3D Studio.

Renders crisp WebGL key visuals & editorial cards straight from any project's 3D stage
(Mode A stage-scene.js OR Mode B popup-book.js) via templates/poster/stage-poster.example.html.

Expects the poster stage HTML to expose:
  window.__POSTER__ = { applyShot(shotCfg) }

Example shots.json:
[
  {
    "name": "01-cover",
    "aspect": "3:4",
    "page": 0,
    "time": 2.4,
    "camera": [0, 15.8, 26.5],
    "target": [0, 1.2, 0.2],
    "theme": "xuan-classic",
    "kickerSeal": "3D 立体纸艺",
    "kickerText": "可交互微缩世界",
    "sealChar": "迁",
    "title": "孟母三迁",
    "subtitle": "把古画做成了能翻页的 3D 立体书",
    "pageBadge": "01 / 04"
  }
]

Usage:
  uv run --with playwright --with pillow python render_posters.py \
    --stage-url http://127.0.0.1:8765/my-project/poster/stage.html \
    --shots ./poster/shots.json \
    --out-dir ./outputs/posters
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ASPECT_PRESETS: dict[str, tuple[int, int]] = {
    "3:4":  (1242, 1656),  # Xiaohongshu crisp 3:4
    "16:9": (1920, 1080),  # Landscape poster / Bilibili cover
    "9:16": (1080, 1920),  # Vertical poster / Douyin & Video Channel cover
    "1:1":  (1440, 1440),  # Square card
}


def build_contact_sheet(images: list[Path], out_path: Path, thumb_w: int = 460) -> None:
    if not images:
        return
    opened = [Image.open(p).convert("RGB") for p in images]
    cols = min(4, max(1, len(opened)))
    rows = math.ceil(len(opened) / cols)
    resized = []
    for im in opened:
        h = max(1, int(round(im.height * (thumb_w / im.width))))
        resized.append(im.resize((thumb_w, h), Image.Resampling.LANCZOS))
    cell_h = max(im.height for im in resized)
    pad = 16
    sheet = Image.new("RGB", (cols * (thumb_w + pad) + pad, rows * (cell_h + pad) + pad), (28, 24, 22))
    for idx, im in enumerate(resized):
        r, c = divmod(idx, cols)
        x = pad + c * (thumb_w + pad)
        y = pad + r * (cell_h + pad) + (cell_h - im.height) // 2
        sheet.paste(im, (x, y))
    sheet.save(out_path, quality=92)


def main() -> None:
    ap = argparse.ArgumentParser(description="Batch render HD posters & Xiaohongshu 3:4 card sets.")
    ap.add_argument("--stage-url", required=True, help="URL of poster stage HTML (served over HTTP)")
    ap.add_argument("--shots", required=True, help="Path to shots.json list")
    ap.add_argument("--out-dir", required=True, help="Directory for rendered PNGs + _qa_grid.jpg")
    ap.add_argument("--aspect", choices=list(ASPECT_PRESETS.keys()), default="3:4", help="Default aspect ratio")
    ap.add_argument("--scale", type=float, default=1.0, help="Device scale factor (use 1.0 for exact px)")
    args = ap.parse_args()

    shots = json.loads(Path(args.shots).read_text(encoding="utf-8"))
    if not isinstance(shots, list) or not shots:
        raise SystemExit("shots.json must be a non-empty JSON array.")

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    rendered: list[Path] = []
    errors: list[str] = []

    default_w, default_h = ASPECT_PRESETS[args.aspect]

    with sync_playwright() as p:
        launch_args = ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"]
        try:
            browser = p.chromium.launch(channel="chrome", headless=True, args=launch_args)
        except Exception:
            browser = p.chromium.launch(headless=True, args=launch_args)
        page = browser.new_page(viewport={"width": default_w, "height": default_h}, device_scale_factor=args.scale)
        page.on("pageerror", lambda e: errors.append(f"PAGEERR: {e}"))
        page.on("console", lambda m: errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)

        page.goto(args.stage_url, wait_until="networkidle")
        try:
            page.wait_for_function("() => Boolean(window.__POSTER__)", timeout=45000)
        except Exception as exc:
            raise RuntimeError(f"Poster stage did not expose window.__POSTER__. Errors: {errors}") from exc

        for idx, shot in enumerate(shots):
            aspect = shot.get("aspect", args.aspect)
            w, h = ASPECT_PRESETS.get(aspect, (default_w, default_h))
            w = int(shot.get("width", w))
            h = int(shot.get("height", h))
            page.set_viewport_size({"width": w, "height": h})
            page.evaluate("(cfg) => window.__POSTER__.applyShot(cfg)", shot)
            page.wait_for_timeout(120)

            stem = shot.get("name") or f"shot_{idx + 1:02d}"
            out_png = out_dir / f"{stem}.png"
            page.screenshot(path=str(out_png), type="png")
            rendered.append(out_png)
            print(f"  [{idx + 1}/{len(shots)}] Saved {out_png.name} ({w}x{h})")

        browser.close()

    if errors:
        raise RuntimeError(f"Browser errors during poster render: {errors}")

    qa_grid = out_dir / "_qa_grid.jpg"
    build_contact_sheet(rendered, qa_grid)
    print(f"Saved poster QA contact sheet: {qa_grid}")


if __name__ == "__main__":
    main()
