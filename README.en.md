<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-island/">
    <img src="https://raw.githubusercontent.com/yiyu-works/yiyu-works/main/assets/header.svg" alt="YIYU® — Yiyu Craft 3D" width="100%" />
  </a>
</p>

<h1 align="center">Yiyu Craft 3D · Handcrafted 3D Miniature Studio</h1>

<p align="center">
  <a href="./README.md"><strong>中文</strong></a> &nbsp;|&nbsp; <strong>English</strong>
</p>

<p align="center">
  <strong>4 handcrafted material systems × 9 exhibition palettes × 100% offline Three.js r187.</strong><br />
  Build one 3D miniature stage and automatically export an interactive WebGL site, 16:9 &amp; 9:16 voiced promo videos, and 3:4 social carousels.<br />
  Rebuilt and upgraded on top of MIT-licensed <a href="https://github.com/lampooo/handcraft-3d-studio">lampooo/handcraft-3d-studio</a> (with core foundations from <a href="https://github.com/xikhar/papercraft">xikhar/papercraft</a>).
</p>

<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-island/"><strong>🏝️ Live 3D Island Demo</strong></a> &nbsp;·&nbsp;
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-16x9.mp4"><strong>🎬 Watch 1080p Video</strong></a> &nbsp;·&nbsp;
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-9x16.mp4"><strong>📱 9:16 Vertical MP4</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/yiyu-works/yiyu-craft-3d/releases/tag/v1.1.0"><strong>📦 Release v1.1.0</strong></a> &nbsp;·&nbsp;
  <a href="https://yiyuworks.com"><strong>🌐 Yiyu Studio</strong></a>
</p>

---

## 🎬 Live Showcase: Yiyu Craft Island (`v1.1.0`)

Built with **Hybrid AI-Extracted Illustrated Sprites × Upgraded 3D Architectural Diorama**: 8 chroma-keyed illustrated characters & props seamlessly grounded alongside timber eaves, rotating beacon lighthouse, breathing ocean foam, and a dual-sail exploration boat — paired with procedural `woodblock` 48kHz stereo music and timed voiceover:

<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-16x9.mp4" title="Play 1080p voiced showcase MP4">
    <img src="./references/samples/yiyu-island-preview.gif" alt="Yiyu Craft Island 3D Showcase Preview" width="840" />
  </a><br />
  <sub>👆 Click to play <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-16x9.mp4"><strong>16:9 1080p MP4</strong></a> &nbsp;·&nbsp; <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-9x16.mp4"><strong>9:16 Vertical MP4</strong></a> &nbsp;·&nbsp; <a href="https://ui.yiyuworks.com/examples/yiyu-craft-island/"><strong>Interactive 3D Stage</strong></a> &nbsp;·&nbsp; <a href="https://github.com/yiyu-works/yiyu-craft-3d/releases/tag/v1.1.0"><strong>Download Release v1.1.0</strong></a></sub>
</p>

### 3:4 Social Carousel Export (`1242×1656`)

<p align="center">
  <img src="./references/samples/yiyu-island-posters-grid.jpg" alt="Yiyu Craft Island 3:4 four-card carousel grid" width="840" />
</p>

---

## Four Built-In Craft Styles (Same Scene, Instant Live Switch)

Switch craft styles at runtime from the top pill bar or via URL `?craft=`:

| Craft ID (`craft`) | Craft Name | Visual & Material Character | Benchmark Render |
| :---: | :--- | :--- | :---: |
| **`cardstock`** | **Watercolor Cardstock** | Warm xuan-paper wash + 5px hand-cut cream rim + 3D hinged folds | ![cardstock](./references/samples/craft-0-watercolor-cardstock.jpg) |
| **`papercut`** | **Papercut Lightbox** | Crisp 0px laser-cut edges + obsidian night gallery warm amber backlight | ![papercut](./references/samples/craft-1-papercut-lightbox.jpg) |
| **`clay`** | **Clay & Wool Felt** | Tactile matte polymer clay + tufted felt grass + 12fps stop-motion pacing | ![clay](./references/samples/craft-2-clay-felt-diorama.jpg) |
| **`woodblock`** | **Joinery Woodblock** | Procedural basswood/walnut grain + laser-charred edge lines | ![woodblock](./references/samples/craft-3-woodblock-model.jpg) |

