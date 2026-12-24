# P-02 角色概念稿 · 分层与接口草案（p02-spec v1.0）

状态：**历史版本（v1.0，已被 `docs/art/p02-spec.md` v2.0 取代；仅保留历史，不再作为验收依据）**
历史状态：已审核通过（v1.0，2026-12-24，总调度受权裁决，裁决结果见 §6） —— 配套评审板 `docs/art/p02-concept-sheet.png`，生成脚本 `docs/art/tools/build_p02_concept.py`；量产脚本 `docs/art/tools/build_p02_assets.py` 与验收脚本 `docs/art/tools/check_assets.py` 已备好并试跑通过（§7）。
范围：本文件冻结的接口为已裁决基线；正式量产（28 张 PNG 落 `src/assets/characters/…`）在 `art/p-02-assets` 分支执行，流程「概念评审稿 → 过审 → 冻结接口 → 量产」已走到「过审」。
依据：`docs/art/style-guide.md` v1.0（16 色 / 19×31 / 32×32 / D-009 Q1–Q7）、`docs/DECISIONS.md` D-008 / D-009、`docs/guides/art-code-collaboration.md`、`src/domain/profile.ts` 五维词表。

## 1. 概念评审稿

### 1.1 六组典型组合

| # | gender | race | hair | outfit | job | 造型要点 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | male | human | short | tunic | swordsman | 基准造型：栗棕短发 + 苔绿布衣 + 右手阔剑 |
| 2 | female | elf | ponytail | robe | mage | 二叉象牙肤色 + 尖耳；银灰马尾（左侧）+ 金发圈；暮紫法袍盖腿；右手法杖（2×2 魔法青宝珠） |
| 3 | male | dwarf | long | plate | ranger | 赭褐肤色 + 栗棕大胡须（压住衣领）；01 墨黑长发；银灰轻铠；右手长弓 |
| 4 | female | orc | buzz | leather | swordsman | 苔绿肤色 + 象牙獠牙 2 颗；麦金圆寸；赤褐皮甲；右手阔剑 |
| 5 | female | human | short | tunic | ranger | 女版基准：布衣 + 长弓 |
| 6 | male | elf | ponytail | leather | mage | 男版精灵：马尾 + 皮甲 + 法杖 |

覆盖：性别 男 3 / 女 3；种族 human 2 · elf 2 · dwarf 1 · orc 1；发型 short 2 · long 1 · ponytail 2 · buzz 1；服饰 tunic 2 · leather 2 · robe 1 · plate 1；职业 swordsman 2 · mage 2 · ranger 2（4 种族 × 4 发型 × 4 服饰 × 3 职业均有出场）。

造型约定（全部 6 组一致，已审核确认）：
- 2.5 头身 Q 版：头占第 3–13 行（发顶最外第 1 行），肩第 15 行，腰第 22 行，腿第 23–26 行，靴第 27–29 行，第 30 行是脚底描边。
- 眼：1×2 竖像素（画布 x=13 与 x=17，y=10–11），不画眼白、不画嘴；脸其余交给发型/胡须/獠牙。
- 手：露 2px 肤色（第 22 行两侧）；武器握持在屏幕右侧（角色右手）。
- 法袍：袍摆第 23–27 行盖住腿（第 26–27 行外扩到 3..15 格），第 28–29 行露鞋。
- 本轮不引入蓝色：法袍用 13 暮紫（16 魔法青只留给法杖宝珠/魔法点缀）。参考图 647 里的皇家蓝布衣/披肩如需还原，走 `style-guide.md` §1.4 色板扩展登记（已裁决 Q5：暂不申请第 17 色，P-03 阶段再评估）。

### 1.2 自检数字（脚本硬断言，6/6 通过）

命令：`python docs/art/tools/build_p02_concept.py --layers --dump <临时目录>`（仓库根目录运行）。

