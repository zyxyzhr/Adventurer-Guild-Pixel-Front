# P-05 · UI 件（按钮 / 面板 / 图标）· 概念评审稿 v0.1

状态：**概念稿 v0.1（2026-12-24，像素美术师 / Orca bot）· 待总调度裁决 Q1–Q8**。未裁决前不量产：不写 `src/assets/ui/`、不改 `src/` 代码、不动已入库 P-03/P-04/P-06/P-07 文件。

- 派单：msg_8fa1074efb27（台账 P-05，概念稿阶段；基准 `main 68bfa1e`，分支 `art/p-05-concept`）
- 评审板：`docs/art/p05-concept-sheet.png`（1680×3289，268,391 B，sha1 `e021a7fc98ed48d0b518b94b6defd6f9f94ea4f5`）
- 像素稿：`docs/art/p05-drafts/`（13 件 ×1×/2× = 26 PNG + mock-base + mock-after）
- 生成脚本：`docs/art/tools/build_p05_concept.py`；采集脚本：`docs/art/tools/capture_p05_bases.py`
- 结论：**做 5 组 13 件**（P1 面板九宫格 2、P2 导航图标 3、P3 五维图标 5、P4 分类图标 2、P5 已发徽章 1）；**不做**：纯色/圆角按钮、筛选 chips、输入框、dpad、徽章底色、头图/头像框、金币/谢礼、字体——全部保持现状 CSS。

## 1. 取舍评估（先读现状再定范围）

读过的现状：`src/style.css`（852 行：`:root` 7 个变量 + 圆角/1px 边框/渐变体系；`.primary`、`.secondary`、`.chip`、`.quest-card`、`.quest-badge`、`.quest-detail`、`.profile-card`、`.profile-rank`、`.scene__profile`、`.scene__hotspot`、`.dpad__btn`、`.field__input` 等）、`src/views/{hall,board,publish,profile}.ts`、`src/app.ts`（创建页五维 chips）、`src/world/{scene,touch}.ts`、`docs/art/style-guide.md`（L93 严格 alpha 0/255；L138 16 色同密度；L152–153 界面层走 CSS 变量、像素层严格 16 色；L209 体积约束；L256 Q7=A）。390×844 与 320×568 DPR1 现状截图 + DOM rect（`p05-drafts/mock-base/`，由 `capture_p05_bases.py` 在 `pnpm build` 的 dist 上采集，`errs: []`）。

判断标准（派单原文）：只交 **CSS 画不出、或画出来明显不如像素图** 的件；宁少勿多；不做整套换皮。

| 候选 | 组 | 现状 CSS 能做到什么 | 结论 | 理由 |
| --- | --- | --- | --- | --- |
| 面板九宫格 | P1 | 1px 单色边框 + 圆角 + 渐变；无木质倒角/金角钉/双层线，9-slice 需固定切图 | 做（主+备） | CSS 画不出 8×8 角的立体像素框；木框用于卡/详情/话题卡/个人卡，金边备用于等级卡/提示条 |
| HUD / 导航图标 | P2 | 文字按钮「个人面板」「← 返回列表」；热点虚线框 | 做 3 枚 | 系统字体无人物/公告板字形；emoji 带抗锯齿、跨端不一致 |
| 五维选择器图标 | P3 | 12px 文字标签（性别/种族/发型/服饰/职业） | 做 5 枚 | 无服饰/职业字形；Unicode ♂♀ 等风格不统一；图标只为扫读加速 |
| 任务分类图标 | P4 | `.quest-badge--code/art` 纯文字徽章（已可用） | 做 2 枚（增强） | 列表扫读更快、画风统一；属「明显更好」而非「CSS 画不出」，可整组裁 |
| 「已发任务墙」徽章图标 | P5 | `.quest-badge--posted` 纯文字（已可用） | 做 1 枚（可单裁） | 便签 + 金钉无字形；已含 13 件内，裁掉不影响 P1–P4 |
| 纯色/圆角按钮 | — | `.primary/.secondary` 已达标 | 不做 | CSS 能做且已协调；换图反而失了触控态/可达性 |
| 筛选 chips / 输入框 / dpad | — | `.chip`、`.field__input/area`、`.dpad__btn`（56px） | 不做 | CSS 足够；触控尺寸达标；无像素化收益 |
| 状态徽章底色 | — | `.quest-badge--*` | 不做 | 除 P5 图标外不换皮 |
| 头图 / 头像框 / 金币 / 谢礼 / 字体 | — | 场景画布/头像 canvas 已存在；无金币体系；系统字 | 不做 | 无容器/无体系/字体不做（派单红线） |

