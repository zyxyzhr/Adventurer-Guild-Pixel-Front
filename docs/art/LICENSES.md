# 美术素材许可登记

按 `docs/TASKS.md`「美工轨通则」：素材必须自制或 CC0 / 可商用授权；每件交付在此登记（文件名、来源、作者、许可）。缺登记视为未验收。

| 文件 | 来源 | 作者 | 许可 | 备注 |
| --- | --- | --- | --- | --- |
| `docs/art/style-guide.md` | 自制（P-01 视觉规范初稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 文本规范 |
| `docs/art/palette.png` | 自制（由 `docs/art/tools/build_palette.py` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 16 色色板预览图；右下「设计稿归并预览」源自产品负责人手绘设计稿（2026-12-23，项目自有），仅作内部评审用 |
| `docs/art/tools/build_palette.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 palette.png 的脚本；字体引用系统已装微软雅黑/Consolas（不随仓库分发） |
| `docs/art/reference-notes.md` | 自制（文字说明） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 说明本地 `ref/` 参考图（产品负责人提供、不入库、不随包分发、仅作方向参考） |
| `docs/art/p02-concept-sheet.png` | 自制（由 `docs/art/tools/build_p02_concept.py` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 概念评审稿：6 组五维组合；纯像素程序化生成（网格数据 + 程序化服装），未使用参考图像素，未引入外链素材 |
| `docs/art/p02-spec.md` | 自制（文字草案） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 分层与接口草案（已审核通过 v1.0，2026-12-24） |
| `docs/art/tools/build_p02_concept.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 p02-concept-sheet.png 并输出自检断言；字体引用系统已装微软雅黑/Consolas（不随仓库分发） |
| `docs/art/tools/build_p02_assets.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 量产脚本：按 p02-spec 写 28 张分层 PNG（32×32、16 色、alpha 0/255）；本轮只试跑到临时目录 |
| `docs/art/tools/check_assets.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 量产验收脚本：文件集/规格/bbox/叠放等价/384 全量组合校验 |
| `docs/art/p03-concept-sheet.png` | 自制（由 `docs/art/tools/build_p03_concept.py` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-03 概念评审稿：主方案 A + 备选 B/C 同板对比、4× 局部、390×844 视口模拟、用色统计；纯像素程序化生成，未使用参考图像素与外链素材 |
| `docs/art/p03-scene-draft.png` | 自制（同上脚本；主方案 A 场景稿 720×1280） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-03 场景草案（量产 `src/assets/scenes/guild-hall.png` 的候选，过审后另派量产） |
| `docs/art/p03-spec.md` | 自制（文字草案） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-03 概念稿规格（分区坐标 / 用色映射 / 导出 / 自检 / P-04 建议 / 待拍板 Q） |
| `docs/art/tools/build_p03_concept.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 p03 评审板与场景稿，解析 src/world/scene.ts 并输出自检断言；字体引用系统已装微软雅黑/Consolas（不随仓库分发） |
| `src/assets/scenes/guild-hall.png` | 自制（由 `docs/art/tools/build_p03_concept.py --assets` 生成；与 `docs/art/p03-scene-draft.png` 同字节） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-03 正式素材**：公会大厅场景背景层，720×1280 RGB（不透明），10,114 B，12/16 色、0 板外色、2×2 对齐零抗锯齿；Q1 选定主方案 A（B/C 备选不入库） |
| `docs/art/p04-concept-sheet.png` | 自制（由 `docs/art/tools/build_p04_concept.py` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 概念评审稿 v0.1：4 物件 2× 原尺寸 + 720×1280 合成对齐 + 4× 局部 + 390×844 视口 + 用色统计 + 自检 / Q；纯像素程序化生成，未使用参考图像素 |
| `docs/art/p04-drafts/board.png` | 自制（同上脚本；2× 候选稿，逻辑 140×118 @ 110,96） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 公告板主方案 A（绿毡 + 木框 + 角包 + 盾徽 + 5 纸单），280×236 RGBA，3,015 B；候选，未写 src/assets |
| `docs/art/p04-drafts/board-b.png` | 自制（同上脚本；2× 候选稿，备选 B） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 公告板备选 B（软木 + 素框 + 5 纸，无盾徽），280×236 RGBA，2,786 B；**仅评审板留档、不入库**（待 Q2 裁决） |
| `docs/art/p04-drafts/table.png` | 自制（同上脚本；2× 候选稿，逻辑 112×58 @ 28,332） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 桌，224×116 RGBA，812 B；候选，未写 src/assets |
| `docs/art/p04-drafts/chair.png` | 自制（同上脚本；2× 候选稿，逻辑 44×62 @ 250,322） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 椅（正面），88×124 RGBA，697 B；候选，未写 src/assets |
| `docs/art/p04-drafts/rug.png` | 自制（同上脚本；2× 候选稿，逻辑 168×108 @ 96,432） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 地毯（象牙边带 + 菱形徽章），336×216 RGBA，3,036 B；候选，未写 src/assets |
| `docs/art/p04-drafts/composite.png` | 自制（同上脚本；guild-hall.png + 4 物件按逻辑坐标合成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 合成对齐图 720×1280 RGB，16,338 B；背景为已入库 `src/assets/scenes/guild-hall.png`（sha1 aacd2d10…） |
| `docs/art/p04-spec.md` | 自制（文字草案） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-04 概念稿规格 v0.1（坐标锚点 / bbox / 用色 / 导出 / 体积 / 自检 / 叠放 / Q1–Q9 / 复现） |
| `docs/art/tools/build_p04_concept.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 p04 评审板、4 张候选稿与合成图，解析 src/world/scene.ts 并输出自检断言；字体引用系统已装微软雅黑 / Consolas（不随仓库分发） |
| `src/assets/scenes/board.png` | 自制（`docs/art/tools/build_p04_concept.py --layers --assets` 生成；与 `docs/art/p04-drafts/board.png` 同字节） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-04 正式素材**：公告板主方案 A（绿毡 + 木框 + 角包 + 盾徽 + 5 纸），280×236 RGBA 8-bit，3,015 B，12/16 色、板外色 0、alpha 仅 0/255、2×2 零抗锯齿；Q1 = 2×（1 LP = 2 文件像素）、Q2 = 主方案 A 入库（B 仅留档）；sha1 c13c64c1… |
| `src/assets/scenes/table.png` | 自制（同上脚本；与 `docs/art/p04-drafts/table.png` 同字节） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-04 正式素材**：桌，224×116 RGBA 8-bit，812 B，6/16 色、off 0、alpha 0/255、2×2；sha1 445930ba… |
| `src/assets/scenes/chair.png` | 自制（同上脚本；与 `docs/art/p04-drafts/chair.png` 同字节） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-04 正式素材**：椅（正面），88×124 RGBA 8-bit，697 B，8/16 色、off 0、alpha 0/255、2×2；sha1 065b5511… |
| `src/assets/scenes/rug.png` | 自制（同上脚本；与 `docs/art/p04-drafts/rug.png` 同字节） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-04 正式素材**：地毯（象牙边带 + 菱形徽章），336×216 RGBA 8-bit，3,036 B，8/16 色、off 0、alpha 0/255、2×2；sha1 00f907fa… |
> 正式素材（P-02…P-07）交付时逐件在下方追加。
| `docs/art/p06-concept-sheet.png` | 自制（由 `docs/art/tools/build_p06_concept.py` 生成） | 像素美术师（AI 助手，Orca 项目） | P-06 概念评审稿 v0.1（1680×2500，226,093 B，P 模式固定色表）：六宫格模板 A/B + 示例填充 A/B + 最坏情况填充 + 坐标示意 + 4× 局部 + 用色统计 + 右栏自检/坐标表/交接/Q1–Q9；纯像素程序化生成，未用参考图像素 | P-06 概念评审板 v0.1 |
| `docs/art/p06-spec.md` | 自制（文字草案） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-06 概念稿规格 v0.1：画布 1080×1440、烘焙静态清单、文字区坐标表 T1–T8、fillText 规则、溢出/缩字、导出复现、自检、Q1–Q9（版式坐标表 = 交付物） |
| `docs/art/tools/build_p06_concept.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 P-06 模板 A/B、示例/最坏填充、坐标示意、4× 局部与评审板并打印自检断言；字体引用系统已装微软雅黑 / Consolas（不随仓库分发，烘焙静态字用 fontmode="1" 零抗锯齿落在 16 色内） |
| `docs/art/p06-drafts/quest-card-frame.png` | 自制（同上脚本；主方案 A 1080×1440 候选稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-06 任务单卡片模板主方案 A（深色木框 + 象牙纸 + 深林绿横幅），1080×1440 RGB，20,399 B，11/16 色、板外色 0；**主方案 A 已定稿入库**（Q1 = A，D-018）；量产 `src/assets/cards/quest-card-frame.png` 与本文件同字节 |
| `docs/art/p06-drafts/quest-card-frame-b.png` | 自制（同上脚本；备选 B 1080×1440 候选稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-06 备选 B（羊皮纸暖纸 03 + 深棕木框 12），1080×1440 RGB，19,082 B，11/16 色、板外色 0；仅留档 |
| `docs/art/p06-drafts/sample-a.png` / `sample-b.png` / `sample-worst.png` / `overlay-a.png` | 自制（同上脚本；示例填充 / 最坏填充 / 坐标示意） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-06 评审用样张：示例填充 A/B（seed-01 真实字段，模拟 Canvas fillText）、最坏填充（20/20/200/100/12 字）、坐标示意（T1–T8 青框 + 静态区金框） |
| `docs/art/p06-drafts/crop-{banner,badge,desc,foot}.png` | 自制（同上脚本；模板 A 4× 最近邻局部 560×380） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-06 评审用 4× 局部：横幅盾徽 80×88 / 分隔纹 + 分类徽章底板 / 「任务描述」烘焙标签 / 底部小字 + 纸边带 |
| `src/assets/cards/quest-card-frame.png` | 自制（`docs/art/tools/build_p06_concept.py --layers --assets` 量产；= `docs/art/p06-drafts/quest-card-frame.png` 同字节） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-06 正式素材（任务单卡片模板底图，Q1 主方案 A）**，1080×1440 RGB 不透明整图，20,399 B，11/16 色、板外色 0，sha1 `ba432dedca0e694848e8a5f7f3e35712649e1238`；D-018 裁决入库；B 仅留档；坐标表见 `docs/art/p06-spec.md` v1.0 |
| `docs/art/p07-concept-sheet.png` | 自制（由 `docs/art/tools/build_p07_concept.py --layers --assets` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 评审板 v1.0（1680×2790，261,439 B，sha1 `f8297ca38dbe6ec2a3ba63c106ce3c65d554e0c9`，P 模式固定色表）：图标 A/B + 64/128 缩略、封面 A/B + 390 宽缩略、4× 局部、用色统计、名称 / 简介表、右栏自检 / 权限一致性 / 送审交接 / 裁决结果（D-022 Q1–Q7 全 A）；纯程序化生成，未用参考图像素 |
| `docs/art/p07-spec.md` | 自制（文字规格） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 规格 v1.0（已审核通过，D-022）：裁决结果、画布 / 色板、图标与封面几何、烘焙文字坐标、导出模式 / 体积 / sha1、复现命令、权限一致性、送审定稿取值 |
| `docs/art/tools/build_p07_concept.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 P-07 图标 / 封面候选、缩略、4× 局部与评审板并打印自检断言；`--layers` / `--dump` / `--assets`（定稿后写 docs/release/）；字体引用系统已装微软雅黑 / Consolas（不随仓库分发，烘焙像素字用 fontmode="1" 零抗锯齿落在 16 色内） |
| `docs/art/p07-drafts/icon-a.png` | 自制（同上脚本；主方案 A 512×512 候选稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 应用图标主方案 A（深绿底 10 + 08 金边 24 + 盾徽 16px 格），512×512 RGB，2,058 B，8/16 色、板外色 0；定稿后量产 `docs/release/app-icon-512.png` 将与本文件同字节 |
| `docs/art/p07-drafts/icon-b.png` | 自制（同上脚本；备选 B 512×512 候选稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 图标备选 B（木牌 12/06/11 + 08 钉 + 盾徽 14px 格），512×512 RGB，2,248 B，9/16 色、板外色 0；仅留档 |
| `docs/art/p07-drafts/cover-a.png` | 自制（同上脚本；主方案 A 1080×1440 候选稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 上传封面主方案 A（大厅场景海报：P-03 墙面 / 地面原像素 + P-04 物件原像素 + P-06 风外框 + 像素字标题 / 标语 / 底文），1080×1440 RGB，28,238 B，12/16 色、板外色 0；底图引用已入库 `guild-hall.png` / `board.png` / `rug.png` / `table.png` / `chair.png` |
| `docs/art/p07-drafts/cover-b.png` | 自制（同上脚本；备选 B 1080×1440 候选稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 封面备选 B（羊皮纸公告单：P-06 `quest-card-frame.png` 0.5× 最近邻 + 墨线示意 + 像素字），1080×1440 RGB，29,426 B，12/16 色、板外色 0；仅留档 |
| `docs/art/p07-drafts/thumb-390-a.png` | 自制（同上脚本；封面 A 缩 390 宽） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 列表缩略可读性检查样张，390×520 RGB，14,602 B |
| `docs/art/p07-drafts/crop-{shield,title,scene,foot}.png` | 自制（同上脚本；4× 最近邻局部 520×352） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-07 评审用 4× 局部：图标 A 盾徽 / 封面 A 标题字 / 公告板 + 墙面 / 底部文案 |
| `docs/release/app-icon-512.png` | 自制（`docs/art/tools/build_p07_concept.py --layers --assets` 量产；= `docs/art/p07-drafts/icon-a.png` 同字节，脚本断言 sha1 相等） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-07 正式上传件：应用图标（D-022 Q1 = A）**，512×512 RGB 不透明 PNG，2,058 B，8/16 色、板外色 0，sha1 `503c6db13ede3b018af7e491e6a37eaf63c0abfc`；无文字；`docs/release/` 入仓库版本管理、不入 zip、不影响 `audit_zip` |
| `docs/release/app-cover-1080x1440.png` | 自制（同上脚本 `--assets` 量产；= `docs/art/p07-drafts/cover-a.png` 同字节，脚本断言 sha1 相等） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | **P-07 正式上传件：上传封面（D-022 Q2 = A）**，1080×1440（3:4）RGB 不透明 PNG，28,238 B，12/16 色、板外色 0，sha1 `cf218c251d4b01674f56de42226959b091d8f243`；底图引用已登记素材 `src/assets/scenes/guild-hall.png`（P-03）与 `src/assets/scenes/{board,rug,table,chair}.png`（P-04），外框 / 横幅 / 像素字自绘；无二维码 / URL / logo；`docs/release/` 入仓库版本管理、不入 zip |