| 组合 | 颜色数 | 板外色 | alpha | 本体 bbox（画布坐标，含描边） | Job bbox（画布坐标，含描边） |
| --- | --- | --- | --- | --- | --- |
| 1 | 9 | 0 | {0,255} | x 7…23，y 0…30 | x 22…26，y 4…23 |
| 2 | 10 | 0 | {0,255} | x 6…23，y 0…30 | x 22…25，y 2…30 |
| 3 | 8 | 0 | {0,255} | x 6…24，y 0…30 | x 21…26，y 5…23 |
| 4 | 9 | 0 | {0,255} | x 8…22，y 1…30 | x 22…26，y 4…23 |
| 5 | 9 | 0 | {0,255} | x 7…23，y 0…30 | x 21…26，y 5…23 |
| 6 | 9 | 0 | {0,255} | x 6…23，y 0…30 | x 22…25，y 2…30 |
| 合并 | 8–10（⊂16 色） | **0** | **仅 0/255** | **x 6…24，y 0…30**（= 19×31 有效轮廓内） | **x 21…26，y 2…30**（右 ≤ 27、上 ≥ 0） |

- 每层像素数（含该层自带描边；组合 1/2/3/4/5/6）：base 372/344/372/344/344/372；outfit 231/222/231/205/205/231；race 0/16/44/2/0/16；hair 121/145/179/50/121/145；detail 4/4/4/4/4/4；job 74/112/99/74/99/112。（v1.0 起共享层描边按男女基座交集排除，男性组合的 job / 长发层比 v0.1 多 1–6px 墨线，见 §2.2。）
- 固定坐标事实：眼 = 画布 (13, 10) (13, 11) (17, 10) (17, 11) 四像素；身体基座（不含描边）男 2..16 列、女 3..15 列（网格列，+6 得画布 x）；描边后男 x 7…23、女 x 8…22。
- `p02-concept-sheet.png`：1200×900，116,197 B（≤300 KB 要求内），8× 最近邻放大 + 32×32 网格 + 19×31 有效轮廓框（绿色）+ 1× 原尺寸行 + 16 色色板条。

## 2. 图层清单与顺序（已裁决，Q2）

```
Base  →  Outfit  →  Race  →  Hair  →  Detail  →  Job
```

与 `docs/guides/art-code-collaboration.md` 建议基线（Base → Race → Outfit → Hair → Detail → Job）唯一差别：**Race 提到 Outfit 之上**——这是对协作指南建议基线的**正式变更**（Q2 裁决采用，2026-12-24；台账 / `docs/DECISIONS.md` 由总调度同步为 D-010）。
理由：矮人胡须（第 12–17 行）必须压住衣领（第 15 行）与胸口；若 Race 在 Outfit 之下，胡须只能截到第 14 行（见 §6 Q2 的 A/B）。其余四层位置不变。

| # | 层 | 内容（本层拥有的像素） | 文件（量产时） | 尺寸 | 变体数 | 依赖维度 | 遮挡语义 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Base | 身体基座：头、颈、躯干、四肢、手 + 肤色（主/暗）+ 身体外轮廓描边 | `src/assets/characters/base/base_{gender}_{race}.png` | 32×32 RGBA | 8 = gender(2) × race(4) | gender、race | 最底；肤色按种族烘焙（见 §6 Q4） |
| 2 | Outfit | 上衣/袖/腰带/下装/靴（法袍含袍摆）+ 服饰主暗色 + 超出基座处的外轮廓（袍摆/肩甲） | `src/assets/characters/outfit/outfit_{outfit}_{gender}.png` | 32×32 RGBA | 8 = outfit(4) × gender(2) | outfit、gender | 盖 Base 躯干/四肢；手（第 22 行两侧）留给 Base |
| 3 | Race | 种族特征：精灵尖耳 6px、矮人胡须、兽人獠牙 2px；human 为空 | `src/assets/characters/race/race_{race}.png` | 32×32 RGBA | 4（race_human 为全透明占位，保加载统一） | race | 盖 Outfit 衣领（胡须）、盖 Base 耳位（尖耳） |
| 4 | Hair | 发型 4 种（short / long / ponytail / buzz）+ 发色（随发型固定）+ 超出基座处描边 | `src/assets/characters/hair/hair_{hair}.png` | 32×32 RGBA | 4 | hair | 盖 Base 头顶/额、盖 Race 耳上缘、盖 Outfit 肩（长发/马尾） |
| 5 | Detail | 眼睛 4px（画布 (13,10)(13,11)(17,10)(17,11)）+ 预留小配饰 | `src/assets/characters/detail/detail_eyes.png` | 32×32 RGBA | 1（后续可扩） | —（通用） | 盖全部；永不描边 |
| 6 | Job | 武器：剑士阔剑 / 法师法杖 / 游侠长弓 + 武器外轮廓 | `src/assets/characters/job/job_{job}.png` | 32×32 RGBA | 3 | job | 最顶；可越 19×31 右侧（§3） |

