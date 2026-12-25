# 角色资产库（P-02 v2）

状态：**启用（2026-12-24，产品负责人批准 R1C1 为标准人物并入库）**；R2A 批 1（第 1 行 C2–C6）已验收通过并合并（PR #45 → main `67d3866`）；R2A 批 2（第 2 行 C1–C6）已验收合并（PR #46 → main `192dbc1`）；**P-02 v3（D-026）标准人物 3×3 行走 sheet 垂直样张已交付待评审（见文末）**。
依据：`docs/DECISIONS.md` D-025（Q1–Q9 裁决 + 产品负责人标准人物复核）、`docs/art/p02-spec.md` v2.0、`docs/art/style-guide.md` §1.4/§2.2。

## 目录约定

```
docs/art/character-library/
  README.md                     本文件（资产库索引 / 色板 / 命名）
  WORKFLOW.md                   标准角色逐像素重绘 SOP（后续角色照此执行）
  palette-p02v2.json            32 色共享角色色板（机读）
  standard-r1c1/                基准条目：R1C1 人类冒险者（标准人物）
    p02v2_r1c1_human-adventurer.pxo       Pixelorama 5 层源文件（已实际编辑保存）
    p02v2_r1c1_human-adventurer.png       1× 40×56 RGBA
    p02v2_r1c1_human-adventurer_2x.png    2× 80×112 NEAREST
    p02v2_r1c1_standard-compare.png       定稿裁切 ↔ 1× ↔ 8× 对照板（≤300 KB）
    meta.json                             尺寸/锚点/色数/分层/文件 sha1/Pixelorama 记录
  r2a-r1c2-human-ponytail-adventurer/   R2A 批 1 条目：C2 棕发马尾人类冒险者
  r2a-r1c3-blue-coat-adventurer/        R2A 批 1 条目：C3 黑发蓝衣冒险者
  r2a-r1c4-elf-green-cloak/             R2A 批 1 条目：C4 金发精灵
  r2a-r1c5-dwarf-brown-beard/           R2A 批 1 条目：C5 矮人
  r2a-r1c6-orc-red-loincloth/           R2A 批 1 条目：C6 兽人
  r2a-r2c1-brown-hair-adventurer/        R2A 批 2 条目：C1 棕发男冒险者
  r2a-r2c2-long-black-hair-adventurer/   R2A 批 2 条目：C2 黑长发女冒险者
  r2a-r2c3-silver-ponytail-adventurer/   R2A 批 2 条目：C3 银发马尾女冒险者
  r2a-r2c4-blond-short-hair-adventurer/  R2A 批 2 条目：C4 金短发男冒险者
  r2a-r2c5-blue-scarf-adventurer/        R2A 批 2 条目：C5 蓝围巾冒险者
  r2a-r2c6-red-scarf-adventurer/         R2A 批 2 条目：C6 红围巾冒险者
    （每目录含 <name>.pxo / .png / _2x.png / _compare.png / meta.json，schema 同 standard-r1c1）
  r2a-row1-compare.png          R2A 批 1 第 1 行 6 角色总览对比板（1680×860，247,633 B，≤300 KB）
  r2a-row2-compare.png          R2A 批 2 第 2 行 6 角色总览对比板（1680×860，220,653 B，≤300 KB）
```

后续角色（R2A 19 整身；P-02 v3 的 3 视角×3 帧行走 sheet 见文末）在评审草案通过后按同一 schema 建 `standard-*` / 条目；运行时落库 `src/assets/characters/roster/` 见文末（本轮已落 12 个前视 + 标准人物 sheet 样张）。

## 标准条目：R1C1（human-adventurer）

| 项 | 值 |
| --- | --- |
| 角色 | 定稿第 1 行第 1 个（棕发白衫褐裤） |
| 画布 / 网格 | 40×56 逻辑像素；角色 26×50 格，位于 x7..32、y5..54 |
| 主体 bbox | (7,5)–(33,55)（右/下不含，即 x7..32、y5..54），≤32×50 |
| 锚点 | 脚底中心 (20,55)（连续坐标）；第 55 行透明 |
| 颜色 | 24 色，全部为下表 01–24；alpha 仅 0/255；无抗锯齿 |
| 分层 | 线稿 371 / 底色 213 / 阴影 195 / 高光 96 / 道具 141 px（层名固定：线稿/底色/阴影/高光/道具） |
| 源文件 | `p02v2_r1c1_human-adventurer.pxo` 8,120 B sha1 `239973ddfb2748e299580fcb4950038a1bf2bee9`（Pixelorama v1.2.5-stable，pxo_version 8） |
| 1× PNG | 2,505 B sha1 `25f667642f070dbaf909046f19c1cb1a6eb1be53` |
| 2× PNG | 2,751 B sha1 `489adeb9dce5b8c02c579fb26ba87bff73509914`（2×2 最近邻） |
| 对照板 | 111,393 B sha1 `33b90208eeb4c7549658306c0fb4ec75f9d05d65` |
| 许可 | 项目原创逐像素重绘；定稿图 `ref/characters-final-sheet-20261224.png` 仅本地参考，不入库不打包 |

