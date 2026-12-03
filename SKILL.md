---
name: yiyu-craft-3d
description: "一鱼 3D 手工微缩视觉创作工坊（基于 handcraft-3d-studio 升级）。支持四大手工材质工艺（水彩卡纸 cardstock、镂空纸雕 papercut、黏土毛毡 clay、榫卯木艺 woodblock）与 9 套策展色板，全离线 Three.js r187 运行，一次建景即可通过 studio_build.py 自动完成双端 WebGL QA 验收并全链路输出：(A) 交互式 3D 微缩场景网页、(B) 多页 3D 立体有声绘本、(C) 16:9 横屏与 9:16 竖屏宣传片、(D) 高清海报与小红书 3:4 套图。"
---

# Yiyu Craft 3D · 一鱼 3D 手工微缩视觉创作工坊

本 Skill 将 **「手工材质工艺内核」** 与 **「终端交付形态」** 解耦，只需一次 3D 手工建景，即可无缝派生 4 种专业交付物，并内置离线 Three.js r187、程序化立体声配乐与一键全流程构建验收管线：

| 交付形态 | 适用场景 | 复用模板与工具 |
| --- | --- | --- |
| **Mode A · 交互式 3D 微缩展台 / 滚动长卷网页** | 单幕交互展台（支持顶部 4 工艺切换）或**多章节垂直滚动长卷沙盘** | `templates/core/` + `templates/scene/` + `scripts/scaffold.py` |
| **Mode B · 多页 3D 立体有声绘本** | 历史典故、儿童寓言、连续多章节交互有声故事书 | `templates/core/` + `templates/storybook/` + `scripts/generate_narration.py` |
| **Mode C · 横竖屏电影级宣传片** | 16:9（公众号/B站/YouTube）或 9:16（抖音/视频号/小红书）宣传片与预览 GIF | `templates/video/` + `scripts/synth_bgm.py` + `scripts/render_video.py` |
| **Mode D · 高清海报与小红书 3:4 套图** | 1242×1656 小红书图文套图、16:9 横版海报、9:16 竖版封面 | `templates/poster/` + `scripts/render_posters.py` |

四大内置手工材质工艺主题（详见 `references/craft-styles.md`，含同构图实拍标杆）：
1. **`cardstock`**（水彩卡纸 · 剪纸立体书）— 温暖宣纸水彩 + 5px 暖白手剪边 + 3D 折叠结构
2. **`papercut`**（镂空纸雕 · 光影灯箱）— 深邃景深 + 内部暖琥珀背光 + 0px 锐利镂空边缘
3. **`clay`**（黏土毛毡 · 定格微缩）— 软陶质感 + 羊毛毡草地 + 棉花球炊烟 + 0px 实体厚片 + 12fps 拍二
4. **`woodblock`**（榫卯木艺 · 建筑模型）— 椴木/胡桃木平行纹理 + 激光切割焦边 + 0px 锐利切边，适合品牌工坊与建筑空间展示

---

## 核心铁律（Hard Rules）

1. **先问清形态与工艺，再动工**：在明确交付形态（可多选组合）和手工工艺主题前，不直接生成资产。
2. **策划/分镜确认闸门**：任何资产生成前，先给出视觉方案/分镜/机位清单，经用户明确确认后再开始生图与写代码。
3. **单件彻底独立拆分、清晰五官与精灵质检铁律**：
   - **严禁把多个人物、树木、器物与地台合成一整块大背景板**：人物一律按**单人独立全身立牌**生成，建筑为**纯净单体建筑**，树木、山石、桥亭、花灯与器物均为独立散件，各自拥有独立的 `(x, z)` 地面坐标、投影与微动效；
   - **人物五官清晰铁律（严禁无脸白剪影）**：任何工艺（含 `papercut`）中的人物都必须具备清晰五官神态；
   - **双模式精灵管线**：
     - **有生图工具环境**：使用 `#FF00FF` 纯品红底批量生图，严禁 AI 直接画汉字（牌匾留白后用系统字体绘制）；抠图必须传 `--craft-style <cardstock|papercut|clay|woodblock>` 并目检 `_qa_grid.png`；
     - **无生图工具 / 100% 纯代码模式**：自动切换到 `references/procedural-craft-sprites.md` 与 `templates/core/craft-artist.js`（含 `createCardstockArtist`、`createPapercutArtist`、`createClayArtist`、`createWoodblockArtist`）绘制质感贴图。
4. **物理防呆与工艺动效分流**：严守 `references/scene-craft-rules.md` 全部铁律；`clay` 严禁套用立体纸艺 90° 翻折与翻纸声；注意 Three.js `MeshStandardMaterial.map` 若使用透明斑点 Canvas 贴图须先合成在不透明底色上（参考 `examples/yiyu-craft-island/scene-builder.js`）。
5. **离线优先配乐与选歌/试听工作流**：
   - 支持纯离线运行 `scripts/synth_bgm.py --craft <cardstock|papercut|clay|woodblock>` 直接合成 48kHz 立体声工艺专属配乐；若联网且用户需要实录感配乐，也保留 `scripts/fetch_pixabay_bgm.py`。
   - 配音支持免 Key 的 `edge-tts`（`references/samples/voices/audition.html` 试听页）与 `Fish Audio`。生成配音后推荐采用与 `examples/yiyu-craft-island/assets/audio/voice-segments.json` 一致的分段静音对齐方案，确保口播区间精准对齐画面分幕。