合计 **28 张 PNG**（27 张非空 + `race_human.png` 全透明占位）；每张 32×32、透明底、只含 16 色内颜色。**不生成 `manifest.json`**（Q8 裁决：层序与 id 拼接规则已由 `src/domain/profile.ts` 选项表 + 本文件唯一确定，避免双源维护漂移）。

### 2.1 切片约定与锚点

- **不切片**：每层就是一张完整 32×32 画布（不按 bbox 紧裁、不打包成图集），六层同坐标叠放，代码不需要逐层偏移。
- 画布左上角 (0,0) 对齐；角色网格 19×31 在画布内偏移 **(6, 0)**：网格列 c ↔ 画布 x = c + 6，网格行 r ↔ 画布 y = r。
- 锚点（脚底中心）画布连续坐标 **(15.5, 31.0)**；屏幕上 canvas 左上角 = `(anchorX − 15.5·scale, anchorY − 31.0·scale)`，scale 为整数倍（style-guide §2.4）。
- 透明底：alpha 仅 0/255；禁止抗锯齿、半透明、外发光。
- P-02b 行走帧才切片：帧 32×32，图集 128×64（§5）。

### 2.2 描边归属与导出规则

- **不设独立描边层**。描边像素（01 墨黑，1px，4 邻域外扩）由各层自带，写进各层 PNG。
- 生成规则：某层外轮廓 = 该层不透明格的 4 邻域空格中、**不属于身体基座（Base 网格）**的格。Base 层 = 其自身轮廓全部外扩；Outfit 层按自身性别基座排除（Outfit 本就是 gender×outfit 8 张）；**共享层（Race / Hair / Detail / Job，28 张里性别无关）排除「男女基座的交集」**——若按单个性别掩码，男性基座更宽会把武器/发丝左侧描边吞掉、女性合成时缺口；取交集后同一张 PNG 在男女角色上都得到闭合外轮廓（男性个别武器邻臂处会多 1px 墨线，属预期，v1.0 重出）。这样合成后整体外轮廓恰为 1px 闭合，而层与层之间（发际线、衣领、胡须边、武器压身体处）不描黑线，靠色块对比读形。
- 已否决的备选：每层贴纸式全描边（发际线/衣领一圈黑线，画面脏）；独立描边层（无法靠叠图实现，需要合成后处理，代码轨接入成本高）。
- 导出：PNG-32（RGBA）、无色彩管理/无 ICC、无元数据；每张 ≤ 2 KB（32×32 纯色块实测远低于此）；量产由 `docs/art/tools/build_p02_assets.py --out src/assets/characters` 写盘，`docs/art/tools/check_assets.py` 验收（文件集 / 色板 / alpha / bbox / 体积 / 叠放等价 / 384 全量组合，§7）。

## 3. Job 层武器逐像素边界（实测结论）

6 组实测（bbox 含武器自带描边，画布坐标）：