Pixelorama 实际操作记录：脚本生成 preedit `.pxo` → Pixelorama v1.2.5-stable 打开 → 选「高光」层 → 吸管取 ivory `#EEDFCD` → 铅笔在 (13,30)、(27,32) 补 2 px → Ctrl+S 保存 → CLI 重新打开导出 1×/2×（2× 块校验通过）。详见 `meta.json`。

## R2A 批 1（第 1 行 C2–C6，已验收合并）

按 `WORKFLOW.md` 逐格重绘：定稿裁切 → 逐格取样（中位数）→ 量化到 32 色角色板（单角色 22–24 色）→ 5 层 preedit `.pxo` → Pixelorama v1.2.5-stable 实际编辑 2 px 并 Ctrl+S → CLI 导出 1×/2× → 自检。每目录命名 `r2a-r1c{N}-{slug}/`，含 `<name>.pxo` / `.png` / `_2x.png` / `_compare.png` / `meta.json`。

| 角色 | 目录 | 网格 → bbox | 色数 | 分层 px（线稿/底色/阴影/高光/道具） | `.pxo` B | 1× B | 2× B | 对比板 B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R1C2 棕发马尾人类冒险者 | `r2a-r1c2-human-ponytail-adventurer/` | 31×50 → (5,5,36,55) | 22 | 409/289/212/88/44 | 8,092 | 2,400 | 2,711 | 93,431 |
| R1C3 黑发蓝衣冒险者 | `r2a-r1c3-blue-coat-adventurer/` | 26×49 → (7,6,33,55) | 24 | 362/292/213/89/11 | 7,785 | 2,261 | 2,566 | 98,907 |
| R1C4 金发精灵 | `r2a-r1c4-elf-green-cloak/` | 29×48 → (5,7,34,55) | 24 | 372/207/150/62/249 | 7,867 | 2,448 | 2,651 | 96,884 |
| R1C5 矮人（棕胡须/甲） | `r2a-r1c5-dwarf-brown-beard/` | 32×36 → (4,19,36,55) | 24 | 308/233/170/70/70 | 7,509 | 2,308 | 2,411 | 75,552 |
| R1C6 兽人（绿肤獠牙/红腰布） | `r2a-r1c6-orc-red-loincloth/` | 32×46 → (4,9,36,55) | 24 | 360/189/138/57/306 | 7,945 | 2,391 | 2,632 | 87,844 |

- **行总览对比板**：`r2a-row1-compare.png`（1680×860，247,633 B，sha1 `6af9ae230efba419a59895d449a11b3d8380c163`）——R1C1–R1C6 六列，定稿裁切 ↔ 1× 重绘（整数倍 NEAREST）↔ 4× 画布最近邻；文字为系统微软雅黑 + PIL `fontmode="1"` 零抗锯齿。
- **Pixelorama 编辑记录（每角色 2 px，「高光」层）**：C2 (16,45)/(14,46) `#D0AE96 → #F0D4BC`；C3 (15,22)/(25,23) `#D0AE96 → #F0D4BC`；C4 (13,18)/(14,18) `#F0D4BC → #D9A94E`；C5 (15,30)/(25,30) `#D0AE96 → #F0D4BC`；C6 (16,24)/(25,24) `#D0AE96 → #F0D4BC`。编辑后 `.pxo` 5 层名/顺序保留（线稿/底色/阴影/高光/道具），回读差异仅这 2 px。
- **自检**：每角色 40×56 RGBA；alpha 仅 0/255；色数 22–24 且全部 ⊆ 32 色角色板；bbox 在 x4..35 / y5..54；第 55 行透明；2× 80×112 为 2×2 最近邻；`.pxo` 重开导出成功且 5 层合成 = 导出 1×。详见各目录 `meta.json`。
- **状态**：已验收通过（2026-12-24，PR #45 合并 main `67d3866`）；未写 `src/assets/characters/`。批 2 已按计划制作。

## R2A 批 2（第 2 行 C1–C6，待评审）

按 `WORKFLOW.md` 逐格重绘第 2 行 6 个角色（每角色 24 色）：定稿裁切 → 逐格取样（中位数）→ 量化到 32 色角色板 → 5 层 preedit `.pxo` → Pixelorama v1.2.5-stable 实际编辑 2 px 并 Ctrl+S → CLI 导出 1×/2× → 自检。目录命名 `r2a-r2c{N}-{slug}/`，含 `<name>.pxo` / `.png` / `_2x.png` / `_compare.png` / `meta.json`。

