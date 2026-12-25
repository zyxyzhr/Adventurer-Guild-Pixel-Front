# 任务台账

只维护当前状态。进度见 [PROGRESS.md](../PROGRESS.md)，交接历史见 [HANDOFF.md](../HANDOFF.md)。任务编号唯一且不复用。

任务分两轨：`T-xxx` 代码轨（walking skeleton 切片 S0–S8），`P-xx` 美工轨（视觉规范与素材，见文末「美工轨」）。

| ID | 任务 | 依赖 | 状态 | 负责人 | 分支 | 基准 | 证据或阻塞 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-001 | 核实首个可交付场景与平台约束 | - | DONE | Hermes Agent | feat/t-001-platform-constraints | 8f65176 | 结论见下方任务卡「T-001 结论」 |
| T-002 | S0 工程脚手架 + 空壳 zip | T-001 | DONE | Hermes Agent | feat/t-002-walking-skeleton-scaffold | 95eb4aa | `pnpm verify` PASS（4 tests）；zip 1,593 B；audit_zip PASS；官方 audit PASS |
| T-003 | S1 角色创建 ↔ Storage | T-002 | DONE | Hermes Agent | feat/t-003-character-storage | cdff9e2 | `pnpm verify` PASS（27 tests）；zip 4,551 B；audit PASS；mock xhs e2e 通过 |
| T-004 | S2 公会场景 + 触控移动 | T-003 | DONE | 前端工程师（Orca bot） | feat/t-004-guild-scene-touch | 26037c2 | 验收通过并合并 PR #8（merge 08fa917）；`pnpm verify` PASS（7 文件 56 tests）；zip 8,858 B；audit_zip / 官方 audit PASS；390×844 CDP 三视图截图核验；详见任务卡「结果注记」 |
| T-005 | S3 任务大厅（预置任务 + 详情） | T-004 | DONE | 前端工程师（Orca bot） | feat/t-005-quest-hall（PR #14 已合并 848dde1） | 22ba1ce | 总调度复核通过并合并：`pnpm verify` PASS（10 文件 85 tests）；zip 12,398 B；audit PASS；390×844 CDP e2e（列表 8 种子、空态可达、详情 7 字段、返回 pos=180,520）；零写入；详见任务卡「结果注记」 |
| T-006 | S4 发布任务（本地） | T-005 | DONE | 前端工程师（Orca bot） | feat/t-006-publish-quest（PR #18 已合并 098d990） | af865d0 | 总调度复核通过并合并：`pnpm verify` PASS（10 文件 109 tests）；zip 14,773 B；audit PASS；localStorage=0；app.js 16 色 / style.css 7 色；390×844 CDP e2e（发布 → 列表首卡 me-… → 详情 → 返回 180,520 → reload 后仍在），零 events 写入；详见任务卡「结果注记」 |
| T-007 | S5 接取任务 + 个人面板 | T-006 | DONE | 前端工程师（Orca bot） | feat/t-007-accept-profile（PR #22 已合并 908e75c） | e6c71a2 | 总调度复核通过并合并：`pnpm verify` PASS（13 文件 144 用例）；zip 24,018 B（5 files）；audit PASS；localStorage=0；app.js 16 色 / style.css 7 色；390×844 CDP e2e（面板空态/已接取→接取 seed-01 留详情+notice+accepted 1 条→chip 我接取的 count=1→reload 后仍在→再接 seed-02→发布自己任务无接取按钮→events 9 条 5 事件含 quest_published 无 PII→errs=[]）；D-014 已记录 |
| T-008 | S6 任务单卡片 + postNote | T-006 | DONE | 前端工程师（Orca bot） | feat/t-008-note-card（PR #26 已合并 da562e2） | 503a269 | 总调度复核通过并合并：verify 15 文件 179 用例；zip 34,311 B（9 files）audit PASS 0 warning；localStorage 0；app 16 色 / css 7 色；card.ts 无字面 hex；xhs.ts 仅 +76 行（不改现有函数）；e2e_t008 重跑全通（postNote title 7 / content 144 / photo_publish / 1 图 / 无 http；postedToNote:true 其余字段不变；events quest_posted_to_note 6 名无 PII；reload 保持；再次发起 quests 仍 1 条；种子无按钮；失败兜底保存相册）；卡片 PNG 1080×1440 128,363 B 目检通过；口径 D-016 |
| T-009 | S7 评论接单 + 话题引导 | T-008 | DONE | 前端工程师（Orca bot） | feat/t-009-comment-guide（PR #29 已合并 86d6c97） | 7507a66 | 总调度复核通过并合并：verify 15 文件 191 用例；zip 35,210 B（9 files）audit PASS 0 warning；localStorage / clipboard / execCommand 均 0；app 16 色 / css 7 色；xhs.ts 仅 +68 行无删除；e2e_t009 重跑全通（话术 38 字 → payload post_comment + media_bean filePath + snapshot 21 B + saveToAlbum false；三种失败文案 + 按钮恢复；无 API / 低版本无按钮但话术仍在；seed-04 / 已接取无接单区；events 7 名无 PII）；截图目检 390 无溢出；口径 D-017 |
| T-010 | S8 合规审计 + 送审件 | T-004, T-007, T-009 | DONE | 前端工程师（Orca bot） | feat/t-010-release-audit | 3e0780a | 开工认领；口径见任务卡（Q1–Q12，D-019）；PR #32 → 8f5cb3a |
| T-011 | 美工轨任务台账（P-01…P-08） | T-001 | DONE | Hermes Agent | docs/t-011-art-track-ledger | ed1edd4 | 见文末任务卡；文档改动，`pnpm verify` 仍通过 |
| T-012 | S1b 角色五维自由组合（gender / race / hair / outfit / job） | T-003 | DONE | Hermes Agent | feat/t-012-character-builder | 4fd831f | `pnpm verify` PASS（38 tests）；zip 6,130 B；audit PASS；CDP mock e2e 通过（含 v1 升级） |
| T-013 | 占位色板 + CSS 变量对齐 16 色 | P-01 | DONE | 前端工程师（Orca bot） | feat/t-013-placeholder-palette | 8eebbf5 | 验收通过并合并 PR #11（merge 0c09c29）；`pnpm verify` PASS（7 文件 58 用例）；zip 8,891 B + `audit_zip.py` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex = 16 色板（0 个旧值/场景临时色）；`dist/style.css` 规则体无字面 hex（仅 5 个按 D-009 Q5 保留的 CSS 变量）；390×844 CDP 截图 + 计算样式确认配色正常；PR 见链接 |
| T-014 | 场景换图接入（P-03 背景 + P-04 四物件） | T-007, P-03, P-04 | DONE | 前端工程师（Orca bot） | feat/t-014-scene-assets | d581a7d | 实现完成，待总调度验收（D-020；verify 15/194；HTTP e2e 通过）；总调度验收：PR #35 → a7aa305|
| T-015 | 卡片换模板（P-06 底图 + T1–T8） | T-008, P-06 | DONE | 前端工程师（Orca bot） | feat/t-015-card-template | 4769a3a | 实现完成，待总调度验收（D-021；verify 15/199；e2e_t008/t015 HTTP 通过）；总调度验收：PR #37 → a78c6de|
| T-016 | 相册保存移入 click 同步栈（JS-MEDIA-001 CRITICAL） | T-008, T-015 | DONE | 前端工程师（Orca bot） | fix/t-016-save-album-gesture | 68bfa1e | 实现完成待验收（D-023；verify 15/204；dist app.js 相册字面 =1；e2e_t008/t015 HTTP 通过）；总调度验收：PR #40 → 69e3e14|
| T-016b | 相册保存按钮改 `.onclick`（平台扫描不认压缩后反引号 `click`） | T-016 | DONE | 前端工程师（Orca bot） | fix/t-016b-click-literal | 69e3e14 | 实现完成待验收（D-023 补段；verify 15/204；dist `.onclick=` 上下文、相册字面 =1；e2e_t008 HTTP `album_sync=1`）；总调度验收：PR #41 → d45ee33|
| T-017 | 大厅场景 v2：摇杆 / 交互键 / 3 视角行走动画 / 19 预设角色名册 / 坐标 v2 | - | DONE | 前端工程师（Orca bot） | feat/t-017-hall-v2 | 192dbc1（原 67d3866，rebase PR #46 后） | 实现完成待验收（D-027；verify 17/227；zip 52,784 B；e2e 通过）；总调度验收：PR #47 → 9831f0b；素材收口由 T-019 承接 |
| T-018 | 任务公告栏面板 v2（参考图 #2 结构；CSS 先落地，P-10 贴图槽位预留） | - | DONE | 前端工程师（Orca bot） | feat/t-018-board-panel | 9831f0b | 实现完成待验收（D-028；verify 17/236；zip 56,167 B；e2e 通过）；总调度验收：PR #49 → a6a1f20；P-10 换肤另派 |
| T-019 | 大厅 v2 真素材收口（HALL_V2_READY=true + 真场景/真名册 e2e + 4 张截图） | B | DONE | 前端工程师（Orca bot） | feat/t-019-hall-v2-finalize | 403e587 | 实现完成待验收（D-029；verify 17/239；zip 160,631 B；e2e 逐帧像素对比 sheet 全 match）；总调度验收：PR #51 → 52f7038 |
| T-020 | 大厅小修：底部黑边处理 + 摇杆常驻淡显 | B | DONE | 前端工程师（Orca bot） | feat/t-020-hall-polish | 52f7038 | 实现完成待验收（D-030；verify 17/240；zip 160,785 B；390/360 e2e + 3 截图目检）；总调度验收：PR #52 → 63056a5 |
| T-021 | P-10 UI 套件换肤（13 槽位 → 面板/详情/发布页） | B | DONE | 前端工程师（Orca bot） | feat/t-021-ui-skin | 01414ec | 实现完成待验收（D-031；verify 18/248；zip 286,377 B；390/360 e2e + 4 截图目检）；总调度验收：PR #56 → 89ec09a（head 22d4feb；对比度/浅纸表单复审通过；verify 18/248、zip 286,377 B） |
| T-022 | 公告栏置顶征集 + 接取/发布跳转小红书（postNote/share）+ 停前端自接取 | B | DONE | 前端工程师（Orca bot） | feat/t-022-xhs-flow（PR #61 已合并 d41465e） | 8f50b66 | 验收通过并合并：main `d41465e`（独立复核 verify 18/257；zip 543,494 B / sha256 8c2338a7…；audit 双 PASS；e2e 复跑 + 6 张截图目检通过）；详见任务卡 |
| T-023 | 看板娘站位/可点 + RPG 立绘对话 + 公告板引导（离线，P-11 素材运行时接入） | B | REVIEW | 前端工程师（Orca bot） | feat/t-023-receptionist-dialog | e163a7c | 实现完成待验收（D-034；原 d41465e，rebase e163a7c 含 P-11 PR #62）：verify 20/276；zip 953,088 B / sha256 533953ac…；audit 双 PASS；P-11 真素材已接入，e2e 390×844 + 360×640 缺图占位/真素材两态均通过；见任务卡 |
| P-01 | 视觉规范（色板 / 像素粒度 / 逻辑尺寸） | - | DONE | 像素美术师（Orca bot） | art/p-01-visual-spec | 26037c2 | v1.0 审核通过（D-009）；PR #9 合并（merge 1fc09b7）；交付 docs/art/{style-guide.md,palette.png,LICENSES.md,reference-notes.md,tools/build_palette.py}；`pnpm verify` 仍 PASS |
| P-02 | 主角精灵（v3 定稿 40×56；标准 R1C1 已入库；R2A 批 1/2 已验收合并 `67d3866`/`192dbc1`；**D-026：19 定稿预设 + 3 视角×3 帧行走；标准人物 3×3 sheet 样张待评审**） | P-01 | DONE | 像素美术师（Orca bot） | art/p-02-v3-walk-batch3 | 664f183 | D-025（v2 画布/锚点/32 色板/硬规则）+ R1C1 标准入库（40×56、26×50、24 色、5 层 `.pxo` 8,120 B、1×/2×、对比板 111,393 B；SOP `WORKFLOW.md`、`palette-p02v2.json`）；R2A 批 1（PR #45 → `67d3866`）与批 2（PR #46 → `192dbc1`）共 12 个前视验收合并。**D-026 取代 R2B 37 层**：角色=19 定稿预设 + 3 视角×3 帧行走（单帧 40×56/主体 ≤32×50/锚点 (20,55)/第 55 行透明；sheet 列待机·迈步A·迈步B，行正·背·右；1× 120×168、2× 240×336；9 帧×5 层 `.pxo`；循环 [1,0,2,0]@8fps；规范 `docs/art/p02-spec-v3.md`）。样张交付：`character-library/standard-r1c1/{standard-r1c1.pxo 33,182 B 9 帧×5 层, sheet-1x.png 120×168 5,442 B, compare.png 1440×900 185,201 B, meta.json 4,213 B}`；落库 `src/assets/characters/roster.json` + 12×`roster/<id>/front.png`（80×112）+ 12×`meta.json` + `roster/standard-r1c1/sheet.png`（240×336）；9 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、24 色 ⊆ 32 色板、alpha 0/255、2× 2×2 最近邻、帧 0=已批准 R1C1 逐像素、每帧 5 层合成=1×；未写 src 代码、未改 style-guide（待 v3 批复）、未做批 3/其余 18 行走；P-09 场景套件另分支 `art/p-09-scene-kit-v2`；复核修正背面走步并 rebase `a6a1f20`，verify 17/236。**P-02 v3 行走批量第 1 批（2026-12-24，分支 `art/p-02-v3-walk-batch1`，基准 main `63056a5`〔含 T-019/T-020〕）**：第 1 行剩余 5（r1c2..r1c6）+ 第 2 行 C1（r2c1）共 6 个 3×3 行走 sheet 交付，`docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, meta.json}` （`<id>.pxo` 六件合计 189,678 B、9 帧×5 层；`sheet-1x.png` 120×168 合计 32,041 B；`compare.png` 1440×900 每张 ≤300 KB 合计 994,369 B，含本地定稿裁切↔4× 网格↔逐帧 bbox；meta 追加 `walk`） + `src/assets/characters/roster/<id>/sheet.png` 240×336（六件合计 49,357 B）+ `meta.json` `walkReady=true`（追加 `walk`）+ `roster.json` 6 条补 `sheet/sheetSize/sheet1x/sheetBytes/sheetSha1/walkReady=true`；新增 `r2a-row1-walk-compare.png`（第 1 行 6 角色标准+批 1 五角色，1680×560 55,576 B）与 `r2a-row2-walk-compare.png`（第 2 行 C1 完成 / C2–C6 待后续批次，22,084 B）。自检：6×9 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、色数 22/24（⊆ 32 色板）、alpha 仅 0/255、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0=已批准 R2A 前视逐像素（5 层原样）、`.pxo` 经 Pixelorama v1.2.5-stable CLI 重开导出 1× 与自检逐像素一致；`pnpm verify` 17 文件 240 用例全绿（dist app.js 203.56 kB 因 6 张 sheet 以 `?url` 内联 base64 属预期）；未改 src 代码/测试/文案/`ref/`/style-guide；P-05 仍冻结，未做批 2/3；PR #53（https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/53）。**P-02 v3 行走批量第 2 批（2026-12-24，分支 `art/p-02-v3-walk-batch2`，基准 main `01414ec`〔含 P-10 UI 套件 v2〕，rebase 至 `89ec09a`〔含 T-021 换肤〕）**：第 2 行 C2–C6（r2c2..r2c6）共 5 个 3×3 行走 sheet 交付，`docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, meta.json}` （`<id>.pxo` 五件合计 154,888 B、9 帧×5 层；`sheet-1x.png` 120×168 合计 25,159 B；`compare.png` 1440×900 每张 ≤300 KB 合计 813,905 B，含本地定稿裁切↔4× 网格↔逐帧 bbox；meta 追加 `walk`） + `src/assets/characters/roster/<id>/sheet.png` 240×336（五件合计 37,506 B）+ `meta.json` `walkReady=true`（追加 `walk`）+ `roster.json` 5 条补 `sheet/sheetSize/sheet1x/sheetBytes/sheetSha1/walkReady=true`；更新 `r2a-row2-walk-compare.png` 为第 2 行 6 角色全量（1680×560 48,207 B，C1+C2–C6 全部 walkReady）。自检：5×9 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、色数均 24（⊆ 32 色板）、alpha 仅 0/255、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0=已批准 R2A 前视逐像素（5 层原样）、`.pxo` 经 Pixelorama v1.2.5-stable CLI 重开导出 1× 与自检逐像素一致；`pnpm verify` 18 文件 248 用例全绿（rebase 后；dist app.js 278.01 kB（gzip 164.59 kB）因含 13 张 UI skin @2x 与 12 张 sheet 内联 base64 属预期；style.css 27.39 kB）；未改 src 代码/测试/文案/`ref/`/style-guide；P-05 仍冻结，批 3（第 3 行 7 个）未开；12/12 已有角色 walkReady；PR #57（https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/57）。**P-02 v3 行走批量第 3 批（2026-12-24，分支 `art/p-02-v3-walk-batch3`，基准 main `664f183`〔含 P-10 UI 套件 v2、T-021〕）**：第 3 行 C1–C7（r3c1..r3c7）共 7 个角色**首次落盘**（R2A 前视 + 3×3 行走 sheet）：每角色 `docs/art/character-library/<id>/` 交付 `<name>.pxo/.png/_2x.png/_compare.png`（前视 5 层 `.pxo` 7 件合计 52,298 B、1× 40×56 合计 15,526 B、2× 80×112 合计 17,356 B、单角色前视对比板 920×500 合计 642,500 B 且每张 ≤300 KB）、`<id>.pxo`（9 帧×5 层，7 件合计 235,022 B）、`sheet-1x.png` 120×168（合计 48,343 B）、`compare.png` 1440×900（≤300 KB，合计 1,173,451 B，含定稿裁切↔4× 网格↔逐帧 bbox）、`meta.json`（前视 + `walk`）；落库 `src/assets/characters/roster/<id>/front.png` 80×112（合计 17,356 B）+ `sheet.png` 240×336（合计 57,341 B）+ `meta.json`（`walkReady=true`）；`src/assets/characters/roster.json` 新增 7 条（19/19 全 walkReady，现有 12 条字段格式未动）；新增第 3 行对比板 `r2a-row3-compare.png`（前视 7 列，1920×860 272,658 B ≤300 KB）与 `r2a-row3-walk-compare.png`（行走 7 列，1920×560 60,722 B）。自检：7 个前视 40×56、24 色 ⊆ 32 色板、bbox 全 ⊆ x4..35/y5..54、第 55 行透明、5 层（线稿/底色/阴影/高光/道具）经 Pixelorama v1.2.5-stable 实际编辑「高光」层 2 px 保存并 CLI 导出 1×/2×（2× 严格 2×2 最近邻）、前视对比板目检通过；7×9=63 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行透明、24 色、alpha 0/255、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0=各角色前视逐像素（5 层原样）、正面/背面/侧面 A/B 与待机差异均有迈步（正/背 2× 672–1528 px，侧 580–1276 px，`check_roster_sheets.py` 19/19 flags=OK）；`pnpm verify` 18 文件 248 用例 PASS（dist app.js 389.59 kB gzip 239.55 kB，19 张 sheet 经 `?url` 内联 base64 属预期；style.css 27.39 kB 未变）；未改 src 代码/测试/文案/`ref/`/style-guide；P-05 仍冻结；19/19 角色 walkReady，P-02 行走批量完成；总调度收口：批 2 PR #57 → 664f183、批 3 PR #58 → 113e0b5；19/19 角色 front.png+sheet.png walkReady、roster.json 19 条；19 张 3×3 行走 sheet 全过（verify 18/248）；D-026 完成，R2B 层变体取消；**2026-12-25 侧面修订**：按用户侧面定稿重绘 row 2（朝右），19/19 角色全部补齐并提交（分支 `art/p-02-side-views`，base main `1e6e9cf`，PR #60 待合并，详见 PROGRESS） |
| P-03 | 公会场景背景 720×1280 | P-01 | DONE | 像素美术师（Orca bot） | art/p-03-concept（PR #17 已合并 b43ab56） | af865d0 | 总调度复核通过并合并：`src/assets/scenes/guild-hall.png` 720×1280 RGB 10,114 B，12/16 色、0 板外色、2×2 对齐零抗锯齿、sha1 = draft；评审板 v1.0（107,562 B）；spec v1.0；`--layers --assets` 复现同 sha1；`pnpm verify` PASS（10 文件 109 用例） |
| P-04 | 场景物件（公告板 / 桌椅 / 地毯） | P-01 | DONE | 像素美术师（Orca bot） | art/p-04-concept（PR #24 已合并 c36afb9） | 9669380 | 总调度复核通过并合并：量产 `src/assets/scenes/{board,table,chair,rug}.png`（280×236 3,015 B / 224×116 812 B / 88×124 697 B / 336×216 3,036 B；RGBA8、12/6/8/8 色全 ∈ 16 色板、off 0、2×2、bbox 全在 rect 内、合计 7,560 B）；评审板 v1.0 118,906 B、p04-spec v1.0（Q1–Q9 裁决表）、`--layers --assets` 复现同字节；Q1 订正 style-guide/p03-spec 为 2×；`pnpm verify` PASS（13 文件 144 用例）；D-015 |
| P-05 | UI 件（按钮 / 面板 / 图标） | P-01 | IN_PROGRESS | 像素美术师（Orca bot） | art/p-05-concept | 68bfa1e | 概念稿 v0.1 审核通过（D-024，Q1–Q8 全 A，PR #42 → a00f853）。5 组 13 件 / 26 PNG 5,269 B / 板 268,391 B。**量产暂缓**：等 P-02 定稿 2.0 规范批复后恢复；换图另开代码任务（2026-12-24 收口：P-02/P-09/P-10 已完成；P-05 量产是否恢复或并入 P-10 待产品负责人决定，当前仍冻结） |
| P-06 | 任务单卡片模板 1080×1440 | P-01 | DONE | 像素美术师（Orca bot） | art/p-06-concept（PR #28 已合并 1165cd6） | 7507a66 | 总调度复核通过并合并：量产 `src/assets/cards/quest-card-frame.png`（1080×1440 RGB 20,399 B 11/16 色 off 0 sha1 ba432ded… = draft 同字节）；评审板 v1.0 234,240 B、p06-spec v1.0（Q1–Q9 全 A、T1–T8 坐标表与代码交接清单）；`--layers --assets` 复现同字节；旧路径废止并改 TASKS；`pnpm verify` PASS（15 文件 191 用例）；D-018；换模板代码任务另派 |
| P-07 | 上传件（图标 / 封面 / 名称简介） | P-01 | DONE | 像素美术师（Orca bot） | art/p-07-uploads | 4769a3a | 2026-12-24 定稿 v1.0（D-022 Q1–Q7 全 A，组 1 文案）：量产 `docs/release/app-icon-512.png`（2,058 B sha1 `503c6db1…`）/ `app-cover-1080x1440.png`（28,238 B `cf218c25…`）/ `submission.md`（6,019 B `69fcf3db…`）；板 v1.0 261,439 B `f8297ca3…`；连跑两次 sha1 全同；`pnpm verify` 15/194 PASS；manifest 由总调度台账 PR 同步；T-010 前；总调度验收：PR #34 → f7f891e|
| P-08 | （可选）BGM / 音效 | - | TODO | - | - | - | 美工轨，可选，后续 |
| P-09 | 场景比例套件 v2（大厅 v3 + 公告栏重绘 + 桌椅地毯新比例，D-026） | P-01 | DONE | 像素美术师（Orca bot） | art/p-09-scene-kit-v2 | a6a1f20 | 2026-12-24 | 概念复审通过；小修完成：hall v3 润色（火把/旗串/地板细节/窗光斑/PLAY_AREA 外环境道具）、mock-390 HUD 改头像+昵称+职级（无货币）、落盘 `src/assets/scenes/` 五件替换 v1（board-crest 留 docs/p09）；rebase `a6a1f20`，`pnpm verify` 17/236；PR #50。**P-09b 小修（2026-12-24，msg_b8fb8d15e7c5，另分支 `art/p-09b-hall-no-crest`）**：hall.png 移除墙中央大盾徽（含顶冠/射线/小印），留空素灰泥，公告栏盾徽为唯一焦点；重导 hall.png 720×1280 22,165 B sha1 `55f501a7…` 并同步 src/assets/scenes/guild-hall.png；mock 52,619 B `3c8e52be…`、mock-390 26,690 B `c78a0388…`；其余 P-09 不动；PR #54（https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/54）；总调度验收：PR #50 → 403e587（5 图落 src/assets/scenes，尺寸=rect×2）、P-09b PR #54 → f8d76b5（去墙面重复盾徽） |
| P-10 | UI 套件 v2 贴图 13 槽位（九宫格木框/纸卡/按钮/页签/chip/关闭盾徽/类别插画/羽毛笔；D-026） | P-01 | DONE | 像素美术师（Orca bot） | art/p-10-ui-kit-v2 | f8d76b5 | 2026-12-24 完成待复核：13 槽位 1×+@2x 落 `src/assets/ui/v2/`（26 PNG + `ui-kit.json`）；`docs/art/p10/spec.md` / `palette-ui-v2.json` / `ui-kit-preview.png`；PR #55；`pnpm verify` 17/240 PASS；总调度验收：PR #55 → 01414ec（26 PNG + ui-kit.json；@2x 全严格最近邻；24 色 ⊆ p02v2 板；预览板目检通过） |
| P-11 | 公会看板娘素材（立绘抠图透明 PNG + 40×56 正/侧/2 帧待机像素） | P-01 | REVIEW | 像素美术师（Orca bot） | art/p-11-receptionist | 8f50b66 | 2026-12-25 完成待复核：立绘 portrait.png 1024×1536 RGBA 407,751 B（138 色，alpha 0/255，边缘亮中性灰白 0）；像素 front/side/idle 2×（80×112/80×112/160×112 两帧）+ 1× docs + 5 层×2 帧 `.pxo`；18 色 ⊆ palette-p02v2 无新增；待机 A/B 差异 22 px 限眼部；`pnpm verify` 18/248 PASS；PR #62；参考 ref/ 仅本地只读未入库 |

