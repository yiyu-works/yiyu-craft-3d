<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-island/">
    <img src="https://raw.githubusercontent.com/yiyu-works/yiyu-works/main/assets/header.svg" alt="一鱼 · YIYU® — Yiyu Craft 3D" width="100%" />
  </a>
</p>

<h1 align="center">Yiyu Craft 3D · 一鱼 3D 手工微缩创作工坊</h1>

<p align="center">
  <strong>中文</strong> &nbsp;|&nbsp; <a href="./README.en.md"><strong>English</strong></a>
</p>

<p align="center">
  <strong>4 种手工材质工艺 × 9 套策展色板 × 全离线内置 Three.js r187，一次建景自动化输出交互 3D 网页、16:9 & 9:16 有声宣传片与小红书 3:4 套图。</strong><br />
  基于 MIT 开源项目 <a href="https://github.com/lampooo/handcraft-3d-studio">lampooo/handcraft-3d-studio</a>（底座源自 <a href="https://github.com/xikhar/papercraft">xikhar/papercraft</a>）深度工程化升级
</p>

<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-island/"><strong>🏝️ 在线试玩 3D 海岛工坊</strong></a> &nbsp;·&nbsp;
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-16x9.mp4"><strong>🎬 1080p 有声演示片</strong></a> &nbsp;·&nbsp;
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-9x16.mp4"><strong>📱 9:16 竖屏版</strong></a> &nbsp;·&nbsp;
  <a href="https://github.com/yiyu-works/yiyu-craft-3d/releases/tag/v1.1.0"><strong>📦 Release v1.1.0</strong></a> &nbsp;·&nbsp;
  <a href="https://yiyuworks.com"><strong>🌐 一鱼主页</strong></a>
</p>

---

## 🎬 视频与交互实拍演示：《一鱼海岛工坊 · Yiyu Craft Island》

采用 **「AI 精抠手绘立牌精灵 × 精致 3D 建筑混合渲染」** 方案：8 套纯品红底精抠手绘角色与景物贴合榫卯木构、旋转灯塔与双帆探索船，搭配离线合成 `woodblock` 48kHz 立体声配乐 + 4 段非重叠中文口播字幕对齐：

<p align="center">
  <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-16x9.mp4" title="点击在线播放 1080p 有声完整成片">
    <img src="./references/samples/yiyu-island-preview.gif" alt="一鱼海岛工坊 Yiyu Craft Island 3D 视频预览" width="840" />
  </a><br />
  <sub>👆 点击动图直连播放 <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-16x9.mp4"><strong>16:9 1080p 有声完整成片 (MP4)</strong></a> &nbsp;·&nbsp; <a href="https://ui.yiyuworks.com/examples/yiyu-craft-3d-demo-9x16.mp4"><strong>9:16 竖屏成片 (MP4)</strong></a> &nbsp;·&nbsp; <a href="https://ui.yiyuworks.com/examples/yiyu-craft-island/"><strong>浏览器在线试玩交互 3D 场景</strong></a> &nbsp;·&nbsp; <a href="https://github.com/yiyu-works/yiyu-craft-3d/releases/tag/v1.1.0"><strong>GitHub Release v1.1.0 原片下载</strong></a></sub>
</p>

### 小红书 3:4 四联图文套图（`1242×1656` 批量出图效果）

<p align="center">
  <img src="./references/samples/yiyu-island-posters-grid.jpg" alt="一鱼海岛工坊 小红书 3:4 四联套图拼图" width="840" />
</p>

---

## 四大内置手工材质工艺（同构图实拍对比）

同一套 3D 场景代码，支持在网页顶部或 URL `?craft=` 实时一键切换 4 套完全不同的物理工艺纹理、灯光舞台与边角法则：