---

## Six Engineering Upgrades over Upstream

| Upgrade | Modified / Added Modules | What It Solves |
| :--- | :--- | :--- |
| **1. 4th Craft: `woodblock`** | `templates/core/craft-artist.js`<br>`templates/scene/stage-scene.js`<br>`scripts/extract_sprites.py` | Procedural `getWoodGrainCanvas()` & `createWoodblockArtist()`, `?craft=` URL override, runtime `setCraftStyle()` rebuild API, and 0px sharp wood cutout extraction. |
| **2. Two Yiyu Themes + Upstream Bugfixes** | `templates/core/themes.js`<br>`templates/poster/stage-poster.example.html`<br>`templates/scene/index.html` | Added `yiyu-paper` & `obsidian-museum` (9 themes total), fixed `THEMES` export mismatch, eliminated Mode A poster `popup-book.js` 404 console error, and fixed mobile switcher scrolling. |
| **3. 100% Offline Vendored Three.js r187** | `templates/core/vendor/three/` | Local `three.module.js`, `three.core.js`, and `OrbitControls.js` — runs offline and inside headless Chromium with zero external CDN dependencies. |
| **4. Procedural Stereo BGM Synth** | `scripts/synth_bgm.py` | Pure Python + NumPy 48kHz stereo WAV synthesis tailored to `cardstock`, `papercut`, `clay`, and `woodblock` — zero copyright or network bottlenecks. |
| **5. One-Command Scaffolder & Dual-Viewport WebGL QA** | `scripts/scaffold.py`<br>`scripts/qa_studio.py` | Scaffolds offline-ready projects with empty sprite manifest protection; verifies `1280×800` & `390×844` zero console errors, zero overflow, and WebGL `pixelStdDev`. |
| **6. Auto-Server Build Orchestrator & Hybrid Showcase** | `scripts/studio_build.py`<br>`examples/yiyu-craft-island/` | Ephemeral `ThreadingTCPServer` orchestrating `QA → Posters → Offline BGM → 16:9 / 9:16 MP4 → README GIF`, demonstrated end-to-end in 《Yiyu Craft Island》. |

---

## Installation & Quick Start

### Install as an Agent Skill (Claude Code · Cursor · Codex)

```bash
npx skills add yiyu-works/yiyu-craft-3d
```

Or clone manually:

```bash
git clone https://github.com/yiyu-works/yiyu-craft-3d.git ~/.agents/skills/yiyu-craft-3d
```

### Requirements

- Python [`uv`](https://docs.astral.sh/uv/)
- Google Chrome or Playwright Chromium (WebGL / SwiftShader enabled)
- `ffmpeg` on `PATH` or `~/.local/bin/ffmpeg`

### Scaffold & Render Full Deliverables

```bash
# 1. Initialize an offline project
uv run python scripts/scaffold.py ./examples/my-diorama \
  --title "My 3D Miniature Studio" \
  --craft woodblock \
  --theme yiyu-paper

# 2. Run WebGL QA + Posters + BGM + 16:9/9:16 Videos + GIF
uv run --with playwright --with pillow --with numpy python scripts/studio_build.py ./examples/yiyu-craft-island \
  --exports qa,posters,video16x9,video9x16,gif \
  --craft woodblock \
  --duration 18 \
  --voiceover ./examples/yiyu-craft-island/voiceover-island.wav \
  --out-prefix yiyu-island

# 3. Preview locally (serve over HTTP, never file://)
python3 -m http.server 8765 --directory ./examples/yiyu-craft-island
```

---

## Credits & License

- Core 3D paper-engineering substrate (`templates/core/lib/`) originated from [`xikhar/papercraft`](https://github.com/xikhar/papercraft)
- Multi-craft workflow & poster/video foundations originated from [`lampooo/handcraft-3d-studio`](https://github.com/lampooo/handcraft-3d-studio)
- Six architectural upgrades, offline Three.js/BGM tooling, dual-viewport QA, and *Yiyu Craft Island* built by **YIYU®**
- Licensed under [MIT License](./LICENSE) · Third-party details in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) · Home: [yiyuworks.com](https://yiyuworks.com)