| 角色 | 目录 | 网格 → bbox | 色数 | 分层 px（线稿/底色/阴影/高光/道具） | `.pxo` B | 1× B | 2× B | 对比板 B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R2C1 棕发男冒险者（白衫/棕背带） | `r2a-r2c1-brown-hair-adventurer/` | 26×48 → (7,7,33,55) | 24 | 335/287/209/89/33 | 7,789 | 2,344 | 2,652 | 98,713 |
| R2C2 黑长发女冒险者（白衫/深裙） | `r2a-r2c2-long-black-hair-adventurer/` | 31×49 → (4,6,35,55) | 24 | 387/349/255/108/32 | 7,956 | 2,402 | 2,639 | 87,451 |
| R2C3 银发马尾女冒险者 | `r2a-r2c3-silver-ponytail-adventurer/` | 29×49 → (5,6,34,55) | 24 | 379/322/236/100/28 | 7,735 | 2,233 | 2,522 | 100,446 |
| R2C4 金短发男冒险者 | `r2a-r2c4-blond-short-hair-adventurer/` | 25×46 → (7,9,32,55) | 24 | 305/256/187/80/42 | 7,166 | 1,973 | 2,304 | 96,550 |
| R2C5 蓝围巾冒险者（深发/金耳饰） | `r2a-r2c5-blue-scarf-adventurer/` | 25×48 → (7,7,32,55) | 24 | 353/253/184/78/85 | 7,472 | 2,030 | 2,401 | 96,381 |
| R2C6 红围巾冒险者（深发） | `r2a-r2c6-red-scarf-adventurer/` | 26×49 → (7,6,33,55) | 24 | 345/247/181/77/128 | 7,688 | 2,175 | 2,480 | 97,873 |

- **行总览对比板**：`r2a-row2-compare.png`（1680×860，220,653 B，sha1 `c829be7d2b4e7d1f0056daaf1532a0d0db943533`）——R2C1–R2C6 六列，定稿裁切 ↔ 1× 重绘（整数倍 NEAREST）↔ 4× 画布最近邻；文字为系统微软雅黑 + PIL `fontmode="1"` 零抗锯齿。
- **Pixelorama 编辑记录（每角色 2 px，「高光」层）**：C1 (18,32)/(22,32) `#795E52 → #EEDFCD`；C2 (13,32)/(18,34) `#795E52 → #EEDFCD`；C3 (22,17)/(24,17) `#795E52 → #EEDFCD`；C4 (14,32)/(16,32) `#795E52 → #EEDFCD`；C5 (13,35)/(26,34) `#D0AE96 → #F0D4BC`；C6 (13,35)/(28,35) `#D0AE96 → #F0D4BC`。吸管取色分别为 `#EEDFCD`（C1–C4）/ `#F0D4BC`（C5–C6）；编辑后 `.pxo` 5 层名/顺序保留，回读差异仅 2 px。
- **自检**：每角色 40×56 RGBA；alpha 仅 0/255；色数 24 且全部 ⊆ 32 色角色板；bbox 在 x4..35 / y5..54；第 55 行透明；2× 80×112 为 2×2 最近邻；`.pxo` 重开导出成功且 5 层合成 = 导出 1×；C4 金发归底色/阴影/高光，道具层只保留腰扣/皮带/靴/护腕。详见各目录 `meta.json`。
- **状态**：待产品负责人评审；未写 `src/assets/characters/`。通过后继续 R2A 第 3 行 C1–C7（含长剑/法杖/弓/紫袍/铁甲/兜帽）。

## P-02 v2 角色 32 色共享色板

结构：**标准取样 24 色（01–24，来自 R1C1 定稿实测）+ 补充 8 色（25–32，供非人类/装备/魔法）**；单角色 ≤24 色，全 ∈ 本表。  
本表由产品负责人 2026-12-24 复核标准人物后确认，取代 D-025 原「P-01 16 核心 + 16 扩展」草案；P-03/P-04/P-05/P-06/P-07 仍保持 P-01 16 色 v1。