6. **真浏览器双端 WebGL 实拍验收与零报错**：
   - 依赖内置离线 `templates/core/vendor/three/`（Three.js r187），禁止引用外网 CDN；
   - 使用 `scripts/qa_studio.py` 或 `scripts/studio_build.py`（自动启停 `ThreadingTCPServer` 并带 `Cache-Control: no-store`），验证桌面 `1280×800` 与手机 `390×844` 零报错、零横向溢出、`pixelStdDev` 非空画面，并在交付前用 `Read` 目检所有海报与视频 `*_qa_grid.jpg`。

---

## 标准 6 步工作流

### Step 1：需求拆解与关键选择

若用户指令尚未明确关键项，询问或确认：
1. **交付形态（支持多选组合）**：Mode A（交互 3D 展台）/ Mode B（立体有声绘本）/ Mode C（16:9 & 9:16 宣传片）/ Mode D（海报 & 小红书 3:4 套图）。
2. **手工材质工艺主题（单选，默认可运行中一键切换）**：向用户展示全部 **4 张同构图标杆样图**（缺一不可）：
   - `cardstock`：`references/samples/craft-0-watercolor-cardstock.jpg`
   - `papercut`：`references/samples/craft-1-papercut-lightbox.jpg`
   - `clay`：`references/samples/craft-2-clay-felt-diorama.jpg`
   - `woodblock`：`references/samples/craft-3-woodblock-model.jpg`
3. **（选 Mode B/C 时）配音引擎**：保留 `edge-tts`（推荐免 Key，支持分段对齐拼接）与 `Fish Audio` 原名。

### Step 2：视觉策划与分镜/机位规划

读取 `references/craft-styles.md`、`references/scene-craft-rules.md` 与 `references/themes-guide.md`（9 套主题，含 `yiyu-paper` 与 `obsidian-museum`），给出简洁的舞台结构、分幕节奏、机位清单与文案大纲，确认后再开工。

### Step 3：一键初始化离线工程与精灵/音频资产

使用 `scripts/scaffold.py` 一键搭好带离线 Three.js r187、`project.json`、`stage-scene`、`poster`、`video` 模板的工程目录：

```bash
uv run python scripts/scaffold.py \
  --out ./examples/<project> \
  --title "<项目标题>" \
  --craft <cardstock|papercut|clay|woodblock> \
  --theme yiyu-paper
```

- 按需生成精灵（AI 生图 + `extract_sprites.py`，或纯代码 `craft-artist.js`）；
- 生成口播 WAV（`generate_narration.py` 或分段 `edge-tts` 对齐）与离线工艺 BGM（`synth_bgm.py`）。

### Step 4：完善 3D 场景、海报镜位与宣传片分幕

- 编辑 `<project>/scene-data.js` 与 `<project>/scene-builder.js` 完成可交互 3D 微缩场景（建议参考完整示范 `examples/yiyu-craft-island/`）；
- 编辑 `<project>/poster/shots.json` 规划 4–6 张高清海报或小红书 3:4 套图；
- 编辑 `<project>/video/stage-video.html` 与 `video/sfx_cues.json` 对齐分幕切换（支持 `?craft=` 运行时切换不同工艺展示，或单工艺深度演绎）。

### Step 5：一键全链路验收与出片（`studio_build.py`）

使用 `scripts/studio_build.py` 自动完成「静态服务 + 双端 WebGL QA + 批量海报 + 离线 BGM + 16:9 / 9:16 MP4 + 预览 GIF」：

```bash
uv run --with playwright --with pillow --with numpy python scripts/studio_build.py \
  --project-dir ./examples/<project> \
  --craft <woodblock|cardstock|papercut|clay> \
  --duration 18 \
  --voice-audio ./examples/<project>/assets/audio/voiceover.wav \
  --gif-out ./examples/<project>/outputs/<project>-preview.gif
```

> 也可单独执行 `scripts/qa_studio.py`、`scripts/render_posters.py`、`scripts/synth_bgm.py`、`scripts/render_video.py` 分步调试。

### Step 6：视觉与音频抽检交付

1. 用 `Read` 目检 `outputs/posters/_qa_grid.jpg`、`*_16x9_qa_grid.jpg`、`*_9x16_qa_grid.jpg` 与核心单张封面，确认无穿模、无文字遮挡、纹理清晰；
2. 用 `ffmpeg -af volumedetect` 核查音轨正常且 `max_volume <= 0 dB`；
3. 向用户清楚汇报已完成内容、已验证结果与未验证项。
