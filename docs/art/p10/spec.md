# P-10 · UI 套件 v2 贴图 13 槽位（冒险者公会像素前端）

- **状态**：2026-12-24 完成，待总调度复核（分支 `art/p-10-ui-kit-v2`，基准 `origin/main` `f8d76b5`，含 P-09b `hall.png` 小修；PR #55 https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/55）。
- **派单**：`msg_664e1ef63719`（D-026，P-02 批 1 合并后开工）；为 T-018 任务公告栏面板 v2 的 13 个 `--skin-*` 槽位交付正式贴图。
- **范围**：新增 `src/assets/ui/v2/` 26 PNG（13× 1× + 13× @2x）+ `ui-kit.json`；新增 `docs/art/p10/{palette-ui-v2.json,spec.md,ui-kit-preview.png}`；新增生成脚本 `docs/art/tools/build_p10_ui_kit.py`。未改业务代码/测试/文案，未改 `src/style.css`（`:root` 13 个 `--skin-*` 默认 none 已由 T-018 预置），未改 `ref/` 与其它 P-0x 资产。
- **参考边界**：`ref/bulletin-board-ui-ref-2.png` 只作本地只读风格/构造参考，未复制/描摹/打包/入库；13 件均为原创像素重绘（仅 `crest.png` 复用本仓库自产 P-09 `docs/art/p09/board-crest.png` 48×48 → 24×24 NEAREST 重采样）。资产内无文字、无 logo、无真实品牌/货币符号。
- **可复现**：`python docs/art/tools/build_p10_ui_kit.py`（Pillow；固定色板、无随机；重跑重写 26 PNG + ui-kit.json + 调色板 + 预览板）。

## 1. 色板 palette-ui-v2.json（24 色，新增 0）

- 文件：`docs/art/p10/palette-ui-v2.json`；`version=ui-v2`、`count=24`、`max=24`、`newColors=[]`。
- 组成：**std16**（取自 `docs/art/character-library/palette-p02v2.json` 的 `std24`）+ **supplement8**（同文件补齐）；13 件使用色并集 = 24 色，无板外色；未动用“新增 ≤8 深蓝/绛紫/墨绿”额度。
- 24 色：`#080606 #120B0A #1C1413 #271B18 #34211C #412923 #4C3027 #57382E #613E32 #6D4537 #85553E #A06C54 #B38670 #D0AE96 #F0D4BC #EEDFCD #9CBB72 #5B7F4A #3E63B0 #253D73 #D9A94E #B04A3E #6A58A0 #7FD6FF`
- 单件用色 5–19 色（≤24）；alpha 唯一值 `{0,255}`，无半透明/AA；`@2x` 均为 1× 逐像素 2×2 NEAREST 放大。

## 2. 13 槽位（文件名固定；1× 逻辑尺寸 + @2x）

| 槽位文件 | 1× 尺寸 | @2x 尺寸 | slice | stretch | 色数 | 用途 |
|---|---|---|---|---|---|---|
| `panel-frame.png` | 48×48 | 96×96 | 16 | xy（九宫格双向拉伸） | 14 | 公告栏木框（九宫格面板/木框容器） |
| `card-paper.png` | 48×48 | 96×96 | 16 | xy（九宫格双向拉伸） | 6 | 任务纸卡（九宫格） |
| `btn-gold.png` | 32×32 | 64×64 | 12 | xy（九宫格双向拉伸） | 6 | 金色主按钮（查看详情/发布悬赏） |
| `btn-blue.png` | 32×32 | 64×64 | 12 | xy（九宫格双向拉伸） | 5 | 蓝色主按钮（接取任务） |
| `tab-on.png` | 48×20 | 96×40 | — | x（仅水平拉伸） | 5 | 选中 Tab |
| `tab-off.png` | 48×20 | 96×40 | — | x（仅水平拉伸） | 5 | 未选中 Tab |
| `chip-on.png` | 40×16 | 80×32 | — | x（仅水平拉伸） | 5 | 选中分类 chip |
| `chip-off.png` | 40×16 | 80×32 | — | x（仅水平拉伸） | 6 | 未选中分类 chip |
| `close-x.png` | 16×16 | 32×32 | — | false（固定，整数倍最近邻） | 5 | 右上关闭 ✕（透明底图形） |
| `crest.png` | 24×24 | 48×48 | — | false（固定，整数倍最近邻） | 5 | 标题条盾徽（可复用 P-09 纹章重采样） |
| `cat-code.png` | 40×40 | 80×80 | — | false（固定，整数倍最近邻） | 19 | 任务卡类别插画：代码（电脑） |
| `cat-art.png` | 40×40 | 80×80 | — | false（固定，整数倍最近邻） | 19 | 任务卡类别插画：美工（调色盘+画笔） |
| `icon-quill.png` | 16×16 | 32×32 | — | false（固定，整数倍最近邻） | 8 | 羽毛笔小图标（标题/元信息装饰） |