| 槽 | hex | 来源 / 用途 |
| --- | --- | --- |
| 01 | `#010100` | 标准取样 · 最深描边 |
| 02 | `#050303` | 标准取样 · 描边/眼 |
| 03 | `#080606` | 标准取样 · 外轮廓墨线 |
| 04 | `#0A0706` | 标准取样 · 深暗部 |
| 05 | `#120B0A` | 标准取样 · 深阴影 |
| 06 | `#1C1413` | 标准取样 · 发/轮廓暗部 |
| 07 | `#271B18` | 标准取样 · 发暗 |
| 08 | `#242125` | 标准取样 · 深灰蓝暗 |
| 09 | `#34211C` | 标准取样 · 深棕 |
| 10 | `#312C33` | 标准取样 · 深灰蓝 |
| 11 | `#412923` | 标准取样 · 棕暗 |
| 12 | `#4C3027` | 标准取样 · 棕 |
| 13 | `#48342E` | 标准取样 · 暖棕暗 |
| 14 | `#393842` | 标准取样 · 裤子深灰蓝 |
| 15 | `#57382E` | 标准取样 · 棕中 |
| 16 | `#613E32` | 标准取样 · 棕中亮 |
| 17 | `#6D4537` | 标准取样 · 皮革棕 |
| 18 | `#85553E` | 标准取样 · 皮革亮 |
| 19 | `#795E52` | 标准取样 · 暖灰棕 |
| 20 | `#A06C54` | 标准取样 · 肤色暗/皮革亮 |
| 21 | `#B38670` | 标准取样 · 肤色中暗 |
| 22 | `#D0AE96` | 标准取样 · 布/肤中间调 |
| 23 | `#F0D4BC` | 标准取样 · 肤色亮 |
| 24 | `#EEDFCD` | 标准取样 · 象牙白（白衫） |
| 25 | `#9CBB72` | 补充 · 苔绿（兽人肤色） |
| 26 | `#5B7F4A` | 补充 · 森林绿（披风/兜帽） |
| 27 | `#3E63B0` | 补充 · 皇家蓝（铠甲/布料主） |
| 28 | `#253D73` | 补充 · 皇家蓝暗 |
| 29 | `#D9A94E` | 补充 · 金发/金属金 |
| 30 | `#B04A3E` | 补充 · 绯红（围巾/饰） |
| 31 | `#6A58A0` | 补充 · 法袍紫 |
| 32 | `#7FD6FF` | 补充 · 魔法青（宝珠/魔法点） |

机读版本：`docs/art/character-library/palette-p02v2.json`。旧 32 色方案（16 核心 + 16 扩展）已作废，不得再用于 P-02 v2 自检。

## 命名与登记

- 角色条目：`p02v2_r{行}c{列}_{slug}`（行/列按定稿 3 行 6/6/7 顺序，如 `p02v2_r3c5_blue-knight`）。
- 每角色文件：`.pxo`、`.png`（40×56）、`_2x.png`（80×112）、对照板 `*_compare.png`（≤300 KB）、`meta.json`（色数、bbox、图层像素数、sha1、Pixelorama 记录）。
- 新角色入库前必须：跑 `WORKFLOW.md` 自检 + 在 LICENSES 登记 + 更新本 README 条目表。
- 生产流程（v2 存档；R2B 37 层变体已由 D-026 取消）：~~R2A 整身 → R2B 37 层变体~~ → R3 落盘 `src/assets/characters/`（另派）→ P-05 量产恢复。**现行流程见 `docs/art/p02-spec-v3.md`：19 定稿预设 + 3 视角×3 帧行走 sheet；样张通过后 R2A 批 3（第 3 行 7 个）→ 其余 18 个行走 sheet（6/6/6）。**

## P-02 v3 垂直样张 · standard-r1c1 3×3 行走 sheet（D-026，待评审）

- 规范：`docs/art/p02-spec-v3.md`；`p02-spec.md` v2.0 的 R2B 变体部分已被取代，其余 v2.0 规格继续有效。
- 新文件（`standard-r1c1/`）：
  - `standard-r1c1.pxo` 33,182 B sha1 `86a13766…`：Pixelorama v1.2.5-stable，9 帧 × 5 层（线稿/底色/阴影/高光/道具），帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB，fps 8。
  - `sheet-1x.png` 5,442 B sha1 `28c99720…`：120×168 RGBA；列=待机/迈步A/迈步B，行=正面/背面/右侧（朝右；左向镜像）。
  - `compare.png` 185,201 B sha1 `39868f59…`：1440×900，定稿裁切 ↔ 3×3 放大 + 逐帧 bbox/规格；≤300 KB。
  - `meta.json` 4,213 B sha1 `3a87141806b3…`：追加 `walk` 块（帧 bbox/循环/色数/哈希）。