| 武器 | 出现组合 | 像素范围 | 说明 |
| --- | --- | --- | --- |
| 剑士阔剑 | 1、4 | x 22…26，y 4…23 | 剑刃 2px 宽（x 23–24 网格列 17–18）、第 5 行尖头、第 19 行护手（x 22…25）、第 20–22 行握柄 |
| 法师法杖 | 2、6 | x 22…25，y 2…30 | 2×2 宝珠（y 3–4）+ 金托（y 5）+ 2px 木杆到第 29 行，杖脚与脚底同高 |
| 游侠长弓 | 3、5 | x 21…26，y 5…23 | 弓弦 x 22（y 6–22），弓臂最右 x 24–25 → 描边到 x 26 |

**结论（已批准，2026-12-24，与 D-009 Q4 一致；已回写 P-02 卡）**：
- Job 层不透明像素（含描边）允许范围：**x ∈ [6, 27]、y ∈ [0, 31]**。即：D-009 Q4 的「右侧最多 3px」落在 x ≤ 27；左侧不越过 19×31 左边 x=6；顶部不越过 y=0；底部不越过 32×32 画布（y ≤ 31）。
- 实测余量：最右 x=26（距上限 27 余 1px，弓最宽）；最高 y=2（距 0 余 2px，法杖宝珠）；最低 y=30；最左 x=21（不向左越界）。
- 约定的反例：武器不得覆盖脸部（第 3–13 行、x 11…19 区域）与眼睛 4px；不得向左超出 x < 6（保持 19×31 轮廓基线只向右放宽，与 Q4 一致）。
- 三把武器都在屏幕右侧（角色右手）且为竖向构图；镜像/左手版留 P-02b 再定（§6 Q7）。

## 4. 五维 id → 图层变体映射（384 组合如何覆盖）

五维 id 直接取 `src/domain/profile.ts` 的选项表（**不要另起命名**）：

| 维度 | id（与 profile.ts 一致） | 落在哪些层 |
| --- | --- | --- |
| gender | `male` `female` | Base（轮廓）、Outfit（轮廓/宽度） |
| race | `human` `elf` `dwarf` `orc` | Base（肤色主/暗 2 色烘焙）、Race（特征像素） |
| hair | `short` `long` `ponytail` `buzz` | Hair（形状 + 发色固定：06/12、01、07/15、08/06） |
| outfit | `tunic` `leather` `robe` `plate` | Outfit（形状 + 主暗色对：09/10、11/12、13/14、07/15） |
| job | `swordsman` `mage` `ranger` | Job（武器，单手） |

组合数：2 × 4 × 4 × 4 × 3 = **384**。任意组合由固定 6 槽各取 1 张叠成，不预烘焙成品图：

```
base_{gender}_{race}.png
→ outfit_{outfit}_{gender}.png   ← gender 进文件名（服装轮廓按性别基座）
→ race_{race}.png
→ hair_{hair}.png
→ detail_eyes.png
→ job_{job}.png
```

| 层 | 变体数 | 每个变体覆盖的组合数 | 覆盖方式 |
| --- | --- | --- | --- |
| Base | 8（2×4） | 384/8 = 48 | gender×race 决定轮廓与肤色（**只改色 + 2 种轮廓**） |
| Outfit | 8（4×2） | 48 | outfit×gender 决定形状与 2 色（**只改色/改覆盖矩形**） |
| Race | 4 | 96 | 叠加层：elf 尖耳 / dwarf 胡须 / orc 獠牙 / human 空 |
| Hair | 4 | 96 | 叠层 + 覆盖：形状 4 种，色随发型固定 |
| Detail | 1 | 384 | 通用 4px 眼睛（后续可加配饰变体） |
| Job | 3 | 128 | 叠加层：剑/杖/弓 |