## 2. 素材清单与规格（1× 逻辑尺寸 + 2× 最近邻）

全部：PNG RGBA 8-bit，alpha 仅 0/255，16 色板内（0 扩展色申请），硬边无抗锯齿；单件 ≤16 KB（实测最大 318 B）。

| key | 逻辑 | 文件 | 不透明/总像素 | 用色 token | 1× B | 2× B | sha1 · 1× | sha1 · 2× | 用途 |
| --- | --- | --- | --- | --- | ---: | ---: | --- | --- | --- |
| `panel-frame` | 24×24 | `panel-frame-1x.png` / `panel-frame-2x.png` | 576/576 | 01 02 06 08 11 12 | 264 | 318 | `b0ce4f7dc3e4d1b5d58bac8194f801775a0b7986` | `4f52a223bc4d12dffdafb753d42187b953a2fee6` | 列表 .quest-card / 详情 .quest-detail / .topic-guide / .profile-card（9-slice 拉伸） |
| `panel-frame-gold` | 24×24 | `panel-frame-gold-1x.png` / `panel-frame-gold-2x.png` | 576/576 | 01 02 08 12 | 190 | 256 | `7489da74201f34066ddd008c5915731d37076b26` | `d7fde90de2f997126c433936e4c4ef6065bdbb3e` | .profile-rank 等级卡 / .publish__notice 提示条（9-slice 拉伸） |
| `icon-profile` | 16×16 | `icon-profile-1x.png` / `icon-profile-2x.png` | 132/256 | 01 02 06 08 09 10 11 | 249 | 268 | `32f3129849dc4c622bd1cffc33e7b390f2c70df1` | `8c902353900bbf067737810c81db10801194fb4d` | 大厅 HUD「个人面板」按钮左侧 16px（图标 + 4px + 文字） |
| `icon-board` | 16×16 | `icon-board-1x.png` / `icon-board-2x.png` | 196/256 | 01 02 06 08 11 12 | 215 | 225 | `17dbda12d340c938e070d578b5f89bb62b35c87b` | `42cfb5f3a6d122f68856d533cc51fec1047d4d9d` | 大厅公告板热点左上角 24×24 金框木牌标记（16px 图标居中） |
| `icon-back` | 16×16 | `icon-back-1x.png` / `icon-back-2x.png` | 68/256 | 02 03 | 146 | 175 | `46a8a9d51cf257228cf09f1868a36e8544623fcb` | `49372188200c15ffbd0af14b11720deb9fab87c8` | 「← 返回列表」「返回公会场景」按钮左侧 16px（替换文字箭头 ←） |
| `icon-dim-gender` | 16×16 | `icon-dim-gender-1x.png` / `icon-dim-gender-2x.png` | 54/256 | 01 02 08 | 172 | 194 | `bc65573078f1b1ededdf5101e372f88c3e8d9192` | `43f164ca4192a6a4d9dde682eb6d0d85f589b56f` | 创建页「性别」.field__label 左侧 16px |
| `icon-dim-race` | 16×16 | `icon-dim-race-1x.png` / `icon-dim-race-2x.png` | 85/256 | 01 03 04 08 | 208 | 239 | `2fdc57d10e4da1d73cf1e1cda5d1788d34f888ee` | `1a4e3c84fbd98ee6c623e20571bcaceae709698c` | 创建页「种族」.field__label 左侧 16px |
| `icon-dim-hair` | 16×16 | `icon-dim-hair-1x.png` / `icon-dim-hair-2x.png` | 118/256 | 01 06 11 | 169 | 203 | `8fa6126bddcfb7652922e4c10315d73f40c64040` | `36e0776c71f0966aff21109ab5aaf1c52552d429` | 创建页「发型」.field__label 左侧 16px |
| `icon-dim-outfit` | 16×16 | `icon-dim-outfit-1x.png` / `icon-dim-outfit-2x.png` | 134/256 | 01 08 09 10 | 193 | 216 | `33ec1d1bcd7fa3aa14341f9bdd3ba8c78e522924` | `e08666ab62fe28ebef5c36b46f55820b5231273a` | 创建页「服饰」.field__label 左侧 16px |
| `icon-dim-job` | 16×16 | `icon-dim-job-1x.png` / `icon-dim-job-2x.png` | 90/256 | 01 02 07 08 11 | 176 | 195 | `6ad49f78841c15080bff83915f0c6b7c90be6b3d` | `f4e838ce16d6cd62513f41448435ab01daa5c7b8` | 创建页「职业（武器）」.field__label 左侧 16px |
| `icon-cat-code` | 12×12 | `icon-cat-code-1x.png` / `icon-cat-code-2x.png` | 38/144 | 07 08 | 155 | 177 | `3a094bfd48c7dc1493467f76778b6cb8e9041689` | `9bfa727a9cdfd01df5ff7552e84f54aeca90a36d` | 列表卡「代码任务」徽章内 12px（徽章加宽约 18px） |
| `icon-cat-art` | 12×12 | `icon-cat-art-1x.png` / `icon-cat-art-2x.png` | 39/144 | 01 05 08 11 | 162 | 183 | `01f79a20192f07bdf4970fc764f66a7105d91d73` | `9ac2473bb77594843a37322e3a3ffc07c206337d` | 列表卡「美工任务」徽章内 12px |
| `icon-posted` | 12×12 | `icon-posted-1x.png` / `icon-posted-2x.png` | 68/144 | 01 02 08 | 152 | 169 | `f182b5d0daefb70974c4de0844e9a5afdccbb10a` | `d68fc8e647d78f55749ca60fcd1a79c1aa9963e3` | 「已发任务墙」徽章内 12px（.quest-badge--posted） |
| **合计** | — | 13 件 26 PNG | — | — | **2451** | **2818** | — | — | 1×+2× 共 **5,269 B**（≤120 KB 建议） |

