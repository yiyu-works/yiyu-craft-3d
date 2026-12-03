# 高清海报与小红书 3:4 套图批量导出指南（Mode D）

基于同一套已建好的 3D 手工微缩场景（Mode A `stage-scene.js` 或 Mode B `popup-book.js`），无需重新生图，直接用 `templates/poster/stage-poster.example.html` + `scripts/render_posters.py` 批量无损直出高清海报与小红书多图图文套图。

---

## 一、支持画幅与像素规格

| `--aspect` 预设 | 分辨率（px） | 适用渠道 |
| --- | --- | --- |
| **`3:4`（默认）** | **`1242 × 1656`** | 小红书高清图文封面与内页套图 |
| `16:9` | `1920 × 1080` | 公众号横版大图、B站/YouTube 视频封面、发布会主视觉 |
| `9:16` | `1080 × 1920` | 手机壁纸、抖音/视频号竖版海报、朋友圈长图 |
| `1:1` | `1440 × 1440` | 方形专题卡片、Instagram / 知识星球配图 |

---

## 二、小红书 3:4 套图黄金结构（建议 4–6 张）

1. **第 1 张（高点击封面）**：
   - 使用完整大景深俯拍视角（`camera: [0, 15.8, 27.5]`，保证 3:4 竖幅把微缩建筑群居中完整框住）；
   - 顶部放「朱红小角标 + 主标题牌匾 + 黑色描金副标题胶囊」，底部留给完整微缩世界，**不要在封面堆大段文字**。
2. **第 2–(N-1) 张（分镜/卖点/科普卡片）**：
   - 机位拉近至具体建筑或角色特写（如 `camera: [6.5, 9.2, 16.5]`），顶部仅保留极简小 kicker 徽章，底部放宣纸圆角叙事卡片（`captionHeading` + 2–3 行精炼正文 `captionBody`）+ 右下角 `02 / 05` 页码角标。
3. **最后 1 张（纯净无字视觉 / 收尾金句）**：
   - 可选 `clean: true` 导出一张零文字纯净 3D 手工大片，供用户二创或做壁纸/公众号头图；或放全篇总结金句卡。

---

## 三、`shots.json` 配置示例

在项目下新建 `poster/stage.html`（复制 `templates/poster/stage-poster.example.html`）与 `poster/shots.json`：

```json
[
  {
    "name": "01-cover",
    "aspect": "3:4",
    "page": 0,
    "time": 2.4,
    "camera": [0, 16.5, 28.5],
    "target": [0, 1.2, 0.2],
    "fov": 36,
    "theme": "xuan-classic",
    "align": "center",
    "kickerSeal": "手作 3D",
    "kickerText": "可交互微缩世界",
    "sealChar": "迁",
    "title": "孟母三迁",
    "subtitle": "把古画做成能翻页的 3D 立体书",
    "pageBadge": "01 / 04"
  },
  {
    "name": "02-detail",
    "aspect": "3:4",
    "page": 5,
    "time": 3.1,
    "camera": [4.2, 11.8, 22.0],
    "target": [0, 1.0, 0.4],
    "fov": 35,
    "theme": "xuan-classic",
    "align": "left",
    "kickerSeal": "第二篇章",
    "kickerText": "青石集市",
    "captionHeading": "闹市里的鳞瓦商铺与叫卖声",
    "captionBody": "每一片屋瓦与角色立牌都带真实光影投影，鼠标轻点还能触发机关动作。",
    "pageBadge": "02 / 04"
  },
  {
    "name": "03-clean-keyvisual",
    "aspect": "16:9",
    "page": 11,
    "time": 2.8,
    "camera": [0, 14.5, 22.8],
    "target": [0, 1.4, 0.2],
    "theme": "blue-green",
    "clean": true
  }
]
```

---

## 四、一键批量出图与审图命令

```bash
uv run --with playwright --with pillow python ~/.agents/skills/handcraft-3d-studio/scripts/render_posters.py \
  --stage-url "http://127.0.0.1:8765/<project>/poster/stage.html" \
  --shots ./poster/shots.json \
  --out-dir ./outputs/posters
```

脚本会逐张导出高清无损 PNG，并自动在 `./outputs/posters/_qa_grid.jpg` 生成拼图总览。**交付前必须用 `Read` 目检 `_qa_grid.jpg` 及封面单图**，确认文字无遮挡主体、机位构图居中平衡、色调干净后再交稿。