校验：384 = 2(gender) × 4(race) × 4(hair) × 4(outfit) × 3(job)。逐维查表而不是笛卡尔积：Base 的 8 张覆盖 gender×race 的 8 种取值，Outfit 的 8 张覆盖 outfit×gender 的 8 种取值，Race / Hair / Detail / Job 分别 4 / 4 / 1 / 3 张覆盖各自维度。任一组 384 组合由 6 次查表唯一确定 6 张 PNG，无缺漏、无重复。索引示意（量产时由前端实现，本草案只约定拼接规则）：

```ts
const base   = `base_${gender}_${race}`;      // 8 张之一
const outfit = `outfit_${outfit}_${gender}`;  // 8 张之一（注意 gender 后缀）
const raceF  = `race_${race}`;                // 4 张之一
const hairF  = `hair_${hair}`;                // 4 张之一
const job    = `job_${job}`;                  // 3 张之一
// 叠放顺序即数组顺序，detail_eyes 固定夹在 hair 与 job 之间
```

## 5. 预留：P-02b 行走帧图集（本轮不画）

- 4 方向（`down` `left` `right` `up`）× 2 帧（帧 A / 帧 B），每帧 32×32，与 idle 同画布、同锚点 (15.5, 31.0)、同 16 色、同 alpha 规则。
- 图集布局：**4 列 × 2 行 = 128×64 PNG**；列 0..3 = down / left / right / up，行 0 = 帧 A，行 1 = 帧 B。代码按 `(col·32, row·32, 32, 32)` 切片，零偏移表。
- 命名：**方案 A（分层图集）已裁决采用（Q9）**——`{layer}_{variant}_walk.png` 每层 128×64，6 层叠放（28 张，与 idle 分层体系一致、不随组合爆量）；具体文件命名与帧内偏移待 P-02b 派单确认。方案 B（整角色图集，384 张 × 8 帧）已否决。
- 本轮 `p02-concept-sheet.png` 只含 idle 单帧，未画任何行走帧；P-02b 由总调度另行派单。

## 6. 待拍板点与裁决结果（Q1–Q9 全部已裁决，2026-12-24，总调度受权裁决）

| # | 问题 | 选项 | 裁决结果 |
| --- | --- | --- | --- |
| 1 | 造型方向是否通过（6 组造型：2.5 头身、1×2 眼无嘴、1px 外轮廓描边、法袍用暮紫） | A 通过 / B 调整（指出具体组与部位） | **A 通过**（总调度受权审核通过；已同步产品负责人做最终审美确认，无通知即按本稿） |
| 2 | 图层顺序：Race 是否提到 Outfit 之上 | A 采用 Base → Outfit → Race → Hair → Detail → Job（胡须压衣领）/ B 维持协作基线顺序，矮人胡须截到第 14 行 | **A 采用**；记为对协作指南建议基线的正式变更（总调度同步台账 / DECISIONS D-010） |
| 3 | 描边归属 | A 各层自带外轮廓、只描身体基座之外（层间无黑线）/ B 每层贴纸式全描边 / C 独立描边层 | **A**（各层自带外轮廓、只描身体基座之外；共享层按男女基座交集排除，见 §2.2） |
| 4 | Base 肤色处理 | A 烘焙进 PNG：base_{gender}_{race} 8 张 / B Base 只 2 张 + 运行时调色板替换 | **A**（base_{gender}_{race} 共 8 张，肤色烘焙进 PNG） |
| 5 | 16 色无蓝槽位：是否申请扩展第 17 色（参考图有皇家蓝布衣/披肩） | A 暂不申请，法袍用 13 暮紫，P-03 阶段再评估 / B 申请第 17 色 | **A** 暂不申请第 17 色，法袍用 13 暮紫，P-03 阶段再评估 |
| 6 | 矮人皮肤暗部：04 与主色相同 → 矮人无皮肤暗部 | A 接受（靠 01 描边与 06/12 胡须分层）/ B 允许 11 赤褐作矮人皮肤暗部 | **A** 接受（矮人无皮肤暗部，靠描边与胡须分层） |
| 7 | 武器手位：三种武器均在屏幕右侧（右手），竖向构图 | A 本轮单侧 / B P-02b 加镜像（左手/朝左） | **A** 本轮单侧右手；镜像/左手留 P-02b |
| 8 | 量产路径与命名：`src/assets/characters/{layer}/{layer}_{variant}.png`；`race_human.png` 全透明占位；可选 `manifest.json` | A 采纳 / B 改名或改目录 | **A 采纳**（含 `race_human.png` 全透明占位）；**不生成 `manifest.json`** |
| 9 | P-02b 行走帧：分层图集（方案 A）还是整角色图集（方案 B） | A / B | **A 分层图集**（每层 128×64，4 列 down/left/right/up × 2 行帧），等正式派单再画 |

