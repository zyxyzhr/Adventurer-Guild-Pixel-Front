# P-11 · 公会看板娘素材（立绘抠图 + 像素正/侧/待机）规范

## 1. 来源与边界

- **派单**：总调度 `msg_6a657a1384d9`（三段式规格）与 `msg_ce1b4104f4ea`（PR #60 合并后开工）；分支 `art/p-11-receptionist`，基准 `origin/main` `8f50b66`。
- **立绘来源**：产品负责人提供的 `ref/看板娘.jpg`（1024×1536 RGB）。仅在本地只读，**未复制进仓库、未打包、未改画风**；交付的 `portrait.png` 只做「烘焙灰白棋盘格假透明 → 真透明」的抠图与 PNG 体积优化，人物线稿/配色/构图原样保留。
- **像素来源**：按产品负责人提供的 `ref/看板娘像素.jpg`（左正面、右朝右侧面）做 40×56 逐像素**原创重绘**，不是缩放或采样 AI 像素图；`ref/` 两图均不入库、不随包分发。`ref/` 目录未改动。
- **原创 / 许可**：像素稿与立绘抠图为项目交付素材，作者「像素美术师（AI 助手，Orca 项目）」，随仓库 MIT 许可分发；无外部链接素材、无新增字体/logo/真实品牌。像素用色 18 色全部来自 `docs/art/character-library/palette-p02v2.json` 32 色板，**未新增颜色**。
- **运行契约（T-023 参考）**：`src/assets/npc/receptionist/{portrait.png,front.png,side.png,idle.png,meta.json}`；`copySrcAssets` 已递归复制整个 `src/assets/`，本轮未改 `src/` 业务代码/测试/文案。

## 2. 立绘抠图 `portrait.png`

| 项 | 值 |
| --- | --- |
| 文件 | `src/assets/npc/receptionist/portrait.png`（检查板 `docs/art/p11/portrait-check.png`） |
| 尺寸 / 模式 | 1024×1536 RGBA 8-bit，透明底 |
| 体积 | **407,751 B**（目标 ≤600 KB；PNG 量化后 RGBA 重存） |
| 色数 | 138 色（PIL `quantize(colors=256, FASTOCTREE, dither=NONE)` 后重存 RGBA，实际使用 138 色） |
| alpha | 仅 0 / 255（无半透明） |
| 不透明像素 | 434,999 px（27.66%），内容 bbox (239,15)–(915,1526) |
| 边界检查 | 4-邻接透明边界 4,986 px；亮中性灰白（chroma≤25 且 bright≥150）= **0**；过亮（bright≥220）= **0**；深色描边/发丝/裙摆/靴轮廓保留 |
| sha1 | `ead8d54ee08a4b3fbada94772fa1ba65c1a38b13` |

**抠图方法**：以中性灰白棋盘格（chroma≈0、bright≥150）的连通域判定背景（最大域全画面背景；面积≥200 的非高光副块 → 头发/手臂间缝隙也判背景）；随后按边缘色度/亮度阈值 `(ch≤32 & br≥148) | (ch≤45 & br≥175)` 多轮剥离灰白边像素，保留深色墨线与主体。检查板 `portrait-check.png` 把抠图分别贴在深木 `#2a1f1e` 与纸 `#F0C08A` 底，并对发丝/发箍、衣袖/衣摆、裙摆荷叶边、短靴四处做 1:1 局部对照。

## 3. 像素规范（40×56 / 2× 最近邻）

| 文件 | 尺寸 | 内容 | 体积 | sha1 |
| --- | --- | --- | --- | --- |
| `src/assets/npc/receptionist/front.png` | 80×112（2×） | 正面待机帧 A | 1,574 B | `79e94fbcf0f4eac2cd22861d71e532489de323ae` |
| `src/assets/npc/receptionist/side.png` | 80×112（2×） | 朝右侧面待机 | 1,491 B | `39e42b7c8cf8c434604a0fbdfb8199dbe81e0b83` |
| `src/assets/npc/receptionist/idle.png` | 160×112（2×） | 待机 2 帧横向：A（睁眼）\\|B（眨眼） | 1,931 B | `1af596d1cf2a935ce300d328823764118a7107e0` |
| `docs/art/p11/front-1x.png` | 40×56（1×） | 正面 1× 逻辑稿 | 1,399 B | `df0fdd6b880c1ecf97df958a28662ac6c628adea` |
| `docs/art/p11/side-1x.png` | 40×56（1×） | 侧面 1× 逻辑稿 | 1,410 B | `c9183df68dc9c75c3b3639359b0a2b40e26af622` |
| `docs/art/p11/idle-1x.png` | 80×56（1×） | 待机 2 帧 1×：A\\|B | 1,639 B | `1492e66ce0d3e77ef0f4319c3ae0379ec784cbf4` |

**硬规格（全部已断言）**：