调色板说明：面板木框用 01 ink / 02 ivory（角钉）/ 08 gold（边线）/ 11 leather / 12 leatherDark / 06 chestnut；金边用 01/02/08；图标为 01 墨线描边 + 08 金点缀 + 02 象牙 + 木/皮革/绿/紫（P-03/P-04/P-06/P-07 同族）；未使用扩展色。

## 3. 每件为何不能用 CSS（理由表）

| 组 | 件 | 为何 CSS 做不到 / 做得不好 | 回退（不做现状能否接受） |
| --- | --- | --- | --- |
| P1 | panel-frame, panel-frame-gold | CSS 只能画 1px 单色边框 / 圆角 / 渐变；画不出「墨线 + 金线 + 2px 木质立体倒角 + 金角钉」这种 8×8 角的像素框。九宫格（border-image）还必须是一张固定切图的位图，CSS 渐变无法切成 9 片。 | 不做：现状 CSS 1px 圆角边框可接受，仅少一层「公会木框」质感；无功能损失。 |
| P2 | icon-profile, icon-board, icon-back | 系统字体没有对应字形（人物 / 公告板）；用 emoji 会带彩色抗锯齿、跨端样式不一，与 16 色像素风冲突。 | 不做：现状文字按钮「个人面板」「← 返回列表」可读，仅缺图标指引；无功能损失。 |
| P3 | icon-dim-gender, icon-dim-race, icon-dim-hair, icon-dim-outfit, icon-dim-job | 创建页五维标签目前只有文字；♂♀ 等 Unicode 符号字形依赖系统字体、风格不统一且缺服饰/职业符号。 | 不做：标签文字（性别 / 种族 / 发型 / 服饰 / 职业）本身自明，图标只是加速扫读。 |
| P4 | icon-cat-code, icon-cat-art | 分类徽章文字（代码任务 / 美工任务）CSS 已能做；加 12×12 图标是为了列表快速扫读分类，属于「画出来明显更好」而非「CSS 画不出」。 | 不做：现状文字徽章完全可接受（此组为增强项，可整组裁掉）。 |
| P5 | icon-posted | 同 P4：徽章文字 CSS 已能做，图标是扫读增强；便签 + 金钉图形无对应字形。 | 不做：现状纯文字「已发任务墙」徽章可接受（可单独裁掉，不影响 P1–P4）。 |

可访问性 / 触控（320 宽）：
- P1：24×24 逻辑件按 9-slice 拉伸；边角 8px 不缩放，中段为纯色条带（横向/纵向均匀），任意整数倍拉伸不糊。320 宽下卡片 284×87 ≥ 最小 16×16（8+8），不裁切。
- P2：16×16 硬边像素，1× 在 320 宽下每个像素 1 CSS px：轮廓由 02/08 高对比色块承担，实测 1× 仍可辨（见下方 1× 预览）。
- P3：16×16，与 12px 标签文字同行（图标 + 6px + 文字）；320 宽下 chips 已折行但 label 行宽 284 足够。
- P4：12×12，徽章内图标 + 2px + 10px 文字；320 宽徽章行放得下（卡宽 284，两枚徽章约 66+4+44=114）。
- P5：12×12；320 宽下「已发任务墙」徽章约 6+12+2+50+6=76px，卡宽 284 放得下。

