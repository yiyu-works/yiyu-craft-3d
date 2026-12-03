# 3D 立体手工微缩 · 四大手工材质工艺主题全链路配方（Craft Themes）

本 Skill 支持 **4 套从根源上完全不同的手工材质工艺主题**（区别于单纯的灯光/UI 调色板）。选定工艺主题后，**精灵图集生图 Prompt / 纯代码画笔、抠图描边规则、3D 地面底图与建筑质感、灯光桌面配置、离线配乐风格、以及宣传片视觉语言**将全链路切换。

---

## 工艺总览

| Craft ID | 工艺名称 | 视觉标杆 | 适用题材 |
| --- | --- | --- | --- |
| `cardstock` | **水彩卡纸**（默认经典） | [samples/craft-0-watercolor-cardstock.jpg](samples/craft-0-watercolor-cardstock.jpg) | 历史典故、成语故事、传统民间传说、品牌绘本 |
| `papercut` | **镂空纸雕**（光影灯箱） | [samples/craft-1-papercut-lightbox.jpg](samples/craft-1-papercut-lightbox.jpg) | 东方神话、诗词意境、黑曜石夜展、节庆贺岁 |
| `clay` | **黏土毛毡**（定格微缩） | [samples/craft-2-clay-felt-diorama.jpg](samples/craft-2-clay-felt-diorama.jpg) | 亲子绘本、动物寓言、温馨童话、定格动画感故事 |
| `woodblock` | **榫卯木艺**（建筑模型） | [samples/craft-3-woodblock-model.jpg](samples/craft-3-woodblock-model.jpg) | 品牌工坊、建筑空间、产品展台、人文城市微缩 |

> **展示要求**：向用户展示手工工艺供选择时，必须一次性嵌入展示全部 4 张标杆样图（`craft-0-watercolor-cardstock.jpg`、`craft-1-papercut-lightbox.jpg`、`craft-2-clay-felt-diorama.jpg`、`craft-3-woodblock-model.jpg`），缺一不可。

---

## 工艺 0：水彩卡纸（`cardstock`，默认）

参考标杆图：`references/samples/craft-0-watercolor-cardstock.jpg`

### 1. 精灵图集生图 Prompt 规范
- 画风关键词：`hand-painted Chinese children's picture book watercolor illustration, warm paper texture, clean dark-brown ink outlines, vibrant mineral watercolor washes, flat frontal papercraft cutout style, strictly isolated on solid pure magenta #FF00FF background, zero cast shadow, clean grid layout, no text`
- 匾额/碑文一律要求留白，由脚本叠加端正汉字。

### 2. 抠图参数
```bash
uv run --with pillow --with numpy python ~/.agents/skills/handcraft-3d-studio/scripts/extract_sprites.py \
  --craft-style cardstock --config sprite_jobs.json --out-dir ./assets/sprites
```
- 自动保留 `5px` 暖白手剪厚卡纸边（`#f7f0e0`）。

### 3. 3D 场景与材质配方
- **纸片厚度**：`thickness = 0.06 ~ 0.08`，`roughness = 0.88`；
- **建筑画笔**：鳞瓦屋顶、麦草茅屋顶、木筋花窗墙面、波浪叠层远山；
- **桌面与灯光**：暖胡桃木桌 + 柔暖日光/晨光/暮色预设。

---

## 工艺 1：镂空纸雕（`papercut`）

参考标杆图：`references/samples/craft-1-papercut-lightbox.jpg`

### 1. 精灵图集生图 Prompt 规范
- 风格核心：**多层激光精雕镂空纸艺（米白宣纸层 + 朱红/赭红雕花层 + 深棕松柏剪影层）**，边缘极锋利，带精致中式祥云、回纹、花窗镂空孔洞。
- Prompt 模板：
  > `Museum-grade intricate laser-cut papercraft silhouette cutouts for a 3D shadowbox pop-up book. Crafted strictly from layered matte cream-white, deep cinnabar-red, and dark espresso-brown specialty art paper with delicate perforated filigree, cloud scrolls, and lattice cutouts. Crisp flat frontal studio lighting, clean sharp die-cut edges, ZERO drop shadows, arranged neatly in a R×C grid strictly on a uniform solid pure magenta #FF00FF background, no text, no watermark.`
