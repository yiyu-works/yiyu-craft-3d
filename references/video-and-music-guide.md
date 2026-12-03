# 横竖屏电影级宣传片制作与 Pixabay 选歌指南（Mode C）

本指南适用于为任意 **Mode A 交互展台** 或 **Mode B 立体有声书** 直接渲染 **16:9 横屏（1920×1080）**、**9:16 竖屏（1080×1920）**、**3:4（1242×1656）** 或 **1:1（1080×1080）** 电影级短片。

---

## 一、标准四步出片节奏（先 10 秒样片选歌，再出完整版）

切勿一上来就盲目渲染上千帧长片，严格按以下四步推进：

1. **确认画幅、时长与音轨形态**：
   - 用 `AskQuestion` 确认画幅（`16:9` 公众号/B站/YouTube 或 `9:16` 抖音/视频号/小红书）、时长（`10s` 快闪 / `20s` 短视频 / `38s` 完整大片）以及是否叠加口播旁白（默认推荐纯视觉大片：真实乐器 BGM + 精致触感 SFX）。
2. **先出 10 秒高密度样片（仅 SFX 底片）**：
   - 基于 `templates/video/stage-video.example.html` 在项目 `video/stage_10s.html` 中浓缩 3–4 个最佳镜头 + 标志性前景拉幕、扫镜、花窗/帷幕开合与结尾落印；
   - 运行 `scripts/render_video.py --aspect <16:9|9:16> --duration 10 ...` 先生成无 BGM 的 `sample-10s-sfx-only.mp4`（约 25 秒出片）。
3. **Pixabay 免版权多曲风抓取与 10 秒试听选歌闸门（必做）**：
   - **必须向用户提供至少 3 首不同情绪的 Pixabay 免版权无 `Content ID Registered` 音乐**（同时输出原曲 MP3 + 混入 10 秒样片的 3 版试听 MP4），让用户试听拍板；
   - 国风/东方题材直接运行：
     ```bash
     uv run --with playwright --with numpy python ~/.agents/skills/handcraft-3d-studio/scripts/fetch_pixabay_bgm.py \
       --preset chinese-mix \
       --out-dir ./video/music \
       --preview-video ./outputs/sample-10s-sfx-only.mp4 \
       --preview-sfx ./outputs/_work_sample-10s/sfx.wav \
       --preview-out-dir ./outputs/bgm-previews
     ```
   - 科技/童话/治愈/产品品牌题材，先用 `WebSearch` 搜 `site:pixabay.com/music <genre keywords>` 挑 3 首无 Content ID 标记的曲目 URL，传给 `--urls url1 url2 url3` 即可一键抓取、分析前 60s 能量曲线（`music_catalog.json`）并自动混出 3 版 10 秒试听对比片！
4. **按选中曲目能量曲线出完整成片**：
   - 查看 `music_catalog.json` 中选中曲目的 `rms_profile_first_60s`，挑选「前奏清雅 → 中段高潮精准对齐转场推开 → 片尾自然回落」的黄金起始秒 `--bgm-start`；
   - 运行 `scripts/render_video.py` 导出 **带 BGM 完整版 MP4** + **纯净 SFX-only MP4** + **QA 审图联系表**（若用户选择加口播，传入 `--narration ./audio/vo.mp3`，脚本会自动将 BGM 闪避至 `-21 LUFS`、人声稳在 `-15 LUFS`）。

---

## 二、按手工材质工艺分流的视频动效语法（严禁跨工艺乱套！）

### 路线 A：水彩厚卡纸 / 镂空雕纸灯箱（`templates/video/stage-video.example.html`）

1. **工艺质感滤镜与细框**：全屏叠加暖宣纸暗角（或雕纸深蓝灯箱暗角）+ 极细双线边框；
2. **前景巨型剪纸拉幕与扫镜（Silhouette Wipe）**：复用项目 `assets/sprites/` 透明手剪植物/道具放大做开场拉幕与跨幕斜扫转场；
3. **工艺自适应推拉门/花窗转场**：中式题材用朱红雕花木窗，雕纸灯箱自动随 `themes.js` 转为蓝金夜色镂空窗；
4. **确定性逐帧 3D 舞台驱动**：通过 `window.__VIDEO__.seek(sec)` 驱动 `engine.setCamera()` + `engine.renderAtTime()`（Mode B 还可调用 `engine.setTurnPhase()` 实现真实 3D 柔性弯曲翻页）；
5. **9:16 竖屏自动退焦安全区**：自动启用 `distScale = 1.38` 拉远机位并收紧顶部/底部文字避让平台 UI；
6. **克制章印与宏大主标题落印**：结尾对称拉远至全微缩舞台，顶部弹性回弹入主标题牌匾 + 朱印 + 副标。