- 实测：9 帧 bbox `[7,5,33,55]`（front/back 6 帧）与 `[6,5,34,55]`（side idle）/ `[6,5,35,55]`（side step A/B）；全部在 x4..35 / y5..54，第 55 行透明；24 色 ⊆ 32 色角色板；alpha 仅 0/255；2× sheet `sheet.png` 240×336 为 1× 严格 2×2 最近邻；帧 0（正面待机）与已批准 R2A R1C1 1× 逐像素相同；`.pxo` 每帧 5 层合成 = 对应 1× tile。
- 运行时落库（`src/assets/characters/`）：`roster.json`（12 个定稿角色：id/显示名/row/col/race/outfit/hair/detail/job/front/sheet/walkReady）、`roster/<id>/front.png`（12 张 80×112 2×，合计 30,720 B）、`roster/<id>/meta.json`（12 个）、`roster/standard-r1c1/sheet.png`（240×336，2× 样张）+ 该目录 `meta.json` 的 `walk` 块。新增角色 = 加目录 + 在 `roster.json` 的 `characters[]` 追加条目，零硬编码。
- 复核修正（2026-12-24）：背面 row1 stepA/B 补双腿交替（A 抬画面右脚 / B 抬画面左脚 2 px，裤脚/靴随动）+ 双臂 1 px + 发尾 ±1 px；其余 8 帧逐像素未变；rebase main `a6a1f20`，`pnpm verify` 17 文件 236 用例。
- 未做：R2A 批 3（第 3 行 7 个前视）、其余 18 个行走 sheet、P-09 场景（另分支 `art/p-09-scene-kit-v2`）、style-guide 回写（待 v3 评审通过）。

## P-02 v3 行走 sheet 批量第 1 批（D-026，6 角色，分支 `art/p-02-v3-walk-batch1`，PR #53）

接在 `standard-r1c1` 样张之后的首批量产：第 1 行剩余 5（`r2a-r1c2-human-ponytail-adventurer`、`r2a-r1c3-blue-coat-adventurer`、`r2a-r1c4-elf-green-cloak`、`r2a-r1c5-dwarf-brown-beard`、`r2a-r1c6-orc-red-loincloth`）+ 第 2 行 C1（`r2a-r2c1-brown-hair-adventurer`）。

| 角色 | 1× sheet B | `.pxo` B | roster `sheet.png` B | `compare.png` B | 色数 |
| --- | --- | --- | --- | --- | --- |
| `r2a-r1c2-human-ponytail-adventurer` | 5,072 | 31,592 | 8,072 | 163,296 | 22 |
| `r2a-r1c3-blue-coat-adventurer` | 4,996 | 31,403 | 8,361 | 176,627 | 24 |
| `r2a-r1c4-elf-green-cloak` | 5,907 | 32,274 | 8,150 | 176,004 | 24 |
| `r2a-r1c5-dwarf-brown-beard` | 5,588 | 30,712 | 7,937 | 143,487 | 24 |
| `r2a-r1c6-orc-red-loincloth` | 5,389 | 32,307 | 8,631 | 159,144 | 24 |
| `r2a-r2c1-brown-hair-adventurer` | 5,089 | 31,390 | 8,206 | 175,811 | 24 |

- 合计：`.pxo` 189,678 B（六件 9 帧×5 层）、`sheet-1x.png` 32,041 B、roster `sheet.png` 49,357 B、`compare.png` 994,369 B（每张 143–177 KB，≤300 KB）。
- 每角色文件：`<id>.pxo`（Pixelorama v1.2.5-stable 可重开 9 帧×5 层，帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB，fps 8，循环 [1,0,2,0]）、`sheet-1x.png` 120×168、`compare.png` 1440×900、`meta.json` 追加 `walk`；roster 侧 `sheet.png` 240×336 + `meta.json` `walkReady=true` + `roster.json` 条目补 sheet/walk 字段。
- 自检：54 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、alpha 0/255、色 ⊆ 32 色角色板（22/24 色）、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0 = 已批准 R2A 前视逐像素相同（5 层原样）；Pixelorama CLI 重开导出 1× 与自检逐像素一致；`pnpm verify` 17 文件 240 用例。
- 行对比板：`r2a-row1-walk-compare.png`（第 1 行 6 角色：标准 + 批 1 五角色，完整）；`r2a-row2-walk-compare.png`（第 2 行：C1 完成，C2–C6 待后续批次）。
- 未做：第 2 行 C2–C6（批 2，5 个）与第 3 行 7 个（批 3）；P-05 仍冻结；P-10 另派。

## P-02 v3 行走 sheet 批量第 2 批（D-026，5 角色，分支 `art/p-02-v3-walk-batch2`，PR #57）

接批 1 之后的第 2 行 C2–C6：`r2a-r2c2-long-black-hair-adventurer`、`r2a-r2c3-silver-ponytail-adventurer`、`r2a-r2c4-blond-short-hair-adventurer`、`r2a-r2c5-blue-scarf-adventurer`、`r2a-r2c6-red-scarf-adventurer`。