另经批准：Job 层武器范围 **x ∈ [6, 27]、y ∈ [0, 31]**（与 D-009 Q4 一致；§3 结论文本有效）。

## 7. 复现、试跑自检与文件清单

```bash
# 仓库根目录
python docs/art/tools/build_p02_concept.py --layers            # 生成 p02-concept-sheet.png + 打印自检
python docs/art/tools/build_p02_concept.py --dump /tmp/p02     # 额外导出 6 张 32×32 合成图 + 分层图供目检
python docs/art/tools/build_p02_assets.py --out <临时目录>      # 量产脚本试跑：写 28 张分层 PNG（量产时 --out src/assets/characters）
python docs/art/tools/check_assets.py <临时目录>                # 验收：文件集 / 规格 / bbox / 叠放等价 / 384 全量
```

量产脚本试跑结果（2026-12-24，写临时目录，**未落 `src/assets/`**）：

| 检查项 | 结果 |
| --- | --- |
| 文件集 | 28/28（base 8、outfit 8、race 4、hair 4、detail 1、job 3；`race_human.png` 全透明） |
| 单张体积 | 最大 281 B，28 张合计 5,864 B（限 ≤2 KB/张） |
| 色板 / alpha | 并集 16/16 色且都在色板内；alpha ⊆ {0,255} |
| bbox | 非 Job 层并集 x 6…24 / y 0…30；Job 层并集 x 21…26 / y 2…30 |
| 叠放等价 | 6/6 组概念稿组合：按 Base→Outfit→Race→Hair→Detail→Job 叠 6 张，与 `compose()` 逐像素一致 |
| 全量组合 | 384/384 组合均可取齐 6 张并叠出非空、色板内合成 |

| 文件 | 说明 |
| --- | --- |
| `docs/art/p02-concept-sheet.png` | 评审板 1200×900（8× 放大 + 网格 + 19×31 框 + 1× 行 + 色板条） |
| `docs/art/p02-spec.md` | 本文件 |
| `docs/art/tools/build_p02_concept.py` | 概念稿生成脚本（Pillow；网格数据 + 程序化服装 + 自动描边 + 自检断言） |
| `docs/art/tools/build_p02_assets.py` | 量产脚本（导入概念稿脚本的层数据，写 28 张分层 PNG；不写 manifest.json） |
| `docs/art/tools/check_assets.py` | 量产验收脚本（文件集 / 规格 / bbox / 叠放等价 / 384 全量组合） |

变更记录：
- v0.1（2026-12-24）初稿，含 6 组概念稿与分层接口提案，待审核。
- v1.0（2026-12-24）审核通过：状态升「已审核通过（v1.0）」；§6 补 Q1–Q9 裁决结果；§2 注明层序变更是对协作指南基线的正式变更（D-010）且不生成 manifest.json；§2.2 共享层描边改为按「男女基座交集」排除（重出评审板：描边掩码调整后 99,647 B，评审板状态文字改 v1.0 后 116,197 B；bbox 不变；男性组合 job / 长发层多 1–6px 墨线，§1.2 数字已同步）；§3 武器边界获批准；§5 标注 P-02b 方案 A 已裁决；新增量产脚本与验收脚本及试跑自检（§7）。