| 工艺 ID (`craft`) | 工艺名称 | 视觉特征与动效 | 实拍标杆样图 |
| :---: | :--- | :--- | :---: |
| **`cardstock`** | **水彩卡纸** | 温暖宣纸水彩 + 5px 暖白手剪边 + 3D 铰链折立 | ![水彩卡纸](./references/samples/craft-0-watercolor-cardstock.jpg) |
| **`papercut`** | **镂空纸雕** | 0px 锐利激光镂空 + 黑曜石暗夜展柜暖琥珀透光 | ![镂空纸雕](./references/samples/craft-1-papercut-lightbox.jpg) |
| **`clay`** | **黏土毛毡** | 软陶体积颗粒 + 羊毛毡草坪 + 12fps 定格质感 | ![黏土毛毡](./references/samples/craft-2-clay-felt-diorama.jpg) |
| **`woodblock`** | **榫卯木艺** | 平行椴木/胡桃木纹 + 激光焦边 + 建筑模型质感 | ![榫卯木艺](./references/samples/craft-3-woodblock-model.jpg) |

---

## 相比原版 `handcraft-3d-studio` 的六项工程级升级

| 升级项 | 对应文件 / 脚本 | 具体增强内容 |
| :--- | :--- | :--- |
| **1. 第 4 工艺 `woodblock`（榫卯木艺）** | `templates/core/craft-artist.js`<br>`templates/scene/stage-scene.js`<br>`scripts/extract_sprites.py` | 新增 `getWoodGrainCanvas()` 与 `createWoodblockArtist(w, h)`；支持 `?craft=` URL 覆盖与 `setCraftStyle()` 运行时动态重建场景 API，以及 0px 锐利木艺抠图。 |
| **2. 两套一鱼展陈主题 + 上游 Bug 修复** | `templates/core/themes.js`<br>`templates/poster/stage-poster.example.html`<br>`templates/scene/index.html` | 新增 `yiyu-paper`（暖宣策展）与 `obsidian-museum`（黑曜石展柜，共 9 套色板）；补齐 `THEMES` 导出，修复 Mode A 海报加载 `popup-book.js` 404 报错与移动端工艺切换栏横向布局。 |
| **3. 100% 离线内置 Three.js r187** | `templates/core/vendor/three/` | 本地固化 `three.module.js`、`three.core.js` 与 `OrbitControls.js`，断网环境及无头 Chromium 渲染彻底摆脱外网 CDN。 |
| **4. 离线程序化立体声配乐引擎** | `scripts/synth_bgm.py` | 纯 Python + NumPy 按 `cardstock` / `papercut` / `clay` / `woodblock` 四种工艺离线合成 48kHz 立体声 WAV 配乐，零版权与网络门槛。 |
| **5. 一键脚手架 & 双端 WebGL 验收器** | `scripts/scaffold.py`<br>`scripts/qa_studio.py` | `scaffold.py` 一行生成完整离线项目骨架；`qa_studio.py` 自动验证桌面 `1280×800` 与手机 `390×844` 零控制台报错、零横向溢出，并用 `pixelStdDev` 拦截白屏。 |
| **6. 全链路出片总控 & 原创海岛示范** | `scripts/studio_build.py`<br>`examples/yiyu-craft-island/` | 内置无端口冲突 `ThreadingTCPServer`，一条命令串联 `QA → 四联海报 → 离线 BGM → 16:9 / 9:16 成片 → README GIF`，并提供完整《一鱼海岛工坊》示范案例。 |

---

## 安装方式 · Quick Start

### 通过 CLI 安装为 Agent Skill（兼容 Claude Code / Cursor / Codex）

```bash
npx skills add yiyu-works/yiyu-craft-3d
```

### 或手动克隆到本地

```bash
git clone https://github.com/yiyu-works/yiyu-craft-3d.git ~/.agents/skills/yiyu-craft-3d
```

### 本地环境依赖

