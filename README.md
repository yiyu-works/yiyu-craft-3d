# Yiyu Craft 3D · 一鱼 3D 手工微缩创作工坊

![一鱼海岛工坊 3D 动态预览](./references/samples/yiyu-island-preview.gif)

**Yiyu Craft 3D** 是基于 MIT 开源项目 [`lampooo/handcraft-3d-studio`](https://github.com/lampooo/handcraft-3d-studio)（核心底座源自 [`xikhar/papercraft`](https://github.com/xikhar/papercraft)）复刻并工程化升级的 **3D 手工微缩视觉创作工坊 Agent Skill**。

无需依赖外部 AI 视频抽卡，也无需联网加载 CDN：本地运行 Three.js + Playwright Chromium + FFmpeg，一次搭建 3D 微缩舞台，即可自动化输出：
- **Mode A**：交互式 3D 微缩展台 / 多章节滚动长卷网页（支持 4 种手工工艺运行时切换）
- **Mode B**：多页 3D 立体有声绘本（含音字同步高亮与自动翻页）
- **Mode C**：`16:9` 横屏 & `9:16` 竖屏电影级宣传片（MP4，含分段精准对齐配音与立体声配乐）
- **Mode D**：小红书 `3:4` 多图套图与高分辨率海报

---

## 相比原版的六项核心升级

1. **新增第 4 种手工工艺：`woodblock`（榫卯木艺 / 激光焦边建筑模型）**
   - `templates/core/craft-artist.js` 新增程序化平行木纹底图 `getWoodGrainCanvas()` 与 `createWoodblockArtist(w, h)`；
   - `templates/scene/stage-scene.js` 支持 `woodblock` 预设、`?craft=` URL 参数覆盖，以及 `setCraftStyle()` 运行时动态重建场景API；
   - `scripts/extract_sprites.py` 支持 `woodblock` / `woodblock-model` 无白边锐利切边抠图。
2. **新增 2 套一鱼策展主题色板 + 修复上游导出/加载 Bug**
   - `templates/core/themes.js` 新增 `yiyu-paper`（一鱼暖宣策展）与 `obsidian-museum`（黑曜石美术馆暗夜展柜），全套共 **9 套联动色板**，并补齐 `export const THEMES = THEME_LIST` 修复 `templates/scene/index.html` 导入不匹配问题；
   - `templates/poster/stage-poster.example.html` 增加 `project.json` 模式嗅探，解决 Mode A 交互舞台出海报时触发 `popup-book.js` 404 控制台报错的问题，并修正移动端 4 工艺切换栏横向滚动不换行。
3. **100% 离线内置 Three.js r187**
   - 在 `templates/core/vendor/three/` 本地固化 Three.js r187（`build/three.module.js`、`build/three.core.js`、`examples/jsm/controls/OrbitControls.js`），网页、海报与视频渲染全程零公网 CDN 依赖。
4. **新增离线程序化立体声配乐引擎 `scripts/synth_bgm.py`**
   - 依据 `cardstock`、`papercut`、`clay`、`woodblock` 四种工艺的声学气质，用纯 Python + NumPy 离线合成 48kHz 立体声 WAV 配乐，彻底解决断网或版权限制下的 BGM 瓶颈。
5. **新增一键脚手架 `scripts/scaffold.py` 与双端 WebGL 像素验收器 `scripts/qa_studio.py`**
   - `scaffold.py` 一条命令生成含 `project.json`、离线 `vendor/three`、`stage-scene`、`poster`、`video` 在内的完整工程骨架；
   - `qa_studio.py` 自动用 Playwright Chromium 检测控制台 0 报错、桌面端 `1280×800` 与手机端 `390×844` 零横向溢出，并通过 Canvas `pixelStdDev` 校验排除白屏/假渲染。
6. **新增全链路出片总控 `scripts/studio_build.py` 与原创示范工程《一鱼海岛工坊》**
   - `studio_build.py` 内置临时 `ThreadingTCPServer`（自动分配空闲端口 + `Cache-Control: no-store`），一条命令串联 `QA -> 四联海报 -> 离线 BGM -> 16:9/9:16 成片 -> README GIF`；
   - `examples/yiyu-craft-island/` 提供完整的原创示范作品 **《一鱼海岛工坊 · Yiyu Craft Island》**（纯代码实时生成书屋、灯塔、木栈桥、动态绕岛一鱼帆船与四工艺一键切换）。

---

## 四大内置手工材质工艺（实拍同构图对比）

| 工艺 ID | 工艺名称 | 视觉特征与动效 | 实拍标杆 |
| --- | --- | --- | --- |
| `cardstock` | **水彩卡纸** | 温暖宣纸水彩 + 5px 暖白手剪边 + 3D 铰链折立 | ![水彩卡纸](./references/samples/craft-0-watercolor-cardstock.jpg) |
| `papercut` | **镂空纸雕** | 0px 锐利切边 + 黑曜石夜展暖琥珀灯箱透光 | ![镂空纸雕](./references/samples/craft-1-papercut-lightbox.jpg) |
| `clay` | **黏土毛毡** | 软陶体积颗粒 + 羊毛毡草坪 + 12fps 定格质感 | ![黏土毛毡](./references/samples/craft-2-clay-felt-diorama.jpg) |
| `woodblock` | **榫卯木艺** | 平行椴木/胡桃木纹 + 激光焦边 + 建筑模型质感 | ![榫卯木艺](./references/samples/craft-3-woodblock-model.jpg) |

---

## 本地环境依赖与安装

- Python [`uv`](https://docs.astral.sh/uv/)（用于执行抠图、配音、合成配乐、QA 验收与逐帧渲染脚本）
- 本机安装 Google Chrome 或 Playwright Chromium（开启 WebGL / SwiftShader 渲染）
- 本机安装 `ffmpeg`（脚本默认检索 `PATH` 及 `~/.local/bin/ffmpeg`）

将仓库放入本地 Agent Skill 目录即可使用（例如）：

```bash
cp -r /Users/frank/work/yiyu-works/yiyu-craft-3d ~/.agents/skills/yiyu-craft-3d
```

---

## 快速上手：一键建工程与全自动出片

### 1. 一键初始化离线工程

```bash
uv run python scripts/scaffold.py \
  --out ./examples/my-diorama \
  --title "我的 3D 微缩展台" \
  --craft woodblock \
  --theme yiyu-paper
```

### 2. 全链路自动验收并渲染全部成品（海报 + BGM + 16:9 / 9:16 视频 + GIF）

```bash
uv run --with playwright --with pillow --with numpy python scripts/studio_build.py \
  --project-dir ./examples/yiyu-craft-island \
  --craft woodblock \
  --duration 18 \
  --voice-audio ./examples/yiyu-craft-island/assets/audio/voiceover-island.wav \
  --gif-out ./examples/yiyu-craft-island/outputs/yiyu-island-preview.gif
```

### 3. 本地交互预览

```bash
python3 -m http.server 8765 --directory /Users/frank/work/yiyu-works/yiyu-craft-3d/examples/yiyu-craft-island
```

浏览器访问 `http://127.0.0.1:8765` 即可自由旋转视角并点击顶部 4 工艺按钮切换材质。

---

## 致谢与开源协议

- 3D 纸艺底座与 `templates/core/lib/` 源自 [`xikhar/papercraft`](https://github.com/xikhar/papercraft)
- 多工艺框架与海报/视频脚本基础源自 [`lampooo/handcraft-3d-studio`](https://github.com/lampooo/handcraft-3d-studio)
- 二次研发与工程化升级由 **一鱼 · YIYU®** 完成，完整保留上游版权与说明，详情见 [LICENSE](./LICENSE) 与 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。