### 路线 B：黏土羊毛毡定格微缩专属语法（`templates/video/stage-video-stopmotion.example.html`）

> **铁律**：选定 `clay`（黏土毛毡）时，**严禁使用** 俯拍大沙盘桌游视角、2D 纸片拉幕、前景大图斜扫、双扇木窗/雕花门、花哨虹膜圈或翻纸声！必须采用纯正电影级定格动画（参考《雪夜的小灯》）语法：

1. **严格 24fps 容器 + 12fps 拍二抽帧（`--fps 24 --stop-motion-fps 12`）**：主体与画面严格一静一动交替，还原纯正手工逐帧定格质感（自动复用保持帧，渲染速度提快 2.5 倍）；
2. **平视微距三脚架机位 + 浅景深框景（Eye-Level Telephoto `fov = 26°–30°`）**：相机压低至角色视线齐平，前景左右边缘放轻微失焦虚化（`blur(5–6px)`）的毛毡花叶框景，**绝不露出一整块俯拍沙盘底板**；
3. **固定机位微推 + 干净硬切蒙太奇（Static Tripod & Hard Cuts）**：每个镜头像架在微距三脚架上拍摄，仅保留 1–2% 极克制微推，镜头之间通过干脆利落的 **全景 → 特写 → 反打特写 → 双人近景** 电影硬切推进；
4. **标志性「缝线奶油手工卡片」片头/片尾**：暖奶油圆角卡片 + 红棕虚线针脚绕边缝出 + 标题逐字定格敲入（片尾可落「完」字缝线卡片）；
5. **底部极简电影白字幕 + 舒缓温柔配乐**：正片不用夸张综艺花字胶囊，只在底端保留干净小号白字幕 + 极轻克制的定格快门/毛毡轻声 + 温暖钢琴/Lo-Fi/八音盒音乐。

---

## 三、已验证无 Content ID 的 Pixabay 预设曲库

`scripts/fetch_pixabay_bgm.py` 内置 3 套即开即用的免版权国风歌单：
- `--preset chinese-mix`（默认首次盲选推荐）：安静书香 `Moonlit Blossoms` + 轻快民俗 `Chinese Traditional Tune` + 静谧禅意 `Chinese Zen`
- `--preset chinese-serene`（雅致安静）：`Moonlit Blossoms` / `Chinese Bamboo Flute & Guzheng` / `Chinese Zen`
- `--preset chinese-lively`（热闹节庆）：`Chinese Traditional Tune` / `Winding Day` / `Chinese Summer Waves`

---

## 四、`sfx_cues.json` 触感音效踩点格式

```json
[
  { "type": "curtain", "time": 0.08, "gain": 0.90 },
  { "type": "page_turn", "time": 2.35, "dur": 1.30, "gain": 0.92 },
  { "type": "window_close", "time": 4.55, "gain": 0.85 },
  { "type": "window_open", "time": 5.36, "gain": 0.92 },
  { "type": "wipe", "time": 7.85, "gain": 0.90 },
  { "type": "seal_drum", "time": 8.48, "gain": 0.92 }
]
```

支持类型按工艺分流（`render_video.py` 会自动调用 `window.__VIDEO__.getSfxCues()` 拉取角色时间轴自动派生的动作拟音，与 `--sfx-cues` 中的切镜音效自动合并混音）：
- **纸艺 / 雕纸灯箱**：`curtain`、`page_turn`、`wipe`、`window_close`、`window_open`、`seal_drum`、`pop`
- **黏土羊毛毡定格动画 — 转场与落版**：`felt_brush`（羊毛毡轻拂）、`shutter_tick`（微距定格快门/逐字敲入）、`sparkle_chime`（温暖木琴叮咚双音）、`clay_pop`（软萌黏土冒泡）、`soft_thud`（软陶落地）
- **黏土羊毛毡定格动画 — 动作绑定 Foley 拟音（Auto-Foley）**：
  - `paw_step` / `footstep`（小动物/角色踩在毛毡木板上的脚步声，左右脚自动音高交替 + 空间声像 `pan`）
  - `jump_up` / `land_thud`（起跳微弹 + 落地咚哒）
  - `lick_brush`（毛发梳理/舔毛细腻沙沙声）
  - `head_tilt`（好奇歪头轻音）
  - `stretch_creak`（伸懒腰绒布舒展轻响）
  - `purr_hum`（温暖低频猫咪打呼噜声）
  - `soft_meow`（克制可爱的短促小咪点缀）

温柔钢琴/Lo-Fi BGM 下推荐 `--sfx-volume 0.58–0.72`（让走路脚步声与动作拟音清晰可闻但不刺耳）。
