#!/usr/bin/env python3
"""Universal sprite-sheet cutout extractor for 3D Pop-Up Storybooks.

Extracts clean RGBA illustrated cut-paper sprites from solid magenta (#FF00FF)
or solid green (#00FF00) sprite sheets:
  - Chroma keying + edge spill suppression
  - Grid-aware connected component extraction (zero accidental bleed between cells)
  - Optional warm-white hand-cut cardstock rim (`--paper-rim`)
  - Optional crisp Chinese calligraphy plaque overlay (prevents AI-garbled text)
  - Generates `manifest.json` and `_qa_grid.png` visual QA contact sheet
"""
from __future__ import annotations

import argparse
import json
import math
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont


def remove_chroma_bg(img_rgba: Image.Image, chroma: str = "magenta") -> Image.Image:
    arr = np.array(img_rgba, dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    corners = np.concatenate(
        [
            arr[:10, :10, :3].reshape(-1, 3),
            arr[:10, -10:, :3].reshape(-1, 3),
            arr[-10:, :10, :3].reshape(-1, 3),
            arr[-10:, -10:, :3].reshape(-1, 3),
        ],
        axis=0,
    )
    bg = np.median(corners, axis=0)
    dist = np.sqrt((r - bg[0]) ** 2 + (g - bg[1]) ** 2 + (b - bg[2]) ** 2)

    if chroma == "green":
        chroma_score = g - np.maximum(r, b)
        bg_score = bg[1] - max(bg[0], bg[2])
        is_bg_strong = (dist < 68) & (chroma_score > bg_score * 0.40)
        soft_mask = np.clip((dist - 50.0) / 52.0, 0.0, 1.0)
        is_tinted = (g > r + 26.0) & (g > b + 26.0) & (g > 72.0)
    else:
        chroma_score = np.minimum(r - g, b - g)
        bg_score = min(bg[0] - bg[1], bg[2] - bg[1])
        is_bg_strong = (dist < 64) & (chroma_score > bg_score * 0.42)
        soft_mask = np.clip((dist - 48.0) / 52.0, 0.0, 1.0)
        is_tinted = (b > g + 26.0) & (r > g + 38.0) & (b > 72.0)

    alpha = np.where(is_tinted, soft_mask, 1.0)
    alpha = np.where(is_bg_strong, 0.0, alpha)
    alpha[alpha < 0.20] = 0.0
    alpha[alpha > 0.88] = 1.0

    dilated_bg = (
        np.array(Image.fromarray(((alpha < 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 128
    )
    edge = dilated_bg & (alpha > 0.01)

    out = arr.copy()
    if chroma == "green":
        spill = np.maximum(0.0, g - np.maximum(r, b))
        out[:, :, 1] = np.where(edge, np.maximum(r, g - spill * 0.85), g)
    else:
        # 镂空纸雕/精细孔洞内部强品红穿透清理 + 紫红边缘去溢色
        mag_strength = np.minimum(r - g, b - g)
        is_inner_hole = (alpha > 0.0) & (r > 135.0) & (b > 92.0) & (g < 118.0) & (mag_strength > 50.0)
        alpha = np.where(is_inner_hole, 0.0, alpha)
        soft_mag = (alpha > 0.0) & (mag_strength > 22.0) & (b > g + 20.0) & (r > g + 34.0)
        despill = np.clip((mag_strength - 20.0) / 48.0, 0.0, 1.0)
        alpha = np.where(soft_mag, alpha * (1.0 - despill * 0.82), alpha)

        spill = np.maximum(0.0, mag_strength)
        out[:, :, 2] = np.where(edge | soft_mag, np.minimum(b, np.maximum(g, b - spill * 0.85)), b)
        out[:, :, 0] = np.where(edge & (b > g + 18), np.maximum(g, r - spill * 0.38), r)

    out[:, :, 3] = alpha * 255.0
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), mode="RGBA")


def extract_grid_cells(rgba: Image.Image, rows: int, cols: int) -> list[list[Image.Image]]:
    """Slice sheet into rows x cols cells, keeping the main connected foreground cluster per cell."""
    w, h = rgba.size
    cell_w = w / cols
    cell_h = h / rows
    grid: list[list[Image.Image]] = []

    for r_idx in range(rows):
        row_imgs: list[Image.Image] = []
        for c_idx in range(cols):
            x0 = max(0, int(round(c_idx * cell_w)))
            y0 = max(0, int(round(r_idx * cell_h)))
            x1 = min(w, int(round((c_idx + 1) * cell_w)))
            y1 = min(h, int(round((r_idx + 1) * cell_h)))
            sub = rgba.crop((x0, y0, x1, y1))

            # Filter tiny dust speckles via downsampled connected components
            arr = np.array(sub)
            mask = arr[:, :, 3] > 32
            sh, sw = mask.shape
            small = Image.fromarray((mask * 255).astype(np.uint8)).resize(
                (max(1, sw // 2), max(1, sh // 2)), Image.NEAREST
            )
            dil = np.array(small.filter(ImageFilter.MaxFilter(7))) > 128
            dh, dw = dil.shape
            visited = np.zeros((dh, dw), dtype=bool)
            comps: list[tuple[int, list[tuple[int, int]]]] = []
            for yy in range(dh):
                for xx in range(dw):
                    if dil[yy, xx] and not visited[yy, xx]:
                        q = deque([(yy, xx)])
                        visited[yy, xx] = True
                        pts = []
                        while q:
                            cy, cx = q.popleft()
                            pts.append((cy, cx))
                            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                                if 0 <= ny < dh and 0 <= nx < dw and dil[ny, nx] and not visited[ny, nx]:
                                    visited[ny, nx] = True
                                    q.append((ny, nx))
                        comps.append((len(pts), pts))

            if comps:
                comps.sort(key=lambda t: t[0], reverse=True)
                max_sz = comps[0][0]
                keep = np.zeros((dh, dw), dtype=np.uint8)
                for idx_c, (sz, pts) in enumerate(comps):
                    if idx_c == 0:
                        for py, px in pts:
                            keep[py, px] = 255
                        continue
                    # 过滤邻格越界侵入的底边/顶边/侧边小碎片（如隔壁格探出的矛尖、冠顶、屋脊）
                    touches_cut_edge = any(
                        (r_idx > 0 and py <= 1)
                        or (r_idx < rows - 1 and py >= dh - 2)
                        or (c_idx > 0 and px <= 1)
                        or (c_idx < cols - 1 and px >= dw - 2)
                        for py, px in pts
                    )
                    if touches_cut_edge and sz < int(max_sz * 0.22):
                        continue
                    if sz >= max(18, int(max_sz * 0.04)):
                        for py, px in pts:
                            keep[py, px] = 255
                keep_full = np.array(Image.fromarray(keep).resize((sw, sh), Image.NEAREST)) > 128
                arr[:, :, 3] = np.where(keep_full, arr[:, :, 3], 0)
                sub = Image.fromarray(arr, mode="RGBA")

            bbox = sub.getbbox()
            if bbox:
                sub = sub.crop(bbox)
            row_imgs.append(sub)
        grid.append(row_imgs)
    return grid


def add_paper_rim(img: Image.Image, rim_px: int = 5, rim_color=(247, 240, 224)) -> Image.Image:
    if rim_px <= 0:
        return img
    pad = rim_px + 6
    canvas = Image.new("RGBA", (img.width + pad * 2, img.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(img, (pad, pad))

    alpha = canvas.split()[3]
    k = rim_px * 2 + 1
    expanded = alpha.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(1.0))
    e_arr = np.array(expanded, dtype=np.float32)
    e_arr = np.clip((e_arr - 90.0) * 3.0, 0, 255).astype(np.uint8)
    rim_alpha = Image.fromarray(e_arr, mode="L")

    rim_layer = Image.new("RGBA", canvas.size, (*rim_color, 255))
    rim_layer.putalpha(rim_alpha)
    composed = Image.alpha_composite(rim_layer, canvas)
    bbox = composed.getbbox()
    return composed.crop(bbox) if bbox else composed


def paint_plaque_text(img: Image.Image, plaque: dict) -> Image.Image:
    """Paint crisp Chinese text onto a normalized bounding box [x0, y0, x1, y1] of a sprite."""
    out = img.copy()
    draw = ImageDraw.Draw(out)
    w, h = out.size
    rx0, ry0, rx1, ry1 = plaque["box"]
    px0, py0, px1, py1 = int(rx0 * w), int(ry0 * h), int(rx1 * w), int(ry1 * h)

    bg_col = plaque.get("bg", "#4a2414")
    border_col = plaque.get("border", "#d9b05b")
    text_col = plaque.get("color", "#f9e4a8")
    draw.rectangle([px0, py0, px1, py1], fill=bg_col, outline=border_col, width=max(2, int(w * 0.006)))

    text = plaque["text"]
    font_candidates = [
        "/System/Library/Fonts/STHeiti Medium.ttc",
        "/System/Library/Fonts/Supplemental/Songti.ttc",
        "/System/Library/Fonts/PingFang.ttc",
        "/usr/share/fonts/truetype/noto/NotoSerifCJK-Bold.ttc",
    ]
    font_size = max(14, int((py1 - py0) * 0.64))
    font = None
    for fp in font_candidates:
        if Path(fp).exists():
            try:
                font = ImageFont.truetype(fp, font_size)
                break
            except Exception:
                pass
    if font is None:
        font = ImageFont.load_default()

    cx = (px0 + px1) * 0.5
    cy = (py0 + py1) * 0.5
    draw.text((cx, cy), text, fill=text_col, font=font, anchor="mm")
    return out


def build_qa_grid(items: list[tuple[str, Path]], out_path: Path) -> None:
    if not items:
        return
    cols = min(6, max(2, math.ceil(math.sqrt(len(items)))))
    rows = math.ceil(len(items) / cols)
    tile = 240
    grid_img = Image.new("RGB", (cols * tile, rows * tile), (218, 222, 228))
    draw = ImageDraw.Draw(grid_img)

    for idx, (key, path) in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = c * tile, r * tile
        draw.rectangle([x0 + 4, y0 + 4, x0 + tile - 4, y0 + tile - 4], fill=(195, 200, 208), outline=(140, 146, 156))
        sp = Image.open(path).convert("RGBA")
        sp.thumbnail((tile - 28, tile - 42), Image.LANCZOS)
        ox = x0 + (tile - sp.width) // 2
        oy = y0 + (tile - 24 - sp.height) // 2
        grid_img.paste(sp, (ox, oy), sp)
        draw.text((x0 + 10, y0 + tile - 22), key[:26], fill=(35, 35, 40))

    grid_img.save(out_path)


CRAFT_STYLE_ALIASES = {
    "cardstock": "cardstock",
    "papercut": "papercut",
    "clay": "clay",
    "woodblock": "woodblock",
    # Backward-compatible legacy aliases
    "watercolor-cardstock": "cardstock",
    "papercut-lightbox": "papercut",
    "clay-felt-diorama": "clay",
    "woodblock-model": "woodblock",
}


def main() -> int:
    parser = argparse.ArgumentParser(description="Extract clean cut-paper sprites from chroma-keyed sprite sheets.")
    parser.add_argument("--config", type=Path, required=True, help="JSON config describing sprite sheets and keys.")
    parser.add_argument("--out-dir", type=Path, required=True, help="Output directory for PNG sprites & manifest.json.")
    parser.add_argument(
        "--craft-style",
        choices=list(CRAFT_STYLE_ALIASES.keys()),
        default="cardstock",
        help="Craft material theme: cardstock (5px rim) | papercut (0px rim) | clay (0px rim).",
    )
    parser.add_argument("--paper-rim", type=int, default=None, help="Override paper cut rim width in pixels.")
    parser.add_argument("--max-height", type=int, default=768, help="Max sprite height in pixels.")
    args = parser.parse_args()

    craft_style = CRAFT_STYLE_ALIASES.get(args.craft_style, "cardstock")
    # Craft-style default rim: cardstock keeps warm hand-cut rim; papercut & clay keep raw silhouette!
    rim_px = args.paper_rim if args.paper_rim is not None else (5 if craft_style == "cardstock" else 0)

    cfg = json.loads(args.config.read_text(encoding="utf-8"))
    out_dir: Path = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    manifest_path = out_dir / "manifest.json"
    manifest: dict = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {}
    qa_items: list[tuple[str, Path]] = []

    for job in cfg.get("sheets", []):
        sheet_path = Path(job["image"]).expanduser()
        rows = int(job["rows"])
        cols = int(job["cols"])
        chroma = job.get("chroma", "magenta")
        keys = job["keys"]
        plaques = job.get("plaques", {})

        raw = Image.open(sheet_path).convert("RGBA")
        keyed = remove_chroma_bg(raw, chroma=chroma)
        cells = extract_grid_cells(keyed, rows, cols)

        for r_idx in range(rows):
            for c_idx in range(cols):
                flat_i = r_idx * cols + c_idx
                if flat_i >= len(keys) or not keys[flat_i]:
                    continue
                key = keys[flat_i]
                sp = cells[r_idx][c_idx]
                if key in plaques:
                    sp = paint_plaque_text(sp, plaques[key])
                sp = add_paper_rim(sp, rim_px=rim_px)
                if sp.height > args.max_height:
                    ratio = args.max_height / sp.height
                    sp = sp.resize((max(1, int(sp.width * ratio)), args.max_height), Image.LANCZOS)
                out_png = out_dir / f"{key}.png"
                sp.save(out_png)
                manifest[key] = {
                    "file": f"./assets/sprites/{key}.png",
                    "width": sp.width,
                    "height": sp.height,
                }
                qa_items.append((key, out_png))
                print(f"  extracted {key}.png ({sp.width}x{sp.height})")

    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    qa_path = out_dir / "_qa_grid.png"
    build_qa_grid(qa_items, qa_path)
    print(f"Done! {len(qa_items)} sprites saved -> {manifest_path} | QA contact sheet: {qa_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