## 4. 九宫格方案与拉伸规则（P1）

- 画布 24×24，边 8px（角 8×8 不缩放；上下边 8×8 中段、左右边 8×8 中段、中心 8×8）。
- 切片：`border-image-slice: 8 fill; border-image-width: 8px; border-image-repeat: stretch;`（中段每条都是横向/纵向纯色条带，stretch 只会把纯色条带拉宽，不会糊；若换 `round` 则每 8px 重复金角钉节奏，不推荐）。
- 最小尺寸：16×16（8+8）；现有卡 354×87、320 卡 284×87、详情 354×481、话题卡 354×115、个人卡 354×261、等级卡 354×84 均 ≥ 2×8。
- 不模糊：用 1× 文件 + `image-rendering: pixelated`（DPR2 浏览器整数 2 倍放大）；或换 2× 文件并把 slice/width 加倍（16 / 16px）。
- 文字安全区：现有卡/面板 padding 起点 ≥11px（`quest-card` 徽章起点 13,11），边框 8px 不遮字；实现时卡 `border: 0; border-radius: 0;` 后把 padding 保持原值即可。
- 金边（备选）：同一 24×24 / 边 8 规格，只用于 `.profile-rank` 与 `.publish__notice`（现状 CSS 本来就是金色边框语义），不铺满。

## 5. 现状 CSS 截图 vs 换图后 mock 对照

`docs/art/p05-drafts/mock-base/`：8 张现状截图（390×844 DPR1：hall / list / detail / publish / profile / create；320×568：list） + `rects.json`（DOM rect + 文本，390 列表全页 1167 高）。
`docs/art/p05-drafts/mock-after-*.png`：脚本用 PIL 叠件合成（不启动浏览器、不联网）：

- `mock-after-390-hall.png`：`.scene__profile` 按钮重绘为 16px icon-profile + 文字（按钮宽 70→90，右缘 376 不变，padding 10）；`.scene__hotspot` 左上角 24×24 墨底金框木牌 + 16px icon-board（热点点击区不变）。
- `mock-after-390-list.png`：8 张 `.quest-card` + `.topic-guide` 贴 panel-frame 9-slice（边框 8px）；分类徽章重绘为 12px 图标 + 文字（徽章宽 54→约 72，其后「待接取」顺延 4px）；`.secondary`「返回公会场景」重绘为 icon-back + 文字。
- `mock-after-390-detail.png`：`.board__back` 重绘为 icon-back + 「返回列表」；`.quest-detail` 贴 panel-frame。
- `mock-after-390-profile.png`：`.profile-card` 木框 + `.profile-rank` 金边 + 返回按钮 icon-back。
- `mock-after-390-create.png`：五个维度 `.field__label` 左侧 16px 图标（性别/种族/发型/服饰/职业（武器）），文字 12px muted 原样，chips 不动。
- `mock-after-320-list.png`：320×568 首屏同一套替换（卡 284 宽仍容纳 2 枚徽章）。

未贴评审板的 3 张（控板体积）：profile / create / 320-list，见上列文件。

## 6. 自检（脚本断言，全部通过）

- 16 色板内：13 件 ×（1×+2×）全部命中 style-guide 16 色；0 扩展色；每像素断言 `alpha ∈ {0,255}`、`RGBA`、硬边（2× = NEAREST）。
- 单件字节：最大 `panel-frame-2x` = 318 B（≤16 KB）；合计 26 PNG = 5,269 B（1× 2,451 + 2× 2,818；≤120 KB 建议）。
- 评审板：1680×3289，268,391 B（≤300 KB），sha1 `e021a7fc98ed48d0b518b94b6defd6f9f94ea4f5`；RGB 板面文字用零抗锯齿位图字（fontmode=1，同 P-04/P-06/P-07 做法）。
- 确定性：`--layers` 连跑两次，13 件 ×2 产物 sha1 全同；`--check` 通过。
- 未写 `src/assets/ui/`；未改 `src/`、`tests/`、`public/manifest.json`；`pnpm verify` = 15 files / 204 tests PASS。
- `docs/TASKS.md` 只改 P-05 行（REVIEW / art/p-05-concept / 基准 68bfa1e / 概念稿 v0.1 待裁决）与 P-05 卡（claim + 概念稿结果注记）。

