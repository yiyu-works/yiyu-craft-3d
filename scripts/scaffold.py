#!/usr/bin/env python3
"""One-command Mode A/C/D project scaffolder for yiyu-craft-3d.

Copies core Three.js craft engines, vendored Three.js r187 runtime (100% offline),
scene shell, poster stage, and video director stage into `<target-dir>`.

Usage:
  python3 scripts/scaffold.py ./my-island \
    --title "一鱼海岛工坊" \
    --craft woodblock \
    --theme yiyu-paper
"""
from __future__ import annotations

import argparse
import json
import shutil
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
TPL_DIR = ROOT_DIR / "templates"


def scaffold_project(
    target_dir: Path,
    title: str,
    subtitle: str,
    badge: str,
    craft: str,
    theme: str,
    force: bool = False,
) -> Path:
    if target_dir.exists() and any(target_dir.iterdir()) and not force:
        raise SystemExit(f"Target directory {target_dir} is not empty (pass --force to overwrite).")

    target_dir.mkdir(parents=True, exist_ok=True)

    # 1. Copy core modules + vendored Three.js runtime
    core_dir = TPL_DIR / "core"
    for item in core_dir.iterdir():
        dest = target_dir / item.name
        if item.is_dir():
            if dest.exists():
                shutil.rmtree(dest)
            shutil.copytree(item, dest)
        else:
            shutil.copy2(item, dest)

    # 2. Copy scene entry + example scene-builder/data
    scene_dir = TPL_DIR / "scene"
    shutil.copy2(scene_dir / "index.html", target_dir / "index.html")
    shutil.copy2(scene_dir / "stage-scene.js", target_dir / "stage-scene.js")
    if not (target_dir / "scene-builder.js").exists():
        shutil.copy2(scene_dir / "scene-builder.example.js", target_dir / "scene-builder.js")

    scene_data = (scene_dir / "scene-data.example.js").read_text(encoding="utf-8")
    scene_data = scene_data.replace("craftStyle: 'cardstock'", f"craftStyle: '{craft}'")
    if not (target_dir / "scene-data.js").exists():
        (target_dir / "scene-data.js").write_text(scene_data, encoding="utf-8")

    # 3. Copy poster & video sub-stages
    poster_dir = target_dir / "poster"
    poster_dir.mkdir(exist_ok=True)
    shutil.copy2(TPL_DIR / "poster" / "stage-poster.example.html", poster_dir / "stage.html")

    video_dir = target_dir / "video"
    video_dir.mkdir(exist_ok=True)
    shutil.copy2(TPL_DIR / "video" / "stage-video.example.html", video_dir / "stage-video.html")

    # 3b. Ensure empty sprite manifest exists so newly scaffolded pure-code scenes pass zero-404 QA
    sprites_dir = target_dir / "assets" / "sprites"
    sprites_dir.mkdir(parents=True, exist_ok=True)
    manifest_file = sprites_dir / "manifest.json"
    if not manifest_file.exists():
        manifest_file.write_text("{}\n", encoding="utf-8")

    # 4. Write project.json metadata for studio_build.py
    meta = {
        "title": title,
        "subtitle": subtitle,
        "badge": badge,
        "craftStyle": craft,
        "defaultTheme": theme,
        "durationSec": 18.0,
    }
    (target_dir / "project.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Scaffolded yiyu-craft-3d project at {target_dir} (craft={craft}, theme={theme})")
    return target_dir


def main() -> None:
    ap = argparse.ArgumentParser(description="Scaffold a complete offline-ready 3D Craft Studio project.")
    ap.add_argument("target", type=Path, help="Destination project directory")
    ap.add_argument("--title", default="3D 手工微缩展台")
    ap.add_argument("--subtitle", default="自由拖动旋转缩放 · 切换四种手工材质与九套展览色板")
    ap.add_argument("--badge", default="YIYU CRAFT 3D")
    ap.add_argument("--craft", default="cardstock", choices=["cardstock", "papercut", "clay", "woodblock"])
    ap.add_argument("--theme", default="yiyu-paper")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    scaffold_project(args.target, args.title, args.subtitle, args.badge, args.craft, args.theme, args.force)


if __name__ == "__main__":
    main()
