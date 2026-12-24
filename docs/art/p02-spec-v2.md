# P-02 角色规范 v2 草案（p02-spec-v2）

状态：**Round 1 提案（待总调度 / 产品负责人裁决）**；本文件为草案，不覆盖现行 `docs/art/p02-spec.md` v1.0 与 `style-guide.md` v1.0；批准后再回写 style-guide §1.4/§3 并把本文件定稿。
依据：`docs/art/p02-v2-analysis.md` 实测（19 角色，定稿图 `ref/characters-final-sheet-20261224.png`）；管线 `Base → Outfit → Race → Hair → Detail → Job` 与 D-010 冻结层序不变。

## 1. 画布 / 尺寸 / 锚点（Q1、Q2）

- **逻辑画布：40×56**（替代 v1 的 32×32）。
- **主体轮廓上限：32×50 逻辑像素**，位于画布 `x=4..35`、`y=5..54`（含 1px 描边）；第 55 行留 1 行透明；左右各留 ≥4 LP、上方 5 LP 给武器/披风/发饰。
- **道具（剑/杖/弓等）**：可占满整张 40×56 画布（含 `x=0..39`、`y=0..55`），但不得覆盖脸部与眼睛；不得越过画布边；底部不得低于 y=55。样张 B 长剑到 x=0，已验证。
- **锚点：脚底中心 `(20,55)`**（主体底边 y=54 的下边线，连续坐标）；场景落点 = 角色脚底中点；等价说明：若代码用画布底边中点，则锚点为 `(20,56)`，主体脚底比画布底边高 1 LP。P-04 物件「底边中心」口径沿用。
- 像素硬规则：严格逻辑网格 1:1、无抗锯齿、硬边、无渐变、无外发光；导出 PNG alpha 仅 0/255；不写文字/数字/logo。
- 导出：1× 逻辑 PNG 40×56 RGBA8（无元数据/ICC）；2× 最近邻 PNG 80×112；可编辑源 `.pxo`（Pixelorama v1.2.5-stable，5 层：线稿/底色/阴影/高光/道具，层名固定）。

## 2. 色板（Q3）

**P-02 v2 角色 32 色共享色板**（全角色共用；单角色 ≤24 色；核心 16 色 = P-01 现行 16 色，扩展 16 色为 v2 新登记槽）：

| 槽 | token | hex | 用途 |
| --- | --- | --- | --- |
| 01 | ink | #1F1A24 | 描边/最暗 |
| 02 | ivory | #F4E0C8 | 象牙白/高光/白衫 |
| 03 | sand | #F0C08A | 浅肤色/亮面 |
| 04 | tan | #E2A675 | 中肤色 |
| 05 | moss | #9CBB72 | 苔绿/兽人肤色 |
| 06 | chestnut | #7A4A24 | 栗棕/发/木 |
| 07 | silver | #CFD3DC | 银灰/金属亮 |
| 08 | gold | #E0C04A | 金/宝珠托/饰边 |
| 09 | tunic | #5B7F4A | 布衣绿 |
| 10 | tunicDark | #3F5C34 | 布衣绿暗 |
| 11 | leather | #96603A | 皮革棕 |
| 12 | leatherDark | #6D4426 | 皮革暗/裤/靴 |
| 13 | robe | #6A58A0 | 法袍紫 |
| 14 | robeDark | #463A70 | 法袍紫暗 |
| 15 | plateDark | #69727E | 板甲暗灰 |
| 16 | spark | #7FD6FF | 魔法青（宝珠/魔法点） |
| 17 | skinShade | #C9855A | 肤色暗 |
| 18 | skinLight | #F8D2A6 | 肤色亮 |
| 19 | hairShade | #3A2A22 | 发暗/深棕黑 |
| 20 | hairLight | #8B5A35 | 发亮棕 |
| 21 | hairBlond | #D9A94E | 金发 |
| 22 | steelLight | #EDF0F4 | 钢亮 |
| 23 | steelMid | #A7B0BC | 钢中 |
| 24 | steelDark | #4B5563 | 钢暗 |
| 25 | blueRoyal | #3E63B0 | 皇家蓝主 |
| 26 | blueDeep | #253D73 | 皇家蓝暗 |
| 27 | crimson | #B04A3E | 绯红 |
| 28 | crimsonDark | #722C28 | 绯红暗 |
| 29 | greenForest | #4F7A44 | 森林绿（披风/兜帽） |
| 30 | purpleLight | #907CC8 | 紫亮 |
| 31 | teal | #3E8B86 | 青绿（布料/配饰） |
| 32 | clothShade | #C9B8A0 | 白布阴影 |

协调办法：P-03/P-04/P-05/P-06/P-07 及既有 16 色素材**保持 v1 不变**；角色用扩展色板只作用于 `src/assets/characters/`（P-02/P-02b）。是否把场景/UI 升到 32 色是后续独立任务，不在本轮。

## 3. 分层与 384 组合（Q5、Q6）

层序冻结：**Base → Outfit → Race → Hair → Detail → Job**；分层变体提案 **37 张**：