| 角色 | 1× sheet B | `.pxo` B | roster `sheet.png` B | `compare.png` B | 色数 |
| --- | --- | --- | --- | --- | --- |
| `r2a-r2c2-long-black-hair-adventurer` | 5,714 | 32,073 | 7,627 | 169,474 | 24 |
| `r2a-r2c3-silver-ponytail-adventurer` | 5,110 | 31,588 | 7,868 | 179,351 | 24 |
| `r2a-r2c4-blond-short-hair-adventurer` | 4,438 | 29,905 | 7,406 | 150,887 | 24 |
| `r2a-r2c5-blue-scarf-adventurer` | 4,826 | 30,765 | 7,349 | 158,791 | 24 |
| `r2a-r2c6-red-scarf-adventurer` | 5,071 | 30,557 | 7,256 | 155,402 | 24 |

- 合计：`.pxo` 154,888 B（五件 9 帧×5 层）、`sheet-1x.png` 25,159 B、roster `sheet.png` 37,506 B、`compare.png` 813,905 B（每张 150–180 KB，≤300 KB）。
- 每角色文件：`<id>.pxo`（Pixelorama v1.2.5-stable 可重开 9 帧×5 层，帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB，fps 8，循环 [1,0,2,0]）、`sheet-1x.png` 120×168、`compare.png` 1440×900、`meta.json` 追加 `walk`；roster 侧 `sheet.png` 240×336 + `meta.json` `walkReady=true` + `roster.json` 条目补 sheet/walk 字段。
- 自检：45 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、alpha 0/255、色 ⊆ 32 色角色板（均 24 色）、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0 = 已批准 R2A 前视逐像素相同（5 层原样）；Pixelorama CLI 重开导出 1× 与自检逐像素一致；`pnpm verify` 18 文件 248 用例（rebase 至 main 89ec09a 后复跑）。
- 行对比板：`r2a-row2-walk-compare.png` 更新为第 2 行 6 角色全量（C1 批 1 + C2–C6 批 2，全部 walkReady）。
- 未做：第 3 行 7 个（批 3）；P-05 仍冻结；P-10 已合并（main 01414ec）；T-021 已合并（main 89ec09a，本分支已 rebase）。

## P-02 v3 批量第 3 批 · 第 3 行 7 角色首次落盘（前视 + 行走，D-026，分支 `art/p-02-v3-walk-batch3`）

接批 2（PR #57 合并 main `664f183`）后的批 3：第 3 行 C1–C7 共 7 个角色首次落盘——每角色同时交付 R2A 前视整身（40×56 / 5 层 `.pxo` / 1×/2×/前视对比板）与 3×3 行走 sheet（9 帧×5 层 `.pxo` / 120×168 1× / 240×336 2× / compare.png），`roster.json` 新增 7 条，19/19 全部 walkReady。

| 角色 | 前视 bbox | 前视 1× B | 前视 2× B | 前视 `.pxo` B | 前视对比板 B | 行走 `.pxo` B | `sheet-1x` B | roster `sheet.png` B | `compare.png` B | 色数 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `r2a-r3c1-blue-tunic-adventurer` | (7, 8, 33, 55) | 1,940 | 2,274 | 7,210 | 93,724 | 31,874 | 6,160 | 7,635 | 173,239 | 24 |
| `r2a-r3c2-leather-armor-adventurer` | (6, 7, 33, 55) | 2,322 | 2,541 | 7,699 | 94,497 | 33,635 | 7,056 | 8,195 | 175,494 | 24 |
| `r2a-r3c3-purple-robe-mage` | (6, 8, 33, 55) | 2,096 | 2,505 | 7,571 | 96,928 | 33,793 | 6,954 | 8,370 | 179,974 | 24 |
| `r2a-r3c4-silver-plate-knight` | (6, 8, 34, 55) | 2,169 | 2,252 | 7,335 | 95,008 | 32,591 | 6,456 | 7,654 | 174,801 | 24 |
| `r2a-r3c5-blue-knight-longsword` | (4, 8, 36, 55) | 2,466 | 2,654 | 6,939 | 83,048 | 35,065 | 7,727 | 8,801 | 143,365 | 24 |
| `r2a-r3c6-blue-robe-staff-mage` | (4, 8, 36, 55) | 2,293 | 2,669 | 7,925 | 91,462 | 34,832 | 7,311 | 8,763 | 166,105 | 24 |
| `r2a-r3c7-green-hood-archer` | (5, 8, 35, 55) | 2,240 | 2,461 | 7,619 | 87,833 | 33,232 | 6,679 | 7,923 | 160,473 | 24 |

