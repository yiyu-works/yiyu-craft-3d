# 3D 立体有声绘本 · 7 大色彩主题体系指南

`templates/themes.js` 内置 **7 套经过实拍验证的大师级色彩主题**，网页绘本与 1080p 宣传片共享同一份配置：一键联动 **3D 桌面材质色、Three.js 天光/主光/补光/轮廓光/暖灯色温、电影色彩分级、UI 纸卡/朱印色板、以及同色系 SVG 雕花格子窗**。

## 7 大内置主题速查表

| Theme ID | 中文名 | 视觉气质 | 推荐适用题材 |
| --- | --- | --- | --- |
| `xuan-classic` | **宣纸古韵** | 暖胡桃木桌 + 暖宣纸 + 朱红烫金雕花窗 | 历史故事、传统民间典故、国风绘本（默认） |
| `qinglv-shan` | **青绿山水** | 《千里江山图》石青石绿 + 深青石木桌 + 青玉鎏金窗 | 神话传说、诗词典故、仙侠山水游记 |
| `ink-jiangnan` | **水墨江南** | 徽派粉墙黛瓦 + 淡墨留白宣纸 + 一抹朱红印章 | 文人雅事、成语哲理、东方诗意短片 |
| `starry-night` | **星夜奇幻** | 午夜靛蓝天鹅绒 + 琥珀暖灯与金色流萤 + 夜蓝鎏金窗 | 晚安睡前故事、魔法童话、星空冒险 |
| `sakura-pastel` | **樱粉绘本** | 奶油蜜桃樱木桌 + 柔雾低反差马卡龙粉 + 奶白樱粉窗 | 低幼亲子童话、动物寓言、温暖治愈故事 |
| `dunhuang-mural` | **敦煌壁画** | 莫高窟矿物朱砂赭红 + 泥金夕阳暖光 + 孔雀石绿点缀 | 西游记、山海经、大漠传奇、丝路神话 |
| `nordic-forest` | **北欧森林** | 鼠尾草绿 + 浅橡原木桌 + 清透林间晨光 | 格林/安徒生童话、动物寓言、自然科普 |

## 在绘本网页与宣传片中的用法

1. **在 `story-data.js` 中设置默认主题**：
   ```js
   export const BOOK_META = {
     title: '司马光砸缸',
     seal: '司',
     defaultTheme: 'qinglv-shan', // 可填以上任意 7 个 Theme ID
   };
   ```
2. **网页端实时切换**：
   - `templates/index.html` 顶部栏内置了「🎨 主题」下拉色卡，用户阅读时可随时一键实时切换 7 大主题；
   - 也支持通过 URL 参数直达指定主题，例如 `index.html?theme=dunhuang-mural` 或 `index.html?theme=ink-jiangnan`。
3. **宣传片一键同步同色系**：
   - `templates/video/stage-video.example.html` 与 `templates/poster/stage-poster.example.html` 自动读取 URL 参数 `?theme=<id>`（或 `shots.json` 中的 `theme`），将 3D 灯光、桌面、电影分级、宣纸边框、SVG 雕花格子窗、竖排章印与结尾牌匾同步切换为对应主题；
   - 用同一套 3D 场景甚至可以直接批量出不同主题风格的宣传片变体：
     ```bash
     --stage-url "http://127.0.0.1:8765/<project>/promo/stage.html?theme=ink-jiangnan"
     ```
4. **跨页翻页不冲掉主题打光**：
   - 在 `templates/popup-book.js` 中，只要设置了非 `xuan-classic` 的自定义主题，翻页完成回调会自动维持当前主题打光与桌面色温，不会在翻页时跳回默认暖黄光。