## 状态说明

- TODO：尚未认领。
- IN_PROGRESS：已确认依赖、负责人、分支和基准，并公开认领。
- BLOCKED：记录阻塞原因、解除条件和可并行事项。
- REVIEW：已有实现和验证证据，等待约定评审。
- DONE：所有验收有证据且必要评审完成。

## 任务卡

### T-001 · 核实首个可交付场景与平台约束（DONE）

- **目标**：将产品想法转化为首个可交付、可验证的移动端场景，并确认首发载体约束。
- **可改**：PRD、阶段 PRD、架构、决策和本任务记录。
- **禁改**：未经确认不引入业务代码、后端、支付或用户数据采集。
- **依赖与风险**：需核实小红书小工具 / 小游戏的实际接入方式、运行容器和审核要求；不得假设普通 H5 与小程序能力完全相同。
- **验收**：明确核心用户流程、页面/场景清单、非目标、可观察指标、平台适配边界及首个技术决策；将 FR、AC、实施任务和验证证据关联。
- **T-001 结论**：
  - **平台**：小红书「小工具」= 受限容器里的离线 H5 widget（zip 静态包 + `index.html`，容器注入 `window.xhs`）。无跨用户共享存储、页面不联网；zip ≤10 MiB（建议 ≤2）；Chrome / WebView 61 + ES2017 经典脚本；持久化只能走 `window.xhs.setStorage`（9.46+）。完整摘要见 [PRD §9](PRD.md)。
  - **形态**：**A+B 组合**（D-003）——B 层 = 小工具内本地任务大厅（预置 + 本地发布 + 本地接取 + 个人面板）；A 层 = 小红书公开层（任务单卡片 → `postNote` 笔记；评论区接单 `interactionOpenApi`；话题 `#冒险者公会任务单` 引导）。云存储、排行榜为内测，不作依赖。
  - **技术**：原生 TypeScript + Vite，lib 模式 iife / target es2017（D-002 ACCEPTED）；持久化走 Storage 适配层（D-005）。
  - **任务拆分**：S0–S8 → T-002 … T-010（切片与验收见 [阶段一 PRD](phase-01/PRD.md)）。
- **验证证据**：平台约束来自官方在线文档「小工具文档」（miniapp-sandbox.xiaohongshu.com/minitool/doc，2026-12-16 版）、平台下发构建规范 / CLI 规范，以及笔记本端已上线参考工程（v1.3.0 已发布，zip 401,261 B）的实测记录。本仓库内可复核的产物为本 PR 的 docs 变更；无运行时代码、无构建 / 测试可跑。
- **检查与回退**：只改文档；回退 = revert 本任务提交。
- **遗留风险**：话题标签能否自动成话题、`interactionOpenApi` 宿主上下文、含「报酬 / 接单」文案的审核口径 → 分别落在 T-008 / T-009 / T-010 验证。

### T-002 起

切片、验收和依赖见 [阶段一 PRD「Walking skeleton 切片」](phase-01/PRD.md)；认领时补全任务卡（目标 / 可改 / 禁改 / 验证计划 / 回滚）。

### T-002 · S0 工程脚手架 + 空壳 zip

- **目标**：建立可重复的最小工程闭环（TypeScript + Vite → iife 经典脚本 → zip → 审计），产物为一个能打开的「冒险者公会」空壳首页。
- **可改**：package.json、pnpm-lock.yaml、tsconfig.json、vite.config.ts、.gitignore、public/、src/、tests/、scripts/、README.md、docs、PROGRESS.md、HANDOFF.md。
- **禁改**：不引入 UI 框架、网络请求、后端、支付或数据采集；不把 localStorage 写进产物。
- **依赖与风险**：依赖 T-001（D-002 / D-006）。风险：Vite lib 模式产物若仍带 `type="module"` 或内联脚本 → 构建后核对 dist/index.html。
- **验收**：`pnpm verify` 通过；`python scripts/pack_zip.py` 产出 zip ≤2 MiB；`python scripts/audit_zip.py` PASS（index.html 在根、仅允许文件类型、无禁用 API / 外链 / 内联脚本）。
- **检查与回退**：以新增文件为主；回退 = revert 本任务提交（无历史数据）。

### T-003 · S1 角色创建 ↔ Storage

- **目标**：首个可交互切片：创建像素角色（昵称 / 外观 / 职业）→ 写入 `guild:v1:profile` → 重载恢复，进入公会占位页。
- **可改**：`src/`、`tests/`、`docs/`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：不引入网络请求、UI 框架、后端；生产产物不得包含浏览器存储兜底。
- **依赖与风险**：依赖 T-002。风险：Storage 客户端 < 9.46 或写入失败必须明确提示（不静默）；iOS `data === ""` 按无数据处理。
- **验收**：`pnpm verify` 通过；`pack_zip` + `audit_zip` PASS；jsdom 测试覆盖「创建 → 保存 → 重载恢复」「非法输入提示」「写入失败提示」。
- **检查与回退**：回退 = revert 本任务提交（本地数据，无线上状态）。

### T-004 · S2 公会场景 + 触控移动

- **目标**：有角色的用户进入全屏公会场景（360×640 逻辑坐标单屏，不滚动、不跟随镜头）：4 向虚拟方向键触控移动、边界夹紧、页面不误滚动；公告板热点可点并进入任务大厅占位视图（S2 只做入口，不做任务大厅功能，T-005 未开工）。全程不依赖美工交付：场景由代码 Canvas 占位绘制，素材按 `./assets/...` 加载、缺失时回落占位。同时把角色占位从 16×24 对齐到 P-01 / D-008 的 19×31（只改尺寸与布局，颜色值保持现状）。
- **可改**：`src/views/`、`src/world/`（新）、`src/render/`（`avatar.ts` 尺寸 19×31 + 新增素材 loader / 场景占位绘制）、`src/app.ts`（视图切换）、`src/style.css`、`vite.config.ts`（构建期复制 `src/assets` → `dist/assets` 的手写插件 + `assetsInlineLimit: 0`，不新增依赖）、`tests/`、`docs/TASKS.md`（仅 T-004 行与任务卡）、`docs/ARCHITECTURE.md`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：不改 `docs/art/` 与任何正式美术素材（美工轨写权限）；不往 `src/assets/` 放占位文件；不改 P 系列行与美工任务卡；不改 `guild:v1:*` key 与 `CharacterProfile` schema；不引入新依赖 / 网络请求 / 外链资源；不做水平翻转与行走帧（P-02 仅 idle 单帧，行走帧属 P-02b）；不做 8 向摇杆与点地面走；不写死背景像素倍率（像素粒度 3× 与 P-03 720×1280＝2× 的矛盾归 P-01 审核）。
- **依赖与风险**：依赖 T-003 / T-012。风险：窄屏 / 软键盘下舞台与方向键布局；WebView 61 兼容（无 `aspect-ratio`、`100dvh` 需回退；触摸用 touch + pointer 双写且 `passive: false`）；jsdom 无 Canvas 2D 与图片加载，交互断言走纯函数 + DOM 状态，视觉与滚动走 CDP e2e；素材接口（文件名/图层顺序/锚点）未冻结 → 场景只按 P-03 / P-04 已登记接口路径加载，角色分层素材不在本期接入。
- **验收**：`pnpm verify` 通过（新增测试：移动边界夹紧、触摸输入映射、热点命中、资源缺失回落占位不抛错、视图切换）；`python scripts/pack_zip.py` + `audit_zip.py` PASS；`grep -c localStorage dist/app.js` = 0；390×844 CDP + mock `window.xhs` e2e：进入场景 → 触控移动且 `scrollY` 不变 → 点公告板进入任务大厅占位入口；截图无横向溢出。
- **检查与回退**：以新增模块 + 替换大厅占位为主，无数据迁移（不持久化角色位置）；回退 = revert 本任务提交，回到 16×24 占位与「公会大厅建设中」stub。
- **结果注记（2026-12-24）**：验收通过并合并（PR #8 → main 08fa917）。验收由总调度受产品负责人授权执行：复跑 `pnpm verify` 56 tests、zip 8,858 B + audit PASS、`grep -c localStorage dist/app.js` = 0、390×844 CDP 截图核验创建页 / 场景 / 任务大厅占位三视图。裁决：物件碰撞本轮不做（待 P-04 定稿坐标后另排）；场景内角色保持 19×31 逻辑像素 1:1 显示（观察项，真背景接入后若偏小再定整数倍放大）；背景倍率按 D-009 Q3；19×31 对齐已由本任务完成（D-008 旧注记关闭）。

### T-011 · 美工轨任务台账（P-01…P-08）

- **目标**：把方案文档（仓库外）里的美工轨 P-01…P-08 落到仓库台账：主表登记 + 美工轨通则 + 各任务卡 + 素材接口路径。
- **可改**：docs/TASKS.md、docs/ARCHITECTURE.md、PROGRESS.md、HANDOFF.md。
- **禁改**：不改 src/、tests/、public/；不新增依赖；不替美工任务认领（状态保持 TODO）。
- **依赖与风险**：依据 T-001 的切片计划（S2–S8 素材供给节点）。风险：接口路径与后续代码实现不一致 → T-004 引入 assets 时按本卡路径实现并回填架构。
- **验收**：P-01…P-08 在主表可见、状态 TODO、依赖与供给节点清晰；每项有规格、验收标准与许可登记要求；`pnpm verify` 仍通过。
- **检查与回退**：只改文档；回退 = revert 本任务提交。


### T-012 · S1b 角色五维自由组合

- **目标**：把角色创建从「外观 + 职业」两维单选改为五维自由组合：`gender`（性别）/ `race`（种族）/ `hair`（发型）/ `outfit`（服饰）/ `job`（职业·武器）；创建页提供实时像素预览，profile 升到 schemaVersion 2，旧 v1 数据自动升级。
- **可改**：`src/domain/profile.ts`、`src/render/avatar.ts`（新增）、`src/state/profileStore.ts`、`src/app.ts`、`src/style.css`、`tests/`、`docs/`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：不引入新依赖 / 网络请求 / 图片外链；不破坏 Storage 适配层与既有 key（`guild:v1:profile` 仍作 key 名）；不改其他切片。
- **依赖与风险**：依赖 T-003（S1）。风险：v1 → v2 升级映射需确定性（见 D-007）；五组 chip 在 390 宽下不能溢出；Canvas 不可用时（jsdom / 极简环境）预览要静默跳过不崩。
- **验收**：`pnpm verify` 通过（tsc + vitest + build）；`pack_zip` + `audit_zip` PASS；测试覆盖五维校验、v1→v2 升级、创建→保存→重载恢复、预览像素（384 组合全部在 16×24 边界内）；390×844 CDP 截图无溢出；mock xhs e2e 通过。
- **检查与回退**：回退 = revert 本任务提交（本地数据，无线上状态）。

### T-013 · 占位色板 + CSS 变量对齐 16 色

- **背景**：P-01 v1.0 定稿（D-009 Q5/Q6）——代码占位 `src/render/avatar.ts` 的 23 个色值归并进 16 色色板（9 处微调 / 复用，对应表见 `docs/art/style-guide.md` §1.2），`src/style.css` 的 CSS 变量对齐色板主色。只改色值与变量，不改布局与尺寸（角色仍 19×31）。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）· `feat/t-013-placeholder-palette` · `8eebbf5`（origin/main）。
- **实现注记**：
  - `src/render/avatar.ts` 新增导出 `PALETTE`（P-01 §1 的 16 个 token → hex，大写 hex）；`SKIN / OUT_MAIN / OUT_DARK / HAIR_COLOR` 与 `INK / BLADE / WOOD / GOLD / ORB / TUSK / STRING` 一律引用 `PALETTE.*`，不再有裸 hex；尺寸常量、坐标、`computeAvatar` / `drawAvatarRect` / `drawAvatar` 签名与绘制顺序不变。
  - 映射按 §1.2：`human→sand`、`elf→ivory`、`dwarf→tan`、`orc→moss`；`plate 主→silver`、`plate 暗→plateDark`；`long→ink`；`BLADE→silver`、`WOOD→chestnut`、`GOLD→gold`、`ORB→spark`、`TUSK/STRING→ivory`；其余原样。
  - `src/style.css`：`--accent #f0b34a → #E0C04A`、`--panel #1e1a2c → #1F1A24`、`.primary` 文字 `#1a1520 → #1F1A24`；`--bg/--ink/--muted/--line/--danger` 未动。
- **可改**：`src/render/avatar.ts`（仅颜色常量与取色，按色板 token 命名）、`src/style.css`（`--accent` → `#E0C04A`、`--panel` → `#1F1A24`、`.primary` 文字 → `#1F1A24`；其余变量不动）、`tests/`（色值断言）、`docs/TASKS.md`（仅 T-013 行与任务卡）、`docs/ARCHITECTURE.md`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：不改 `docs/art/`、`src/assets/`；不改尺寸 / 布局 / 交互 / 文案；不改 `--bg/--ink/--muted/--line/--danger`；不引入依赖；不动 T-004 已合并的实现逻辑。
- **验收**：`pnpm verify` 通过；`dist/app.js` 内不再出现旧色值（仅色板 16 色 hex）；`pack_zip` + `audit_zip` PASS；390×844 CDP 截图确认创建页预览与场景颜色正常；`grep -c localStorage dist/app.js` = 0。
- **口径补充（2026-12-24，总调度裁决）**：遗留 1（`src/render/scene.ts` 场景占位 11 色）与遗留 2（CSS 两处旧字面值）并入本任务同一 PR，追加提交完成：场景 11 色全部换成 `PALETTE.*`（墙 `robeDark`／墙裙 `chestnut`／地板 `leatherDark`／砖缝 `ink`／地毯 `plateDark`／毯边 `gold`／木 `tan`／木暗 `leather`／公告板框 `silver`／板内 `tunicDark`／纸 `ivory`，两两不同色，避开角色服饰主色）；`.avatar__canvas` 背景 → `var(--panel)`；`.scene__hotspot` 的 `rgba(240,179,74,…)` → `rgba(224,192,74,…)`；`.scene__frame` 背景 `#0b0a10` → `var(--bg)`（清掉 CSS 规则体里最后一处非色板字面量）。`--bg/--ink/--muted/--line/--danger` 五个 CSS 变量按 D-009 Q5 保持原值（CSS 层语义色，不进像素层）。
- **结果注记（2026-12-24）**：验收通过并合并 PR #11（merge 0c09c29）。总调度复核：`pnpm verify` PASS（7 文件 58 tests）、zip 8,891 B + audit PASS、`localStorage` 0、`dist/app.js` distinct hex 恰为 16 色板、390×844 CDP 截图核验创建页 / 场景配色。口径落定：① 场景占位 11 色映射（地毯用 `plateDark` 而非 `robe`，避免出生点处与紫袍同色）；② 接受 `.scene__frame` 背景改 `var(--bg)`；③ `style.css` 的 5 个变量（`--bg` #14121A、`--ink` #F4ECD8、`--muted` #9A93A8、`--line` #3B3452、`--danger` #FF7A7A）按 D-009 Q5 保留在 16 色板外，规则体已无字面 hex；④ 选色仅用于代码占位，P-02/P-03 正式素材仍以 style-guide §1 的 16 色为准。
- **检查与回退**：局部换色；回退 = revert 本任务提交。

### T-005 · S3 任务大厅（预置任务 + 详情）

- **目标**：把公告板占位视图换成任务大厅本体：预置 6–8 条任务（代码 / 美工两类）+ 只读合并 `guild:v1:quests` 里用户已发布的任务；列表可滚动、可按来源/分类筛选；点任一任务进详情（标题 / 分类 / 状态 / 发布者 / 描述 / 谢礼展示值 / 交付说明 / 时间）；列表与详情双向返回，列表可返回公会场景；空态与非法 id 有明确提示；不声称展示其他用户的任务（本机数据）。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）· `feat/t-005-quest-hall` · `97afb5b`（origin/main）。
- **口径（2026-12-24，总调度裁决 Q1–Q11）**：
  - Q1 种子数据 = 代码常量 `SEED_QUESTS`（`src/domain/quest.ts`），不落存储。
  - Q2 `guild:v1:quests` 只读加载并合并（缺省 / 坏 JSON / 非数组 / 非法项容错 → 丢弃），**不写**该 key。
  - Q3 FR-008 本地事件不在本任务（零写入，留 T-007）；测试用 fake store 断言 `set` 调用次数 = 0。
  - Q4 筛选 = 单个单选 chip 组「全部 / 代码 / 美工 / 我发布的」（复用 `.chip` 样式，纯函数过滤）；筛选后为空走空态。
  - Q5 视图结构 = `board.ts` 内部 list / detail 状态机，`app.ts` 仅按需传 profile / store，不改其他视图。
  - Q6 详情页纯信息展示，不放接取 / 发布按钮（T-007 / T-008 再加）。
  - Q7 种子 8 条 = 4 代码 + 4 美工，7 open + 1 accepted（`acceptedBy: "seed"`）；id 稳定 `seed-01`…`seed-08`；`createdAt` 固定常量。
  - Q8 文案 UI 用「谢礼」「待接取 / 已接取」，不用「报酬 / 接单 / 其他用户」类措辞；列表顶部保留一行「本机预置 + 你本机发布的任务」声明。
  - Q9 P-05 未交付 → 纯 CSS 占位（只用 `var(--*)`，不新增图片 / 不新增 hex）；换图另开任务。
  - Q10 本行依赖由 T-002 订正为 T-004。
  - Q11 详情显示绝对日期「12-24」（种子时间固定，截图稳定）。