## 3. 实测清单（字节 / sha1）

| 槽位 | 1× 字节 | 1× sha1 | @2x 字节 | @2x sha1 |
|---|---:|---|---:|---|
| `panel-frame.png` / `panel-frame@2x.png` | 732 | `51431f9bdd1b6af2949cde2bd8b8f6f1d2e2891c` | 976 | `d50cc59bb96664c95442e658abbaa74b060bf7f1` |
| `card-paper.png` / `card-paper@2x.png` | 368 | `dd8492138260d95f67476098057f8b30e91b6504` | 581 | `f78f9b76b0b39b591349a369ae16fdf0198b98a0` |
| `btn-gold.png` / `btn-gold@2x.png` | 237 | `accfbdcc56ca8c1a1492d040adb910ca68000a20` | 375 | `eaf60d662cc0938df8e1f6119ad56ca7b8b9523f` |
| `btn-blue.png` / `btn-blue@2x.png` | 232 | `06890c764c868d165b3e56cf67ecc9819542eeaf` | 363 | `bd17827a6d2920388229a8788d2563c0a0bf744b` |
| `tab-on.png` / `tab-on@2x.png` | 204 | `8232570c4c3296bc1aa72b084e58620e7612404e` | 282 | `b0f60eda2a8a94014b1ca8bd3c2f44bbb0e74870` |
| `tab-off.png` / `tab-off@2x.png` | 214 | `7cb6dc8941e5ab25937437e166c527089eb90158` | 286 | `dc546781a54176a3f8ac302dd102017701e470de` |
| `chip-on.png` / `chip-on@2x.png` | 195 | `65058c1df1f9a30a2da4ec84d85f8fbfa0e2c20f` | 270 | `49072a21f00f9fae1b1e99bb5a3e5c69b66dc59a` |
| `chip-off.png` / `chip-off@2x.png` | 203 | `1fbddb7be8776b90bb72e2abf1e46f0481095eea` | 274 | `631090e1dc401ac6a2db544c393677e1c1dbd9d3` |
| `close-x.png` / `close-x@2x.png` | 240 | `0ec84484ef95142f0acaf85f99cae649ddc6b4dc` | 327 | `6a664e57ab3e4f9582c079609f00f8df75d874db` |
| `crest.png` / `crest@2x.png` | 357 | `01acc22b9546990014ea6cfe30587d6f7ac9a2e4` | 440 | `d27a5e4823d9c11295e28d6c69188fc2a9ea2934` |
| `cat-code.png` / `cat-code@2x.png` | 795 | `2161a0685917bda353cd06fbf7809bdc54eb0436` | 992 | `4474cf6fbd140b757ea1753c370b7a3584900252` |
| `cat-art.png` / `cat-art@2x.png` | 1,017 | `3a0ee76b3c040b90dc13249cd9d0ee8d41c1dac2` | 1,216 | `9cd0af2cd46a353d41912941bf3062d270e1b9c8` |
| `icon-quill.png` / `icon-quill@2x.png` | 239 | `871c52090940bfa105565cdc7d3e474bf2a14379` | 359 | `32361d9c3616dde08bca83eddb62ae55a487b926` |

- 26 PNG 合计：1× **5,033 B** + @2x **6,741 B** = **11,774 B**。
- `src/assets/ui/v2/ui-kit.json`：4,112 B，sha1 `24c245ce9d9bb423dde27c8c0366d47b8856bed8`。
- `docs/art/p10/palette-ui-v2.json`：666 B，sha1 `3d6c0751426f1c407925cfc0df4ab94cb2956af7`。
- `docs/art/p10/ui-kit-preview.png`：1440×1024，**173,619 B**（≤300 KB），sha1 `51a61b657d906da44cd3077fad039c334623f964`。