- 合计：前视 1× 15,526 B、2× 17,356 B、前视 `.pxo` 52,298 B、前视对比板 642,500 B；行走 `.pxo` 235,022 B（7 件 9 帧×5 层）、`sheet-1x.png` 48,343 B、roster `sheet.png` 57,341 B、`compare.png` 1,173,451 B（每张 140–176 KB ≤300 KB）。
- 每角色文件：`<name>.pxo`（单帧 5 层前视）+ `<name>.png` 40×56 + `<name>_2x.png` 80×112 + `<name>_compare.png` 920×500；`<id>.pxo`（9 帧×5 层，fps 8，循环 [1,0,2,0]）+ `sheet-1x.png` 120×168 + `compare.png` 1440×900 + `meta.json`（前视 + `walk`）；roster 侧 `front.png` 80×112 + `sheet.png` 240×336 + `meta.json` `walkReady=true`；`roster.json` 新增 7 条。
- 角色造型：R3C1 蓝衣金边冒险者——蓝衣金边冒险者：深蓝短衣+金边、棕背带、短棕发、棕长靴；R3C2 棕色皮甲冒险者——棕色皮甲冒险者：皮甲/护腕/腰侧小袋、短棕发；R3C3 紫袍法师——紫袍法师：紫长袍+金色下摆/滚边、黑长发、长袍垂地；R3C4 银甲骑士——银甲骑士：银灰板甲/大肩甲/胸甲高光、短棕发；R3C5 蓝甲长剑骑士——蓝甲长剑骑士：蓝甲+白衫白裤、棕长发、持长剑（侧视持剑前指）；R3C6 蓝袍法杖法师——蓝袍法杖法师：蓝袍金边+深蓝披肩、黑长发、木法杖蓝白宝珠；R3C7 绿兜帽弓手——绿兜帽弓手：绿兜帽披风+棕皮甲+绿裙摆、金扣带、木长弓。
- 自检：7 前视 + 63 行走帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、24 色 ⊆ 32 色角色板、alpha 0/255、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0 = 本批前视 1× 逐像素相同（5 层原样）；Pixelorama v1.2.5-stable 实际编辑前视「高光」层 2 px 并重开导出 1×/2× 与自检一致；`check_roster_sheets.py` 19/19 flags=OK；`pnpm verify` 18 文件 248 用例 PASS。
- 第 3 行对比板：`r2a-row3-compare.png`（1920×860，272,658 B，前视 7 列）与 `r2a-row3-walk-compare.png`（1920×560，60,722 B，行走 7 列 C1–C7 全部 walkReady）。
- 未做：19/19 角色已全部 walkReady，P-02 v3 行走批量收口待复核；P-05 仍冻结；P-10 已合并（main 01414ec），不返工。

## P-02 v3 侧面修订 · 全量 19 个（2026-12-25，分支 `art/p-02-side-views`，PR #60，待合并）

按用户侧面定稿 `ref/d9cd4091da0a326a959376dfadd12952.jpg`（本地只读，不入库/不打包/不描摹）重绘 19 个角色 3×3 行走 sheet 的 row 2（朝右；左向仍由引擎 flip）。本轮只改 row 2 三帧（侧待机/迈步 A/迈步 B），正面/背面 6 帧 0 px 改动；先交 3 个代表样张（r1c1/r3c5/r3c7）目检通过后，将其余 16 个一次补齐到同一分支。每角色均出 `side-revision-compare.png`（1440×960：旧→新 1×/4× 侧面行 + 3 帧步态条 + 步态指标/文件哈希）。