- **可改**：`src/domain/quest.ts`（新）、`src/state/questStore.ts`（新）、`src/views/board.ts`（重写）、`src/style.css`（列表卡 / 徽章 / 详情排版，仅 CSS 变量）、`src/app.ts`（按需传 store / profile）、`tests/{quest,questStore,board}.test.ts`（新）、`tests/app.test.ts`（同步 T-004 的 board 占位断言）、`docs/TASKS.md`（仅 T-005 行与任务卡）、`docs/ARCHITECTURE.md`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：不改 `docs/art/`、`src/assets/`；不改 P 系列行与美工任务卡；不改 `guild:v1:*` 键名与 `CharacterProfile` schema；不写 `guild:v1:quests`；不动 `src/views/hall.ts`、`src/world/*`、`src/render/*`；不引入依赖 / 网络请求 / 外链 / innerHTML / 行内事件 / 新增 hex 字面量；不做发布表单（T-006）、接取状态机与个人面板（T-007）、任务单卡片与 postNote（T-008）。
- **依赖与风险**：依赖 T-004（场景入口）。风险：`tests/app.test.ts` 占位断言需同步改；新 CSS 误写 hex 会破坏 T-013 口径；列表走文档级滚动需确认无横向溢出；种子文案可能触碰「报酬 / 接单」审核口径（PRD §8）→ 按 Q8 用「谢礼」。
- **验收**：`pnpm verify` 通过（新增 quest / questStore / board 测试，含种子合法性、合并顺序、容错、空态、非法 id、返回链路、无写入断言）；`pack_zip` + `audit_zip` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 仍 16、`dist/style.css` distinct hex 仍 7；390×844 CDP + mock `window.xhs`：进场景 → 点公告板 → 列表（scrollWidth=390、卡片 8 条、可滚到返回按钮）→ 点一条进详情（字段齐）→ 返回列表 → 返回场景（data-pos=180,520、`window.__errs=[]`）；筛「我发布的」验空态可达；截图无横向溢出。
- **检查与回退**：以新增模块 + 重写 `board.ts` 为主，无数据迁移（零写入）；回退 = revert 本任务提交，board 回 T-004 占位视图。
- **结果注记（2026-12-24，验收通过）**：
  - 新增 `src/domain/quest.ts`（`Quest`、8 条 `SEED_QUESTS` 代码常量、`isQuest`、`mergeQuests`、`filterQuests`、`findQuest`、`categoryLabel`/`statusLabel`/`publisherLabel`/`formatQuestDate`、`QUEST_TITLE_MAX=20`、`QUEST_DESC_MAX=200`）、`src/state/questStore.ts`（`loadStoredQuests`：只读 `guild:v1:quests`，缺省 / 坏 JSON / 非数组 / get 抛错 → `[]`，无 save 导出）；重写 `src/views/board.ts`（list / detail 状态机；筛选 chip「全部 / 代码 / 美工 / 我发布的」；空态与无效 id 提示；`renderBoard({ root, profile, store, onBack, initial? })`）；`src/app.ts` 只改 `showBoard` 传 `store` 与 import；`src/style.css` 新增任务卡 / 徽章 / 详情样式（全部 `var(--*)`，无新 hex、无图片）。
  - 种子：`seed-01`…`seed-03` 代码 open、`seed-04` 代码 accepted（`acceptedBy: "seed"`）、`seed-05`…`seed-08` 美工 open；`createdAt` 固定常量（均落在 2026-12-24 UTC+8，详情显示「12-24」）。种子文案不含「报酬 / 接单 / 其他用户」。
  - 测试：`tests/quest.test.ts`（种子结构 / 校验 / 合并顺序与去重 / 筛选 / 文案与日期）、`tests/questStore.test.ts`（容错 + 零写入）、`tests/board.test.ts`（jsdom：列表 8 卡、筛选 4 / 4 / 空态、只读合并 9 卡、坏数据回落、详情字段、accepted 文案、未知 id、零写入）、`tests/app.test.ts` 同步（公告板 → 8 卡 → 详情 → 返回列表 → 返回场景 180,520）。
  - 真实验证：`pnpm verify` PASS（10 文件 85 用例）；`python scripts/pack_zip.py` → zip 12,398 B（sha256 f17e0473…，dist/app.js 24,924 B、style.css 6,570 B）；`audit_zip.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex = 16、`dist/style.css` distinct hex = 7；390×844 CDP + mock `window.xhs` e2e（注入 1 条本地 `guild:v1:quests`）：hall 180,520 → 点公告板 → board list 9 卡（首卡本地「我发布的E2E任务」、`scrollWidth=390`、`scrollH=1069`）→ 滚到底返回按钮 bottom 824 可见 → 筛选 我发布的 1 / 美工 4 / 代码 5 → 清掉本地任务刷新 + 重进列表 8 卡 + 筛「我发布的」`data-count=0` 空态文案命中（`scrollWidth=390`）→ 回「全部」8 卡 → 点 `seed-02` 进详情（描述 / 交付说明 / 谢礼 / 分类 / 状态 / 发布者 / 发布时间 7 字段齐、无接取 / 发布按钮、`scrollWidth=390`）→ 返回列表 8 卡 → 返回场景 `data-view=hall`、`data-pos=180,520`、`window.__errs=[]`；截图核验列表顶部（4 chip 一行）、列表、空态、详情均无横向溢出。
  - 验收后 rebase（2026-12-24）：总调度复核通过，PR #14 与台账 PR #15 在 `PROGRESS.md` / `HANDOFF.md` 尾部追加冲突 → rebase 到 origin/main `22ba1ce`，两边条目都保留（P-02 条目在前、T-005 条目在后），重跑 `pnpm verify` PASS（10 文件 85 用例）；代码未改。
  - 总调度验收（2026-12-24，PR #14 合并 main `848dde1`）：t004 worktree 独立复跑 `pnpm verify` PASS（10 文件 85 用例）；`pack_zip` → zip 12,398 B；`audit_zip` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7（`.primary` 的 #1F1A24 为 main 既有，无新增字面量）；390×844 CDP + mock `window.xhs` 复跑：列表 8 卡 `sw=390` `sh=974`、筛「我发布的」`count=0` 空态、`seed-01` 详情 7 字段仅「← 返回列表」、返回列表 8 卡 → 返回场景 `data-pos=180,520` `errs=[]`；目检列表 / 详情截图无溢出。遗留裁决写入 D-011。
  - 遗留：P-05 UI 件未交付 → 仍为 CSS 占位（换图另开任务）；撮合 / 接取按钮、发布表单、FR-008 事件归 T-006 / T-007 / T-008；真机 `redapp preview` 仍未跑。

### T-006 · S4 发布任务（本地）

- **目标**：在任务大厅加「发布任务」入口与表单（标题 ≤20、分类 code/art 单选、描述 ≤200、谢礼 ≤20、交付说明 ≤100）：归一化（trim、`\r\n`→`\n`、连续空行收敛为最多 1 个空行）；必填 / 超长逐字段提示，字数计数用 `.length`；提交后写入 `guild:v1:quests`（`Quest[]` 裸数组，`publisher:"me"` / `status:"open"` / `acceptedBy:null` / `createdAt: Date.now()` / 不写 `postedToNote`，id `me-<createdAt>` 撞 id 追加 `-2`、`-3`…）；成功后回列表 + 筛「我发布的」+ 顶部一行「已发布：<标题>」；写失败（`set` 返回 false）不静默、不跳转、保留表单并提示；坏 JSON 直接覆盖为 `[新任务]` 并提示「原记录已损坏，已重置为这条新任务」；本机任务上限 50。全程不写 `guild:v1:events`，不新增 hex / 图片 / 依赖。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）· `feat/t-006-publish-quest` · `af865d0`（origin/main）。
- **口径（2026-12-24，总调度裁决 Q1–Q14）**：
  - Q1 `board.ts` 状态机加第三态 `{screen:"publish"}`，表单抽到 `src/views/publish.ts`（`renderPublishForm`），`app.ts` 零改动。
  - Q2 「发布任务」整宽 `.primary` 放在筛选 chips 下方；`mine` 空态 hint 改成引导点发布按钮（删掉「后续版本开放」）。
  - Q3 `rewardLabel` 必填 1..20 字；提示文案「谢礼（展示用，不用写真实金额）」。
  - Q4 `deliveryNote` 必填 1..100 字；新增 `QUEST_REWARD_MAX = 20`、`QUEST_NOTE_MAX = 100`，`isQuest` 加这两个上限（不加非空下限）；同步改 `tests/quest.test.ts` 反例表与 `docs/ARCHITECTURE.md` 字数上限行。
  - Q5 `description` 必填 1..200；归一化保留换行、连续空行收敛为最多 1 个空行。
  - Q6 字数用 `.length`（UTF-16，与 `maxLength` 一致）；校验自己兜底（jsdom 不执行 `maxLength`）。
  - Q7 id `me-<createdAt>`，撞 id 追加 `-2`、`-3`…；`createdAt` 由调用方传（测试固定值）；`postedToNote` 不写。
  - Q8 坏 JSON 直接覆盖为 `[新任务]` 并返回 `reset` 标记，表单显示「原记录已损坏，已重置为这条新任务」；不新增 key。
  - Q9 成功后回列表 + 筛「我发布的」+ 顶部一行「已发布：<标题>」；`lastFilter` 置 `mine`。
  - Q10 `QUEST_LOCAL_MAX = 50`，满时 `{ok:false, reason:"full"}` 不写并提示；不限同日条数；无删除属已知限制。
  - Q11 写失败：留在 publish、不清表单、`[data-err="form"]` 文案「保存失败，任务还没有发布；表单内容已保留，请再点一次。」，按钮恢复可点。
  - Q12 `store.kind === "memory"` 显示与 create 页一致 notice 并允许提交，成功文案加「刷新后会丢失」。
  - Q13 不做违禁词硬拦，只用「谢礼（展示用，不用写真实金额）」引导；审核口径归 T-010。
  - Q14 T-006 不做编辑 / 删除，另开任务或并入 T-007。
- **可改**：`src/domain/quest.ts`（常量 + `normalizeQuestInput` / `validateQuestInput` / `hasQuestErrors` / `buildLocalQuest`，`isQuest` 加两上限）、`src/state/questStore.ts`（加 `appendStoredQuest`）、`src/views/board.ts`（第三态 + 发布按钮 + 空态文案 + 成功提示 + 发布后合并重绘）、`src/views/publish.ts`（新）、`src/style.css`（表单扩展样式，仅 `var(--*)`）、`tests/{quest,questStore,board,app}.test.ts`、`docs/TASKS.md`（仅 T-006 行与本卡）、`docs/ARCHITECTURE.md`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：不改 `docs/art/`、`src/assets/`、P 系列行与美工任务卡；不改 `guild:v1:*` 键名（不新增 key）与 `CharacterProfile` schema；不写 `guild:v1:events`；不改 `mergeQuests` / 筛选 / 详情 / 文案口径（D-011）；不动 `src/views/hall.ts`、`src/world/*`、`src/render/*`、`src/platform/*`；不引入依赖 / 网络 / 外链 / innerHTML / 行内事件 / 新增 hex 字面量；不做接取 / 个人面板（T-007）、任务单卡片 / postNote（T-008）、编辑 / 删除已发布任务。
- **依赖与风险**：依赖 T-005（DONE）与 D-011。风险：`isQuest` 加两上限会改 `tests/quest.test.ts` 反例表；`maxLength` 在 jsdom 不生效 → 校验必须自己兜底；输入事件不得触发整页重绘（chips 选中态 / 焦点 / 计数被顶掉）；`mine` 空态旧文案要同步改；坏数据覆盖不可逆（已在表单提示）；50 条上限无删除入口（已知限制）。
- **验收**：`pnpm verify` 通过（新增单测：归一化 / 校验边界 / `buildLocalQuest` id 与形状 / `appendStoredQuest` 成功、坏数据 reset、满配额不写、写失败不抛错 / publish 视图空提交、超长、成功、写失败、配额满、取消、输入不重绘 / app 冒烟；`store.writes` 只有 `guild:v1:quests` 一次、`guild:v1:events` 零写入）；`pack_zip` + `audit_zip` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs`：hall → 公告板 → 列表 8 卡 → 点发布 → `screen=publish`（`scrollWidth=390`）→ 填表提交 → `screen=list`、`count=9`、chip `mine` 选中、首卡 `data-quest-id` 以 `me-` 开头且带「我发布的」、`[data-notice]` 出现 → 详情字段与输入一致 → 返回列表 → 返回场景 `data-pos=180,520`、`window.__errs=[]`；`Page.reload` 后仍见该任务（`xhs:guild:v1:quests` 长度 1、无 `postedToNote`、无 `xhs:guild:v1:events`）；截图目检列表 / 发布表单无横向溢出。
- **检查与回退**：纯新增 + `board.ts` 加一态，无数据迁移（首次真正写入，格式 = 已登记 `Quest[]` 形状）；回退 = revert 本任务提交，已写数据仍可被 T-005 只读加载展示（`isQuest` 向后兼容），board 回到无发布入口版本。
- **已知限制**：本机任务上限 50 条且 T-006 无删除入口（满后不能继续发布，待后续任务补删除/编辑）；真机软键盘遮挡未验证（里程碑前 `redapp preview`）。
- **结果注记（2026-12-24，验收通过）**：
  - **实现**：`src/domain/quest.ts` 加 `QUEST_REWARD_MAX=20` / `QUEST_NOTE_MAX=100` / `QUEST_LOCAL_MAX=50`、`isQuest` 两项上限、`normalizeQuestInput` / `validateQuestInput` / `hasQuestErrors` / `buildLocalQuest`；`src/state/questStore.ts` 加 `appendStoredQuest`（裸数组写回、清理非法项与混入 seed、坏数据 reset、满配额 full、set 失败/抛错 write-failed）；`src/views/publish.ts`（新，纯 DOM 表单：5 字段 + `.counter` 计数 + `.is-over` + 逐字段 `[data-err]` + `[data-err="form"]` + 提交中禁用）；`src/views/board.ts` 第三态 `{screen:"publish"}`、列表 chips 下方整宽 `.primary[data-action="publish"]`、`mine` 空态文案改引导、发布后 `localQuests` 替换 + `mergeQuests` 重算 + 回列表筛 `mine` + `[data-notice="published"]`；`src/style.css` 新增 `.board__publish` / `.field__area` / `.counter` / `.publish__notice`（全 `var(--*)`，`dist/style.css` 仍 7 色）；`src/app.ts` 未改。
  - **验证（真跑）**：`pnpm verify` PASS（10 文件 109 用例，较 T-005 +24）；`python scripts/pack_zip.py` → zip 14,773 B（unzipped 40,453 B，sha256 `0d6c4ab4…`）；`audit_zip.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs` 全通（`e2e_t006.py`，`Input.insertText` 真输入）：hall `180,520` → 公告板 8 卡（`scrollWidth=390`、发布按钮 top 145 bottom 195 宽 354）→ 点发布 `screen=publish`（`scrollWidth=390`、`scrollH=844` 一屏放下、5 个字段标签、页面文本无「报酬/接单/其他用户」）→ 空提交 4 条字段错误、未写存储 → 填表（计数 `11/20`、`25/200`、`5/20`、`11/100`；chip `art:true`）→ 提交 `screen=list`、`count=1`、chip `mine:true`、首卡 `me-1798088155719` 带「美工任务 / 待接取 / 我发布的」与「E2E冒险者（我）· 谢礼：一杯热可可 · 12-24」、notice「已发布：帮我画一个会发光的招牌（排在列表最前）」、`xhs:guild:v1:quests` 为 1 条 10 键数组（无 `postedToNote`）、`xhs:guild:v1:events` 为 null → 详情 7 字段齐、无接取/发布按钮 → 返回列表 `count=1` → 返回场景 `data-pos=180,520`、`__errs=[]` → `Page.reload` 后重进公告板 9 卡、首卡 id 相同、筛「我发布的」1 卡；截图（发布表单空/填、发布后列表、详情、刷新后）目检无横向溢出。
  - **jsdom 覆盖 vs CDP 真跑**：jsdom 覆盖写失败（`set` 返回 false → 表单文案保留输入按钮恢复）、满配额（`localMax:1`）、坏数据 reset 提示、超长兜底（jsdom 不执行 `maxLength`）、输入不重绘（chips 选中态 / 焦点 / 计数）、取消返回原筛选、`writes` 仅 `guild:v1:quests`；CDP 真跑上述主链路、真实触摸与 `Input.insertText`、reload 持久化（headless 下没有真软键盘，键盘遮挡仍待真机）。
  - **遗留**：P-05 UI 件未交付（CSS 占位）；无删除/编辑入口（Q14，50 条上限为已知限制）；真机 `redapp preview` 未跑；`BoardOptions.store` 语义由只读改为读写。
  - **总调度验收（2026-12-24，PR #18 合并 main `098d990`）**：t004 worktree 独立复跑 `pnpm verify` PASS（10 文件 109 用例）；`pack_zip` → zip 14,773 B；`audit_zip` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7（新增样式全 `var(--*)`，无新 hex 行）；`src/app.ts` 未改；重跑 `scratch/t006-e2e/e2e_t006.py`：发布表单空/填、提交后 `screen=list` `count=1` 筛 `mine`、notice、详情 7 字段无操作按钮、返回场景 `180,520` `errors=[]`、`Page.reload` 后 9 卡首卡同 id 且 `reload_mine_cards=1`、`reload_events=null`；目检发布表单与发布后列表截图无溢出。口径裁决写入 D-012。

### T-007 · S5 接取任务 + 个人面板（+ FR-008 本地事件）

- **目标**：任务大厅本地接取状态机（AC-005：可接种子 open 任务、不可接自己发布、不可重复接取、刷新后仍在）；新增个人面板（AC-006：角色资料 / 我发布的 / 我接取的 / 确定性成长反馈）；落地 FR-008 本地事件 `guild:v1:events`（AC-008：可读、不上报、无 PII）。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）· `feat/t-007-accept-profile` · `e6c71a2`（origin/main，含 T-006 DONE 与 P-03 合并）。
- **依赖**：T-006（DONE）；D-001 / D-005 / D-007 / D-011 / D-012 / D-013。口径记 D-014。
- **口径（2026-12-24，总调度裁决 Q1–Q17 照推荐）**：
  - Q1 新增 key `guild:v1:accepted`（裸数组 `{ id: string, at: number }[]`，上限 `QUESTS_ACCEPTED_MAX = 50`）；`loadAccepted` 缺失 / 空串 / 坏 JSON / 非数组 / get 抛错 → `[]`，只留合法项（id 非空 ≤64、at 有限数），重复记录去重保留最早一条；D-005 key 约定在 ARCHITECTURE 补一行。
  - Q2 完全不碰 `guild:v1:quests` 与 `mergeQuests`；`applyAccepted(quests, accepted)` 纯函数运行时合成，只对 `publisher:"seed"` 且 `status:"open"` 且 `acceptedBy===null` 的项应用 `{ status:"accepted", acceptedBy:"me" }`（返回新对象，不改入参 / 种子常量），未知 id 忽略，已 accepted（含 `seed-04`）不覆盖。
  - Q3 已被接走（accepted 且 `acceptedBy !== "me"`）不渲染 `[data-action="accept"]`，状态行「已被接取（公会委托）」。
  - Q4 自己发布（`publisher:"me"`）不渲染接取按钮，说明行「这是你发布的任务，等别的冒险者来接吧」。
  - Q5 不做二次确认，一点即接；不用 `window.confirm`。
  - Q6 坏 JSON / 非数组 → 覆盖为 `[新记录]` 并带 `reset` 标记，详情提示「原记录已损坏，已重置为这条接取记录。」；写失败 → 留详情、`[data-err="accept"]`「保存失败，任务还没有接取；请再点一次。」按钮恢复；满 50 → 不写、提示「本机接取记录已满（50 条），暂时不能再接取。」。
  - Q7 接取成功留在详情页：状态即时「已接取」、按钮消失、顶部 notice「已接取：<标题>」（`data-notice` 风格同 T-006）。
  - Q8 新增筛选 chip「我接取的」（id `accepted`，判 `acceptedBy === "me"`），5 项顺序 全部 / 代码 / 美工 / 我发布的 / 我接取的；`mine`、`accepted` 空态各一句引导；390 宽 5 chip 不溢出（优先一行）。
  - Q9 大厅 HUD 入口按钮 `[data-action="open-profile"]`「个人面板」；`HallOptions` 加必填 `onOpenProfile: () => void`；新 `src/views/profile.ts`（`renderProfilePanel`）；`app.ts` 加 `showProfile(session, profile)`（`clearView` → 挂 → `onBack: () => showHall(...)`）；只此一个入口。
  - Q10 面板头像复用 `drawAvatar` 95×155 canvas（jsdom 无 canvas 静默跳过）。
  - Q11 成长反馈纯函数 `adventureRank(publishedCount, acceptedCount)`：`score = published*2 + accepted`；`level = 1 + min(4, floor(score/2))`（1..5）；称号 1 见习 / 2 正式 / 3 资深 / 4 精锐 / 5 传说；面板显示「冒险等级 Lv.<n> · <称号>」+「已发布 n 条 · 已接取 m 条」+ 免责行「本地统计，仅作成长反馈，不代表真实信用或交易。」；不造「完成数」。
  - Q12 事件 5 个 `character_created / board_opened / quest_published / quest_accepted / profile_opened`（snake_case，只增不改）；`EVENT_MAX = 100` 保留最新（append 后 `slice(-100)`）；不加 `quest_viewed`。
  - Q13 events 写失败静默（吞掉、不弹错、不阻塞主流程）；边界：D-005「写失败不得静默」约束用户数据（profile / quests / accepted），events 是自用遥测不在此列；写入 ARCHITECTURE 与 D-014。
  - Q14 events 只存 `{ t, name }`，不含昵称 / 任务 id / 标题 / 五维 / 设备信息。
  - Q15 可改范围见下。Q16 更新旧断言：`tests/board.test.ts` 种子 open 详情必须有 `[data-action="accept"]`（me / 已接取 / accepted-by-seed 仍无）；`tests/app.test.ts` T-006 冒烟 events 从 null 改非空数组；`questStore.test.ts` 的「events 零写入」限定在 `appendStoredQuest`。Q17 `QUESTS_ACCEPTED_MAX = 50`、`EVENT_MAX = 100`。
  - 细则：`character_created` 在 `persistAndEnter` 保存成功后（成功路径一次）；`board_opened` 每次进任务大厅一次（`showBoard` / `renderBoard` 只一处，回列表 / 切筛选不重复记）；`quest_published` 发布成功分支；`quest_accepted` 接取写入成功后（写失败 / 满不记）；`profile_opened` 每次进个人面板一次；每次埋点 = 对 events key 一次 `set`，失败静默，不影响主流程返回值。`appendAccepted` 语义照 `appendStoredQuest`（读 → 过滤合法 → 同 id `{ok:true, already:true}` 不写 → 满 `full` → 写回裸数组 → `write-failed`；只写 `guild:v1:accepted`）。接取成功后同一 `quests` 数组重新 `applyAccepted` 合成，列表徽章与「我接取的」chip 计数同步。面板「我发布的」= `localQuests`（isQuest 过滤后）；「我接取的」= accepted 记录 join 合成后任务（按 `at` 倒序）；空态：发布「还没发布过任务，去任务大厅点「发布任务」试试。」、接取「还没接取过任务，去任务大厅看看公会委托吧。」；计数与列表一致。面板加载 `Promise.all([loadStoredQuests, loadAccepted])`，到达后重绘。文案红线：不用「报酬 / 接单 / 其他用户」「信用评级」，不暗示跨用户共享。
- **可改**：`src/domain/quest.ts`；`src/state/questStore.ts` 或新建 `src/state/acceptedStore.ts`（二选一，回信说明）；`src/platform/events.ts`（新）；`src/views/board.ts`；`src/views/profile.ts`（新）；`src/views/hall.ts`（仅入口按钮与回调，不动场景 / 绘图 / 热点）；`src/app.ts`（`showProfile` + 三处埋点 + 传 `onOpenProfile`）；`src/style.css`（只用 `var(--*)`、不新增 hex 行）；`tests/*`（含改旧断言）；`docs/{ARCHITECTURE,TASKS,DECISIONS}.md`、`PROGRESS.md`、`HANDOFF.md`。
- **禁改**：`docs/art/`、`src/assets/`、P 系列行与美工任务卡；`guild:v1:quests` / `profile` 键名与 `CharacterProfile` / `Quest` schema；除 `guild:v1:accepted` 外不新增 key；不写 `postedToNote`；不动 `src/platform/{storage,xhs}.ts`、`src/world/*`、`src/render/*`、ENTRY；不引入依赖 / 网络 / 外链 / innerHTML / 行内事件 / 新增 hex；不做 T-008 任务单卡片 / postNote、T-009、T-010；不做编辑 / 删除 / 取消接取。
- **依赖与风险**：依赖 T-006（DONE）与 D-011 / D-012。风险：旧断言（T-005 详情无 accept、T-006 零 events）必须同步改；`applyAccepted` 必须返回新对象不改种子常量；接取写入失败不能改 UI 状态；events 写入失败不得抛出；新 CSS 不得引入字面 hex；面板从大厅进 → `hall.ts` / `app.ts` 需新增参数（测试 fake `HallOptions` 同步）。
- **验收**：`pnpm verify` PASS（新增：`canAcceptQuest` / `applyAccepted` / `adventureRank` / 5 项筛选；`acceptedStore` 或 `questStore` 的 `loadAccepted` 容错、`appendAccepted` 成功 / already 不写 / full / reset / write-failed、只写 `guild:v1:accepted`；`events` 顺序 / 100 上限 / 静默 / 只存 `{t,name}`；board 接取全流程 + 写失败 + 自己任务不可接 + 已接走不可接 + 重复不写 + 5 chip；面板字段 / 计数 / 空态 / canvas 不崩；app 核心流程事件序列 + 不含昵称标题）；`pack_zip` + `audit_zip` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs`：大厅「个人面板」入口 → 面板 `scrollWidth=390`、昵称 / 五维 / 成长 / 空态 → 返回 → 公告板 → 详情 seed open 有「接取任务」→ 接取成功详情「已接取」+ notice、`xhs:guild:v1:accepted` 1 条、`xhs:guild:v1:events` 含 `board_opened` / `quest_accepted` → 列表徽章「已接取」、chip「我接取的」`count=1`、5 chip 不溢出 → 自己发布任务详情无接取按钮 → 发布一条后 events 含 `quest_published` → `Page.reload` 后接取态与面板记录仍在（`INIT_SCRIPT` 不覆盖 accepted / events / quests）→ events JSON 不含昵称与任务标题、`window.__errs=[]`；截图目检。
- **检查与回退**：纯新增 key（`guild:v1:accepted` + 已有 `guild:v1:events`），无数据迁移；`guild:v1:quests` 与种子格式不变；回退 = revert 本任务提交（`guild:v1:accepted` / `guild:v1:events` 留存但旧代码忽略）。
- **已知限制**：无取消接取 / 无删除；面板只显示本机数据；真机软键盘 / `redapp preview` / 官方 audit 未跑；P-05 UI 件未交付仍 CSS 占位；成长数值为本地展示，不代表真实信用或交易。
- **结果注记（2026-12-24，验收通过 · PR #22 合并 908e75c）**：实现 `src/state/acceptedStore.ts`（`guild:v1:accepted`，上限 50，already / full / reset / write-failed）、`src/platform/events.ts`（5 事件名、`EVENT_MAX=100`、只 `{t,name}`、写失败静默、串行队列）、`applyAccepted` / `canAcceptQuest` / `adventureRank`（domain）、`src/views/profile.ts`（个人面板）+ hall HUD 入口 + `app.ts showProfile`；board 详情接取四态（可接 / 自己发布 / 已接取（我）/ 已被接取（公会委托））；筛选 5 项。总调度复核：t004 worktree 复跑 `pnpm verify` PASS（13 文件 144 用例）、`pack_zip` zip 24,018 B（5 files）、`audit_zip` PASS、`grep -c localStorage dist/app.js`=0、`dist/app.js` 16 色 / `dist/style.css` 7 色（新增 CSS 仅 `var(--*)`，hex 行仅 :root 7 个变量与既有 `.primary` 文字色）、源码 key 仅 profile / quests / accepted / events 四个、零 innerHTML；重跑 `e2e_t007.py`（390×844 + mock xhs）全通（accepted `[{id:seed-01,at:…}]`、quests 仍 null、reload 后面板 1 条 + seed-01 徽章「已接取」、reload 2 接取 count=2、自己任务详情无按钮+说明行、events 仅 name/t 无昵称标题、`errs=[]`）；目检个人面板与接取后详情截图无溢出。D-014 由作者在 PR 内记录已核对；ARCHITECTURE 已补 key 约定行。

### T-008 · S6 任务单卡片 + postNote（FR-009 / AC-009）

- **目标**：仅 `publisher:"me"` 的本地任务详情新增「发布到任务墙」：Canvas 1080×1440 生成任务单卡片（16 色占位版式，P-06 模板未交付）→ `postNote` 唤起小红书笔记发布页（标题 ≤20、正文 ≤1000、至少 1 张图）→ 成功后把该任务标记 `postedToNote: true`（写 `guild:v1:quests`）并记本地事件 `quest_posted_to_note`；列表与详情即时显示「已发任务墙」状态，支持再次发起；postNote 不可用 / 失败时提示文案，`saveImageToPhotosAlbum` 可用时给「保存卡片到相册」兜底；界面不承诺审核结果。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）· `feat/t-008-note-card` · `9669380`（origin/main，T-007 台账合并后）。
- **依赖**：T-006（DONE，`guild:v1:quests` 写入语义）、T-007（DONE，`events` 与 `BoardOptions.now` 等先例）；P-06 卡片模板未交付 → 代码占位，交付后另开换图任务。
- **口径（Q1–Q12，D-016，总调度裁决 msg_ca76aa6debee）**：
  - Q1 仅 `publisher:"me"` 详情显示按钮；种子详情维持现状（不加说明）。已 `postedToNote:true`：按钮文案「再次发布到任务墙」+ 提示行「已发过任务墙 · 以小红书实际发布结果为准」；me 列表卡加徽章「已发任务墙」（`quest-badge--posted`）；不记次数、不改 schema。
  - Q2 卡片不画角色头像（等 P-06）；只用 `PALETTE.*`，禁止字面 hex（`dist/app.js` distinct hex 保持 16）。
  - Q3 契约以 kit 基线 `js-api.md` 为准（真机复核列未验证）：`src/platform/xhs.ts` 追加可选类型（`postNote?` / `writeTempFile?` / `saveImageToPhotosAlbum?`、`PostNoteOptions`、`PostNoteImageResource`）与薄封装 `postQuestNote` / `writeTempImage` / `saveImage`，不改现有函数行为。调用 `postNote({ title, content, pageType: "photo_publish", mediaInfo: { image_resources: [{ url }] } })`；`url` 优先 `writeTempFile({ data })` → `filePath`，失败或不存在回退 data URI。成功判定：不抛且（无 `errMsg` 或 `errMsg` 匹配 `:ok`）；否则失败。
  - Q4 标题 = `quest.title.slice(0, QUEST_TITLE_MAX)`；正文模板（`src/domain/quest.ts`）：首行 `#冒险者公会任务单` + 【任务】【分类】【谢礼】【描述】【交付说明】 + 发布者 / 发布日期 + 末句「这是我在「冒险者公会」小工具里发布的任务单；想接的话，欢迎在评论区留言。」；`NOTE_CONTENT_MAX = 1000` + `slice` 防御。红线：不含「报酬 / 接单 / 其他用户 / 信用评级 / http(s):// / 已发布成功 / 已通过审核」。
  - Q5 模板与常量放 `src/domain/quest.ts`（`NOTE_CONTENT_MAX`、`buildNoteTitle`、`buildNoteContent`）。
  - Q6 `src/state/questStore.ts` 加 `markPostedToNote(store, id)`：读 → 坏 JSON / 非数组 → `{ok:false, reason:"not-found"}` 且不写不覆盖；过滤合法 me → 找不到 id → `not-found`；已 `postedToNote===true` → `{ok:true, already:true}` 不写；否则整写回（只改该条 `postedToNote:true`，其它字段原样）；`set` false / 抛错 → `write-failed`；只写 `guild:v1:quests`，不碰 accepted / events。
  - Q7 postNote 已唤起但 mark 失败 → 保留详情 + notice「已唤起发布页，发布结果以小红书为准。」+ `[data-err="post-note"]`「发布页已唤起；本地「已发任务墙」标记没保存成功（不影响发布页，刷新后可能看不到标记）。」；不自动重复唤起；不加「重试保存标记」按钮。`not-found` →「本地找不到这条任务了，标记没保存；返回列表刷新看看。」+ 刷新列表。
  - Q8 postNote 不可用 / 失败 → `[data-err="post-note"]` 文案；若 `saveImageToPhotosAlbum` 可用显示 `[data-action="save-card"]`「保存卡片到相册」（dataUrl → writeTempFile（若有）→ saveImageToPhotosAlbum）；成功 notice「卡片已保存到相册，可手动发布笔记」，失败「没能保存到相册，可稍后再试」；两者都不可用只给错误文案。无 canvas / toDataURL 抛错 →「这张卡片没能生成（当前环境不支持画布），换台设备再试。」不写标记、不记事件。
  - Q9 新事件 `quest_posted_to_note`，追加在 `EVENT_NAMES` 末尾（只增不改）；记录时机 = postNote 成功即记（不论 mark 成败）；mark 失败不另记。
  - Q10 仅在 postNote 成功后写 `postedToNote:true`；再次发起仍调用 postNote，mark 幂等（`already` 不写）；`already` 仍记一次事件。
  - Q11 可改：`src/render/card.ts`（新：`CARD_W=1080`/`CARD_H=1440`/`renderQuestCard`/`buildQuestCardDataUrl`/wrapText/省略号截断）、`src/platform/xhs.ts`（仅追加类型与薄封装）、`src/platform/events.ts`（+1 名称）、`src/domain/quest.ts`（模板/常量）、`src/state/questStore.ts`（+markPostedToNote）、`src/views/board.ts`（me 详情按钮/状态/notice/错误、列表徽章、调用链）、`src/style.css`（仅 `var(--*)`）、`tests/*`（新 `tests/card.test.ts` + 扩 quest / questStore / board / events）、`docs/{ARCHITECTURE,TASKS,DECISIONS}.md`、`PROGRESS.md`、`HANDOFF.md`。禁改：`docs/art/`、`src/assets/`、P 行、`guild:v1:*` 键名与 `Quest`/`CharacterProfile` schema、新增 key、`world/*`、`render/{avatar,scene,assets}.ts`、`platform/storage.ts`、`xhs.ts` 现有函数行为、ENTRY；不引依赖 / 网络 / 外链 / innerHTML / 行内事件 / 新 hex；不做 T-009 / T-010；不改发布表单流程；不做编辑 / 删除。
  - Q12 `manifest.json` 本轮不动（postNote 不在 authorizations 5 项；相册 `photos` 留 T-010 送审勾选）。
- **细则**：
  - 卡片版式：底 01 ink、纸面 02 ivory（60..1020 × 60..1380）、08 gold 内描边、14 robeDark 标题横幅（08 文字）、16 spark ≤1% 点缀；字段：分类 `categoryLabel`、谢礼「谢礼：…」、描述、交付说明、发布者昵称、日期 `formatQuestDate`、`#冒险者公会任务单`、底部小字「冒险者公会 · 小红书小工具 · 本任务单由本地生成」；标题 ≤2 行不得溢出纸面、描述最多 8 行、交付说明最多 3 行，溢出加 `…`；1080×1440 画布不挂 DOM，点击时生成 `toDataURL("image/png")`。不画二维码 / URL / 小红书 logo。
  - postNote 参数每次从 quest 现算；卡片生成失败时不调用 postNote。
  - 详情 UI 在既有 `.quest-actions` 内（me 分支）：`.primary[data-action="post-note"]`；其下已发状态行 + `[data-err="post-note"]` + 兜底按钮（条件显示）；notice `data-notice="posted"` / `"saved-card"`。390×844 按钮区不横向溢出。
- **验收**：`pnpm verify` 通过（`tests/card.test.ts` 新：假 ctx 记录 `fillStyle`/`fillRect`/`fillText`/`measureText` 等，断言画布 1080×1440、用色 ⊆ PALETTE、文本含各字段与 `#冒险者公会任务单`、无 `http`、`toDataURL` 前缀、无 ctx → `ok:false` 不抛；扩 quest 模板 / questStore mark / events 名称 / board postNote mock 全路径 / 旧断言保持）；`pack_zip` + `audit_zip` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs`（`e2e_t008.py`）：mock `postNote`/`writeTempFile`（记完整 data）/`saveImageToPhotosAlbum`；发布本地任务 → 详情点「发布到任务墙」→ `__postNoteCalls[0]` 合规（title ≤20、content ≤1000、≥1 图、`pageType=photo_publish`、url 为 filePath / data URI、无 `http`）→ `guild:v1:quests` 该条 `postedToNote:true` 其它字段不变 → notice「已唤起发布页，发布结果以小红书为准。」无「已发布成功 / 已通过审核」→ 列表徽章「已发任务墙」→ events 含 `quest_posted_to_note` 仅 `{t,name}` 无 PII → `Page.reload` 后徽章 /「再次发布到任务墙」/ 状态行仍在 → 再点 `__postNoteCalls.length===2`、quests 仍 1 条 → 种子详情无按钮 → `__tempFileDatas[0]` 解码 PNG 目检（1080×1440、16 色内、无溢出）→ postNote reject 失败路径 → `window.__errs=[]`；截图目检。
- **检查与回退**：回退 = revert 本 PR（schema 无变化；已写入的 `postedToNote:true` `isQuest` 已允许，向后兼容）；风险 = postNote / writeTempFile 返回形态未真机核（kit 基线为据）、相册 `photos` 授权须 T-010 勾选、容器中文字体未验证。
- **已知限制（未验证项，真机复核）**：`postNote` 实际返回对象 / 错误码；用户取消发布时回调行为；`writeTempFile` 行为；`saveImageToPhotosAlbum` 权限弹窗；WebView 61 容器中文字体渲染；P-06 未交付 → 卡片为 16 色占位版式。
- **总调度验收（2026-12-24，PR #26 合并 main `da562e2`）**：独立重跑 `pnpm verify`（15 文件 179 用例）、`pack_zip`（34,311 B）、`audit_zip` PASS、hex 计数 16/7、`grep localStorage` 0、`src/render/card.ts` 字面 hex 0 且无 http、`src/platform/xhs.ts` diff 仅 +76 行无删除、`app.ts`/`storage.ts` 未改；重跑 `e2e_t008.py` 报告核对（postNote 参数 title「我的第一条任务」7 字 / content 144 字首行 `#冒险者公会任务单` 末句评论区 / `photo_publish` / 1 张图 `wxfile://tmp/card.png`；quests 该条 10 字段 + `postedToNote:true` 其余不变；notice 与状态行、按钮「再次发布到任务墙」；再次发起 quests 仍 1 条、`quest_posted_to_note` 第 2 次；种子详情无按钮；reject 失败文案 + 保存相册兜底 notice；缺失 postNote 文案）；目检卡片 PNG（1080×1440，各字段齐、中文正常、无溢出）与详情前后截图（390 宽无横向溢出）。


### T-009 · S7 评论区接单引导 + 话题引导（FR-010 / AC-010）

- **目标**：非 me 且可接取的种子任务详情提供「去评论区接单」（`interactionOpenApi` `post_comment` 草稿：文本 + 可选本机卡图 filePath + snapshot ≤2KB）；不可用 / 失败给可选中话术 + 手动指引；任务大厅列表底部与接单区展示可选中话题 `#冒险者公会任务单`。不破坏 D-001 / D-014，不改 schema。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）/ `feat/t-009-comment-guide` / origin/main `7507a66`；依赖 T-008（D-016）、T-007（D-014）。
- **口径（D-017，总调度 msg_1ae3d5224cba，Q1–Q11 全部照准推荐）**：
  - Q1 = A：不改 schema（Quest 不加 noteId / noteUrl）；me 任务不加评论区引导；仅非 me 且可接取任务给评论区接单区（postNote 不返回 noteId、`interactionOpenApi` 无目标笔记字段、外链红线）。
  - Q2 = A：仅「非 me 且 `status==="open"` 且 `acceptedBy===null` 且 `canAcceptQuest`」的详情渲染评论区接单区；按钮「去评论区接单」secondary `[data-action="comment-guide"]`，放在「接取任务」primary 之后；说明行「想在小红书让对方看到你接了？可以去这条任务的笔记评论区留言」。措辞红线例外（仅此一处，记入 D-017）：允许「接单」出现在本按钮及必要说明中；其余 UI 仍禁「报酬 / 接单 / 其他用户 / 信用评级 / 交易」。`acceptedBy==="me"` / 已被接走分支 T-007 文案不动。同步改 `tests/board.test.ts` 旧 「种子详情不含接单」断言并加「可接详情必有『去评论区接单』按钮」。
  - Q3 = A：`src/platform/xhs.ts` 仅追加类型 `CommentMediaBean` / `CommentDraftPayload` / `InteractionOpenApiOptions` / `InteractionOpenApiResult`、`MiniToolLike.interactionOpenApi?` 与 `canOpenComment` / `openCommentDraft`；旧函数零改动。调用：`{ payload: { action: "post_comment", content: 话术, media_bean?: [{ media_type: "image", cover_image_url: filePath }], miniToolSnapshotInfo: JSON.stringify({ v: 1, q: quest.id }).slice(0, 2048) }, saveToAlbum: false }`；`media_bean` 仅当卡片生成成功且 `writeTempImage` 拿到 filePath 时附 1 张（data URI 不可传，失败只传文字）；成功 = 不抛且（无 errMsg 或 `:ok` 结尾）且 `routed !== false`；`routed === false` → `not-routed`；无 `interactionOpenApi` 或（同步 buildVersion 可读且低于 9490）→ `unavailable`。
  - Q4 = A：详情常驻可选中话术块 `<p data-role="comment-draft">`（`-webkit-user-select: text; user-select: text`）+ 说明「长按选中上面的留言，复制后到小红书对应任务的笔记评论区粘贴」+ 可选中话题行；按钮仅 `canOpenComment()` 为真时渲染；失败 → `[data-err="comment-guide"]`「没能唤起评论区；可以长按选中上面的留言，复制后到小红书里手动评论。」；`commentBusy` 防连点；成功不弹 notice（容器会关小工具）；导航 / 切筛选清空；不写任何存储。
  - Q5 = A：`src/domain/quest.ts` 加 `COMMENT_DRAFT_MAX = 120`、`buildCommentDraft(quest, nickname)` = `"嗨，我是" + nickname + "。这条「" + quest.title + "」我想接！会按交付说明来做～"` 再 `slice(0, 120)`；结尾不附话题、无红线词与 http、不写「一定 / 保证」。
  - Q6 = A：`board.ts` 列表底部（返回按钮前）静态块 `.topic-guide`：标题「去小红书逛逛任务墙」+ 可选中话题（`NOTE_TOPIC`）+ 说明「在小红书搜索这个话题，能看到别人公开出来的任务单；这里列出的是你本机上的任务。」；种子可接详情接单区再放一行同样可选中话题；`hall.ts` 不改；不用 `share`；纯静态不记事件；话题块 `--spark` 不作为大面积底色。
  - Q7 = A：`EVENT_NAMES` 末尾追加 `comment_guide_opened`（共 7 个）；点击按钮即记一次（成功 / 失败 / not-routed 都记，失败不另记；话题静态不记）；`tests/events.test.ts` 固定名单改 7 个。
  - Q8 = A：可改 = `src/views/board.ts`、`src/platform/xhs.ts`（仅追加）、`src/domain/quest.ts`、`src/platform/events.ts`（+1 名）、`src/style.css`（仅 `var(--*)` 无新 hex）、`tests/*`、`docs/{ARCHITECTURE,TASKS,DECISIONS}.md`、`PROGRESS.md`、`HANDOFF.md`。禁改：`docs/art/`、`src/assets/`、P 行、`guild:v1:*` 与 schema、`world/*`、`render/*`、`platform/storage.ts`、`xhs.ts` 现有函数行为、ENTRY、`hall.ts`、`manifest.json`；不引依赖 / 网络 / 外链 / innerHTML / 行内事件 / 新 hex；源码注释测试文案不得出现 `clipboard` / `execCommand`；不做 T-010；不改发布表单；不做编辑 / 删除。
  - Q9：六项真机未验证项照实写进任务卡与 HANDOFF（`interactionOpenApi` 宿主上下文 / 返回字段 / snapshot 读取入口 / media_bean 用 writeTempFile 产物是否被接受 / 调用后小工具被关闭的返回路径 / WebView 61 长按选中复制）。
  - Q10：验收必跑 `pnpm verify`、`pack_zip`、`audit_zip`、`grep -c clipboard dist/app.js`=0、`grep -c localStorage dist/app.js`=0、hex 16/7；e2e_t009.py（390×844 + mock `window.xhs.miniTool`）覆盖：可接种子详情按钮与话术块、点击参数合规、writeTempFile 缺失时无 media_bean 仍调、routed:false / reject / errMsg fail 文案、无 interactionOpenApi 时按钮不渲染而话术块仍在、列表底部话题块可见、事件 7 名无 PII、`window.__errs=[]`、无横向溢出、截图目检。
  - Q11：me 详情、`acceptedBy==="me"`、已被接走分支均不加评论区接单区。
- **细则**：`data-role="comment-draft"` 文案同时含昵称与任务标题，e2e 断言等于 `buildCommentDraft` 结果；接单区只放可接分支；「接取任务」按钮与 T-007 行为完全不动。
- **已知限制（未验证项，真机复核）**：① `interactionOpenApi` 宿主上下文（评论落到哪条笔记）；② 返回字段是否 `{ routed, savedToAlbum, albumFailReason? }` 及 `routed:false` 的 errMsg 形态；③ `miniToolSnapshotInfo` 读取入口（kit 未写明）；④ `media_bean` 用 `writeTempFile` 产物是否被评论侧接受；⑤ 调用后小工具被关闭、用户从评论区返回路径；⑥ WebView 61 长按选中复制（device-capabilities 记「长按菜单已禁用」与「可选中文本」并存）。
- **回退**：revert 本 PR（无 schema / key 变化；新事件旧代码忽略；话题块与接单区纯展示无写入）。
- **总调度验收（2026-12-24，PR #29 合并 main `86d6c97`）**：独立重跑 `pnpm verify`（15 文件 191 用例）、`pack_zip`（35,210 B，9 files）、`audit_zip` PASS、hex 16/7、`grep localStorage/clipboard/execCommand dist/app.js` 均 0、`grep -rn clipboard\|execCommand src tests` 零命中、`xhs.ts` diff 仅 +68 行无删除、`hall.ts`/`app.ts`/`manifest.json` 未改；重跑 `e2e_t009.py` 报告核对（列表话题块 userSelect text 位于返回按钮前；seed-01 按钮顺序 accept → comment-guide、话术「嗨，我是E2E冒险者。这条「公告板列表加分类筛选」我想接！会按交付说明来做～」、__commentCalls[0] action post_comment / media_bean cover_image_url wxfile://tmp/card.png / snapshot {"v":1,"q":"seed-01"} / saveToAlbum false；routed:false / reject / errMsg fail 三次失败均错误文案 + 按钮恢复、events 累计 4 次 comment_guide_opened；删 writeTempFile 后无 media_bean 仍调用；buildVersion 9480 与删 API 后无按钮而话术/话题仍在；seed-04 与本地接取 seed-03 后无接单区；`window.__errs=[]`）；目检 seed-01 详情截图排版正常无溢出。

### T-014 · 场景换图接入（P-03 背景 + P-04 四物件）

- **目标**：把 `src/render/scene.ts` 的代码占位场景替换为已入库素材：`src/assets/scenes/guild-hall.png`（720×1280，逻辑 360×640，1 LP = 2 文件像素）+ `board.png`（280×236）/`table.png`（224×116）/`chair.png`（88×124）/`rug.png`（336×216）；按 D-015 坐标冻结与叠放（毯 → 桌/椅 → 角色 y-sort → 公告板）绘制，公告板热区 `[data-hotspot]` 保持可点；不引依赖、不改玩法/文案/schema。
- **负责人 / 分支 / 基准**：待认领（前端工程师）/ `feat/t-014-scene-assets` / 认领时 origin/main。
- **依赖**：T-007（角色/世界坐标）、P-03（D-013）、P-04（D-015）均 DONE。
- **关键约束**：素材路径 `./assets/scenes/*.png`（`copySrcAssets` 已递归复制，无需改配置）；逻辑坐标：毯中心 180,486 / 桌底 84,390 / 椅底 272,384 / 板底 180,214（均以底边中点/中心对齐，详见 `docs/art/p04-spec.md` §5）；叠放顺序固定；y-sort 只对角色与其身后/身前物件用落地 y；`PLAY_AREA` 14..346×220..616 与 `SPAWN` 180,520 不变；`PROP_RECTS` 与 `HOTSPOT` 若与冻结坐标冲突，以 p04-spec 为准并在卡内注明；不得加新 hex；不重绘素材。
- **口径（D-020，总调度 msg_d2857e9d4cc7，A-Q1–A-Q8 照准）**：
  - A-Q1 同意：`world/scene.ts` 坐标不动（四 rect 与 p04-spec §5 冻结表 0 偏差）；只加 `SCENE_SCALE = 2` 常量与注释（引用冻结表）；`tests/scene.test.ts` 加冻结值守卫（board 110,96 140×118 / table 28,332 112×58 / chair 250,322 44×62 / rug 96,432 168×108）。
  - A-Q2 = A：backing store 720×1280 + 每帧 `setTransform(2,0,0,2,0,0)`（`typeof` 守卫）+ `imageSmoothingEnabled = false`；全部绘制仍写逻辑坐标 LP，背景与四物件 1:1 直贴；CSS `image-rendering: pixelated` 不动；触控 / 世界坐标 / `data-pos` 不变。
  - A-Q3 = **A（解释订正 p04-spec §10 / p03-spec §9.2 的编号顺序，p04/p03 文档不改，写入 D-020 注记）**：公告板作为 y-sort 参与者，脚底 214，固定在桌/椅/角色之前（身后）绘制；顺序 = `背景 → 地毯 → 公告板 → y-sort(桌 390, 椅 384, 角色 pos.y)`，同 y 时角色后画（在上）；不采用字面「…角色 → 公告板」。
  - A-Q4 同意：不动 `PLAY_AREA` / `SPAWN` / 移动逻辑，不加碰撞；「角色可穿过桌/椅、站在桌面区域」登记为已知限制（本卡 + HANDOFF），不另开任务。
  - A-Q5 同意：热区不调整；320×568 下公告板热区可点写入 e2e。
  - A-Q6 同意：保持现有渐进加载（占位帧 → 图到位重绘），不加 loading 屏。
  - A-Q7 同意：`tests/assets.test.ts` 改/加断言（draw 顺序 = hall → rug → board → 桌椅角色交错记录；`setTransform(2,0,0,2,0,0)` 被调；`imageSmoothingEnabled === false`；pos y=370/388/520 三点 y-sort 相对次序；`drawImage` 抛错回落占位仍过）；`tests/scene.test.ts` 冻结坐标守卫；新 `e2e_t014.py` 走本地 HTTP（`python -m http.server` 绑 127.0.0.1 随机端口服务 `dist/`），390×844 + 320×568：`canvas.width===720 && height===1280`、≥3 采样点在 16 色板内且与素材一致、`[data-hotspot="board"]` 可点进大厅、方向键后 `data-pos` 变化、`scrollWidth===innerWidth`、`__errs=[]`；截图 4 张（初始 / 桌前 y≈370 / 公告板下 y≈222 / 320 初始）交总调度目检。T-014 起新 e2e 一律 HTTP（旧 `t004-e2e` 只截图可不改）。
  - A-Q8 同意：卡修订（叠放口径、2× 画布硬要求、HTTP e2e、无碰撞已知限制、验收补单测与采样）。
- **已知限制**：无碰撞（角色可穿过桌/椅/站在桌面区域，仅靠 y-sort 表现前后）；真机 WebView 61 未验证（只读 e2e 用 headless Edge）；frame 两维分别 floor 的 ≤1 px 比例舍入。
- **验收**：`pnpm verify` PASS；390×844（及 320×568）e2e：场景截图与 P-03/P-04 原图一致（无拉伸模糊）、角色可在毯/桌/椅/板间移动且不穿过公告板热区遮挡、点公告板进任务大厅、角色 y-sort 在桌椅前后正确、无横向溢出；`pack_zip` + `audit_zip` PASS；`dist/app.js` hex 16 / css 7。
- **结果注记（2026-12-24，总调度验收通过）**：`SCENE_SCALE=2`；canvas 720×1280；`drawScene` 每帧 `setTransform(2)` + `imageSmoothingEnabled=false`；顺序 `hall → rug → board → y-sort(chair 384, table 390, avatar pos.y；同 y 角色后画)`；`PLAY_AREA`/`SPAWN`/热区/世界坐标未动；无碰撞（已知限制）；D-020 落账。e2e 脚本 `scratch/t014-e2e/e2e_t014.py`（本地 HTTP）4 张截图：`t014-01-scene-initial-390.png` / `t014-02-behind-table-390.png` / `t014-03-under-board-390.png` / `t014-04-scene-initial-320.png`。实跑：verify 15 文件 194 用例；zip 48,859 B 10 files sha256 `74ce7cc0…`；audit_zip / 官方 audit PASS；hex 16/7；e2e 采样 8/8 匹配、`__errs=[]`。 总调度独立复核：`pnpm verify` PASS（15 文件 194 用例）；`pack_zip` zip 48,859 B / 10 files；`audit_zip` 与官方 `audit_artifact.py` 均 PASS 10 files 0 warnings；`dist/app.js` 52,572 B hex 16 / `style.css` 10,911 B hex 7；`localStorage`/`clipboard`/`http` 在 `dist/app.js` 均 0；代码核对 `drawScene` 每帧 `setTransform(SCENE_SCALE)` + `imageSmoothingEnabled=false`，顺序 hall → rug → board → y-sort(chair 384, table 390, avatar，同 y order 1 后画)；重跑 `e2e_t014.py`（HTTP）8/8 采样匹配、公告板热区点击进 board、`__errs=[]`；目检 390 截图：大厅/物件像素锐利，角色在桌后仅露鞋（被桌子正确遮挡），在公告板下站在板前不盖头。验收通过，T-014 DONE。
- **检查与回退**：revert PR 即回占位场景；素材文件在 `src/assets/scenes/` 已入库不删。

### T-015 · 卡片换模板（P-06 底图 + T1–T8）

- **目标**：`src/render/card.ts` 从代码占位版式升级为 P-06 模板：`drawImage(quest-card-frame.png, 0, 0)`（1080×1440）+ 按 `docs/art/p06-spec.md` §3/§4.4 在 T1–T8 八区 `fillText` 动态字段（标题 / 分类 / 谢礼 / 描述 / 交付说明 / 发布者 / 日期 / 话题），静态标签全部由底图烘焙；沿用 `PALETTE` 16 色，无字面 hex；换行/溢出/字号下限照 D-018。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）/ `feat/t-015-card-template` / origin/main `4769a3a`（claim 提交先行）。
- **依赖**：T-008（D-016）、P-06（D-018，`src/assets/cards/quest-card-frame.png` 20,399 B）。
- **关键约束**：资源路径 `./assets/cards/quest-card-frame.png`；模板加载为异步时须保持对外契约稳定（`buildQuestCardDataUrl` 可改 Promise，但调用方 `board.ts` postToWall、`tests/card.test.ts` 同步改；失败降级到现有占位绘制或明确 `{ok:false}` 二选一，侦察时给方案我来裁）；`postNote` 参数与 `writeTempFile` 流程不变（标题 ≤20 / 正文 ≤1000 / 1 张图）；卡片不得画头像/二维码/外链；不得改 `p06-spec` 坐标表（要改先找美术师+总调度）。
- **验收**：`pnpm verify` PASS；假 ctx 单测断言 `drawImage` 被调、T1–T8 字段文本与字号（含最坏 20/20/200/100 字缩字号/截断）、颜色只取 `PALETTE`；真实 Canvas e2e 生成卡片 PNG 1080×1440 并用 `vision_analyze` 目检（示例与最坏各 1 张）；`pack_zip` + `audit_zip` PASS；在包的 `dist` 里能加载到模板图。
- **口径（D-021，总调度 msg_d2857e9d4cc7，B-Q1–B-Q8 照准；放行 msg_1d0d7d19bf37）**：
  - B-Q2 = **A**：`buildQuestCardDataUrl` 返回 Promise；`CardDataResult` 不变（`no-image` 仍只表无 2D 上下文 / `toDataURL` 失败）；模块级 `loadCardFrame()`：`new Image()`，onload resolve 图、onerror 或 **1500 ms 超时** resolve null；失败走旧占位版式（保留为 `drawPlaceholderCard`），仍返回 `{ok:true,...}`，board 三种错误文案/流程零改动；loader 可经第三参注入；模板通道 = `drawImage(frame,0,0,1080,1440)` + T1–T8。`board.ts` 3 处 `await`（commentGuide L469 / postToWall L544 / saveCardToAlbum L615）。
  - B-Q3 照表：T1 112,248 856×128 54→44 步 2 `700` lh62 `ink` center，`textBaseline="top"`、首行 `y = 248 + (128 − n×62)/2`、第 i 行 +i×62，≤2 行仍超第 2 行截断 `…`；T2 124,428 204×68 36→26 步 2 `700` `ivory` center/middle（x=226,y=462）；T3 464,428 488×68 32→22 步 2 `700` `ink` left/middle（x=464,y=462，无「谢礼：」前缀）；T4 112,562 856×372 `400` 30 lh46 `ink` left/top 8 行；T5 112,1000 856×196 `400` 30 lh46 `ink` left/top 4 行；T6 204,1220 444×52 30→22 `700` `ink` left/middle（x=204,y=1246）；T7 740,1220 228×52 30→22 `700` `ink` right/middle（x=968,y=1246）；T8 112,1280 856×40 30→22 `700` `robeDark` left/middle（x=112,y=1300，文本 `NOTE_TOPIC`）。字体字符串按 p06-spec §4.2 双引号写法（`700/400 <px>px "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif`）。单行 `fitLine`：按步长 2 缩到 min，仍超逐字删到 `measure(s+"…") ≤ w`；T1 先 wrap 试 54→44 取首个 ≤2 行未截断；T4/T5 固定 30 用 `wrapText`。占位分支字体随意；模板路径照规范。
  - B-Q4 同意：T1 title / T2 `categoryLabel` / T3 `rewardLabel` / T4 description / T5 deliveryNote / T6 nickname / T7 `formatQuestDate`（MM-DD 不改）/ T8 `NOTE_TOPIC`；徽章不另算内缩；最坏串写进单测。
  - B-Q5 同意：模板通道删掉所有自绘底/边/横幅/星点/徽章底板/前缀/标签/硬编码话题/底部小字，只留 T1–T8；旧绘制只保留在 `drawPlaceholderCard`。
  - B-Q6 同意：模板路径只用 `PALETTE.ink / ivory / robeDark`；无字面 hex；hex 仍 16/7。
  - B-Q7 同意：`tests/card.test.ts` 断言首次 `drawImage(frame,0,0,1080,1440)`、模板通道无整幅 `fillRect`、八区文本出现且无旧静态标签、字号/字重/对齐/坐标逐项、最坏串 T1 2 行 54 / T3 24 / T4 8 行 / T5 4 行、frame=null 占位、no-image / toDataURL 抛错 / wrapText 保留；`stubCanvas()` 加 `drawImage(){}` 且在 stubCanvas 内替换全局 `Image`（赋 src 即同步/微任务触发 onload、带 naturalWidth 的替身，try/finally 还原）；`e2e_t008.py` 改 HTTP 后重跑通过；新 `e2e_t015.py`（HTTP）生成示例与最坏（20/20/200/100）两张 1080×1440 PNG 目检，断言 `__errs=[]`。
  - B-Q8 同意：D-021 与卡修订；字体回退导致最坏 T4 真机可能截断 `…` 按预期行为记录，不承诺不截断。
- **两处小策略**：单行区（T2/T3/T6/T7/T8）`\r?\n` → 空格；T1/T4/T5 保留 `\n` 断行（同 `wrapText`）。e2e 一律本地 HTTP（`python -m http.server` 127.0.0.1 随机端口服务 `dist/`），`e2e_t008.py` 重跑时同步改 HTTP。
- **结果注记（2026-12-24，总调度验收通过）**：`card.ts` 模板通道 `drawTemplate`（`drawImage(frame,0,0,1080,1440)` + T1–T8 按 p06-spec §3）、`loadCardFrame`（1500 ms 超时 / onerror → null，成功缓存、失败不缓存）、`buildQuestCardDataUrl` async（第三参 loader 可注入）、失败降级 `drawPlaceholderCard`（仍 ok:true）；`board.ts` 3 处 await；`tests/card.test.ts` 重写（模板 + 降级 14 用例）、`tests/board.test.ts` stubCanvas 增 drawImage + Image 替身；D-021。实跑：verify 15 文件 199 用例；zip 49,690 B 10 files sha256 `a570565f…`；audit_zip / 官方 audit PASS；hex 16/7。e2e：`e2e_t008.py`（已改 HTTP）全通过（卡片 PNG 133,571 B）；`e2e_t015.py`（HTTP）示例 186,074 B / 最坏 126,216 B 均 1080×1440，`__errs=[]`、无禁词；两张 PNG 目检通过（`scratch/t015-e2e/out/card-sample-390.png`、`card-worst-390.png`）。 总调度独立复核（rebase 后 head 190e0ab）：`pnpm verify` PASS（15 文件 199 用例）；`pack_zip` zip 49,690 B / 10 files（含新 manifest 329 B：name「冒险者公会：像素任务大厅」/ description「像素大厅里发布与接取任务」）；`audit_zip` 与官方 `audit_artifact.py` 均 PASS 10 files 0 warnings；`dist/app.js` 55.04 kB hex 16 / `style.css` 10.91 kB hex 7；`localStorage`/`clipboard`/`http` 0；`src/render/card.ts` 零字面 hex、`drawImage` 仅模板一处；重跑 `e2e_t015.py`（HTTP）生成示例 186,074 B / 最坏 126,216 B 两张 1080×1440 PNG，`errs []`、`banned []`、`data_uri_len 168,310`；目检：示例八区与底图烘焙标签对齐无重影，最坏 T1 两行 54px / T3 24px / T4 8 行 / T5 4 行全落框不重叠无裁剪；D-021 与 D-022 并存、TASKS T-015 与 P-07 行/卡齐全。验收通过，T-015 DONE。
- **检查与回退**：revert PR 即回 T-008 占位卡片版式；素材不删。

### T-010 · S8 合规审计 + 送审件（FR-007 / 退出条件）

- **目标**：把 S0–S8 合规证据固化成可复跑清单与送审件模板；补齐 PRD §9 本地审计规则；个人面板加最小静态披露块；明确 P-07 缺项与真机 / 送审步骤（不代用户扫码、不替代平台审核）。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）/ `feat/t-010-release-audit` / origin/main `3e0780a`；依赖 T-004 / T-007 / T-009（DONE）、P-06（DONE，D-018；`src/assets/cards/quest-card-frame.png` 已入库 → 包 10 files）；P-07 未交付。
- **口径（D-019，总调度 msg_cfffaecd3301，Q1–Q12 照准）**：
  - Q1 = A：只交本地可自动化件（扩审计规则 + 官方 `audit_artifact.py` 留证 + 清单 + 载荷模板 + `.gitignore` + README + 窄屏 e2e），不装 redapp CLI、不登录、不送审；upload / preview / submit 写成步骤并标「未验证（待用户扫码）」。
  - Q2 = A：`authorizations` 不进 `public/manifest.json`（在送审载荷 `submit.json`，修订 D-016 Q12 措辞）；`docs/release/submit.example.json` 放 `"authorizations": []` 与注释（相册 code 以 `redapp config` 为准；送审前核对 `plan.payload.authorizations`；若声明相册权限，封面不得写「无需权限」）；`preview.example.json` 不带 authorizations。
  - Q3 = A：等 P-07，前端不自绘占位；清单标缺项（图标 512×512、封面 3:4、名称 / 简介定稿）；若 P-07 定稿已在 main 则核对 manifest 并记清单。
  - Q4 = A：`scripts/audit_zip.py` `BANNED_TEXT_RULES` 增 6 条：`\bprompt\s*\(`、`<a[^>]+download\b`、`target\s*=\s*["']_blank`、`location\s*\.\s*(href|assign|replace)`、`DeviceMotionEvent|DeviceOrientationEvent|Accelerometer|Gyroscope`、`document\.write\s*\(`；不加 `new Image(`；复跑现有 dist / zip 0 命中、10 files PASS 0 warning。
  - Q5 = A：新 `docs/RELEASE-CHECKLIST.md` + `docs/release/{preview.example.json,submit.example.json}`（占位 fileId / md5、无凭证）；`release/` 仍不进 git（`docs/release/` ≠ `release/`，写明）。
  - Q6 = B：个人面板底部加静态披露块 `[data-role="disclosure"]`（`.profile__disclosure`，仅 `var(--*)`、无新 hex），三条短句（本地演示 / 平台能力取决于容器版本 / 不上报不采集非必要信息）；同步 `tests/profilePanel.test.ts` + 390 与 320 e2e；可改范围增加 `src/views/profile.ts`、`src/style.css`（仅本块）、`tests/profilePanel.test.ts`。
  - Q7 = A：`.gitignore` 加 `ref/`（`git ls-files | grep ref/` 为空）。
  - Q8 = A：README 更新「项目状态」（T-001…T-009 DONE、T-010 在制、P 系列状态）+「发布与送审」指向 `docs/RELEASE-CHECKLIST.md`。
  - Q9 = A：新增 320×568 只读 e2e（沿用 t009 骨架）：列表、详情、发布页、个人面板 4 张截图，断言 `scrollWidth === innerWidth` 与无关键控件被裁；若 320 发现横向溢出允许最小 CSS 修复（仅 `src/style.css`，不改布局逻辑，写明前后对比）；软键盘继续标真机未验证。
  - Q10：分支 `feat/t-010-release-audit`。
  - Q11：数字按实跑报（P-06 素材入包后文件数 / zip 字节会变）；硬指标 `pnpm verify` PASS、`pack_zip` + `audit_zip` PASS 0 warning、官方 `audit_artifact.py` PASS、hex 16/7、`grep -c localStorage|clipboard|execCommand dist/app.js` = 0、`src/` + `tests/` 无 clipboard / execCommand、`git ls-files | grep ref/` 空。
  - Q12：名称「冒险者公会」（5/14）；简介以 P-07 定稿为准，`submit.example.json` 占位「待 P-07 定稿」；manifest 现有 description 14 字先不动；类别 / authorizations code 待 `redapp config`（标未验证）。
- **可改**：`scripts/audit_zip.py`、`docs/RELEASE-CHECKLIST.md`（新）、`docs/release/{preview,submit}.example.json`（新）、`src/views/profile.ts`、`src/style.css`、`tests/profilePanel.test.ts`、`docs/{ARCHITECTURE,TASKS,DECISIONS}.md`、`PROGRESS.md`、`HANDOFF.md`、`README.md`、`.gitignore`。禁改：`docs/art/`、`src/assets/`、P 行、schema / 键名、`world/*`、`render/*`、`platform/*`、ENTRY、`hall.ts`、`manifest.json`；不引依赖 / 网络 / 外链 / innerHTML / 行内事件 / 新 hex；不做 T-011 以外事项。
- **已知限制 / 未验证项**：P-07 上传件（图标 / 封面 / 名称简介）；`redapp` CLI 未装、未登录；upload / preview / submit 全链路（preview 不带 authorizations）；相册权限 code；真机 17 项复核（`postNote`、`writeTempFile`、`saveImageToPhotosAlbum` 权限、`interactionOpenApi` 六项、长按复制、话题自动成话题、WebView 61 字体、软键盘）；含「报酬 / 接单」UI 文案审核口径。
- **回退**：revert 本 PR（无 schema / key / 运行时行为变化；审计规则只增严、披露块纯静态、`.gitignore` / README / 清单纯文档）。
- **结果注记（2026-12-24，总调度验收通过）**：合并 PR #32（merge `8f5cb3a`，基准 3e0780a）。总调度独立复核：`pnpm verify` PASS（15 文件 192 用例）；`pack_zip` zip 48,734 B、10 files（含 P-06 `cards/quest-card-frame.png`）、sha256 `8b622bdc…`；`audit_zip` PASS 10 files 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warnings；dist hex app 16 / css 7；`localStorage`/`clipboard`/`execCommand`/`http` 在 `dist/app.js` 均 0；`src/`+`tests/` 无 clipboard/execCommand；`git ls-files | grep ref/` 空；`docs/release/{preview,submit}.example.json` 已入库（`.gitignore` 收窄为 `/release/` 并加 `ref/`，合理保留）；重跑 `e2e_t010.py` 至 scratch：320/390 四屏 `scrollWidth===innerWidth`、`clipped:[]`、披露块「关于本工具」三条完整、`banned:[]`、`__errs:[]`、存储键仅 `profile/events`；目检 320 个人面板截图披露块排版完整。验收通过，T-010 DONE。

### T-016 · 相册保存移入 click 同步栈（JS-MEDIA-001 CRITICAL）

- **目标**：平台 `preview --confirm` 被拒，回执 `JS-MEDIA-001[CRITICAL]: JavaScript 无用户手势写入系统相册`（`saveImageToPhotosAlbum` 不在 click/tap 同步回调中）。把唯一的相册写入调用点放进「保存卡片到相册」按钮的 click 回调同步栈内，且 bundle 中不得残留第二处 `saveImageToPhotosAlbum` 字面；行为 / 文案 / 事件 / schema 不变。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）/ `fix/t-016-save-album-gesture` / origin/main `68bfa1e`；派单 `msg_ba960d41e0a4`。
- **口径（D-023 待写入）**：
  1. 删除 `xhs.ts` 的异步封装 `saveImage(...)`（其 `mt.saveImageToPhotosAlbum` 调用会成第二处命中）；`canSaveImage()` 保留但改为只按方法名前缀/后缀探测（不写出完整方法名字面）；`writeTempImage` 保留（评论引导 / 发布任务墙仍用）；`resultOk` 导出为 `isMiniToolOk` 供 board 判成功。
  2. `board.ts`「保存卡片到相册」按钮的 `addEventListener("click", ...)` 回调体内**直接同步**调用 `tool.saveImageToPhotosAlbum({ filePath: url })`（调用前无 await/async，不经 helper），再用 `Promise.resolve(ret).then(ok/fail, fail)` 更新 `postNotice` / `postError` / `postBusy` 并 `render()`；退出 `saveCardToAlbum` 异步函数。
  3. 卡片预生成：进入详情且显示兜底按钮时（`saveFallback && canSaveImage()`）调 `prepareSaveCard(quest)` 异步生成并缓存 dataUrl（单条 `savedCardUrl` / `savedCardFor` / `savedCardBusy`；生成器经 `BoardOptions.cardBuilder` 可注入，默认 `buildQuestCardDataUrl`）；未就绪时按钮禁用 + 文案「卡片准备中…」，就绪后「保存卡片到相册」。`filePath` 直接用 dataUrl（官方 js-api.md L151 口径）。
  4. 文案不变：成功 notice「卡片已保存到相册，可手动发布笔记」；失败「没能保存到相册，可稍后再试」；`canSaveImage()` 门控显示按钮；`postBusy` 防重入；事件不新增、storage schema 不变。
  5. 测试（`tests/board.test.ts` / `tests/xhs.test.ts`）：点击时 `saveImageToPhotosAlbum` 在 click 同步栈内被调（`btn.click()` 返回前已记录）、`filePath` = 预生成 dataUrl；预生成未完成时按钮禁用「卡片准备中…」且不调相册、就绪后可点；resolve ok → notice、`false` / 抛错 → 失败文案、`canSaveImage()===false` 不渲染按钮；源码守卫断言 board.ts `.saveImageToPhotosAlbum(` 仅 1 处且位于 click 回调、中间无 await/async；xhs.ts 无调用/无 saveImage 导出；`xhs.test` 更新 `canSaveImage` / `isMiniToolOk`。
  6. e2e：`scratch/t008-e2e/e2e_t008.py`（本地 HTTP）断言点击后 stub `__albumCalls` 数量 1、`filePath` 前缀 `data:image/png:...`（`data:image/png;base64,`）、notice 文案、click 同步栈计数；读 `dist/app.js` 断言 `saveImageToPhotosAlbum` 字面出现次数 = 1。
- **允许改动**：`src/views/board.ts`、`src/platform/xhs.ts`、`tests/*`、`docs/{TASKS,DECISIONS,ARCHITECTURE,RELEASE-CHECKLIST}.md`、`PROGRESS.md`、`HANDOFF.md`、`README.md`（若涉及）；不改素材、不改 P-05 相关文档、不碰 `art/p-05-concept`。
- **结果注记（实现完成，待验收）**：`xhs.ts` 删 `saveImage`、导出 `isMiniToolOk`、`canSaveImage` 改为方法名前后缀探测；`board.ts` 删 async `saveCardToAlbum`，新增 `prepareSaveCard` 预生成 dataUrl 缓存（`BoardOptions.cardBuilder` 可注入）+ 按钮未就绪禁用「卡片准备中…」，就绪后 click 回调**同步**直接调 `tool.saveImageToPhotosAlbum({ filePath: url })`，结果 `.then` 更新 notice/error/busy 并重绘；`filePath` 用 dataUrl。测试：`tests/board.test.ts` +4（同步栈调用与 dataUrl、悬置预生成禁用/就绪、抛错失败文案、canSaveImage=false 无按钮、源码守卫 board 1 处/xhs 0 处且无 await），`tests/xhs.test.ts` 改 canSaveImage + isMiniToolOk。实跑：verify 15 文件 204 用例；`dist/app.js` 55.56 kB；zip 49,948 B / 10 files / unzipped 105,368 B / sha256 `83515f04…`；zip 内 app.js 55,561 B、`saveImageToPhotosAlbum` 字面 =1；audit_zip 与官方 audit PASS；hex 16/7；grep 0。e2e_t008（HTTP）：`album_sync=1`、`album_call_count=1`、`filePath` 前缀 `data:image/png;base64,`、notice 文案正确、`errs=[]`、`app_js_save_api_literal=1`；e2e_t015 复跑不受影响（示例 186,074 B / 最坏 126,216 B）。
- **检查与回退**：`pnpm verify`（15 文件 ≥204 用例）；`pack_zip` + `audit_zip.py` + 官方 `audit_artifact.py`；`grep -o "saveImageToPhotosAlbum" dist/app.js | wc -l` 必须 = 1；hex 16/7、`localStorage|clipboard|http` 0；e2e t008（HTTP）通过；t015 复跑确认不受影响。回退 = revert PR（恢复 `saveImage` 封装与异步 `saveCardToAlbum`）。
- **总调度验收（2026-12-24，DONE）**：合并 PR #40 → `69e3e14`。独立复核 verify 15/204；zip 49,948 B / 10 files；audit_zip 与官方 audit PASS；`dist/app.js` 中 `saveImageToPhotosAlbum` 字面 1 次且位于 click 回调同步栈；重跑 e2e_t015 不受影响。但重传 prod 后 preview 仍被拒（扫描器不认压缩后的反引号 `click`）→ 由 T-016b 修复，两次合并后 preview 通过（见 T-016b 验收）。

### T-016b · 相册保存按钮改 `.onclick`（平台扫描不认压缩后反引号 `click`）

- **目标**：总调度用真实平台 preview 做 7 个最小探针矩阵定位根因：平台扫描器按字面找 `"click"` / `'click'` 或 `.onclick`，不认 Vite/esbuild 压缩后输出的反引号 `` `click` ``（`r.addEventListener(`click`,()=>{…})`）→ T-016 同步栈逻辑正确（探针 p7 同构 PASS）但仍被判 JS-MEDIA-001。本任务把保存按钮的绑定改为 `.onclick`（不依赖压缩器引号风格），产物字面出现 `.onclick=` 且相册调用仍在其同步回调内。
- **负责人 / 分支 / 基准**：前端工程师（Orca bot）/ `fix/t-016b-click-literal` / origin/main `69e3e14`；派单 `msg_ff0e57b83d9e`。
- **口径（D-023 补段）**：
  1. `src/views/board.ts` 兜底按钮绑定由 `saveBtn.addEventListener("click", () => {...})` 改为 `saveBtn.onclick = () => {...}`；回调体内结构与 T-016 完全一致（调用前无 await/async，同步直接 `tool.saveImageToPhotosAlbum({ filePath: url })`）。其余 `addEventListener("click"` 按钮不动。
  2. 守卫测试（`tests/board.test.ts`）：源码断言 `saveBtn.onclick =` 存在、`.saveImageToPhotosAlbum(` 仍仅 1 处且位于 `saveBtn.onclick =` 之后、`actions.appendChild(saveBtn)` 之前、其间无 await/async；不再用 `saveBtn.addEventListener("click"` 包裹；并断言该函数文本内无 `` `click` `` 相关依赖（源码层面说明）。
  3. e2e `e2e_t008.py`：`b.click()` 路径不变，断言保持（`album_sync=1` 等）；新增读 `dist/app.js` 断言字面 `saveImageToPhotosAlbum` 次数 = 1 且其前 160 字符含 `.onclick=`、不含 `` `click` ``，报告贴出上下文片段。
  4. 文档：D-023 补探针矩阵 p1–p7 与根因结论；TASKS 新增 T-016b 行 + 卡；RELEASE-CHECKLIST §12b 加「压缩产物必须保留 `.onclick` 或字面 `"click"`」；PROGRESS / HANDOFF / README 状态。
  5. 验收数字：`pnpm verify`（文件/用例）、`pack_zip`（zip 字节/files/sha256、zip 内 app.js 字节）、`audit_zip` + 官方 `audit_artifact.py` PASS、`grep -o 'saveImageToPhotosAlbum' dist/app.js | wc -l` = 1、dist 中 `.onclick=` 上下文片段、hex 16/7、grep 0、e2e 报告。
- **允许改动**：`src/views/board.ts`、`tests/*`、`docs/{TASKS,DECISIONS,ARCHITECTURE,RELEASE-CHECKLIST}.md`、`PROGRESS.md`、`HANDOFF.md`、`README.md`（若涉及）、scratch e2e；不改素材、不动 P-05 / P-02v2 文档、不写 `docs/release` 的 fileId。
- **结果注记（实现完成，待验收）**：`board.ts` 保存按钮改 `saveBtn.onclick = () => {...}`（其余按钮不动）；`tests/board.test.ts` 守卫改断言 `saveBtn.onclick = `、无旧 `saveBtn.addEventListener("click"`、相册调用仅 1 处且在 onclick 回调内、其间无 await/async 与 `` `click` ``；e2e `e2e_t008.py` 加 dist 上下文断言。实跑：verify 15/204；`dist/app.js` 55.54 kB；zip 49,954 B / 10 files / unzipped 105,350 B / sha256 `9192cf33…`；zip 内 app.js 55,543 B，`saveImageToPhotosAlbum` 字面 =1，上下文 `r.onclick=()=>{…s=a.saveImageToPhotosAlbum({filePath:n})…}`、无 `` `click` ``；audit PASS；e2e `album_sync=1`、`album_call_count=1`、`filePath` 前缀 data URI、notice 正确、`errs=[]`、`save_ctx_has_onclick=true`、`save_ctx_has_backtick_click=false`。
- **检查与回退**：回滚 = revert PR（恢复 `addEventListener("click", ...)`）。

### T-017 · 大厅场景 v2：摇杆 / 交互键 / 3 视角行走动画 / 19 预设角色名册 / 坐标 v2

- **口径**：派单 `msg_f19abcaf0587`（D-027）。坐标 v2、8 向摇杆（左半屏落点圆心、半径 32、死区 20%）、轴分离碰撞 + 夹紧、情境交互键（nearBoard 才显示，点按朝上开公告板）、HUD chip + 右上个人面板、3 视角 sheet 行走帧动画（[1,0,2,0] @125ms、停止回帧 0）、`import.meta.glob` 自动发现名册（缺 sheet→front→占位）、创建页名册选择 + `charId` schema 兼容扩展（旧档运行时映射 standard-r1c1）。
- **结果注记（实现完成，待验收）**：见 D-027 验证段。实跑 verify 17/227；dist app.js 62.63 kB / style.css 12.95 kB；zip 52,784 B / 10 files / sha256 `4a608b8c…`；audit PASS；e2e_t017 全通过（`errs=[]`，截图 out/t017-hall-390.png、out/t017-near-board-390.png）。**素材现状**：roster 目录未落盘（创建页空名册占位态）、P-09 未落（`HALL_V2_READY=false` + 道具尺寸守卫 → 新 rect 占位）；待美术落 main 后 rebase，名册自动出现，hall 改 true 后复跑 e2e。
- **不做**：公告栏面板/列表重设计（T-018）；不动 P-06/T-015/T-016b 相册逻辑；不碰 docs/art 与素材落盘；不部署。

### T-018 · 任务公告栏面板 v2（参考图 #2 结构；CSS 先落地，P-10 贴图槽位预留）

- **口径**：派单 `msg_defca23995ad`（D-028）。全屏木框 overlay（标题条/纹章位/✕ close-board/Esc/锁滚动/focus 管理）、三 Tab（悬赏任务/我的委托/我的接取）、筛选行（全部/代码/美工 + 最新发布 ▾，createdAt 降序）、纸卡列表（类别插画槽位、合并徽章 `类别 · 待接取/已接取`、发布者+MM-DD、谢礼标签+文本无 ¥/天数/人数、蓝接取/金查看详情）、空状态、底部固定「发布悬赏」+ 副标语；详情/发布/接取/发布到任务墙/保存卡片到相册（T-016b 原样）/去评论区接单全部保留；P-10 槽位用 `--skin-*` CSS 变量集中管理，缺图回落 CSS。
- **结果注记（实现完成，待验收）**：见 D-028 验证段。实跑 verify 17/236；dist app.js 67.94 kB / style.css 22.71 kB；zip 56,167 B / 10 files / unzipped 129,554 B / sha256 `a555b339…`；audit PASS；e2e_t018 全通过（`errs=[]`；截图 out/t018-list-390.png、t018-mine-empty-390.png、t018-detail-390.png、t018-publish-390.png 目检通过）；源码 hex 仍 7（dist css 72 = esbuild 把 hsl 归一化为 hex）。
- **不做**：不改 P-06 卡片模板 / T-015 / T-016b 逻辑；不改 profile / publish 业务逻辑；不碰 docs/art 与 src/assets（P-10 由美术落盘）；不部署。P-10 素材到位后另起换肤小 PR（只改 `:root --skin-*`）。

### T-019 · 大厅 v2 真素材收口（HALL_V2_READY=true + 真场景/真名册 e2e + 4 张截图）

- **口径**：派单 `msg_d793fed63a05`（D-029）。基准 `403e587`；`HALL_V2_READY=true` + hall 尺寸守卫/抛错回退；roster 兼容 P-02 v3 真 meta（displayName/walk、无 tags）；真素材 e2e 验证创建页 12 角色、front 静止、hall/道具叠放、行走 down/up/right/left 帧像素对比 sheet（含 flip）、靠近公告栏→面板→接取→关闭；4 张截图目检。
- **结果注记（实现完成，待验收）**：见 D-029。verify 17/239；dist app.js 133.64 kB（lib 模式内联 roster ?url 为 data URL）/ style.css 22.71 kB；zip 160,631 B / 36 files / unzipped 261,468 B / sha256 `877b6715…`；audit_zip 与官方 audit PASS 0 warning；源码 hex 7；album 字面 1；e2e_t019 `errs=[]`，截图 `scratch/t019-e2e/out/t019-{create-roster,hall-stand,hall-near-board,walk-sheet}-390.png`。
- **不做**：不换肤（P-10 槽位等落盘）、不改业务逻辑/存储、不碰 docs/art 与 src/assets、不部署。

### T-020 · 大厅小修：底部黑边处理 + 摇杆常驻淡显

- **口径**：派单 `msg_66afb112c420`（D-030）。`.scene` 暖深棕渐变舞台底座 + `.scene__frame` 底座压条（选 a，不裁场景不贴底）；摇杆左下安全区常驻淡显（`is-idle` opacity 0.28）落指加深跟随（`is-active` opacity 1）松手清内联 left/top 回位；交互键右下 safe-area 且与摇杆无重叠；逻辑/存储/素材/文案不动。
- **结果注记（实现完成，待验收）**：verify 17/240；dist app.js 133.74 kB（含 roster base64 属预期）/ style.css 23.10 kB；zip 160,785 B / 36 files / unzipped 261,953 B / sha256 `41d695c6…`；audit 双 PASS 0 warning；源码 hex 7；album 1；e2e 390×844 与 360×640 `errs=[]`，截图 `scratch/t020-e2e/out/t020-{hall-390,hall-360x640,hall-near-390,hall-390-rest}.png` 目检通过。
- **不做**：不改业务逻辑/存储/素材/文案；不换肤（P-10 待落盘）；不部署。

### T-021 · P-10 UI 套件换肤（13 槽位 → 面板/详情/发布页）

- **口径**：派单 `msg_a590bf21f774`（D-031）。`src/render/skin.ts` 从 `ui-kit.json` + 贴图解析 13 个 `--skin-*`（优先 @2x），缺图不写变量回落 CSS；`main.ts` 启动 apply。九宫格 slice 用源图像素（@2x ×2：面板/纸卡 32 fill、按钮 24 fill），width 用逻辑 px（16/12/8）；页签/chips 水平拉伸（8 24 fill / 6 16 fill）。按钮金黄次蓝、详情接取覆盖蓝；close/crest/cat/quill 贴图覆盖 CSS 占位（`has-ui-skin`）。
- **结果注记（实现完成，待验收）**：verify 18/248；dist app.js 224.57 kB（13 张 @2x base64 内联属预期）/ style.css 27.39 kB；zip 286,377 B / 69 files / unzipped 429,546 B / sha256 `139a2ba3…`；audit 双 PASS 0 warning；album 1、onclick= 2、localStorage 0、http 0、源码 hex 7；e2e 390×844（开面板 8 卡→我的委托空态→详情→发布→提交回列表→关闭）+ 360×640（无横向溢出）`errs=[]`；截图 `scratch/t021-e2e/out/t021-{list,detail,publish,mine-empty}-390.png` 目检通过（另 detail-mine/list-after/list-360x640）。
- **不做**：不改业务逻辑/存储/文案/素材；不改 P-06 卡片模板；不换大厅 HUD/摇杆；不部署。

### T-022 · 公告栏置顶征集 + 接取/发布跳转小红书（postNote/share）+ 停前端自接取

- **口径**：派单 `msg_ac41af89f81a`（D-033，Q1–Q10 裁决 `msg_07eee7ea037b`）。基准 main `8f50b66`；分支 `feat/t-022-xhs-flow`。
- **可改路径**：`src/views/board.ts`、`src/views/publish.ts`、`src/domain/quest.ts`、`src/platform/xhs.ts`、`src/platform/events.ts`、`src/app.ts`（如需）、`src/style.css`、`tests/*` 相关、`docs/{TASKS,DECISIONS,PROGRESS,HANDOFF,README,RELEASE-CHECKLIST,phase-01/PRD}.md`。
- **禁改**：`src/assets/**`、`docs/art/**`、`vite.config.ts`、`src/platform/storage.ts`、`guild:v1:*` 键名/schema、P-11 资产；不引依赖/网络/innerHTML；不出现 `clipboard`/`localStorage`/`http(s)`/`execCommand`；不新增字面 hex（hsl/rgba）。
- **目标**：置顶虚拟任务「征集悬赏人和冒险者」（all/all 首位、可看详情、双 CTA）；普通/置顶「接取任务」走 postNote 带任务卡与意向文案、不写 accepted/不记 quest_accepted；发布提交本地保存后自动 postNote；share({type:'card'}) 次要入口；第三 Tab 标签「接取指引」+ 三步指引 + 旧 accepted 只读；降级 comment-guide/相册兜底保留；events 末尾只增 `quest_accept_intent_posted`；PRD FR-005/FR-010 与测试更新。
- **验收**：`pnpm verify` 数字；`pack_zip` + `audit_zip` + `audit_artifact` PASS；zip bytes/sha256、app.js/style.css 大小；saveImageToPhotosAlbum=1、onclick=2、localStorage 0、http 0、源码 hex 7；e2e 390×844 + 360×640（置顶卡 all/all 首位与筛选隐藏、接取弹 postNote mock 且无 accepted 写入、发布提交自动 postNote、我的接取改指引、降级态、分享次要入口、无溢出/低对比）截图目检。
- **状态**：DONE（PR #61 合并 main `d41465e`；T-022 结项）。
- **实现要点**：`src/domain/quest.ts` 新增 `PINNED_QUEST_ID="pinned-recruit"`、私有分类 `guild-collect`、`PINNED_QUEST`、`isPinnedQuestId`、`NoteVariant="quest"|"accept-intent"` 扩展 `buildNoteTitle/buildNoteContent`；`events.ts` 末尾 +`quest_accept_intent_posted`；`xhs.ts` 新增 `canShare()`（9530+ 且有方法）、`shareMiniTool({type:"card"})`、`canPostNote()`；`board.ts` 置顶虚拟卡（all/all 首位、金边/角标/双 CTA、详情 pinned/readOnly）、`postAcceptIntent`（统一 postNote 求接帖，不写 accepted/不记 quest_accepted）、接取意图失败降级 comment-guide、发布提交 `onPublished` 自动 `postToWall(id,"publish")`、详情「再发一次到小红书」重试、第三 Tab `accepted` 标签改「接取指引」+ 三步指引 + 旧 accepted 只读、分享次要入口；`style.css` 追加置顶/指引段（hsl/rgba，无新增 hex）；测试同步口径并新增 T-022 用例 8 例 + share 单测。
- **验证证据**：`pnpm verify` 18 文件 257 用例全绿；`dist/app.js` 418,002 B / `dist/style.css` 28,672 B；`python scripts/pack_zip.py` zip 543,494 B / 95 files / unzipped 780,338 B / sha256 `8c2338a7d7ddc1cb1a2b35d3ec10e6e0a2b7ff632fb3910f2a97b33582ad8696`；`audit_zip.py` PASS 95 files 0 warning；官方 `audit_artifact.py` PASS 95 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`=0、`http`=0、src/style.css distinct hex 7；e2e `scratch/t022-e2e/e2e_t022.py`（390×844 + 360×640，mock postNote/share）全部断言通过、`errs=[]`、无横向溢出；截图 12 张目检通过（置顶卡/详情双 CTA+分享/接取指引/降级/发布后提示/我的详情重试）。
- **回退**：revert 本分支提交（`315352e` 起的实现 commit）；无存储 schema 变更，旧 accepted 原样保留。
- **不做**：T-023 看板娘（等 P-11 与另行开工令）；不改素材/美术/构建配置/存储 schema；不部署。

### T-023 · 看板娘站位/可点 + RPG 立绘对话 + 公告板引导（离线）

- **口径**：派单 `msg_2efc008c3483`（D-034；Q1/Q8/Q9 裁决）。原基准 main `d41465e`（认领 `08dceeb`），P-11 合并后 rebase 到 `e163a7c`（含 PR #62）；分支 `feat/t-023-receptionist-dialog`。
- **可改路径**：`src/world/scene.ts`、`src/render/scene.ts`、`src/views/hall.ts`、新增 `src/views/npcDialog.ts` / `src/render/npc.ts`、`src/app.ts`、`src/platform/events.ts`、`src/style.css`、`tests/*` 相关、`docs/{TASKS,DECISIONS,PROGRESS,HANDOFF,README,RELEASE-CHECKLIST,ARCHITECTURE,phase-01/PRD}.md`。
- **禁改**：`src/assets/**`、`docs/art/**`、`vite.config.ts`、`src/platform/storage.ts`、`guild:v1:*` 键名/schema、T-022 已定行为（置顶卡/接取·发布 postNote/接取指引/分享）；不引依赖/网络/LLM/innerHTML；不出现 `clipboard`/`localStorage`/`http(s)`/`execCommand`；不新增字面 hex（hsl/rgba）。
- **目标**：看板娘站桌子前（脚底 56,404，y-sort 在桌布前；新增阻挡 `{40,390,32,14}`；交互区 `{24,356,72,72}`）；点立绘本体/热点或靠近后单键「与看板娘交谈」（公告板优先，E 同口径）；运行时相对路径接入 P-11 `./assets/npc/receptionist/{idle,front,portrait}.png + meta.json`，缺图纯 CSS 占位不抛错；底部浮层 RPG 对话（半身立绘/名字条「看板娘·艾琳」/正文/选项/继续/关闭 ✕/Esc/焦点回归/role=dialog aria-modal/触控≥44px）；纯离线分支脚本（intro→menu→reply，6 选项，状态感知本机已发布）；`EVENT_NAMES` 末尾只增 `npc_talked`（首次打开记一次）；PRD/ARCHITECTURE/D-034 与测试同步。
- **验收**：`pnpm verify` 数字；`pack_zip` + `audit_zip` + `audit_artifact` PASS；zip bytes/sha256、app.js/style.css 大小；saveImageToPhotosAlbum=1、onclick=2、localStorage 0、http 0、源码 hex 7；e2e 390×844 + 360×640（看板娘站立与提示、点立绘开对话、选项→公告板、关闭/Esc、缺图占位两视口、无溢出/低对比）截图目检；P-11 真素材未落盘时注明真素材 e2e 未跑。
- **状态**：REVIEW（实现完成待验收；D-034；已 rebase `e163a7c` 接入 P-11 真素材，重新构建并重跑 e2e 两态截图）。
- **实现要点**：`src/world/scene.ts` 新增 `NPC_FOOT=(56,404)`、`NPC_RECT={36,349,40,56}`、`NPC_HOTSPOT_RECT={32,346,48,60}`、`NPC_BLOCKER={40,390,32,14}`（追加 BLOCKERS，不挡公告板/出生点）、`NPC_INTERACT_ZONE={24,356,72,72}`、`nearNpc`、`sceneActionTarget`（公告板优先）；`src/render/npc.ts` 运行时相对路径 `./assets/npc/receptionist/{idle,front,portrait}.png`（`new Image()` onload/onerror 静默兜底、meta 可选 `?raw` glob、`drawNpc` idle 2 帧 600ms → front 回落）、`render/scene.ts` y-sort 增看板娘层（脚底 404 在桌 396 后）；`src/views/npcDialog.ts` 离线状态机 `closed→intro→menu→reply`，6 选项（发布悬赏/接任务/我的委托/征集说明/去公告板/再见），状态感知已有发布提示「我的委托」，`role=dialog`+`aria-modal`、Esc/✕/遮罩关闭、焦点入框/归还、触控 ≥44px、立绘槽 48%、缺图 CSS 剪影占位；`src/views/hall.ts` 看板娘热点（点击开对话）、单一 `.scene__action` 双目标（公告板优先，「与看板娘交谈」）、提示胶囊、E 键、idle 定时器、cleanup；`src/app.ts` 并行读 events/quests 计算 `npcTalked`/`hasPublished`，首次打开写 `npc_talked` 一次；`src/platform/events.ts` 末尾只增 `npc_talked`（9 项）；`src/style.css` 追加 T-023 段（hsl/rgba，无新增 hex）；新增 `tests/npc.test.ts` 5 例、`tests/npcDialog.test.ts` 8 例并更新 `tests/{scene,app,events}.test.ts`。
- **验证证据**：`pnpm verify` 20 文件 276 用例全绿（rebase 后复跑）；`dist/app.js` 432,984 B（gzip 258.94 kB；含 `meta.json` `?raw`，P-11 PNG 未进 app.js）/ `dist/style.css` 33,780 B（gzip 6.94 kB）；`python scripts/pack_zip.py` zip 953,088 B / 100 files / unzipped 1,218,841 B / sha256 `533953acd67a81de1d4e6dca0298f0076e5824b253dcfffbd39908bee1c9d1a4`；`audit_zip.py` PASS 100 files 0 warning；官方 `audit_artifact.py` PASS 100 files 0 warning；`saveImageToPhotosAlbum` 字面 1、`onclick=` 2、`localStorage`=0、`http`=0、clipboard/execCommand=0；`src/style.css` hex 出现 8 / 不同 7（未新增）；zip ≤10 MiB、解压 ≤30 MiB。e2e `scratch/t023-e2e/e2e_t023.py`（390×844 + 360×640，headless Edge + HTTP dist + xhs storage mock）两态全通过：real 态（`dist` 含 P-11 素材）`has-sprite` 隐藏占位、`portrait.png` 运行时加载（naturalWidth 1024）、立绘槽占比 47.3%/47.2%；fallback 态（scratch 副本删除 `assets/npc/`）CSS 剪影占位、无 console 错误；`errs=[]`、`scrollWidth===innerWidth`、对话框四边在视口内、对比度 11.6/6.48/7.82/10.28/12.98 均 ≥4.5、选项最小高 44；首次 intro→menu、重开直接 menu、`npc_talked` 仅 1 次；Esc/✕ 归还焦点；靠近提示胶囊 + 单键「与看板娘交谈」+ E 打开；「去公告板看看」进公告板 9 卡再返回；18 张截图（fallback 10 + real 8：hall/idleA/idleB/dialog ×2 视口）目检通过（`scratch/t023-e2e/out/`，real 截图 `t023-hall-real-*`/`t023-hall-real-idleA-*`/`idleB-*`/`t023-dialog-real-*`）；real 态 NPC 画布采样断言 idle 2 帧不同（distinct=2），放大对比图确认眨眼。
- **回退**：revert 本分支 `08dceeb` 起的实现提交；无存储 schema 变更。
- **不做**：不改 P-11 素材/美术/构建配置/存储 schema；不改 T-022 行为；不接 LLM/网络；不部署。

## 美工轨（P 系列，美工任务）

美工任务与代码轨并行：代码轨先用纯色块 / Canvas 同路径同尺寸占位，美工交付后按固定文件名替换，互不阻塞；素材未交前切片照常推进。
- **总调度验收（2026-12-24，DONE）**：合并 PR #41 → `d45ee33`。独立复核 verify 15/204；zip 49,954 B / 10 files；audit PASS；dist 中 `r.onclick=()=>{` 命中 1、`saveImageToPhotosAlbum` 字面 1；**重传 prod 后 `preview --confirm` 通过**（appId 6b2cc5278eb436001529d25b，预览码已交用户扫码，等待用户明确「预览通过」后送审）。

### 通则（适用于 P-01…P-08）

- **可改**：`src/assets/`、`docs/art/`、对应任务记录。
- **禁改**：不改 `src/*.ts`（接入由代码轨负责）；不引入外链图片 / 字体 / 音频；不提交未经授权的商业游戏素材；不把源文件（.psd / .aseprite）打进 zip。
- **许可**：素材必须自制或 CC0 / 可商用授权；每件交付在 `docs/art/LICENSES.md` 登记（文件名、来源、作者、许可）。缺登记视为未验收。
- **接口路径**（固定，代码轨按此引用）：
  - `src/assets/characters/hero.png`（P-02）
  - `src/assets/scenes/guild-hall.png`（P-03）
  - `src/assets/scenes/{board,chair,table,rug}.png`（P-04）
  - `src/assets/ui/`（P-05）、`src/assets/cards/quest-card-frame.png`（P-06；原口径 `src/assets/ui/card-frame.png` 已由 D-018 废止）
  - `src/assets/audio/*.mp3`（P-08，可选）
- **预算**：zip 内素材合计 ≤1.5 MiB（zip 目标 ≤2 MiB）；单件超预算须先改 `docs/DECISIONS.md`。
- **验收通则**：规格达标；`pnpm verify` + `python scripts/pack_zip.py` + `python scripts/audit_zip.py` 仍 PASS；390×844 截图确认换图后表现；许可已登记。
- **分支与回退**：分支 `art/p-0x-<slug>`；负责人待认领；回退 = revert 该任务提交，代码回落占位实现。

### P-01 · 视觉规范

- **目标**：后续 P 任务共用的视觉基准 —— 16 色色板（含 hex）、像素粒度（1 逻辑像素 = 3 屏幕 px）、逻辑分辨率（角色 19×31 / 场景 360×640）。
- **尺寸基线**：角色 19×31 逻辑像素（宽×高，含 1px 描边），按用户手绘设计稿（2026-12-23）提取；可居中放进 P-02 的 32×32 画布（左右余 6 / 7、上下余 0 / 1 逻辑像素）。
- **交付**：`docs/art/style-guide.md`（色板表 + 像素规则 + 尺寸）；可选 `docs/art/palette.png`。
- **验收**：色板 16 色 hex 齐全；P-02…P-07 统一引用该文档；与现有 CSS 变量（`src/style.css`）如何并存的取舍写清。
- **T-012 备注**：角色改为五维自由组合后，色板需覆盖 4 种肤色（种族）、4 种发色、4 套服饰主/暗色；当前占位色板见 `src/render/avatar.ts`。
- **结果注记（2026-12-24）**：像素美术师（Orca bot）交付 v1.0，总调度受权审核通过（Q1–Q7 裁决 = D-009），PR #9 合并（main 1fc09b7）。交付：`docs/art/style-guide.md`（v1.0）、`palette.png`（1280×860）、`LICENSES.md`、`reference-notes.md`、`tools/build_palette.py`。后续对齐由 T-013 执行。
- **供给节点**：已完成（后续任务引用 P-01 v1.0）。

### P-02 · 主角精灵
- **P-02 v3 垂直样张（2026-12-24，D-026，分支 `art/p-02-v3-walk`，基准 main `a6a1f20`〔原 `192dbc1`，复核后 rebase〕）**：按用户预览反馈四点（行走三视角动画 / 比例 / 场景布局 / 公告栏重绘）改角色系统为「19 定稿预设 + 3 视角×3 帧行走」，R2B 37 层变体取消、R2A 19 前视保留为正面待机帧。写 `docs/art/p02-spec-v3.md`（v3.0 草案，v2 的 R2B 部分标已被取代）、`docs/DECISIONS.md` D-026。只交 `standard-r1c1` 垂直样张：`standard-r1c1.pxo` 33,182 B（Pixelorama v1.2.5-stable，9 帧×5 层 线稿/底色/阴影/高光/道具，帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB，fps 8）；`sheet-1x.png` 120×168 5,442 B（列=待机/迈步A/迈步B，行=正/背/右，朝右）；`compare.png` 1440×900 185,201 B ≤300 KB；`meta.json` 4,213 B 追加 `walk`；2× `sheet.png` 240×336。实测：9 帧 bbox [7,5,33,55]（front/back）/ [6,5,34,55] side-idle / [6,5,35,55] side-stepA/B，全部 ⊆ x4..35/y5..54、第 55 行透明、24 色 ⊆ 32 色板、alpha 0/255、2× 严格 2×2 最近邻、帧 0=已批准 R2A R1C1 1×（逐像素相同，5 层原样）、每帧 5 层合成=1× tile。运行时落库（仅 `src/assets/characters/`）：`roster.json`（version 1：frame/walk 规格 + 12 角色 id/显示名/row/col/race/outfit/hair/detail/job/front/sheet/walkReady）、`roster/<id>/front.png` 12 张 80×112（合计 30,720 B）、12 个 `roster/<id>/meta.json`、`roster/standard-r1c1/sheet.png` 240×336 + `meta.json`；新增角色=加目录+条目、零硬编码。README（character-library）追加 v3 样张节。未改 `src/` 业务代码/测试/文案，未改 `ref/`，参考图不入库，未改 style-guide（待 v3 评审通过）。状态：待产品负责人/总调度评审样张（PR #48：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/48）。
- **复核修正（2026-12-24，总调度 msg_f40969abe165）：背面 row1 stepA/B 补双腿交替行走（A 抬画面右脚 / B 抬画面左脚 2 px，裤脚/靴随动）+ 双臂 1 px 摆动 + 发尾 ±1 px；其余 8 帧逐像素未变（sheet diff 0）；重导 .pxo 33,182 B / sheet-1x.png 5,442 B / sheet.png 9,356 B / compare.png 185,201 B；rebase origin/main 至 `a6a1f20`（含 T-017/T-018），`pnpm verify` 17 文件 236 用例全绿，roster 自动发现路径不变。**
- **P-02 v3 行走批量第 1 批（2026-12-24，D-026，分支 `art/p-02-v3-walk-batch1`，基准 main `63056a5`）**：接 PR #50 后的批量派单，交付第 1 行剩余 5（r1c2..r1c6）+ 第 2 行 C1（r2c1）= 6 个 3×3 行走 sheet。每角色：`docs/art/character-library/<id>/<id>.pxo`（9 帧×5 层 线稿/底色/阴影/高光/道具，fps 8，帧序同标准）+ `sheet-1x.png`（120×168）+ `compare.png`（1440×900 ≤300 KB，参考裁切/local + 4× 网格 + 逐帧 bbox/哈希）+ `meta.json` 追加 `walk`；`src/assets/characters/roster/<id>/sheet.png`（240×336 2×）+ `meta.json` `walkReady=true`（追加 `walk`）+ `roster.json` 对应条目补 `sheet/sheetSize/sheet1x/sheetBytes/sheetSha1/walkReady=true`；新增行对比板 `r2a-row1-walk-compare.png`（1680×560，第 1 行 6 角色标准+批 1 五角色）与 `r2a-row2-walk-compare.png`（1680×560，C1 完成、C2–C6 待后续批次）。自检：全部 54 帧 bbox ⊆ x4..35/y5..54、第 55 行透明、5 层逐帧可重开（Pixelorama CLI 导出与自检 1× 逐像素一致）、色数 r1c2 22 / 其余 24 均 ⊆ 32 色板、alpha 0/255、2× 严格 2×2 最近邻、帧 0 与已批准 R2A 前视逐像素相同（5 层原样）、每帧 5 层合成=1× tile、compare ≤300 KB；`pnpm verify` 17 文件 240 用例 PASS；未改业务代码/测试/文案/`ref/`/`style-guide.md`，参考图未入库。PR #53：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/53
- **P-02 v3 行走批量第 2 批（2026-12-24，D-026，分支 `art/p-02-v3-walk-batch2`，基准 main `01414ec`，rebase 至 `89ec09a`）**：接 PR #55（P-10 合并）后的批 2 派单，交付第 2 行 C2–C6（r2c2..r2c6）= 5 个 3×3 行走 sheet。每角色：`docs/art/character-library/<id>/<id>.pxo`（9 帧×5 层 线稿/底色/阴影/高光/道具，fps 8，帧序同标准）+ `sheet-1x.png`（120×168）+ `compare.png`（1440×900 ≤300 KB，参考裁切/local + 4× 网格 + 逐帧 bbox/哈希）+ `meta.json` 追加 `walk`；`src/assets/characters/roster/<id>/sheet.png`（240×336 2×）+ `meta.json` `walkReady=true`（追加 `walk`）+ `roster.json` 对应条目补 `sheet/sheetSize/sheet1x/sheetBytes/sheetSha1/walkReady=true`；更新行对比板 `r2a-row2-walk-compare.png`（1680×560，48,207 B）：第 2 行 6 角色（C1 批 1 + C2–C6 批 2）全部 walkReady。角色补充：r2c2 黑长发（背面整幅长发+侧视及腰长发）；r2c3 银发高马尾（背面马尾+侧视刘海）；r2c4 金短发（侧/背金发清洁分区明暗）；r2c5 深色围巾+右鬓金饰（侧/背围巾+金饰）；r2c6 红围巾（侧/背围巾+垂尾）。自检：全部 45 帧 bbox ⊆ x4..35/y5..54、第 55 行透明、5 层逐帧可重开（Pixelorama CLI 导出与自检 1× 逐像素一致）、色数均 24 ⊆ 32 色角色板（取自各角色 `palette_used`，未新增色）、alpha 0/255、2× 严格 2×2 最近邻、帧 0 与已批准 R2A 前视逐像素相同（5 层原样）、每帧 5 层合成=1× tile、compare 150–180 KB ≤300 KB；`pnpm verify` 18 文件 248 用例 PASS（rebase 至 89ec09a 后复跑）；未改业务代码/测试/文案/`ref/`/`style-guide.md`，参考图未入库。PR #57：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/57
- **P-02 v3 行走批量第 3 批（2026-12-24，D-026，分支 `art/p-02-v3-walk-batch3`，基准 main `664f183`）**：接 PR #57 合并（批 2 完成，12/12 可走）后的批 3 派单，交付第 3 行 C1–C7（r3c1..r3c7）7 个角色首次落盘 = R2A 前视整身 + 3×3 行走 sheet。每角色：`docs/art/character-library/<id>/` 下前视 `<name>.pxo`（5 层）+ `<name>.png`（40×56）+ `<name>_2x.png`（80×112）+ `<name>_compare.png`（920×500 定稿裁切↔1×↔8×）+ `<id>.pxo`（9 帧×5 层 线稿/底色/阴影/高光/道具）+ `sheet-1x.png`（120×168）+ `compare.png`（1440×900 ≤300 KB）+ `meta.json`（前视 + `walk`）；`src/assets/characters/roster/<id>/front.png`（80×112）+ `sheet.png`（240×336 2×）+ `meta.json`（`walkReady=true`）；`src/assets/characters/roster.json` 新增 7 条（19/19 walkReady，原 12 条字段格式未动）；新增 `r2a-row3-compare.png`（1920×860 272,658 B）与 `r2a-row3-walk-compare.png`（1920×560 60,722 B）。角色补充：R3C1 蓝衣金边冒险者：深蓝短衣+金边、棕背带、短棕发、棕长靴；R3C2 棕色皮甲冒险者：皮甲/护腕/腰侧小袋、短棕发；R3C3 紫袍法师：紫长袍+金色下摆/滚边、黑长发、长袍垂地；R3C4 银甲骑士：银灰板甲/大肩甲/胸甲高光、短棕发；R3C5 蓝甲长剑骑士：蓝甲+白衫白裤、棕长发、持长剑（侧视持剑前指）；R3C6 蓝袍法杖法师：蓝袍金边+深蓝披肩、黑长发、木法杖蓝白宝珠；R3C7 绿兜帽弓手：绿兜帽披风+棕皮甲+绿裙摆、金扣带、木长弓。前视流程：逐格取样→24 色量化→5 层 preedit `.pxo`→Pixelorama v1.2.5-stable 实际编辑「高光」层 2 px 并保存→CLI 导出 1×/2×→对比板目检；行走：正面待机=前视逐像素，背面/侧面与迈步帧同 5 层拆分确定性重建，长袍下摆随步抬起 1 px、手臂/持物（法杖/剑/弓）分层处理。自检：7 前视 + 63 行走帧全部 bbox ⊆ x4..35/y5..54、第 55 行透明、24 色 ⊆ 32 色板、alpha 0/255、2× 严格 2×2 最近邻、每帧 5 层合成=1×、帧 0=前视逐像素、Pixelorama CLI 重开导出与自检 1× 逐像素一致；`check_roster_sheets.py` 19/19 flags=OK；`pnpm verify` 18/248 PASS；未改业务代码/测试/文案/`ref/`/style-guide，参考图未入库。
- **v2 定稿修订（2026-12-24 认领，分支 `art/p-02-final-revision`，基准 `c318660`）**：派单基准 `69e3e14` 在本仓库不存在（`origin/main` 当前 `c318660`，已含 PR #42/#43 与 T-016/T-016b），按实际最新 main 切分支。Round 1 交付：`docs/art/p02-v2-analysis.md`（19 角色逐个实测 bbox/躯干框/网格/颜色/alpha + 规范变更判断 + 场景比例 + A/B 方案 + Q1–Q9 推荐）、`docs/art/p02-spec-v2.md`（Round 1 提案；已批准并转为 `docs/art/p02-spec.md` v2.0，原 v1.0 存档 `p02-spec-v1.md`；40×56 画布 / 主体 ≤32×50 / 锚点 (20,55) / 角色 32 色板 / 6 层 37 变体）、`docs/art/p02-v2/src/*.pxo`（2 个 Pixelorama v1.2.5-stable 实际编辑并保存的 5 层源文件）、`docs/art/p02-v2/drafts/*.png`（1× 40×56 + 2× 80×112）、`docs/art/p02-v2/sample-compare.png`（98,553 B）。两样张：sample-a（R1C1，13 色，bbox 4,5–36,55）、sample-b（R3C5，19 色，含剑到 x0，bbox 0,5–36,55）。`style-guide.md` 未改（提案待批准后回写）；全量 19 精修/37 层变体未做，等 Round 1 放行。

- **R2A Round 2 裁决 + 标准人物入库（2026-12-24，分支 `art/p-02-v2-round2`，基准 `96260ea`）**：总调度 msg_6df4d1239fe6 裁决 D-025 Q1–Q9 通过（Q7 微调：公告板在角色身后、角色盖板下沿；T-017 记 `PLAY_AREA minY 220→240` / x 夹紧 `[20,340]` / `maxY 616` 不变；不改 T-012，代码由 T-017 另裁）；产品负责人复核标准人物后确认 R1C1 作为标准并「沉淀入角色资产库、之后按本次流程制作」。已交付：`docs/art/character-library/standard-r1c1/`（`p02v2_r1c1_human-adventurer.pxo` 8,120 B 5 层 Pixelorama 保存版 / `.png` 2,505 B / `_2x.png` 2,751 B / `p02v2_r1c1_standard-compare.png` 111,393 B / `meta.json`；24 色、alpha 0/255、bbox (7,5,33,55)、2× 最近邻）、`character-library/README.md`（资产库索引 + 32 色角色板表）、`WORKFLOW.md`（逐格取样→kmeans 24 色→5 层→Pixelorama 编辑保存→导出校验 SOP）、`palette-p02v2.json`、`docs/art/tools/build_p02v2_standard.py`（从 ref 复现 preedit，与库内成品仅差 Pixelorama 编辑的 2 px）、`docs/art/p02-spec.md` v2.0、`style-guide.md` v2.0（§1.4/§2.2/§3/§4/§6）、D-025、LICENSES。自检均过；未改 `src/`、`tests/`、`public/`、`scripts/`；未写 `src/assets/characters/`；未动 P-05。下一步：按标准流程制作第 1 行 C2–C6，凑齐批 1（6 个）后交 PR。

- **R2A 批 1（第 1 行 C2–C6）交付（2026-12-24，分支 `art/p-02-v2-round2`）**：按 `WORKFLOW.md` 逐格重画并交付 5 个角色条目：`docs/art/character-library/r2a-r1c2-human-ponytail-adventurer/`、`r2a-r1c3-blue-coat-adventurer/`、`r2a-r1c4-elf-green-cloak/`、`r2a-r1c5-dwarf-brown-beard/`、`r2a-r1c6-orc-red-loincloth/`（每目录 `<name>.pxo` 7,509–8,092 B、1× 40×56 PNG 2,261–2,448 B、2× 80×112 PNG 2,411–2,711 B、单角色对比板 75,552–98,907 B、`meta.json`），与 R1C1 标准凑齐批 1；行总览对比板 `docs/art/character-library/r2a-row1-compare.png`（1680×860，247,633 B ≤300 KB，sha1 `6af9ae23…`；R1C1–R1C6 六列：定稿裁切 ↔ 1× 整数倍 NEAREST ↔ 4× 画布；微软雅黑 + `fontmode="1"` 零抗锯齿，宽度用 `d.textlength` 硬断言）。规格：网格 C2 31×50 / C3 26×49 / C4 29×48 / C5 32×36 / C6 32×46，bbox 均落 x4..35 / y5..54、第 55 行透明、锚点 (20,55)；色数 22/24/24/24/24 且全 ⊆ 32 色角色板；alpha 仅 0/255；2× = 2×2 最近邻；5 层名/顺序（线稿/底色/阴影/高光/道具）保留。Pixelorama v1.2.5-stable 实际逐角色编辑「高光」层 2 px 并 Ctrl+S（C2 (16,45)/(14,46)、C3 (15,22)/(25,23)、C4 (13,18)/(14,18) `#F0D4BC→#D9A94E`、C5 (15,30)/(25,30)、C6 (16,24)/(25,24)；其余为 `#D0AE96→#F0D4BC`），回读差异仅这 2 px；CLI 导出 1×/2× 且 5 层合成 = 导出 1×。README 增加 R2A 批 1 条目表、LICENSES 追加 6 行登记。本轮仅 `docs/art/**`、`docs/TASKS.md`、`LICENSES`；未改 `src/`、`tests/`、`public/`、`scripts/`，未写 `src/assets/characters/`，未动 P-05。状态：待产品负责人评审批 1（PR #45）；通过后继续 R2A 第 2/3 行。

- **R2A 批 1 验收通过（2026-12-24，PR #45 合并 main `67d3866`）**：总调度独立复核通过（逐角色 40×56 RGBA、alpha 仅 0/255、22–24 色 ⊆ 32 色板、bbox 合规、第 55 行透明、2× 最近邻、5 层 `.pxo`、对比板目检特征对得上、硬边无 AA），PR #45 已合并；批 1 6 角色（standard-r1c1 + r2a-r1c2..r2a-r1c6）正式入资产库。

- **R2A 批 2（第 2 行 C1–C6）交付（2026-12-24，分支 `art/p-02-v2-round2-b2`，基准 `67d3866`）**：按 WORKFLOW 逐格重画 6 个角色，目录 `docs/art/character-library/r2a-r2c1-brown-hair-adventurer/`、`r2a-r2c2-long-black-hair-adventurer/`、`r2a-r2c3-silver-ponytail-adventurer/`、`r2a-r2c4-blond-short-hair-adventurer/`、`r2a-r2c5-blue-scarf-adventurer/`、`r2a-r2c6-red-scarf-adventurer/`（每目录 `.pxo` 7,166–7,956 B / 1× 40×56 PNG 1,973–2,402 B / 2× 80×112 PNG 2,304–2,652 B / 单角色对比板 87,451–100,446 B / `meta.json`）。网格 C1 26×48 / C2 31×49 / C3 29×49 / C4 25×46 / C5 25×48 / C6 26×49；bbox 全落 x4..35 / y5..54、第 55 行透明、锚点 (20,55)；每角色 24 色且全 ⊆ 32 色角色板；alpha 仅 0/255；2× = 2×2 最近邻；5 层名/顺序（线稿/底色/阴影/高光/道具）保留，C4 金发归底色/阴影/高光、道具层只留腰扣/皮带/靴/护腕。Pixelorama v1.2.5-stable 实际逐角色编辑「高光」层 2 px 并 Ctrl+S（C1 (18,32)/(22,32)、C2 (13,32)/(18,34)、C3 (22,17)/(24,17)、C4 (14,32)/(16,32) 均 `#795E52→#EEDFCD`；C5 (13,35)/(26,34)、C6 (13,35)/(28,35) 均 `#D0AE96→#F0D4BC`），回读差异仅 2 px；CLI 导出 1×/2× 且 5 层合成 = 导出 1×。行总览对比板 `docs/art/character-library/r2a-row2-compare.png`（1680×860，220,653 B ≤300 KB，sha1 `c829be7d…`；R2C1–R2C6 六列：定稿裁切 ↔ 1× 整数倍 NEAREST ↔ 4× 画布；微软雅黑 + `fontmode="1"` 零抗锯齿，宽度用 `d.textlength` 硬断言）。README 增加 R2A 批 2 条目表、LICENSES 追加 7 行登记。边界：仅改 `docs/art/**`、`docs/TASKS.md`、`PROGRESS.md`、`HANDOFF.md`；未改 `src/`、`tests/`、`public/`、`scripts/`，未写 `src/assets/characters/`，未动 T-012 / P-03/04/05/06/07；`ref/` 不入库。状态：待产品负责人评审（PR #46）；通过后放行批 3（第 3 行 C1–C7）。

- **交付**：`src/assets/characters/hero.png`，32×32 PNG 透明底，正面 idle 1 帧（4 向 × 2 帧行走帧另拆 P-02b，不在本任务）。
- **验收**：尺寸 32×32、透明底无杂边、单件 ≤8 KB。
- **T-012 备注**：角色为 性别 × 种族 × 发型 × 服饰 × 职业 五维自由组合（384 组合），单张 `hero.png` 不再适用；分层规格（分层 sprite / 组合图集、命名与目录、图层顺序、锚点、五维 id 映射）在 P-02 概念评审稿过审后与代码轨冻结并回写本卡。19×31 占位与测试已由 T-004 对齐（原「认领时一并对齐」注记关闭）。
- **P-01 v1.0 补充（D-009）**：16 色色板强制、alpha 仅 0/255；Job 层可超出 19×31，上限 32×32 画布内、右侧 ≤3px（x ≤ 27）、顶部不越过 y = 0，逐像素以概念稿确认；参考方向见 `docs/art/reference-notes.md`（ref 647）。流程：概念评审稿（4–6 组典型组合）→ 过审 → 冻结接口 → 量产分层素材。
- **概念稿阶段（2026-12-24 认领）**：先交 `docs/art/p02-concept-sheet.png`（4–6 组典型组合概念评审稿，ref 647 方向）与 `docs/art/p02-spec.md`（图层清单/顺序/锚点/命名与五维映射/武器逐像素边界草案）；本轮只改 `docs/art/`（含台账认领），不写 `src/assets/`、不改代码；概念稿过审后再派正式分层素材量产。
- **武器逐像素边界（2026-12-24 概念稿实测回写，D-010 已批准）**：Job 层不透明像素（含 1px 描边）允许范围 x ∈ [6, 27]、y ∈ [0, 31]（32×32 画布内；左不越 19×31 左边 x = 6、顶不越 y = 0、右侧到 x ≤ 27）；实测 6 组最右 x = 26（长弓）、最高 y = 2（法杖宝珠）、最低 y = 30，未越界。详见 `docs/art/p02-spec.md` §3。
- **概念稿 v1.0 审核通过（2026-12-24，PR #13 合并 main e810c25，D-010）**：`docs/art/p02-concept-sheet.png`（v1.0，116,197 B）+ `docs/art/p02-spec.md` v1.0（§6 Q1–Q9 裁决表）；量产脚本 `docs/art/tools/build_p02_assets.py`（28 张 32×32）与 `check_assets.py` 已提交并试跑（28/28、最大 281 B、合计 5,864 B、384 组合 0 坏例），未写 `src/assets/`。下一步：产品负责人审美确认 → 派 art/p-02-assets（28 张 PNG 落 `src/assets/characters/`）→ 另开代码接入任务。
- **供给节点**：概念稿已过审（2026-12-24，D-010）；量产待产品负责人审美确认后派单；S2 场景已合并（角色仍代码占位），素材接入待量产交付后另开代码任务。
- **P-02 v3 侧面修订（2026-12-25，分支 `art/p-02-side-views`，基准 main `1e6e9cf`，全量 19 个，PR #60 待合并）**：按用户侧面定稿（`ref/d9cd4091da0a326a959376dfadd12952.jpg` 本地只读）只重绘 row 2 朝右 3 帧；3 个代表样张目检通过后其余 16 个一次补齐，19/19 角色均出 `side-revision-compare.png`（共 19 张 1440×960）；重绘 `r2a-row1/2/3-walk-compare.png`；更新 README/LICENSES/meta/roster.json；正面/背面行 0 px 改动；自检 `check_roster_sheets.py` 19/19 flags=OK、`verify_pxo_exports.py` 19/19 px equal（详见 PROGRESS 2026-12-25）。

### P-03 · 公会场景背景

- **交付**：`src/assets/scenes/guild-hall.png`，720×1280 PNG（逻辑 360×640 ×2），≤150 KB。
- **验收**：尺寸与体积达标；与 P-04 物件在 390×844 视口下位置对得上（截图确认）。
- **供给节点**：T-004 换图前。
- **素材需求（2026-12-24 总调度派单）**：① 素材名：`src/assets/scenes/guild-hall.png`（量产路径；本轮概念稿写 `docs/art/p03-concept-sheet.png` + `docs/art/p03-spec.md`，不写 `src/assets/`）。② 尺寸：720×1280 PNG（逻辑 360×640 ×2，1 LP = 2 文件像素），最终 ≤150 KB；16 色强制（style-guide §1）、alpha 仅 0/255、零抗锯齿；概念评审板 ≤300 KB。③ 描述：像素风公会大厅室内场景**背景层**——俯视/斜俯视木地板大厅 + 室内墙面静态结构（墙、墙裙、地板、柱/装饰等），参照 ref 648；**不画可交互/可叠放物件**（公告板、桌椅、地毯由 P-04 单独出图叠放），须为它们留位并给版面坐标。
- **坐标约束（src/world/scene.ts，逻辑 360×640）**：公告板热点 x110 y96 140×118（上方墙面区）；桌 x28 y332 112×58；椅 x250 y322 44×62；地毯 x96 y432 168×108；出生点 SPAWN (180,520)；可行走 PLAY_AREA x14…346 / y220…616。即 y<~220 为墙面区（含公告板位），y≥220 为地板活动区。
- **概念稿阶段（2026-12-24 认领）**：先交概念评审稿（1 主方案 + 1–2 备选同板对比，含 4× 局部、390×844 视口模拟、16 色色板条与用色统计、留位框）+ `docs/art/p03-spec.md`（分区坐标表 / 用色映射 / 导出规则 / 体积预算 / 自检项 / P-04 建议 / 待拍板 Q）+ `docs/art/tools/build_p03_concept.py`（程序化可复现，`--layers` 复跑同字节）；本轮只改 `docs/art/` 与本行/本卡，不写 `src/assets/`、不改代码；过审后再派量产（`art/p-03-assets` 落 `src/assets/scenes/guild-hall.png`）。
- **结果注记（2026-12-24，v1.0 审核通过 · PR #17 已合并 b43ab56）**：主方案 A（石墙 + 旗/盾，Q1–Q7 裁决见 D-013）；量产 `src/assets/scenes/guild-hall.png`（720×1280 RGB、10,114 B、12 色全 ∈ 16 色板、2×2 对齐、sha1 aacd2d10…，与 draft 同字节）；评审板 v1.0 107,562 B；`docs/art/p03-spec.md` v1.0（§10 裁决结果、§9 P-04 建议、§11 复现 sha1）；脚本 `docs/art/tools/build_p03_concept.py`（`--layers --assets` 复现同字节）；LICENSES 已登记最终 PNG。总调度验收：复跑脚本复现 board 0498b6cf… / prod aacd2d10…、PIL 核 720×1280 RGB 12 色 off 0、目检评审板 v1.0；rebase 到 main 67535b9 后合并 b43ab56（P-03 产物与 rebase 前同字节）。下一步：场景换图接入代码任务（assets.ts / hall.ts 背景层）另开；P-04 按本卡尺寸建议另派。

### P-04 · 场景物件

- **交付**：`src/assets/scenes/board.png`（公告板，热点可点）、`chair.png`、`table.png`、`rug.png` 各 1，PNG 透明底；尺寸随 P-01 定稿。
- **验收**：透明底、单件 ≤16 KB；公告板热点区域与代码点击区域一致（T-004 对齐）。
- **供给节点**：T-004 换图前。

- **素材需求（2026-12-24 派单）**：4 张 RGBA 透明底（alpha 仅 0/255）、16 色板强制（不申请第 17 色）、2×2 对齐零抗锯齿、单件 ≤16 KB；概念评审板 ≤300 KB；2× 文件尺寸与落位：公告板 280×236 @ (220,192)、桌 224×116 @ (56,664)、椅 88×124 @ (500,644)、地毯 336×216 @ (192,864)（= 逻辑 rect ×2）。
- **坐标约束（硬断言 vs `src/world/scene.ts`）**：SCENE 360×640；PLAY_AREA x14..346 / y220..616；SPAWN (180,520)；board 110,96 140×118；table 28,332 112×58；chair 250,322 44×62；rug 96,432 168×108。P-03 分区：天花梁 8..24 / 石墙 24..152 / 腰线 152..158 / 墙裙 158..192 / 踢脚线 192..204 / 木地板 204..632（含墙脚阴影 204..210）；公告板下沿 214 落在墙面带内。叠放（D-013）：毯 → 桌/椅 → 角色 y-sort → 公告板。建议锚点：毯中心 (180,486)；桌底中心 (84,390)；椅底中心 (272,384)；公告板底中心 (180,214)。
- **概念稿阶段（2026-12-24 认领）**：只交 `docs/art/p04-concept-sheet.png`（4 物件 2× 原尺寸 + 与 guild-hall.png 的 720×1280 合成对齐图 + 4× 局部 + 390×844 视口模拟 + 色板统计 + 右栏面板）、`docs/art/p04-spec.md`、`docs/art/tools/build_p04_concept.py` 与候选稿；不写 `src/assets/`。待拍板 Q 见 spec。
- **概念稿交付（2026-12-24，待审核）**：`docs/art/p04-concept-sheet.png`（1680×2200，123,944 B，v0.1 待审核）、`docs/art/p04-drafts/{board,board-b,table,chair,rug}.png`（2× 候选稿：3,015 / 2,786 / 812 / 697 / 3,036 B）、`docs/art/p04-drafts/composite.png`（720×1280，16,338 B）、`docs/art/p04-spec.md`、`docs/art/tools/build_p04_concept.py`；4 件用色 12/16（与 P-03 主方案 A 同 12 色）、板外色 0、alpha 0/255、2×2 零抗锯齿、连跑同 sha1、互不踩框、SPAWN 仅落地毯；待拍板 Q1–Q9（含派单 2× 文件与 style-guide §2.4 / p03-spec §9.1「1 LP = 1 文件像素」的冲突 → Q1）；未写 `src/assets/`、未改代码。
- **结果注记（2026-12-24，v1.0 审核通过 · Q1–Q9 / D-015）**：总调度复核概念稿 v0.1 通过并裁决 Q1–Q9 全部采纳推荐（Q1 = A 2× 文件 = 1 LP 2 文件像素，已同步订正 `style-guide.md` §2.4 与 `p03-spec.md` §9 并注明 D-015；Q2 = A 公告板主方案 A 入库、B 仅留档；Q3 纸单不可读；Q4 盾徽 ×1 + 纸 5；Q5 桌椅成套桌面无道具；Q6 地毯满框无流苏；Q7 本期不做第二态；Q8 阴影在物件内部像素；Q9 = A RGBA 8-bit PNG-32）。定稿：`docs/art/p04-concept-sheet.png` 118,906 B（1680×2200，标题 / 副标 / 裁决段 / 自检；sha1 e034f99f…）、`docs/art/p04-spec.md` v1.0、`docs/art/tools/build_p04_concept.py`（`--layers --assets` 复现同字节）；量产 `src/assets/scenes/{board,table,chair,rug}.png` 与 draft 同字节（280×236 3,015 B 12 色 / 224×116 812 B 6 色 / 88×124 697 B 8 色 / 336×216 3,036 B 8 色；RGBA 8-bit、off 0、alpha 0/255、2×2、互不踩框 0）；坐标冻结：毯中心 (180,486)、桌底中心 (84,390)、椅底中心 (272,384)、公告板底中心 (180,214)；叠放冻结：毯 → 桌/椅 → 角色 y-sort → 公告板。LICENSES 已登记量产 4 张；`pnpm verify` PASS（13 文件 144 用例）；PROGRESS / HANDOFF 已追加。PR #24 待总调度合并（已 rebase 到 main 9669380）。
  - **总调度验收（2026-12-24，PR #24 合并 main `c36afb9`）**：临时 worktree 重跑 `build_p04_concept.py --layers --assets` 产物与工作区零差异（board c13c64c1… / table 445930ba… / chair 065b5511… / rug 00f907fa… / board-b 978e7cb1… / composite d537b92a… / sheet e034f99f… 118,906 B）；PIL 核 4 张尺寸与色彩模式（280×236 / 224×116 / 88×124 / 336×216 均 RGBA）、guild-hall.png 仍 720×1280 RGB 12 色未变；`style-guide.md` §2.4 与 `p03-spec.md` §9 已改 2× 并注 D-015；目检评审板 v1.0 头部/副标/裁决段清晰。
### P-05 · UI 件

- **概念稿阶段（2026-12-24 认领，基准 68bfa1e，分支 art/p-05-concept）**：先读 `src/style.css` 与 `src/views/*`、`src/app.ts`、`src/render/*` 现状做取舍评估；概念稿交 `docs/art/p05-concept-sheet.png`（≤300 KB：候选件清单表（名 / 用途 / CSS 能否做 / 建议）、每件 4×/8× 与 1× 预览、换上后的 390×844 列表 / 详情 / 大厅 HUD 对照、用色统计 / 字节 / sha1、右栏自检 / Q1–Qn 与推荐 / 量产路径 / 代码交接 / 不做清单）+ `docs/art/p05-spec.md`（含「每件为何不能用 CSS」理由表、几何、导出、sha1、复现命令、Q 与推荐）+ `docs/art/p05-drafts/*.png`（1× 与 2× 像素稿 PNG RGBA 8-bit、alpha 仅 0/255、16 色内、不申请扩展色）+ `docs/art/tools/build_p05_concept.py`（确定性，`--layers` / `--dump` / `--assets` 预留定稿）；本轮不写 `src/assets/ui/`、不改代码、不动 P-03 / P-04 / P-06 / P-07 已入库文件与 16 色板本体；`ref/` 不入库不描摹。
- **概念稿交付（2026-12-24，待审核）**：取舍评估后做 5 组 13 件——P1 `panel-frame`（木框·主）/ `panel-frame-gold`（金边·备）24×24 九宫格（边 8px）、P2 `icon-profile` / `icon-board` / `icon-back` 16×16、P3 五维 `icon-dim-{gender,race,hair,outfit,job}` 16×16、P4 `icon-cat-{code,art}` 12×12、P5 `icon-posted` 12×12；不做：纯色/圆角按钮、筛选 chips、输入框、dpad、徽章底色、头图/头像框、金币/谢礼、字体。交付 `docs/art/p05-concept-sheet.png`（1680×3289，268,391 B ≤300 KB，sha1 `e021a7fc98ed…`；① 取舍表 ② 每件 8× + 1×/2× 实像素 ③ 大厅/列表/详情 390×844 对照 + 320 mock 说明 ④ 用色/字节/sha1 表 ⑤ 交付文件；右栏自检 + Q1–Q8 + 量产路径 + 代码交接 + 不做清单）、`docs/art/p05-spec.md`（取舍 / 每件为何不能用 CSS / 规格 / 九宫格规则 / mock 对照 / 自检 / Q1–Q8 / 交接 / 许可）、`docs/art/p05-drafts/`（26 PNG：1× 2,451 B + 2× 2,818 B = 5,269 B，单件最大 `panel-frame-2x` 318 B；RGBA 8-bit、alpha 仅 0/255、16 色内 0 扩展色；2× = NEAREST）、`mock-base/`（8 张现状 390/320 截图 + rects.json）、`mock-after-*`（6 张 PIL 合成对照）、`docs/art/tools/build_p05_concept.py`（确定性；`--layers` / `--check` / `--assets` 预留定量产）+ `capture_p05_bases.py`（重采可选）；连跑两次 drafts+mock 32 产物 sha1 全同；评审板文字零抗锯齿位图字（fontmode=1，同 P-04/P-06/P-07）；`pnpm verify` 15 files / 204 tests PASS；未写 `src/assets/ui/`、未改 `src/` / `tests/` / `manifest` / 已入库 P-03/P-04/P-06/P-07。Q1–Q8 见 spec §7，待总调度裁决。
- **交付**：CSS 画不出的按钮 / 面板 / 图标（`src/assets/ui/`）；能用 CSS 实现的不交图。
- **验收**：每件注明为何不能用 CSS；单件 ≤16 KB；390×844 下与现有样式协调（截图）。
- **供给节点**：T-005 以纯 CSS 占位推进（不阻塞，见 T-005 任务卡）；P-05 交付后另开换图任务。

### P-06 · 任务单卡片模板

- **交付**：`src/assets/cards/quest-card-frame.png`（1080×1440 PNG 底图）+ 文字区坐标（x / y / w / h）写入 `docs/art/p06-spec.md`。（D-018 订正：原口径 `src/assets/ui/card-frame.png` / `docs/art/card-layout.md` 已废止）
- **验收**：尺寸 1080×1440；坐标可直接用于 T-008 的 Canvas 渲染；文字区放得下 20 字标题 + 200 字描述。
- **供给节点**：T-008 前。

- **素材需求（2026-12-24 派单）**：量产路径 1 张 `src/assets/cards/quest-card-frame.png`（任务单卡片模板底图，不透明整图，1080×1440 RGB 或全图 alpha 255 的 RGBA，≤120 KB；旧卡写的 `src/assets/ui/card-frame.png` 与派单路径冲突 → 列入 Q 待裁）；配套 `docs/art/p06-spec.md` 的**版式坐标表**是交付物的一部分（代码 `drawImage(模板,0,0)` 后按表 `fillText` 动态内容，模板上不带动态文字）。
- **版式硬约束（2026-12-24 派单）**：核心交付 = 1080×1440 底图 + 精确版式坐标表（文字区编号/用途/x/y/w/h/字号/字重/行高/颜色 token/对齐/最多行数/溢出规则/是否必画）；最坏情况须容纳 标题 ≤20 字（1–2 行）、描述 ≤200 字、交付说明 ≤100 字、谢礼 ≤20、昵称 ≤12、日期 mm-dd、话题标签行 `#冒险者公会任务单`、底部小字；主色取 16 色板（01 ink 底、02 ivory 纸、08 gold、14/09/10 旗系、06/12/11 木、07/15 金属、16 点缀）；P-06 属平面物料（D-009 Q7）允许文字抗锯齿与少量扩展色，每个板外色须登记 style-guide §1.4 扩展登记表（总调度裁决批）；底图优先只用 16 色；评审板 ≤300 KB；不烘烤动态字段（标题/描述/谢礼/昵称/日期）；静态标签（「描述」「交付说明」「谢礼」「发布者」等）是否烘焙由提案说明。
- **概念稿阶段（2026-12-24 认领，基准 503a269）**：只交 `docs/art/p06-concept-sheet.png`（① 模板 1080×1440 全图 + 4× 局部；② 填示例内容效果图；③ 版式坐标示意叠加图；④ 用色统计；⑤ 右栏自检/坐标表摘要/代码交接/待拍板 Q）、`docs/art/p06-spec.md` v0.1、`docs/art/tools/build_p06_concept.py`（`--layers` / `--dump`；模板与评审板连跑同 sha1；`--assets` 预留量产）；本轮不写 `src/assets/`、不改代码；`ref/` 不入库不描摹；不动 P-03/P-04 已入库文件与 16 色板本体。
- **概念稿交付（2026-12-24，待审核）**：`docs/art/p06-concept-sheet.png`（1680×2500，226,093 B）+ `docs/art/p06-spec.md` v0.1（§3 文字区坐标表 T1–T8 可直接照抄）+ `docs/art/tools/build_p06_concept.py`（`--layers` / `--dump` / `--assets` 预留）+ `docs/art/p06-drafts/`（模板 A `ba432dedca0e…` 20,399 B、B `5d58bfa6d2b4…` 19,082 B、示例 A/B、最坏填充、叠加图、4× 局部）；模板 1080×1440 RGB、A/B 各 11/16 色、板外色 0（不申请扩展色）；连跑两次 sha1 全一致；最坏 20/20/200/100/12 字全部落框无截断；`pnpm verify` 13 files / 144 tests PASS；Q1–Q9 见 p06-spec §12。未写 `src/assets/`、未改代码。
- **结果注记（2026-12-24，v1.0 审核通过 · Q1–Q9 全 A / D-018）**：总调度复核 v0.1 产物与工作区零差异（模板 A 20,399 B `ba432ded…`、B 19,082 B `5d58bfa6…`、评审板 `3c9d0eec…`），裁决 Q1–Q9 全 A。已同 PR 定稿：① `docs/art/p06-spec.md` v1.0（状态「已审核通过 v1.0（2026-12-24，总调度受权裁决 · Q1–Q9 全 A → D-018）」；§4.2 字体栈改 `700/400 <px>px "PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif`；新增 §4.4 代码交接清单 9 条；§12 改裁决结果表 9/9；§14 变更记录）；② 评审板重出 v1.0（头部「定稿 v1.0（已审核通过 · 2026-12-24 · D-018）」，右栏「裁决结果（v1.0 · D-018，Q1–Q9 = 全 A）」，自检补量产同字节行，**234,240 B** ≤300 KB，sha1 `e2b4a36f8713…`）；③ `python docs/art/tools/build_p06_concept.py --layers --assets` 量产落盘 **`src/assets/cards/quest-card-frame.png`**（20,399 B、sha1 `ba432dedca0e…` = draft A 同字节；连跑两次 sha1 全等）；④ LICENSES 加量产行；⑤ 旧路径两处订正（L255 / L312，注 D-018 废止）；⑥ rebase 到 `origin/main` `7507a66`、force-with-lease；`pnpm verify` 15 files / 179 tests PASS。B 方案仅留档；换模板代码任务（`src/render/card.ts` 改用模板 + 坐标表）另派前端。
- **总调度验收（2026-12-24，PR #28 合并 main `1165cd6`）**：临时 worktree 重跑 `build_p06_concept.py --layers --assets` 与工作区零差异（模板 A 20,399 B sha1 `ba432ded…`、模板 B 19,082 B sha1 `5d58bfa6…`、sheet v1.0 234,240 B sha1 `e2b4a36f…`、assets 写出 = draft 同 sha1）；PIL 核 `src/assets/cards/quest-card-frame.png` 1080×1440 RGB 11 色；核对 spec v1.0 头部状态与 D-018 裁决、TASKS P-06 行 REVIEW 与旧路径订正、LICENSES 落盘行；目检评审板 v1.0 头部（主方案 A / 副标 D-018 / 右栏 Q1–Q9 裁决段）与 sample-a / sample-worst（全落框无截断）；ARCHITECTURE 素材表旧路径由台账改。
### P-07 · 上传件

- **素材需求（2026-12-24 派单）**：量产 `docs/release/app-icon-512.png`（图标 512×512 PNG ≤5 MiB，目标 ≤80 KB；不透明或全图 alpha 255；16 色为主、可申请扩展色 ≤3 并登记 style-guide §1.4）、`docs/release/app-cover-1080x1440.png`（封面 1080×1440 3:4 PNG ≤10 MiB，目标 ≤300 KB；不透明无透明边；无二维码 / URL / logo）、`docs/release/submission.md`（名称、简介、类别建议、authorizations 勾选建议、封面文案与权限一致性说明、素材许可与来源）；`docs/release/` 纳入仓库版本管理，不入 zip、不影响 `audit_zip`。文案：名称 ≤14 字、简介 ≤14 字（各 1 主 + 2 备，逐条标字数并自检无禁词「交易 / 报酬 / 接单 / 其他用户 / 信用评级 / 真实」）；封面文案须与实装权限一致（本地存储 / 离线 / 无账号 / 无真实交易支付 / 无跨用户同步；不写「登录」「云端」「市场」「交易」「报酬」「接单」「其他用户」「信用评级」「真实」与 http(s)://）；图标无文字（或极简 48px 可辨）、64px 仍可辨；封面标题「冒险者公会」+ 一句标语，底图用 P-03 场景 / P-04 物件 / 可选 P-06 卡片意象；评审板 ≤300 KB。
- **概念稿阶段（2026-12-24 认领，基准 3e0780a，分支 art/p-07-uploads）**：只交 `docs/art/p07-concept-sheet.png`（① 图标 512×512 全图 + 64/128 缩略（深 / 浅底）② 封面 1080×1440 全图 + 390 宽缩略 ③ 4× 局部（盾徽 / 标题字 / 场景细节 / 底部文案）④ 用色统计 ⑤ 名称 / 简介表 ⑥ 右栏自检 / 尺寸体积 / 权限一致性对照 / 送审交接 / Q1–Q7）、`docs/art/p07-spec.md` v0.1、`docs/art/tools/build_p07_concept.py`（`--layers` / `--dump` / `--assets` 定稿后写 docs/release/）、`docs/art/p07-drafts/`；本轮不写 `src/assets/`、不写 `docs/release/`、不改代码；`ref/` 不入库不描摹；不动 P-03 / P-04 / P-06 已入库文件与 16 色板本体。
- **概念稿交付（2026-12-24，待审核）**：`docs/art/p07-concept-sheet.png`（1680×2790，253,240 B ≤300 KB，sha1 `05f10ab5…`）+ `docs/art/p07-spec.md` v0.1（几何 / 烘焙文字坐标 / 导出 / 权限一致 / 送审字段 / Q1–Q7）+ `docs/art/tools/build_p07_concept.py`（`--layers` / `--dump` / `--assets` 定稿后写 docs/release/）+ `docs/art/p07-drafts/`（icon-a 2,058 B 8 色 / icon-b 2,248 B 9 色 / cover-a 28,238 B 12 色 / cover-b 29,426 B 12 色 / thumb-390-a 14,602 B / crop-×4）；图标 512×512、封面 1080×1440（3:4）RGB 不透明；板外色 0（不申请扩展色）；文案 3 组名称 / 简介均 ≤14 字无禁词，封面 5 句与实装权限一致；`--layers` 连跑两次 10 个产物 sha1 全同；`pnpm verify` 15 files / 191 tests PASS；未写 `src/assets/`、未写 `docs/release/`、未改代码。
- **结果注记（2026-12-24，定稿 v1.0 待验收 · D-022 Q1–Q7 全 A / 组 1 文案）**：① `--layers --assets` 量产 `docs/release/app-icon-512.png`（= icon-a，512×512 RGB，2,058 B，8/16 色，sha1 `503c6db13ede…`）与 `docs/release/app-cover-1080x1440.png`（= cover-a，1080×1440 RGB，28,238 B，12/16 色，sha1 `cf218c251d4b…`），脚本断言与 draft 同字节；`docs/release/submission.md`（6,019 B，sha1 `69fcf3db949b…`）含名称 / 简介定稿（组 1：12 / 12 字）+ 组 2 / 组 3 备选、类别建议（休闲玩法 / 游戏类，code 待 `redapp config`）、authorizations 建议（现无；若 T-010 后续声明相册属新增、封面 S1–S4 不提权限不变）、封面文案 S1–S4 逐句一致性、许可与来源、上传前预检；② `docs/art/p07-spec.md` v1.0（裁决结果表 Q1–Q7、量产路径与 sha1、送审定稿取值）、评审板 v1.0 重出（1680×2790，261,439 B ≤300 KB，sha1 `f8297ca38dbe…`，头部「定稿 v1.0（已审核通过 · 2026-12-24 · D-022）」，右栏裁决结果 + 量产同字节 √）、`build_p07_concept.py` 定稿化；③ LICENSES 追加 `docs/release/` 两图行；④ TASKS P-07 行 REVIEW（基准 rebase 至 `d581a7d`）、D-022 落账、PROGRESS / HANDOFF 条目；⑤ `--layers --assets` 连跑两次 13 产物 sha1 全同；`pnpm verify` 15 files / 194 tests PASS；未写 `src/assets/`、未改业务代码、未动 `public/manifest.json`（由总调度台账 PR 同步组 1 两串）/ style-guide 16 色本体。
- **交付**：图标 512×512（1:1）、封面 3:4、名称 / 简介文案（各 ≤14 字）+ 与真实权限一致的封面文案。
- **验收**：平台上限内（图标 ≤5 MiB、封面 ≤10 MiB）；文案 ≤14 字；与实装权限一致（12-22 起未勾选权限会被拦截）。
- **供给节点**：T-010 前。
- **总调度验收（2026-12-24，DONE）**：合并 PR #34（merge `f7f891e`，基准 4769a3a）。独立复核：`build_p07_concept.py --layers --assets` 连跑零差异（13 产物 sha1 全同）；`docs/release/app-icon-512.png` 512×512 RGB 8 色 2,058 B sha1 503c6db1… = draft；`app-cover-1080x1440.png` 1080×1440 RGB 12 色 28,238 B sha1 cf218c25… = draft；`submission.md` 6,019 B；sheet v1.0 261,439 B sha1 f8297ca3…；PIL 复核尺寸/模式/色数；`pnpm verify` PASS（15 文件 194 用例）；台账 PR 同步 `public/manifest.json` name/description 为组 1 两串（12/12 字）并更新 `docs/release/{preview,submit}.example.json` 与 `RELEASE-CHECKLIST` §14。

### P-08 · （可选）BGM / 音效

- **交付**：`src/assets/audio/*.mp3`，合计 ≤400 KB（参考工程 3 个 mp3 共 373 KB）。
- **验收**：合计 ≤400 KB；离线可播（无外链）；许可已登记；可开关、不自动循环打扰。
- **供给节点**：后续（可选，不阻塞任何切片）。

### P-09 · 场景比例套件 v2（大厅 v3 + 公告栏重绘 + 桌椅地毯）

- **PR**：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/50
- **来源 / 基准**：D-026（总调度派单 `msg_a10495a9ab40`，2026-12-24）用户预览反馈；分支 `art/p-09-scene-kit-v2` 自 `origin/main` `a6a1f20`（原 `192dbc1`，复审后 rebase；含 T-017/T-018）；范围 = `docs/art/p09/` + `src/assets/scenes/` 同名替换 v1 + 台账/许可；不改 `src/` 代码、测试、文案、`style-guide.md`、`ref/`（参考图只读，未入库）。
- **坐标（LP，360×640 场景，2× 导出 720×1280）**：角色 40×56 锚点 (20,55)；公告栏 76×96 `{142,94,76,96}`（脚 190）；壁/地分界 y≈176；长桌 64×28 `{24,368,64,28}`；椅 24×36 `{296,360,24,36}`；地毯 112×64 `{124,424,112,64}`；PLAY_AREA `{minX:20,maxX:340,minY:240,maxY:600}`；SPAWN (180,470)；交互区 `{122,84,116,172}`。
- **复审结论与 4 项小修（2026-12-24，概念通过后）**：① hall v3 氛围润色：2 盏壁挂火把（x136/222，铁托+火焰+灰泥点阵暖晕）、护墙板小旗串（y126..140）、地板逐板明暗/木纹/节疤/钉头/接缝、左右窗格低对比斜向光斑（y184..288）、PLAY_AREA 外环境道具（左木箱 x2..15 y197..211 + 木桶 x1..16 y214..236；右盆栽 x341..359 y198..236）；② mock-390 HUD 改「头像 + 昵称（标准人物）+ 职级（见习冒险者）」，移除金币/货币计数，右上保留「个人面板」，摇杆/交互键/提示/浮标保留；③ 落盘 `src/assets/scenes/`：`guild-hall.png` 720×1280、`board.png` 152×192、`table.png` 128×56、`chair.png` 48×72、`rug.png` 224×128（同名替换 v1；`board-crest.png` 48×48 仍仅 `docs/art/p09/`）；④ rebase `a6a1f20` 后 `pnpm verify` 17 文件/236 用例全绿。
- **交付数字（2026-12-24，复审小修后）**：`docs/art/p09/hall.png` 720×1280 22,649 B 23 色 sha1 `05684416fdcb17ded3aa87b67a294870fcd3b389` ≤80 KB；`board.png` 152×192 2,210 B 15 色；`board-crest.png` 48×48 440 B 5 色；`table.png` 128×56 890 B 13 色；`chair.png` 48×72 535 B 7 色；`rug.png` 224×128 1,250 B 5 色；`hall-mock.png` 720×1280 53,470 B sha1 `54370049…`；`hall-mock-390.png` 390×844 27,105 B sha1 `1f7ddf85…`；`src/assets/scenes/` 五件与 p09 对应图同字节；全部 1× 硬边→2× 严格最近邻；道具 ≤16 色 ⊆ 32 色板、alpha 0/255；hall 23 色 ⊆ 32 色板；旧 v1 五件（guild-hall 10,114 B/board 3,015 B/table 812 B/chair 697 B/rug 3,036 B）已被替换并记入 `docs/art/LICENSES.md`。
- **自检**：`pnpm verify` 17/236（含 T-017 自然尺寸=rect×2 守卫）；390 mock 无金币/无文字溢出；新环境道具均在 `x<20` 或 `x>340`（y<240），不进入 PLAY_AREA；`ref/` 未混入。
- **未做**：未改业务代码/测试/文案、`style-guide.md`、P-05 继续暂缓、未开始 P-10；hall v2 渲染闸门由前端随后开。
- **P-09b 小修（2026-12-24，总调度 msg_b8fb8d15e7c5，分支 `art/p-09b-hall-no-crest`）**：T-019 真素材目检发现 hall 墙中央大盾徽与公告栏盾徽上下重复；移除 hall 墙中央盾徽（含顶冠/两侧射线/小印），原处留空素灰泥；两侧蓝底金纹旗、窗、火把、旗串、地板光斑、角落木箱木桶盆栽、底部门垫徽全部保留。重导 `hall.png` 720×1280 22,165 B 23 色 sha1 `55f501a74105df14caa727be559dac80025b33f3`（≤80 KB，2× 严格最近邻、alpha 全 255、全色 ⊆ 32 色板），同步 `src/assets/scenes/guild-hall.png`；重导 `hall-mock.png` 52,619 B `3c8e52beeb08448aeef8401bfdd96e597bb166e1`、`hall-mock-390.png` 26,690 B `c78a038896b708e3a54573c70298e8f9fbdb7cee`；spec 表格/说明/自检已更新。PR #54：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/54

### P-10 · UI 套件 v2 贴图 13 槽位（公告栏面板 T-018 换肤素材）

- **PR**：#55（https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/55；分支 `art/p-10-ui-kit-v2`）。
- **来源 / 基准**：D-026；总调度派单 `msg_664e1ef63719`（P-02 批 1 合并后开工）；分支 `art/p-10-ui-kit-v2` 自 `origin/main` `f8d76b5`（含 P-09b PR #54）。
- **交付**：`src/assets/ui/v2/` 13 槽位 ×（1× + @2x）= 26 PNG + `ui-kit.json`（27 文件）；`docs/art/p10/spec.md`、`palette-ui-v2.json`、`ui-kit-preview.png`（1440×1024，173,619 B ≤300 KB，sha1 `51a61b657d906da44cd3077fad039c334623f964`）；生成脚本 `docs/art/tools/build_p10_ui_kit.py`（Pillow，固定色板/无随机，重跑产物字节一致）。
- **槽位**：`panel-frame.png` 48×48 slice16、`card-paper.png` 48×48 slice16、`btn-gold.png`/`btn-blue.png` 32×32 slice12、`tab-on.png`/`tab-off.png` 48×20、`chip-on.png`/`chip-off.png` 40×16、`close-x.png` 16×16、`crest.png` 24×24、`cat-code.png`/`cat-art.png` 40×40、`icon-quill.png` 16×16；每件 1× 逻辑尺寸 + `@2x` 严格 2×2 NEAREST。色数 5–19；26 PNG 合计 5,033 B（1×）+ 6,741 B（@2x）= 11,774 B。
- **调色板**：`palette-ui-v2.json` 24 色 = std16（⊆ palette-p02v2 std24）+ supplement8；`newColors=[]`（未新增）；13 件用色并集恰为 24 色，全部 ∈ palette-ui-v2 ⊆ palette-p02v2。
- **九宫格 / 拉伸**：4 件 slice（16/16/12/12）四边中段沿拉伸轴恒色；fill 区 8 px 周期可平铺；tab/chip 中间列恒定（仅水平拉伸）；close-x/crest/cat-code/cat-art/icon-quill 固定尺寸；`ui-kit.json` 逐项 `{file,w,h,slice?,stretch?,palette}`（stretch = `"xy"` / `"x"` / `false`）。
- **原创 / 参考边界**：`ref/bulletin-board-ui-ref-2.png` 仅本地只读风格/构造参考，未复制/描摹/入库；13 件原创像素重绘；仅 `crest.png` 复用本仓库自产 P-09 `board-crest.png` 48×48 → 24×24 NEAREST；资产内无文字、无 logo、无真实品牌/货币符号。
- **预览板**：① 九宫格拉伸 mock（panel-frame 拉至 200×230 逻辑、2× 展示，实贴全部槽位）；② 4 件切片 4× + 蓝虚线；③ 13 槽位 @2x 原尺寸；④ 24 色色票。板内文字均为标注。
- **自检**：`python docs/art/tools/build_p10_ui_kit.py` → `items 13 problems 0 ALL OK`（13 件 alpha 0/255、全部色 ⊆ palette-ui-v2、@2x 逐像素=2×2 NEAREST、slice/边/fill/x-stretch 规则全过）；`pnpm verify` 17 文件 240 用例 PASS；`git diff --check` 通过。
- **未做**：未改 `src/` 业务代码/测试/文案/`ref/`；未改 `src/style.css`（T-018 预置 13 个 `--skin-*` 默认 none 保持）；未改其它 P-0x 资产；未部署；换肤接线由前端后续小 PR 按 `ui-kit.json` 完成（@2x 使用 slice×2）。


### P-11 · 公会看板娘素材（立绘抠图 + 40×56 正/侧/2 帧待机）

- **PR**：#62（https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/62；分支 `art/p-11-receptionist`，基准 main `8f50b66`）。
- **来源 / 边界**：总调度派单 `msg_6a657a1384d9` / `msg_ce1b4104f4ea` / `msg_d031db11dcd2`。立绘来自产品负责人提供 `ref/看板娘.jpg`（不改画风，仅去烘焙灰白棋盘格假透明 → 真透明 + PNG 量化）；像素按 `ref/看板娘像素.jpg` 40×56 逐像素原创重绘（非缩放 AI 图）。两参考图仅本地只读，未复制/未打包/未入库，`ref/` 未改；像素 18 色全在 `palette-p02v2` 32 色内、未新增颜色。
- **交付**：`src/assets/npc/receptionist/{portrait.png,front.png,side.png,idle.png,meta.json}`（运行契约 T-023）；`docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,portrait-check.png,meta.json,spec.md}`。
- **数字**：立绘 1024×1536 RGBA **407,751 B**（≤600 KB）138 色 alpha 仅 0/255 opaque 434,999 px（27.66%）bbox (239,15)–(915,1526)，边缘亮中性灰白（chroma≤25 & bright≥150）=0、过亮（bright≥220）=0，sha1 `ead8d54ee08a4b3fbada94772fa1ba65c1a38b13`；像素 40×56 / 锚点 (20,55) / 第 55 行透明 / bbox front (4,5)-(33,54)、side (4,5)-(34,54)；`front.png` 80×112 1,574 B、`side.png` 80×112 1,491 B、`idle.png` 160×112 2 帧 1,931 B；1× `front-1x` 1,399 B / `side-1x` 1,410 B / `idle-1x` 1,639 B；待机 A/B 差异 22 px 限眼部 (15,17)-(24,20)，fps 4 / 250 ms / loop；`.pxo` 5 层×2 帧 8,930 B sha1 `4a677ec5b51d5ab8df642c75918a841aaa5cd8a7`；对比板 165,601 B、立绘检查板 351,367 B。
- **自检**：像素 PIL/numpy 断言全 PASS；Pixelorama v1.2.5-stable CLI 重开 `.pxo` 导出 1×/2× 与 `idle-1x.png`/`idle.png`/`front-1x.png`/`front.png` 逐像素一致（帧 1 = front）；`pnpm verify` 18 文件 248 用例 PASS；`check_roster_sheets.py` 不适用（未改 `src/assets/characters/`）。
- **未做**：未改 `src/` 业务代码/测试/文案/`src/style.css`/其它 P-0x 素材/`ref/`；未部署；P-05 量产仍冻结；运行时接线由前端按 T-023 另开任务。