### ui-kit.json 结构

顶层：`version`、`basePath`（`src/assets/ui/v2/`）、`scale2xSuffix`（`@2x`）、`palette`（调色板路径）、`paletteCount`（24）、`assets`（13 项，槽位顺序）。每项字段固定为 `{file, w, h, slice?, stretch?, palette}`：
- `file`：1× 文件名；@2x 文件名 = 在 `.png` 前插 `@2x`；`w/h` 为 1× 逻辑像素。
- `slice`：仅 4 件九宫格有（1× 逻辑像素；@2x 使用时乘 2 得 32 / 24）。
- `stretch`：`"xy"` = 九宫格双向拉伸；`"x"` = 仅水平拉伸（中段列恒定）；`false` = 固定尺寸、只做整数倍最近邻。
- `palette`：该件实际使用色（按 palette-ui-v2 规范顺序，全部 ⊆ 24 色）。

## 4. 九宫格 / 拉伸安全（脚本实测）

- `panel-frame.png`、`card-paper.png` slice=16；`btn-gold.png`、`btn-blue.png` slice=12。角块（0..slice）保留木框铆钉 / 纸卡卷角等细节；**四边中段沿拉伸轴逐行/逐列恒色**（脚本校验 top/bottom 每行在 x∈[slice,w-slice) 全相等；left/right 每列在 y∈[slice,h-slice) 全相等），任意宽高拉伸无断缝。
- fill 区：`panel-frame` 16×16 中心为 2×2 重复的 8 px 木板/木纹周期；`card-paper` 为 8 px 纸面点纹周期；按钮中心 8×8 纯色；脚本验证 fill 存在 ≤8 px 周期，可平铺无断裂。
- `tab-on/off`、`chip-on/off`：`stretch:"x"`，x∈[3,w-4) 的中间列逐列逐像素相同（上/下/边饰只落在角块）；仅水平拉伸，高度按原 20 / 16 px 使用。
- `close-x`、`crest`、`cat-code`、`cat-art`、`icon-quill`：`stretch:false`，仅整数倍最近邻缩放，不参与非等比拉伸。
- 2×：全部 13 件 @2x 与 1× 逐像素等于 2×2 NEAREST；alpha 0/255；无 AA 半透明。

## 5. 逐件设计说明（原创像素重绘）