| 层 | v1 | v2 提案 | 变体文件（例） | 对应定稿角色 |
| --- | --- | --- | --- | --- |
| Base | 8 | 8 | base_{gender}_{race}.png（2×4） | 全 19（elf R1C4 / dwarf R1C5 / orc R1C6 / human 其余） |
| Outfit | 8 | 8 | outfit_{outfit}_{gender}.png（4×2） | tunic R1C1–C3、R2C1–C4、R3C1；leather R1C5、R2C5–C6、R3C2；robe R3C3、R3C6、R3C7；plate R3C4–C5 |
| Race | 4 | 4 | race_{race}.png | elf R1C4；dwarf R1C5；orc R1C6；human 其余 16（空占位） |
| Hair | 4 | **8** | hair_{style}_{color}.png | short_brown R1C1/R2C1；ponytail_brown R1C2；short_dark R1C3/R2C5/R3C1/R3C2/R3C4/R3C5；long_blond R1C4；long_dark R2C2；ponytail_silver R2C3；buzz_blond R2C4；messy_dark R1C6/R2C6/R3C3/R3C6/R3C7 |
| Detail | 1 | **6** | detail_{variant}.png | eyes 全体；green_cloak R1C4；mask R2C5；red_scarf R2C6；hood_green R3C7；gold_trim R3C3/R3C6 |
| Job | 3 | 3 | job_{job}.png | 剑 R3C4/R3C5；法杖 R3C6；弓 R3C7；其余按 job 默认/空 |
| 合计 | 28 | **37** | — | 新增 9 张：Hair +4、Detail +5 |

- 核心 384 = 2(gender) × 4(race) × 4(hair) × 4(outfit) × 3(job) 保持；新增 Hair 颜色变体与 Detail 配饰变体作为扩展槽（不新增五维维度时，先用于定稿预设/对应组合；若要暴露给创建器，另开 T-012 schema 变更任务）。
- 若总调度要求严格 28 张：Hair 维持 4、Detail 维持 1，按 384 组合最接近的造型出图，定稿中的披风/面罩/围巾/兜帽/金边等细节延后 P-02b（Q5 备选）。
- 每个变体 PNG 40×56 RGBA8；层外轮廓描边规则沿用 v1 §2.2（共享层排除男女基座交集）；不预烘焙成品图。

## 4. 交付 / 验收 / 许可

- 每张交付：`.pxo`（Pixelorama v1.2.5-stable，5 层命名固定）+ 1× PNG 40×56 + 2× PNG 80×112；对比板 ≤300 KB。
- 自检：40×56、bbox 主体 ≤32×50（x4..35,y5..54）、道具不越画布；alpha 仅 0/255；颜色 ≤24/角色且全 ∈ 32 色板；零 AA；无字/无 logo；2× 为 2×2 最近邻；`.pxo` 可被 Pixelorama 重新打开且 5 层可分别隐藏/显示。
- 许可：项目原创逐像素重绘；定稿参考图 `ref/characters-final-sheet-20261224.png` 仅用户提供参考，不入库、不打包；不描摹第三方素材。扩展 16 色登记进 `docs/art/LICENSES.md` 与 style-guide §1.4（待批准）。

## 5. 待裁决 Q1–Q9（附推荐）

- **Q1 画布**：A) 40×56（推荐） B) 32×56 C) 32×48。推荐 A：能容纳 32×50 主体 + 伸到 x0 的剑/披风；B 宽度不足，C 高度不足。
- **Q2 主体框与锚点**：A) 主体 ≤32×50（x4..35,y5..54）、锚点脚底中心 (20,55)、第 55 行留透明（推荐）；B) 主体允许到 40×56、锚点画布底边 (20,56)。推荐 A。
- **Q3 色板**：A) 32 色共享角色色板（16 核心 + 16 扩展），单角色 ≤24 色；其他 P 任务保持 16 色 v1（推荐）；B) 仍强制 16 色；C) 全项目统升 32 色。推荐 A。
- **Q4 像素硬规则**：维持零 AA/硬边/alpha 0/255/无字/原创重绘（推荐维持，无备选）。
- **Q5 架构**：A) 保留 6 层 + 扩至 37 张（Hair 8、Detail 6，推荐）；B) 保留 6 层但严格 28 张（降级细节）；C) 19 个整身预设（T-012 需改，不推荐）。推荐 A。
- **Q6 定稿→层变体映射**：采纳 §3 表（推荐）；如有个别角色归类需调整，允许 Round 2 前按实测微调并回写分析。推荐采纳。
- **Q7 场景遮挡/边界**：A) 接受公告板盖头顶 44 LP，后续代码任务再把 PLAY_AREA 上界 220→240、x 夹紧 [16,344]（推荐）；B) 本轮就要求缩主体到 ≤25 宽/≤45 高。推荐 A（不缩画布，代码另派）。
- **Q8 量产批次**：A) R2A 19 整身（3 行分批）→ R2B 37 层变体 → R3 资产落盘另派；P-05 量产在 v2 批复后恢复（推荐）；B) 先 37 层后整身；C) 仅 19 整身不产层。推荐 A。
- **Q9 style-guide 回写**：批准后由本轮把 §1.4/§3/§2.2 更新到 v2（推荐）；未批准前保持 v1.0 不动（当前即如此）。