复现：

```
python docs/art/tools/build_p05_concept.py --layers   # 只重出 p05-drafts/(1×/2× + mock)
python docs/art/tools/build_p05_concept.py            # 全部：drafts + mock + 评审板 + 本 spec
python docs/art/tools/build_p05_concept.py --check    # 只自检并打印统计
python docs/art/tools/build_p05_concept.py --assets   # 定稿后量产：写 src/assets/ui/（本轮未跑）
```

## 7. 裁决表 Q1–Q8（推荐均为 A；请逐条裁）

| 题 | 选项 A（推荐） | 选项 B（备选） |
| --- | --- | --- |
| Q1 选件清单 | 5 组 13 件：P1 九宫格 2、P2 导航 3、P3 五维 5、P4 分类 2、P5 已发徽章 1；其余不做 | 只做 P1+P2（3 件）压到最小 |
| Q2 九宫格方案 | 24×24、边 8px、`border-image-slice:8 fill` / `width 8px` / `stretch`；木框主、金边备 | 不做九宫格，只换图标 |
| Q3 图标画风与尺寸 | 16×16（P2/P3）+ 12×12（P4/P5）；1×+2×；01 墨线 + 08 金 + 02 象牙；0 扩展色 | 统一 16×16（徽章偏大，不推荐） |
| Q4 换图代码任务范围与供给节点 | 另开 1 个 T 任务：只换 5 类元素 6 屏位（大厅 HUD/热点、列表卡/徽章/返回、详情、发布返回、个人面板、创建 label）+ `src/assets/ui/` 26 文件 + CSS（border-image / inline-flex / img 16-12px / pixelated）；不改布局、交互、文案；节点：P-05 定稿量产后供给（与 T-005 换皮同批更佳），不阻塞后续功能任务 | 拆成 P1 换图 + 图标换图 2 个 T 任务 |
| Q5 「已发任务墙」徽章图标 | 做（icon-posted 12×12，已含 13 件内） | 不做（可单独裁，不影响 P1–P4） |
| Q6 320 可辨性 | 1× 不缩小；16/12px 在 320 宽可辨（mock-after-320-list.png；两徽章 ~114px < 卡宽 284） | 320 下隐藏分类图标（不推荐） |
| Q7 2× 与不模糊 | CSS 用 1× + `image-rendering:pixelated`；2× 随包供 srcset/image-set 或 border-image slice 16 | 只出 1× |
| Q8 是否整套换皮 | 否：只 5 类元素，chips/输入框/按钮底色/dpad/披露块/场景保持现状 CSS | 是（不推荐） |

## 8. 量产落盘路径与代码交接（提案；本轮不实施）

- 落盘：`src/assets/ui/<key>.png` + `<key>@2x.png`（13×2 = 26 文件；`--assets` 写出并断言与 drafts 同字节）。
- 命名：`panel-frame`、`panel-frame-gold`、`icon-profile`、`icon-board`、`icon-back`、`icon-dim-{gender,race,hair,outfit,job}`、`icon-cat-{code,art}`、`icon-posted`。
- CSS 交接（提案）：

```css
.quest-card{border:0;border-radius:0;
  border-image:url(../assets/ui/panel-frame.png) 8 fill / 8px stretch;
  image-rendering:pixelated}
.secondary{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.icon{width:16px;height:16px;image-rendering:pixelated}
.icon--sm{width:12px;height:12px}
```

- DOM 交接：返回按钮 `<img class="icon" src="assets/ui/icon-back.png" alt="">返回列表`（图标装饰用 `alt=""`，文字已表意）；徽章 `<img class="icon icon--sm" ...>` + 文字；五维 label 同样 16px；公告板热点木牌 `aria-hidden` 的视觉标记，不改点击语义。
- 供给节点：建议单独 T 任务（换图 T 任务）在 P-05 定稿后执行；本概念稿阶段不写 `src/assets/ui/`、不改 `src/`。

## 9. 红线 / 许可

- 无文字文案（图标与面板均不含字），不涉「报酬 / 接单 / 其他用户 / 信用评级」；不画小红书 logo；不描摹 `ref/`；不引第三方素材；全部自制。
- 许可：随仓库（同 P-03/P-04/P-06/P-07），LICENSES 行在交付批次追加。

## 10. 变更记录

- v0.1（2026-12-24）：首次概念稿（13 件 / 5 组；Q1–Q8 待裁决）。