- **panel-frame.png** 48×48（slice16）：深木色同心倒角边框（外墨线→木梁高光/渐变→内凹暗线→金内线与嵌边），四角 6×6 金铆钉（4×4 斜角高光，深色垫圈）；中心 8 px 竖板木纹（`#34211C` 底 + 板缝 + 节疤点）。
- **card-paper.png** 48×48（slice16）：米白纸面 `#EEDFCD` + 8 px 淡点纹；左上受光（`#D0AE96` / `#F0D4BC`）右下投影（`#B38670` / `#D0AE96`）；TL/BL/BR 2 px 像素圆角，TR 为 6 px 卷角（切角 + 双层内折高光/阴影）。
- **btn-gold.png** 32×32（slice12）：金面 `#D9A94E`，顶/左 `#F0D4BC` 1 px 高光，底/右 4 px 琥珀到深木阴影（`#A06C54`→`#85553E`→`#4C3027`），3 px 像素圆角；建议叠深色文字 `#271B18`（未烘焙文字）。
- **btn-blue.png** 32×32（slice12）：宝蓝面 `#3E63B0`，顶/左 `#7FD6FF` 1 px 高光，底/右 4 px 深海军蓝阴影 `#253D73`，墨线 `#080606`，3 px 圆角；建议叠米白文字 `#F0D4BC`。
- **tab-on.png / tab-off.png** 48×20：选中金面（上高光/下双行暖阴影）与未选深木面（`#34211C` 面 + `#613E32` 顶饰），顶部 3 px / 底部 2 px 像素圆角；仅水平拉伸，文字由前端叠加。
- **chip-on.png / chip-off.png** 40×16：同色系迷你筛选片（选中金 / 未选深木），3 px 全角圆角，仅水平拉伸。
- **close-x.png** 16×16：透明底纯图形 ✕（不烤按钮底板）；12×12 对角 X（2 px 斜臂），1 px 墨线 `#120B0A`，金 `#D9A94E` 身、左上 `#F0D4BC` 高光、右下 `#A06C54` 暗面，上端米白闪点；16×16 交付（8×8 为允许下限）。bbox (1,1)–(14,14)。
- **crest.png** 24×24：本仓库自产 P-09 `board-crest.png` 48×48 直接 NEAREST 半采样；金边盾（`#D9A94E`）+ 海军蓝底 `#253D73` + 宝蓝高光 `#3E63B0` + 金鸢尾 + 米白闪点 `#EEDFCD` + 墨线 `#080606`；5 色，轮廓完整无碎边。
- **cat-code.png** 40×40：与 cat-art 同族的圆角方形类别牌（墨线 + 1 px 金框 + 海军蓝底 + 底部木桌面）；米色 CRT 显示器（`#D0AE96` / 高光 `#F0D4BC` / 阴 `#B38670`），屏幕 `#1C1413` 内用 moss/forest/gold/cyan 抽象代码条（无字符）与金光标；支架/底座、桌面米色键盘（两行按键点 + 空格键）、电源绿点。
- **cat-art.png** 40×40：同族框/底/木桌面；浅木色画家调色盘（`#D0AE96` 面、`#EEDFCD` 高光、`#B38670`/`#A06C54` 暗面、墨线），右下海军蓝拇指孔（透底色 + 深孔沿）；5 个 4×3 圆角颜料团（crimson / gold / forest / royal / robe，带高光/暗面）；桌面横放画笔（浅木笔杆、米白金属箍、金刷毛 + 尖端 crimson 颜料）。
- **icon-quill.png** 16×16：透明底斜向羽毛笔（左下金笔尖 → 右上羽尖），米白羽片（`#EEDFCD` / `#F0D4BC` / `#D0AE96` / `#B38670`）、棕色羽轴 `#85553E`、金笔尖 `#D9A94E` + 高光/暗面、1 px 墨线；bbox (1,2)–(14,14)。

## 6. 预览板 `docs/art/p10/ui-kit-preview.png`

- 1440×1024，**173,619 B**（≤300 KB），sha1 `51a61b657d906da44cd3077fad039c334623f964`。
- ① 九宫格拉伸演示：把 `panel-frame.png` 拉到 200×230 逻辑、按 2× 展示，内部实贴 crest / close-x / tab-on/off / chip-on/off / card-paper / cat-art / icon-quill / btn-gold / btn-blue 及示例文字，验证 9-slice 与拉伸件组合效果。
- ② 切片示意：panel-frame / card-paper / btn-gold / btn-blue 各 4× 放大，蓝虚线标出 slice 边界；旁列九宫格与拉伸规则。
- ③ 13 槽位 @2x 原尺寸一览（= 1× 的严格 2× 放大；逐件文件名/尺寸/slice/stretch/字节）。
- ④ 调色板 24 色色票 + hex 标签（std16 + supplement8 顺序）。板内全部文字均为预览标注，贴图资产内无文字。

## 7. 自检 / 边界

- 生成脚本运行：`items 13 problems 0`、`ALL OK`；13×1× + 13×@2x 文件均落 `src/assets/ui/v2/`；`ui-kit.json` 13 项字段完整；并集 24 色 ⊆ palette-ui-v2 ⊆ palette-p02v2（0 新增）。
- `pnpm verify`（tsc + vitest + vite build）：**17 文件 240 用例 PASS**（本次只新增静态素材/文档/生成脚本；`dist` 不含 UI 贴图接线，待前端换肤小 PR）。
- 未改 `src/` 业务代码/测试/文案/`ref/`；未改 `src/style.css`（确认 T-018 的 13 个 `--skin-*` 默认 none 仍在）；未改其它 P-0x 资产；未部署。
- `git diff --check` 通过；台账（TASKS/PROGRESS/HANDOFF/LICENSES）已登记。
- **下一步**：待总调度复核合并；随后前端按 `ui-kit.json` 接线 13 槽位（@2x 使用 slice×2），并完成 T-020 面板验收。