- **关键注意**：所有孔洞/镂空窗格内部必须透出纯品红 `#FF00FF`，这样抠图脚本会自动把所有镂空洞抠成真透明并做去紫溢色，灯光才能真正从镂空处透射并投下雕花阴影！
- **人物五官铁律（严禁无脸白剪影）**：凡含人物的 `papercut` 精灵，Prompt **必须明确要求** `delicate expressive classical Chinese gongbi facial features (clear eyebrows, eyes, nose, mouth, and period-accurate beards/expressions), NEVER blank faceless silhouettes`，抠图后必须放大检查每个人脸五官清晰完整，缺五官即重画。
- **单件彻底独立拆分铁律（严禁合体大背景板）**：人物必须按**单人独立全身立牌**生成（`single standalone full-body figure, zero ground slabs or surrounding trees`），建筑必须为**纯净单体建筑**（`strictly the building only, NO surrounding trees or wide ground`），树木、山石、桥亭、花灯与器物各为独立散件；切忌把多人、树与地台画成一整张卡片。
- **薄切面防双影与通透投影（微缩俯视角适用）**：在 38°–42° 微缩沙盘俯视角下，立牌厚度取 `thickness = 0.026 ~ 0.036`（300g 精致特种纸切边，避免过厚背卡露出黑双影）；立牌正面设为 `castShadow = true, receiveShadow = false`，仅让地面地图长卷接收柔和阴影，确保人物与建筑面容通透明净不被前排阴影遮黑。

### 2. 抠图参数
```bash
uv run --with pillow --with numpy python ~/.agents/skills/handcraft-3d-studio/scripts/extract_sprites.py \
  --craft-style papercut --config sprite_jobs.json --out-dir ./assets/sprites
```
- **严禁加白纸边（自动设置 `rim_px = 0`）**，防止粗白边糊死精致镂空细节。

### 3. 3D 场景、建筑与灯光配方（核心灵魂：暖琥珀背光透射！）
- **地面底图 (`paints-craft.js`)**：底色改为**米白粗纤维特种雕纸 (`#efe3ca`)**，河道改为**镂空层叠波纹线条纸雕**（用多层深浅米白/暖金曲线模拟凹陷水波，而非普通蓝绿水彩），四周点缀朱红雕花纸边层；
- **3D 建筑 (`page-builders.js`)**：
  - 屋顶采用米白锯齿条纹茅草/雕花瓦片，墙体采用**深朱红镂空花格木窗（`alphaTest` 真镂空贴图）**；
  - **必加内部暖灯箱点光源**：在主要建筑内部与远山层叠谷底放置 `THREE.PointLight('#ffbd59', 2.4, 14, 1.4)`，让暖金光线从窗格与层叠山谷背后透射出来！
- **桌面与环境光**：深柚木暗桌面（`deskTint: '#4a2f1d'`, `bg: '#23160e'`），压低正面环境光（`hemiInt: 0.55`），拉强侧逆轮廓暖金光（`rimColor: '#ffcf78', rimInt: 1.35`）与硬朗投影，做出纸雕灯箱的剧场纵深！
- **宣传片转场**：雕花格子窗改用「朱红+米白镂空祥云背光窗」，前景拉幕用巨型多层雕纸祥云与剪影古松。

---

## 工艺 2：黏土毛毡（`clay`）

参考标杆图：`references/samples/craft-2-clay-felt-diorama.jpg`

### 1. 精灵图集生图 Prompt 规范
- 风格核心：**手工超轻黏土（Polymer Clay）+ 针毡羊毛（Needle-felted Wool）定格动画微缩道具**，比例圆润 Q 萌、哑光软陶肌理与细腻指纹/绒毛质感，绝无纸片平涂或黑描边。
- Prompt 模板：
  > `Adorable handmade polymer clay and needle-felted wool miniature figurines and diorama props for a stop-motion storybook (Aardman / Yoshi's Crafted World aesthetic). Chunky rounded cute proportions, soft matte clay with subtle handcrafted fingerprint texture and fluffy wool felt foliage, gentle softbox studio lighting from front-top, NO ink outlines, NO paper border, ZERO cast shadow on background, arranged cleanly in a R×C grid strictly on a uniform solid pure magenta #FF00FF background, no text.`

### 2. 抠图参数
```bash
uv run --with pillow --with numpy python ~/.agents/skills/handcraft-3d-studio/scripts/extract_sprites.py \
  --craft-style clay --config sprite_jobs.json --out-dir ./assets/sprites
```
- **严禁加白卡纸边（自动设置 `rim_px = 0`）**，保留黏土与毛毡柔和自然的真实轮廓；`sprite-card.js` 适当加厚微缩立片（`thickness = 0.12`）并柔和法线强度。