| 角色 | 侧面 3 帧 bbox（逻辑 40×56） | 旧→新 1× 变化 px | 色数 | `.pxo` B | `sheet-1x.png` B | roster `sheet.png` B | `compare.png` B | `side-revision-compare.png` B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `standard-r1c1` | [[6, 5, 34, 55], [5, 5, 34, 55], [7, 5, 34, 55]] | 3,033 | 24 | 34,255 | 5,938 | 9,619 | 180,116 | 52,547 |
| `r2a-r1c2-human-ponytail-adventurer` | [[5, 5, 35, 55], [4, 5, 35, 55], [6, 5, 35, 55]] | 3,094 | 22 | 33,273 | 5,931 | 9,108 | 165,117 | 52,535 |
| `r2a-r1c3-blue-coat-adventurer` | [[6, 6, 33, 55], [5, 6, 33, 55], [7, 6, 33, 55]] | 3,118 | 24 | 31,799 | 5,304 | 8,767 | 177,609 | 50,285 |
| `r2a-r1c4-elf-green-cloak` | [[6, 7, 33, 55], [5, 7, 33, 55], [7, 7, 33, 55]] | 3,393 | 24 | 33,888 | 6,906 | 9,289 | 178,026 | 53,689 |
| `r2a-r1c5-dwarf-brown-beard` | [[10, 19, 31, 55], [9, 19, 31, 55], [11, 19, 31, 55]] | 2,556 | 24 | 31,864 | 6,206 | 8,749 | 145,112 | 51,100 |
| `r2a-r1c6-orc-red-loincloth` | [[9, 9, 31, 55], [8, 9, 31, 55], [9, 9, 31, 55]] | 2,995 | 24 | 33,023 | 5,809 | 9,208 | 160,353 | 51,842 |
| `r2a-r2c1-brown-hair-adventurer` | [[7, 7, 33, 55], [6, 7, 33, 55], [8, 7, 33, 55]] | 3,191 | 24 | 32,281 | 5,736 | 9,054 | 177,144 | 52,135 |
| `r2a-r2c2-long-black-hair-adventurer` | [[6, 6, 35, 55], [5, 6, 35, 55], [7, 6, 35, 55]] | 3,518 | 24 | 32,640 | 6,277 | 8,342 | 170,745 | 51,954 |
| `r2a-r2c3-silver-ponytail-adventurer` | [[5, 6, 35, 55], [4, 6, 35, 55], [5, 6, 35, 55]] | 3,220 | 24 | 32,901 | 5,991 | 8,909 | 181,145 | 52,636 |
| `r2a-r2c4-blond-short-hair-adventurer` | [[10, 9, 30, 55], [9, 9, 30, 55], [11, 9, 30, 55]] | 2,950 | 24 | 30,311 | 4,812 | 7,942 | 152,033 | 50,217 |
| `r2a-r2c5-blue-scarf-adventurer` | [[7, 7, 33, 55], [6, 7, 33, 55], [8, 7, 33, 55]] | 3,311 | 24 | 31,279 | 5,308 | 8,087 | 160,086 | 51,416 |
| `r2a-r2c6-red-scarf-adventurer` | [[7, 6, 33, 55], [6, 6, 33, 55], [8, 6, 33, 55]] | 3,339 | 24 | 31,409 | 5,808 | 8,112 | 157,155 | 52,180 |
| `r2a-r3c1-blue-tunic-adventurer` | [[10, 8, 31, 55], [9, 8, 31, 55], [11, 8, 31, 55]] | 3,104 | 24 | 32,216 | 6,380 | 8,021 | 174,374 | 50,300 |
| `r2a-r3c2-leather-armor-adventurer` | [[8, 7, 31, 55], [7, 7, 31, 55], [9, 7, 31, 55]] | 3,276 | 24 | 34,300 | 7,492 | 8,751 | 176,502 | 50,668 |
| `r2a-r3c3-purple-robe-mage` | [[10, 8, 31, 55], [9, 8, 31, 55], [11, 8, 31, 55]] | 3,386 | 24 | 34,028 | 7,032 | 8,545 | 180,173 | 50,367 |
| `r2a-r3c4-silver-plate-knight` | [[10, 8, 30, 55], [9, 8, 30, 55], [10, 8, 30, 55]] | 3,268 | 24 | 32,743 | 6,796 | 8,130 | 175,962 | 51,188 |
| `r2a-r3c5-blue-knight-longsword` | [[8, 8, 33, 55], [8, 8, 33, 55], [8, 8, 33, 55]] | 3,578 | 24 | 35,609 | 8,177 | 9,437 | 144,805 | 54,381 |
| `r2a-r3c6-blue-robe-staff-mage` | [[6, 8, 35, 55], [5, 8, 35, 55], [7, 8, 35, 55]] | 3,773 | 24 | 35,166 | 7,795 | 9,456 | 167,188 | 53,573 |
| `r2a-r3c7-green-hood-archer` | [[6, 8, 33, 55], [5, 8, 33, 55], [6, 8, 33, 55]] | 3,571 | 24 | 34,090 | 7,692 | 9,002 | 162,341 | 55,311 |

- 每角色更新 `docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, side-revision-compare.png, meta.json}` 与 `src/assets/characters/roster/<id>/{sheet.png, meta.json}`；`r2a-row1-walk-compare.png` / `r2a-row2-walk-compare.png` / `r2a-row3-walk-compare.png` 全部按新 sheet 重绘（1680/1680/1920×560）；`meta.json` 追加 `sideRevision` 块；`src/assets/characters/roster.json` 的 `sheetBytes/sheetSha1` 同步。
- 自检：24 色 ⊆ palette-p02v2 32 色板（r1c2 22 色、其余 23 个 24 色）；alpha 仅 0/255；第 55 行透明；9 帧 bbox ⊆ x4..35/y5..54；2× 严格 2×2 最近邻；每帧 5 层合成=1×；`.pxo` 9 帧 × 5 层（线稿/底色/阴影/高光/道具）经 Pixelorama v1.2.5-stable 重开导出 1×/2× 与入库逐像素一致（19/19）；步态三组差异（待机-A / 待机-B / A-B）腿区 ≥80 px 且全帧 ≥150 px（1× 均达标；2× 数值见各 `meta.json` 与对比板）；`scripts/check_roster_sheets.py <verify-repo>` 19/19 flags=OK。
- 未做：PR #60（base main `1e6e9cf`）待合并；P-11 看板娘待侧面修订合并后从新 main 切 `art/p-11-receptionist`；P-05 仍冻结。