- 逻辑画布 40×56；锚点 **(20,55)**；**第 55 行透明**；主体 bbox：front (4,5)–(33,54)，side (4,5)–(34,54)，idle A/B 同 front；全部 ⊆ x4..35 / y5..54。
- alpha 仅 0/255；2× 为严格 2×2 最近邻（`front/side/idle` 与 1× 逐像素检验通过）。
- 用色 **18 色**，全部 ⊆ `palette-p02v2` 32 色板；外轮廓墨线 `#080606`；未新增颜色。18 色：`#080606 #120B0A #1C1413 #271B18 #34211C #412923 #4C3027 #57382E #613E32 #6D4537 #795E52 #85553E #A06C54 #B38670 #D0AE96 #EEDFCD #F0D4BC #D9A94E`。
- 5 层结构（自下而上）：**底色 / 阴影 / 高光 / 发饰或围裙 / 线稿**。
- **待机 2 帧**：`idle.png` 横向 2 帧（每帧 80×112 @2×；1× 为 80×56），帧 A 与 `front` 逐像素相同；帧 B 为眨眼帧，A/B 1× 差异 **22 px**，bbox (15,17)–(24,20)，仅限眼部/上眼睑，无身体抖动；`fps=4`、`loop=true`、每帧 250 ms（元数据记录）。
- 造型：棕长发 + 深棕发箍/侧后蝴蝶结 · 白衬衫 + 棕马甲 + 金扣腰带 · 米色围裙（下摆小纹章）· 棕长裙 + 米色荷叶边 · 棕短靴 + 腰侧小包；正面/侧面造型一致、眼睛带 1px 高光、比例与现有 19 角色一致（40×56 同体系）。

## 4. `.pxo`（5 层 × 2 帧，可逐帧编辑）

- 文件：`docs/art/p11/receptionist.pxo`，8,930 B，sha1 `4a677ec5b51d5ab8df642c75918a841aaa5cd8a7`；pxo_version 8，40×56，fps 4。
- 层（自下而上）：底色 / 阴影 / 高光 / 发饰或围裙 / 线稿；帧 1 = 待机 A（= `front` 逐像素），帧 2 = 待机 B（眨眼）；每帧 5 层 cel 独立可改。
- 验证（Pixelorama **v1.2.5-stable CLI** 重开导出，非仅文本描述）：
  - `--spritesheet --frames 1-2 --scale 1` → 与 `docs/art/p11/idle-1x.png` 逐像素一致；
  - `--spritesheet --frames 1-2 --scale 2` → 与 `src/assets/npc/receptionist/idle.png` 逐像素一致；
  - `--export --scale 1` / `--scale 2` 的帧 1 输出（`_0001.png`）→ 分别与 `front-1x.png` / `front.png` 逐像素一致；帧 2 与 idle 帧 B 一致。
- 说明：`.pxo` 由确定性分层脚本构建（pxo_version 8），未声称在 GUI 内手工改像素；可编辑性与导出一致性以上述 Pixelorama CLI 重开结果为准。

## 5. 元数据 / 对比板

- `src/assets/npc/receptionist/meta.json` 与 `docs/art/p11/meta.json`（同字节）：`id=receptionist`、`displayName=看板娘·艾琳`、anchor、bbox、palette_used、idle 2 帧规格、全部文件 bytes/sha1、分层与来源说明。
- `docs/art/p11/receptionist-compare.png`（1440×900 RGB，165,601 B，sha1 `e1bcf39f99b9067dfdac9addd3a888dd99833de1`）：正面/侧面/待机 1×↔2×↔4×、待机 A\\|B 4×、深木 `#2a1f1e` / 纸 `#F0C08A` 小样、18 色色票、规格与自检数字；**未嵌入 `ref/` 参考裁切**（遵守「参考图不入库」）。「定稿裁切」对照只在本地看，板面以 1×/2×/4× 定稿自检替代。
- `docs/art/p11/portrait-check.png`（1440×820 RGB，351,367 B，sha1 `b253928af62da874e3fac05f108ba8a7a3c94022`）：深木/纸底全身 + 4 处 1:1 边缘局部 + 自检数字/许可来源说明。

## 6. 自检结果

- 像素断言（PIL/numpy）：front/side/idle A/B 尺寸 40×56、alpha {0,255}、第 55 行全透明、bbox ⊆ x4..35/y5..54、18 色 ⊆ 32 色板、2× 严格最近邻、idle A/B 差异 22 px 且限眼部、5 层合成 = 1×；全部 PASS。
- `receptionist.pxo`：Pixelorama v1.2.5-stable CLI 重开导出 1×/2× 与入库 PNG 逐像素一致（0 差异）；帧 1 = `front.png`（0 差异）。
- 立绘：1024×1536 RGBA、407,751 B、alpha {0,255}、138 色、边界亮中性灰白 0、过亮 0；绕 `ref/` 未改。
- `pnpm verify`：PASS（18 文件 248 用例；见 PR/提交说明）。
- `check_roster_sheets.py`：本轮未改 `src/assets/characters/` 名册，故不适用（未冒用其结果）。

## 7. 未做 / 后续

- 未改业务代码/测试/文案/`src/style.css`/其它 P-0x 素材/`ref/`；未部署；P-05 量产继续冻结。
- 运行时接线（在大厅显示看板娘 `front/side/idle` 与立绘 `portrait`）由前端按 T-023 契约另开代码任务完成。