### 3. 3D 场景、灯光与**纯正定格动画动效配方（严禁套用立体纸艺动效！）**
- **动效铁律（核心区隔）**：`clay` **绝不能做成纸片从地面 90° 翻立、60fps 纸偶摇摆、2D 纸片前景拉幕/大花扫镜或双扇推拉花窗/木门**，必须采用纯正 **黏土定格动画（Stop-Motion Claymation，Aardman / LAIKA / 日式羊毛毡定格短片）** 语法：
  1. **12fps 步进抽帧 + 手工捏塑微颤**：在 `addSpritePop(..., { craftStyle: 'clay', stopMotionFps: 12 })` 中自动开启 12fps 拍二时间量化与确定性微幅手捏抖动（Micro Hand-Sculpt Jitter），角色与配件每一拍自带“动画师亲手调整过黏土”的真实手工呼吸感；
  2. **定格 Q 弹生长出场（NO Paper Folding）**：出场时绝不从平躺折起，改为 5 拍离散体积守恒挤压拉伸（`小泥团 → 拉长弹高 1.18× → 压扁回弹 → 稳住`）；优先使用定格专属动作原语 `stop_hop`（离散跳行）、`clay_breathe`（软萌呼吸）、`wiggle_step`（定格歪头/挥爪/舔毛小碎步）；
  3. **棉花球定格炊烟与微缩材质**：草地用羊毛毡纤维噪点草坪，溪水用高光亮面滴胶树脂材质（`roughness: 0.10`），烟雾/水汽使用 `addCottonSmokePuffs()`（默认 12fps 步进上升的蓬松棉球粒子）；
  4. **桌面与灯光**：暖橡木手工桌（`deskTint: '#9c724d'`），柔光箱大面积漫射主光（`hemiInt: 1.12, sunInt: 1.65, sunColor: '#fff4de'`），色彩温暖治愈；
  5. **视频转场与音效（必用 `templates/video/stage-video-stopmotion.example.html`）**：
     - 彻底移除前景 2D 拉幕、巨型贴图斜扫与双扇木窗/花窗；
     - 改用 **定格硬切（Pop Cut + 1 拍微距快门微闪）**、**圆润复古虹膜圈转场（Stop-Motion Iris Wipe）**、**同一摄影棚内实体微距摇移推焦（Macro Dolly）** 与 **逐帧弹现（Pop-on）**；
     - 渲染可传 `--stop-motion-fps 12` 赋予全片统一 12fps 胶片拍二质感（且提速 2.5 倍）；SFX 只使用 `clay_pop`、`felt_brush`、`soft_thud`、`shutter_tick`、`sparkle_chime`，严禁混入翻纸或木窗声。

---

## 工艺 3：榫卯木艺（`woodblock`）

参考标杆图：`references/samples/craft-3-woodblock-model.jpg`

### 1. 精灵图集生图 Prompt 规范
- 风格核心：**椴木胶合板（Basswood）+ 核桃木（Walnut）建筑微缩模型 + 激光切割焦糖色切边（Laser-charred Bevels）**，表面可见天然平行木纹与细腻纤维光泽。
- Prompt 模板：
  > `Architectural basswood and walnut woodblock miniature diorama cutouts with warm laser-cut charred bevels and visible fine woodgrain texture. Clean geometric joinery silhouettes, matte satin varnish, studio tabletop lighting, ZERO drop shadows, arranged neatly in a R×C grid strictly on a uniform solid pure magenta #FF00FF background, no text.`

### 2. 抠图参数
```bash
uv run --with pillow --with numpy python ~/.agents/skills/yiyu-craft-3d/scripts/extract_sprites.py \
  --craft-style woodblock --config sprite_jobs.json --out-dir ./assets/sprites
```
- **零白纸边（自动设置 `rim_px = 0`）**，保留木材切割锐利外轮廓，立体厚度取 `thickness = 0.085 ~ 0.12`。

### 3. 3D 场景、程序化贴图与灯光配方
- **纯代码木纹与画家原语（`craft-artist.js`）**：内置 `getWoodGrainCanvas()` 与 `createWoodblockArtist(w, h)`，可离线生成平行木纹底图、`#3c2112` / `#5a331d` 激光焦边与拼接榫卯线条；
- **桌面与环境光（`stage-scene.js` / `themes.js`）**：暖木桌台与柔暖主光，推荐搭配 `yiyu-paper`（一鱼暖宣策展）或 `scroll`（宣纸古韵）色板；
- **离线配乐（`synth_bgm.py --craft woodblock`）**：采用 D 五声音阶木琴 / 马林巴颗粒音色 + 轻木块击节脉冲，契合建筑模型与品牌工坊展示节奏。
