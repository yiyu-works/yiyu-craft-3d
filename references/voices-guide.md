# 配音引擎与推荐音色指南

`scripts/generate_narration.py` 统一支持 **edge-tts** 与 **Fish Audio** 两种配音后端，均按段落独立合成、自动缓存、去首尾静音、自然停顿拼接、`ffmpeg loudnorm` 响度标准化，并实测每段准确开始时间写入 `assets/audio/manifest.json`（`paraStartsSec`），保证网页 100% 音字同步高亮。

---

## 方案对比与选型提示（Step 1 必须向用户说明）

### 1. `edge-tts`（免 Key，开箱即用）
- **配置门槛**：**零配置，无需 API Key**，联网即可通过 `uv run --with edge-tts` 直接运行。
- **优点**：完全免费、速度快、稳定不限额、吐字清晰标准，非常适合快速制作与日常迭代。
- **推荐中文儿童绘本音色（均已预置试听 MP3）**：
  - `zh-CN-YunjianNeural`：**温暖稳重故事叔叔**（默认推荐）。语气温和有磁性，非常适合历史成语、传统启蒙故事（如《孟母三迁》《司马光砸缸》《曹冲称象》）。推荐语速 `--rate -4%`。
    - 预置试听：`~/.agents/skills/handcraft-3d-studio/references/samples/voices/edge-yunjian-uncle.mp3`
  - `zh-CN-XiaoxiaoNeural`：**亲切温柔绘本姐姐**。自然细腻、亲和力强，适合睡前故事、亲子共读、童话寓言。推荐语速 `--rate -5%`。
    - 预置试听：`~/.agents/skills/handcraft-3d-studio/references/samples/voices/edge-xiaoxiao-sister.mp3`
  - `zh-CN-XiaoyiNeural`：**轻快活泼童趣女声**。声音清脆有活力，适合低幼动物故事、趣味科普。推荐语速 `--rate -2%`。
    - 预置试听：`~/.agents/skills/handcraft-3d-studio/references/samples/voices/edge-xiaoyi-lively.mp3`
  - `zh-CN-YunxiNeural`：**清朗阳光叙事男声**。干净利落、富有少年感，适合成长冒险、少年英雄故事。推荐语速 `--rate -3%`。
    - 预置试听：`~/.agents/skills/handcraft-3d-studio/references/samples/voices/edge-yunxi-youth.mp3`

#### 选声前试听工作流与分支引导
1. **第一步选引擎（锁定原名，禁止意译）**：向用户弹窗询问配音引擎时，必须保留 `edge-tts` 和 `Fish Audio` 原名（`edge-tts（免费免 Key，微软神经网络语音，推荐）` / `Fish Audio（拟人情感更强，需本机配置 FISH_API_KEY）` / `仅保留文字（无需配音）`），**严禁改写成「内置中文朗读」「默认语音」**；
2. **若用户选了 `edge-tts`（先开试听页，再弹窗选声音）**：
   - 在消息正文使用固定小标题 **`edge-tts 配音试听`** 展示 4 个音色说明与路径；
   - **解决 Codex / IDE 无法直接播放 `.mp3` 的问题**：主动为用户打开内置离线试听页 `~/.agents/skills/handcraft-3d-studio/references/samples/voices/audition.html`（macOS 可直接执行 `open ~/.agents/skills/handcraft-3d-studio/references/samples/voices/audition.html`，或在 Codex 中通过内置浏览器打开），用户点一下即可真听见 4 种音色对比；
   - 紧接着**再弹出一次音色选择弹窗**让用户在 4 个推荐声音中四选一；
   - 如用户想用当前故事首句现合成试听，可执行：
     ```bash
     uv run --with edge-tts python ~/.agents/skills/handcraft-3d-studio/scripts/generate_narration.py \
       --audition-dir ./outputs/voice-auditions \
       --audition-text "这里填入当前故事第一句台词。"
     ```
3. **若用户选了 `Fish Audio`（自动检测并引导配置 Key）**：
   - 先检查环境变量 `FISH_API_KEY` 与 `.env`；若未配置，向用户清晰给出配置步骤：
     1. 登录 [fish.audio](https://fish.audio/) → 进入 **API Keys** 页面创建并复制密钥；
     2. 在当前项目或工作区根目录的 `.env` 文件中写入 `FISH_API_KEY="你的密钥"`（或在终端执行 `export FISH_API_KEY="你的密钥"`）；
     3. 确认是否使用默认推荐绘本音色 `974cff79957e4b96b13256d90df4ff11`，或提供自己的 `reference_id`。
   - 等待用户配置好并回复确认后，再运行 `generate_narration.py --engine fish`。

### 2. `Fish Audio`（拟人情感更细腻，需配置 Key）
- **配置门槛**：**必须配置 `FISH_API_KEY`**。
  - 获取方式：登录 [fish.audio](https://fish.audio/) 在 API Keys 页面创建密钥。
  - 配置方式（任选其一，脚本会自动按顺序读取）：
    1. 终端环境变量：`export FISH_API_KEY="你的密钥"`
    2. 当前项目或工作区 `.env` 文件中写入：`FISH_API_KEY=你的密钥`
    3. 命令行参数传入：`--api-key "你的密钥"`（注意切勿写入提交代码）
- **优点**：真人级呼吸感、停顿与叙事温度，儿童故事感染力极强。
- **推荐参数与音色**：
  - 模型：`--model s2.1-pro`
  - 语速：`--speed 0.96`
  - 默认验证推荐音色：`--voice 974cff79957e4b96b13256d90df4ff11`（温暖柔和的绘本讲述人声，已在《孟母三迁》全书 13 页验证通过）
  - 用户也可以直接提供任意自己喜欢的 Fish Audio `reference_id`。

---

## 通用朗读剧本 JSON 格式（`narration_script.json`）

传递给 `scripts/generate_narration.py` 的剧本文件采用如下极简格式：

```json
[
  {
    "page": 1,
    "spoken_title": "孟母三迁。",
    "paragraphs": [
      "战国时期，鲁国有一个小男孩，名叫孟轲。他的父亲很早就去世了，母亲靠织布维持家里的生活，独自将他抚养长大。",
      "孟轲从小就聪明伶俐，对身边的事物充满了好奇。无论看到别人做什么，他总喜欢仔细观察，然后学着别人的样子做。",
      "孟母十分疼爱自己的孩子，希望他将来能够成为一个有学问、有品德的人。"
    ]
  },
  {
    "page": 2,
    "spoken_title": null,
    "paragraphs": [
      "起初，孟轲和母亲住在一片墓地附近。",
      "那里十分安静，周围长满了树木和野草……",
      "每当这个时候，小孟轲就会跑到门外……"
    ]
  }
]
```

> 注意：
> - 仅第 1 页填写 `"spoken_title": "故事名。"`，第 2 页起一律填 `null`；
> - `paragraphs` 中移除视觉注音括号（如把 `孟轲（kē）` 写为 `孟轲`）；
> - 末页改编注脚不要放入 `paragraphs`。