- Python [`uv`](https://docs.astral.sh/uv/)（用于执行抠图、配音、合成配乐、QA 验收与逐帧渲染脚本）
- 本机安装 Google Chrome 或 Playwright Chromium（开启 WebGL 渲染）
- 本机安装 `ffmpeg`（脚本自动检索 `PATH` 与 `~/.local/bin/ffmpeg`）

---

## CLI 一键建景与全链路出片

### 1. 一键初始化离线工程

```bash
uv run python scripts/scaffold.py ./examples/my-diorama \
  --title "我的 3D 微缩展台" \
  --craft woodblock \
  --theme yiyu-paper
```

### 2. 全自动验收并导出全部物料（海报 + BGM + 16:9 / 9:16 视频 + GIF）

```bash
uv run --with playwright --with pillow --with numpy python scripts/studio_build.py ./examples/yiyu-craft-island \
  --exports qa,posters,video16x9,video9x16,gif \
  --craft woodblock \
  --duration 18 \
  --voiceover ./examples/yiyu-craft-island/voiceover-island.wav \
  --out-prefix yiyu-island
```

> 也可单独运行 `scripts/qa_studio.py`（双端 WebGL QA）、`scripts/synth_bgm.py`（工艺配乐合成）、`scripts/render_posters.py`（海报/套图）与 `scripts/render_video.py`（视频渲染）。

### 3. 本地交互预览（请勿直接双击 HTML）

```bash
python3 -m http.server 8765 --directory ./examples/yiyu-craft-island
```

浏览器打开 `http://127.0.0.1:8765` 即可自由旋转视角并切换 4 种手工工艺。

---

## 目录结构

```text
yiyu-craft-3d/
├── SKILL.md                         # Agent Skill 主指令与 6 步工作流
├── LICENSE                          # MIT License (含上游与一鱼双版权声明)
├── THIRD_PARTY_NOTICES.md           # 上游项目与内置依赖声明
├── references/                      # 工艺配方、场景铁律、配音/视频/海报指南 & 标杆图
├── scripts/
│   ├── scaffold.py                  # 一键生成离线工程骨架
│   ├── qa_studio.py                 # 桌面/手机双端 WebGL + 像素方差验收
│   ├── synth_bgm.py                 # 四工艺 48kHz 立体声配乐合成器
│   ├── studio_build.py              # 一键串联 QA / 海报 / BGM / 双画幅视频 / GIF
│   ├── render_posters.py            # 高清海报与小红书 3:4 套图批量渲染
│   ├── render_video.py              # Playwright 逐帧 + FFmpeg 合成渲染
│   ├── extract_sprites.py           # 品红底精灵精抠与汉字替换
│   ├── generate_narration.py        # edge-tts / Fish Audio 中文配音
│   └── fetch_pixabay_bgm.py         # 可选联网 Pixabay 无版权音乐抓取
├── templates/
│   ├── core/                        # craft-artist.js, themes.js (9 主题), vendor/three r187
│   ├── scene/                       # Mode A 交互式 3D 展台模板
│   ├── storybook/                   # Mode B 多页 3D 立体有声绘本模板
│   ├── poster/                      # Mode D 海报 / 小红书套图模板
│   └── video/                       # Mode C 16:9 & 9:16 宣传片与定格舞台模板
└── examples/yiyu-craft-island/      # 原创示范工程：《一鱼海岛工坊》
```

---

## 致谢与开源协议

- 3D 纸艺底座思路与 `templates/core/lib/` 核心模块源自 [`xikhar/papercraft`](https://github.com/xikhar/papercraft)
- 原始多工艺框架与海报/视频脚本基础源自 [`lampooo/handcraft-3d-studio`](https://github.com/lampooo/handcraft-3d-studio)
- 六项工程升级、离线 Three.js/BGM 引擎、双端 QA 及《一鱼海岛工坊》由 **一鱼 · YIYU®** 研发维护
- 采用 [MIT License](./LICENSE) 开源 · 相关依赖声明见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) · 主页：[yiyuworks.com](https://yiyuworks.com)
