## 2026-12-31 · 总调度 · T-033 最近委托轻量索引（PR #88 → `da091c1`）

- **来源**：用户要求「用排行榜功能做轻量化显示，显示最近的 5 个用户委托，具体的委托依然放在 postnote 笔记上」；提出三条确认项后用户回复「同意」。
- **改动**：新增 `src/domain/recentQuests.ts`（15 分钟时间槽 + 分类位编码、前 5 条构建、昵称兜底与时间格式化）；`src/platform/xhs.ts` 追加排行榜薄封装（`submitScore` / `getRankList`、版本门禁 9.51、错误码保留）；`src/views/board.ts` 公告栏顶部「最近委托」区域（2002 有限退避、未授权 / 失败隐藏、空榜空态、`mine` Tab 不显示、postNote 成功后提交分数、失败静默）；`src/style.css` 追加 `.recent*` 纸卡样式；新增 `tests/recentQuests.test.ts` 并扩展 `tests/xhs.test.ts` / `tests/board.test.ts`；送审示例配置追加 `apiCloudStore` + `advancedAbilities`。
- **验证**：`pnpm verify` 26 文件 288 用例 PASS（tsc + vite build，`dist/app.js` 471.11 kB / `dist/style.css` 78.61 kB）；浏览器 E2E 390×844（mock `window.xhs`）显示 5 条最近委托、`scrollWidth=390`、`errs=[]`；截图目检通过。发现并修复「`.recent` 误用 `--skin-card-paper` 背景导致九宫格装饰压住标题 / 提示」。
- **风险 / 待验**：真机容器 `getRankList` / `submitScore` 与错误码仅单测 mock；未重打包 / 未上传 / 未生成新预览 / 未送审。
- **下一步**：按用户确认后打包上传并生成新预览（送审配置使用 `apiCloudStore` + 头像昵称权限）；用户完成实名认证后再重新 dry-run → confirm 送审。

## 2026-12-31 · 总调度 · T-032 笔记话题置末 + 手动重输提醒（PR #84 → `8294bd6`）

- **来源**：用户确认改版文案并回复「同意，按改版修改」；实测前置 `#冒险者公会任务单` 不被小红书识别为话题，需手动重输并点选联想词。
- **改动**：`src/domain/quest.ts` 话题从首行移到正文末行（独立空行，超长只裁正文）、新增 `NOTE_TOPIC_HINT`；`buildNoteContent`（quest / accept-intent）与 `buildIntentNoteContent` 全部末行话题；发布表单、本机委托详情、求接表单及发布成功提示展示手动重输提醒；保留 `tags` 兜底。
- **验证**：`pnpm verify` 25 文件 272 用例 PASS；Vite 构建成功（`dist/app.js` 467.17 kB、`dist/style.css` 77.26 kB）。
- **打包上传（2026-12-31）**：按用户「打包上传」执行；旧 v11 zip 备份到 `~/.redapp-cli/.../submitted-pkg-v11.zip`；`pack_zip` 生成 1,534,915 B / 120 files（sha256 `06861cbc…` / md5 `357825d4…`），双 audit PASS；`redapp upload --type pkg --agent` dry-run→confirm 成功，fileId `red_app/BHxRcJTd5KkRPwJBYxvfWLYOsbOWD9_1w08ksAg-99apJ18.zip`，上传回执 size/md5/sha256 与本地一致；`preview.json` 与 `session.json` 已指向新包；未 preview/未新预览码/未再次 submit。
- **v12 预览 / 送审（2026-12-31）**：按用户「请送审」准备新包 submit.json（免费；`casual_game` + `photos`；未开启赞赏/AI 对话/排行榜），submit dry-run planHash `64b2f6fa…`；生成 v12 预览 appId `6b35d33979f4a900153aa5a7`、QR `preview-qr-v12.png`，按流程等用户扫码；用户回复「预览通过，可以送审」后执行 submit confirm，被 `API_REJECTED: 请先完成实名认证` 拦截，`redapp list` 仍 0 条，未创建送审记录；`session.json` 记 failed，previewReview 保持 passed。
- **下一步**：待用户在小红书完成本人实名认证后，重新 `submit --source thirdAgent --file submit.json --agent --dry-run` → confirm（planHash 不复用）；不要绕过或重复提交失败请求。

## 2026-12-29 · 总调度 · T-031 v10 预览反馈三项修复（PR #79 → `53a85da`）

- **用户反馈**：① 初始页换回之前那版加载页；② 创建页人物预览略微拉长；③ 看板娘立绘被右侧按钮挡住，需略左移。
- **合并**：PR #79 `feat/t-031-startup-loading-fixes` 已合并 `53a85da`（基准 `fa16bd8`）；D-041 / FR-016。
- **实现**：移除品牌入口，启动先展示 T-028/T-029 旧版加载页（完成后有存档进大厅、无存档进创建页；创建保存后直接进大厅）；创建预览画布 95×133 恢复 80:112；NPC 立绘容器 left -5% → -13%；修复 T-030 inset 兼容块误覆盖 `.waiting__ui` 导致加载页控件跑顶。
- **验证**：`pnpm verify` 25 文件 272 用例 PASS；触屏 E2E 三视口 11 步 PASS、`errors: []`；加载页/创建页/对话菜单截图目检通过。
- **最终打包 / 预览**：main `634f554` 重跑 `pnpm verify` 25/272 PASS；zip 1,534,665 B / 120 files / unzipped 1,865,650 B / md5 `03c248bf…` / sha256 `e4d6fda0…`；双 audit PASS；pkg fileId `red_app/vvMyNI7pVpcKZjZiVLyxi-uqJmeyM4ipenItDmMq0YgkYhc.zip`；v11 预览 appId `6b3321e8bb4689001553c135`，QR `preview-qr-v11.png`；v10 及更早作废。
- **评审通过 / 送审阻塞**：用户回复「评审通过，送审」后已执行 submit dry-run（`plan.payload` 含 `casual_game` + `photos`、pkg/md5 与上传一致）并按 planHash confirm；平台返回 `API_REJECTED: 请先完成实名认证`；`redapp list` 为 `total: 0`，未创建 appId、未送审。`session.json` 已记 failed、`previewReview` 保持 passed；待用户完成本人实名认证后重新 dry-run → confirm。
- **第二次送审尝试**：用户反馈已在小红书登录；`whoami` 确认账号一致（`oea3247…`），复核 submit.json/pkg 哈希与 previewReview，重新 dry-run → confirm 仍返回 `API_REJECTED: 请先完成实名认证`；list 仍 total 0。登录 ≠ 实名认证，继续等待本人实名认证。
- **状态 / 下一步**：T-031 DONE；等待用户完成小红书实名认证后重试送审；未正式发布。
- **待验**：真机扫码、图片分享 API、相册授权、WebView 61/安全区、Android/iOS、`postNote` 话题识别与旧 `settings is not registered in container` 异常。

## 2026-12-29 · 总调度收口 · P-13 合并 + T-030 上线前整改与 v10 预览

- **合并 / 基线**：P-13 PR #76 → `d2b42ec` 已合并；T-030 `feat/t-030-launch-p0` 从 `0eb8031` fast-forward 到 `d2b42ec` 后提交收口。
- **验证**：`pnpm verify` 25 文件 271 用例 PASS；zip 1,534,539 B / 120 files / unzipped 1,865,879 B / md5 `38329fb301f0f4366bec4d7b4bb29ce8` / sha256 `cf9b9582f1024bb3693946ed70916fb8c9bb58cbc11a0d29f2c51d685cada284`；本地与官方审计双 PASS；触屏 E2E 320×568 / 360×640 / 390×844 三视口 11 步 PASS、`errors: []`、截图目检无溢出；`redapp dev` 0.2.0 工作台加载品牌页渲染通过。
- **发布材料 / 预览**：新封面 27,518 B / sha1 `1b93458d…` 目检通过；categories `casual_game`、authorizations `photos` 经 `redapp config` 实测；新 pkg fileId `red_app/SbYkemKRx0j-taJa_P9DOUGVZVCS7jufUg2FFRPQdFHh6BA.zip`，新封面 fileId `red_skill_tool_image/iA_3NWJRAEw759pwhHSQvQYFYjlsrOhfq89T6o1GurgFwPE.png`；v10 预览 appId `6b331b96f739ae0015b789dc`，QR `preview-qr-v10.png`；v9 及更早作废。
- **状态**：P-13 DONE；T-030 PR #77 已合并 `bf591e0`；`submit` 未执行，等用户明确「预览通过」。
- **待验**：真机扫码、图片分享 API、相册拒绝/允许、WebView 61/安全区、Android/iOS、`postNote` 话题识别，以及旧 `settings is not registered in container` 异常。
- **下一步**：微信通知用户扫码 v10；预览通过后再走 submit。最终重打包与 v10 预览的哈希/fileId 已在最新台账记录。

## 2026-12-28 · 总调度收口 · 第三轮反馈（待机排版/文案 + 看板娘对话）完成（main 136ec6e + 台账）

- **合并**：T-029 PR #74 → `136ec6e`（首轮复核退回头像裁切，修正 commit `cb8d5bb` 后复核通过）。
- **T-029 独立复核**：verify 24/244 PASS、zip 1,527,717 B / 120 files、audit 双 PASS；390/360/320 待机截图目检（进度条/按钮/提示间距、无边框、ready 状态消失、提示闪烁），对话 intro/menu/reply 目检（大厅背景、头肩头像特写、4 主+2 次选项、16×16 多色图标、金框对话框+▼）。
- **状态**：T-029 DONE；真机待确认暗幕对比、safe-area、320 字重、头像裁切观感与既有相册/发帖流程。
- **下一步**：从 main 重新打包 → redapp upload → preview QR v8 → 微信通知用户扫码验收。

## 2026-12-28 · 总调度收口 · 第二轮反馈（HUD/摇杆/提示/待机界面/个人面板）完成（main 7038599 + 台账）

- **合并**：T-027 PR #70 → `0916be3`；P-12 素材 PR #71 → `7b7a549`；T-028 集成 PR #72 → `7038599`。
- **T-027 独立复核**：verify 22/232 PASS、zip 959,794 B、audit 双 PASS、30 张 e2e 截图目检（HUD 显示所选角色、摇杆跟手、NPC/公告板提示各归其位）。
- **P-12 独立复核**：verify_assets PASS、verify 21/230 PASS、zip 1,520,578 B / 120 files、audit 双 PASS、对照板与 loading-bg 净版目检通过；10 个 .pxo 可编辑源入库。
- **T-028 独立复核**：verify 24/242 PASS、zip 1,526,366 B / 120 files、audit 双 PASS、40 张 e2e 截图目检（待机 loading/ready、创建后待机、非重复待机、个人面板空态/已发布态、360 可滚动）。
- **状态**：T-027/T-028/P-12 DONE；真机待确认 @2x DPR 清晰度、原生顶栏 56px、进度动画观感、摇杆手感。
- **下一步**：从 main 重新打包 → 上传 → 生成 preview QR v7 → 更新预览卡/session → 微信通知用户扫码。

## 2026-12-28 · T-027 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-027-hall-fixes` / origin/main `ae41293`（T-025/T-026 已合并）；认领 `562d336`；D-037。
- **实现**：1) HUD 缩略图：`src/views/hall.ts` 抽 `drawChip()` 并在初始化 + sprite store `onReady` 重绘，entry 由 `findRosterEntry(list, profile.charId)` 选中（`chip.dataset.charId`），80×112 canvas 不变。2) 摇杆：`moveThumb` 拇指夹 32px + base 额外 `translate(dx-clamped.x, dy-clamped.y)` 跟随手指，半径内 base 不动，松手复位；`.scene` `touch-action:none` 保留。3) 提示：`.scene__hint` 挪进 `.scene__frame`，CSS `top:10%; translate(-50%,-100%)`，`placeHint` 按目标写 left/top 百分比与 `scene__hint--npc/--board`：NPC 15.556%/51.563%，公告板 50.000%/14.063%；未改 NPC 立绘/交互区/文案/素材。
- **数字**：`pnpm verify` 22 文件 232 用例 PASS（新增 `tests/hall.test.ts` 2 例；`tests/app.test.ts` 扩展摇杆/提示/样式断言）；`dist/app.js` 430,520 B（gzip 258.12 kB）/ `dist/style.css` 58,058 B（gzip 10.60 kB）；zip 959,794 B / 100 files / unzipped 1,246,576 B / sha256 `618f247341933fb074d8bbba33e9f5cee78f490c7b898f46b36bb39ae6aae5d4`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`=0；`src/style.css` hex 8 处/7 distinct 未新增。
- **e2e**：`scratch/t027-e2e/e2e_t027.py`（390×844/360×640，headless Edge + HTTP dist + mock xhs）：每视口 15 张截图（`scratch/t027-e2e/out/t027-*.png`，旧 t026 截图已清），`errs=[]`；选 `r2a-r3c3-purple-robe-mage`，HUD chip canvas 与所选 sheet 帧 0 `diff=0, alpha=3872`；触控 (70,600)→(130,600) 拖动 thumb 中心 (132,602)、base 中心 98、松手复位；near-npc/near-board hint target/位置/居中/不压目标且 top 不同；T-025/T-026 回归（顶栏 top≥56、P-11c 素材、对话 3 态、公告栏两 Tab/单卡纹章、发布 tags、置顶详情、个人面板、样式扫描/对比度/44px/16px）全通；30 张截图目检通过。
- **未做/下一步**：等总调度验收/PR；不部署、不送审；真机待确认摇杆手感/提示位置/软键盘；P-12 素材合并后另发 T-028。

## 2026-12-28 · 总调度收口 · 用户六条反馈修订完成（main 5aad36c）

- **合并**：P-11c PR #66 → `1292635`；T-025 PR #67 → `16db23e`；T-026 PR #68 → `5aad36c`。
- **独立验证**：T-025 `pnpm verify` 20 文件 222 用例 PASS、zip 956,934 B、audit 双 PASS、14 张 e2e 截图目检；T-026 `pnpm verify` 21 文件 230 用例 PASS、zip 959,574 B、audit 双 PASS、20 张 e2e 截图目检（全站直角像素框、单卡木纹收尾、发布页头清晰、个人面板/对话统一）。
- **状态**：T-025、T-026、P-11b、P-11c DONE；用户六条反馈均已实现。真机待确认：`postNote.tags` 话题可点击性、顶栏实际高度、软键盘聚焦滚动。
- **下一步**：从 main `5aad36c` 重新 pack_zip → redapp upload → preview 生成二维码 v5 → 更新预览卡/session → 微信通知用户扫码；submit 等用户“预览通过”。

## 2026-12-28 · T-026 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-026-pixel8-unify` / origin/main `16db23e`（T-025 PR #67 已合并）；认领 `93f08c2`；D-036。
- **实现**：`src/style.css` 追加 T-026 段：全局直角（`border-radius:0 !important`）、2px 金色 focus-visible、按钮 ≥44px、输入 16px、系统等宽仅用于计数；场景背景改硬边像素色带；`.scene__frame` 去模糊投影；创建页/大厅 HUD/提示/交互键/摇杆/公告栏列表详情发布/个人面板/看板娘对话逐页硬边像素化；公告栏列表区木纹像素格 + `.board__list::after` 纹章收尾（单卡不显空），返回按钮降为木牌；发布/详情页 `.board__head` 独立深蓝金边像素页头（6px 间距、不裁字）；对话改纯色/硬阶深蓝底 + 2px 金边 + 内 1px 深色间隔 + 方形硬边选项（无渐变/无模糊阴影/按压位移）；`prefers-reduced-motion` 降级；P-10 13 槽位与九宫格未改；未改素材/业务/存储。
- **数字**：`pnpm verify` 21 文件 230 用例 PASS（新增 `tests/pixel.test.ts` 8 例；`tests/app.test.ts` 场景色带断言同步）；`dist/app.js` 429,827 B（gzip 257.88 kB）/ `dist/style.css` 58,036 B（gzip 10.60 kB）；zip 959,574 B / 100 files / unzipped 1,245,861 B / sha256 `49b1baab719e43da418fabe9f19c680c2299b60de8677f096c9b6083298a8894`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`=0；src/style.css hex 8 处/7 distinct 未新增。
- **e2e**：`scratch/t026-e2e/e2e_t026.py`（headless Edge + HTTP dist，390×844/360×640，mock xhs）：逐页创建/大厅/公告栏列表/发布/已发布列表/置顶详情/个人面板 + 对话 intro/menu/reply，共 20 张截图目检通过（`scratch/t026-e2e/out/t026-*.png`）；保留 T-025 顶栏避让、P-11c 素材、空昵称聚焦、tags 入参等断言；新增全元素样式扫描（radius 0、无平滑渐变/模糊阴影、按钮/输入 ≥44px、输入 16px）与逐页对比度 ≥4.5、发布页页头不重叠不裁字、公告栏单卡纹章、对话 6 选项，`errs=[]`。
- **未做/下一步**：等总调度验收/PR；不部署、不送审；真机待确认新像素描边观感/性能与 P-10 贴图加载态。

## 2026-12-25 · T-023 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-023-receptionist-dialog` / 原 origin/main `d41465e`（认领 `08dceeb`），P-11 合并后 rebase `e163a7c`（含 PR #62）；D-034。
- **实现**：看板娘站桌子前（脚底 `(56,404)`，`NPC_RECT={36,349,40,56}`，y-sort 在桌 396 之后、桌布前；阻挡 `{40,390,32,14}` 追加 `BLOCKERS`，不挡公告板/出生点；交互区 `{24,356,72,72}`）；热点按钮 `.scene__hotspot--npc` 点击开对话；靠近复用唯一 `.scene__action` 单键（公告板优先，`data-target="board"|"npc"`，文案「公告板」/「与看板娘交谈」，提示胶囊同步，无双键），E 键同口径。`src/render/npc.ts` 运行时相对路径 `./assets/npc/receptionist/{idle,front,portrait}.png` + `new Image()` onload/onerror 静默兜底；`meta.json` 可选 `?raw` glob，默认名「看板娘·艾琳」；idle 2 帧 600ms 循环 → 缺 idle 回落 front → 缺图 CSS 剪影占位（站立+「看板娘」/ 立绘+「看板娘」）；不用 `?url` 导入 PNG、PNG 不进 app.js。`src/views/npcDialog.ts` 离线状态机 `closed→intro→menu→reply`，6 选项（发布悬赏/接任务/我的委托/征集说明/去公告板/再见），固定文案避开禁词，已有发布（events/本机 quests）提示「我的委托」，`去公告板看看` 关闭浮层并调 `onOpenBoard`；`role=dialog`+`aria-modal`、Esc/✕/遮罩关闭、焦点入框/归还、选项 ≥44px、立绘槽 48%、hsl/rgba 无新增 hex。`src/platform/events.ts` 末尾只增 `npc_talked`（9 项）；`src/app.ts` 并行读 profile/events/quests 计算 `npcTalked`/`hasPublished`，首次打开只写一次 `npc_talked`。
- **数字**：`pnpm verify` 20 文件 276 用例全绿；`dist/app.js` 432,984 B（gzip 258.94 kB；含 `meta.json` `?raw`，P-11 PNG 未进 app.js）/ `dist/style.css` 33,780 B（gzip 6.94 kB）；zip 953,088 B / 100 files / unzipped 1,218,841 B / sha256 `533953acd67a81de1d4e6dca0298f0076e5824b253dcfffbd39908bee1c9d1a4`；`audit_zip.py` 与官方 `audit_artifact.py` 均 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`=0、`http`=0、src/style.css distinct hex 7（occurrences 8 未新增）。
- **e2e**：`scratch/t023-e2e/e2e_t023.py`（headless Edge + HTTP dist，390×844 与 360×640 双视口，mock xhs storage）：real 态（dist 含 P-11 真素材）`has-sprite` 隐藏占位、`portrait.png` 加载（1024×1536）、立绘槽 47.3%/47.2%；fallback 态（scratch 副本删除 `assets/npc/`）CSS 剪影占位无报错；看板娘站立/靠近提示胶囊 + 单键、点热点开对话、首次 intro→menu、`npc_talked` 1 次、重开直接 menu、选项回复、Esc/✕ 关闭归还焦点、去公告板 9 卡再返回；`errs=[]`、`scrollWidth===innerWidth`、对比度 11.6/6.48/7.82/10.28/12.98、选项最小高 44；14 张截图（fallback 10 + real 4）目检通过（`scratch/t023-e2e/out/`，real 为 `t023-hall-real-*`/`t023-dialog-real-*`）。
- **P-11 / 未做**：P-11 已随 PR #62 合并 `e163a7c` 落盘并接入（真素材 e2e 已跑）；未改 `src/assets/**`、`docs/art/**`、构建配置、存储 schema、T-022 行为；不部署。

## 2026-12-25 · T-022 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-022-xhs-flow` / origin/main `8f50b66`（认领 `315352e`）；D-033。
- **实现**：公告栏 `all/all` 首位虚拟置顶任务「征集悬赏人和冒险者」（`pinned-recruit`、私有分类 `guild-collect`、不落库、金边+征集角标、双 CTA、详情 pinned/readOnly）；普通/置顶「接取任务」统一 `postNote` 求接帖（任务卡图 + `NoteVariant="accept-intent"` 标题 `想接：`≤20 / 正文 ≤1000，记 `quest_accept_intent_posted`，不写 accepted/不记 quest_accepted）；发布提交本地保存后自动 postNote（成功 `quest_posted_to_note`+`markPostedToNote`，失败/取消本地保留 + 详情「再发一次到小红书」）；`share({type:'card'})` 次要入口（`canShare` 9530+）；第三 Tab `accepted` 改「接取指引」（三步指引 + 旧 accepted 只读，无「去接取」按钮）；postNote 不可用/失败降级 comment-guide + 相册兜底（T-009 例外文案仅此处）。
- **数字**：`pnpm verify` 18 文件 257 用例全绿；`dist/app.js` 418,002 B（gzip 253.09 kB）/ `dist/style.css` 28,672 B（gzip 6.01 kB）；zip 543,494 B / 95 files / unzipped 780,338 B / sha256 `8c2338a7d7ddc1cb1a2b35d3ec10e6e0a2b7ff632fb3910f2a97b33582ad8696`；`audit_zip.py` 与官方 `audit_artifact.py` 均 PASS 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`=0、`http`=0、src/style.css distinct hex 7（无新增 hex）。
- **e2e**：`scratch/t022-e2e/e2e_t022.py`（headless Edge + HTTP dist，390×844 与 360×640 双视口，mock postNote/share）：置顶卡首位 9 卡/筛选隐藏、置顶详情双 CTA 与求接帖、普通卡接取求接帖且状态仍待接取、发布自动 postNote 与提示、降级 comment-guide、接取指引三步无空按钮、分享次要入口 `{type:'card'}`、我的详情「再发一次到小红书」；`errs=[]`、`scrollWidth===innerWidth`；12 张截图目检通过（`scratch/t022-e2e/out/`）。
- **未做**：T-023 看板娘（等 P-11 落盘/开工令）；不改素材/美术/构建配置/存储 schema；不部署。

## 2026-12-24 · 总调度收口（main 113e0b5）

- P-02 v3 批 2/批 3 合并（664f183、113e0b5）：19/19 角色 front+sheet walkReady；P-09b（f8d76b5）、P-10（01414ec）、T-021（89ec09a）均已验收合并。TASKS 置 DONE：P-02、P-09、P-10、T-021；D-032 记录收口。
- 验证：main `pnpm verify` 18 文件 248 用例；P-10 26 PNG+manifest；P-02 19 sheet 逐帧合规。
- 下一任务：重新打包（dist+manifest）→ 上传 redapp → 出新预览二维码 → 等产品负责人扫码反馈；通过后才 submit（P-05 解冻与否待定）。

- **R2A 批 2（第 2 行 C1–C6，2026-12-24，P-02 v2，分支 `art/p-02-v2-round2-b2`，基准 `67d3866`）**：批 1 经总调度验收通过（PR #45 合并 main `67d3866`，standard-r1c1 + r2a C2–C6 共 6 角色入资产库）后，按 `WORKFLOW.md` 完成第 2 行 6 个角色并交付批 2：`docs/art/character-library/r2a-r2c1-brown-hair-adventurer/`（26×48, 24 色）、`r2a-r2c2-long-black-hair-adventurer/`（31×49, 24 色）、`r2a-r2c3-silver-ponytail-adventurer/`（29×49, 24 色）、`r2a-r2c4-blond-short-hair-adventurer/`（25×46, 24 色）、`r2a-r2c5-blue-scarf-adventurer/`（25×48, 24 色）、`r2a-r2c6-red-scarf-adventurer/`（26×49, 24 色）；每目录 `.pxo`（7,166–7,956 B，5 层，Pixelorama v1.2.5-stable「高光」层实际编辑 2 px 并 Ctrl+S）/ 1× PNG（40×56，1,973–2,402 B）/ 2× PNG（80×112 NEAREST，2,304–2,652 B）/ 单角色对比板（87,451–100,446 B）/ `meta.json`；行总览对比板 `character-library/r2a-row2-compare.png`（1680×860，220,653 B ≤300 KB，sha1 `c829be7d…`）。自检：bbox 全在 x4..35 / y5..54、第 55 行透明、锚点 (20,55)、每角色 24 色 ⊆ 32 色角色板、alpha 0/255、2× 2×2 最近邻、5 层合成 = 导出 1×；Pixelorama 编辑回读仅 2 px 差异（C1–C4 `#795E52→#EEDFCD`，C5–C6 `#D0AE96→#F0D4BC`）。README 增加批 2 条目表、LICENSES 追加 7 行。未改 `src/`、`tests/`、`public/`、`scripts/`，未写 `src/assets/characters/`，未动 P-05；`ref/` 不入库。状态：待产品负责人评审批 2（PR #46）；通过后放行批 3（第 3 行 C1–C7）。



- **R2A 批 1（第 1 行 C2–C6，2026-12-24，P-02 v2，分支 `art/p-02-v2-round2`）**：按 `WORKFLOW.md` 完成 5 个角色并交付批 1（6 个，含 R1C1）：`docs/art/character-library/r2a-r1c2-human-ponytail-adventurer/`（31×50, 22 色）、`r2a-r1c3-blue-coat-adventurer/`（26×49, 24 色）、`r2a-r1c4-elf-green-cloak/`（29×48, 24 色）、`r2a-r1c5-dwarf-brown-beard/`（32×36, 24 色）、`r2a-r1c6-orc-red-loincloth/`（32×46, 24 色）；每目录 `<name>.pxo`（7,509–8,092 B，5 层，Pixelorama v1.2.5-stable「高光」层实际编辑 2 px 并 Ctrl+S）/ 1× PNG（40×56，2,261–2,448 B）/ 2× PNG（80×112 NEAREST，2,411–2,711 B）/ 单角色对比板（75,552–98,907 B）/ `meta.json`；行总览对比板 `character-library/r2a-row1-compare.png`（1680×860，247,633 B ≤300 KB，sha1 `6af9ae23…`）。自检：bbox 全在 x4..35 / y5..54、第 55 行透明、锚点 (20,55)、色 ⊆ 32 色角色板（22–24 色）、alpha 0/255、2× 2×2 最近邻、5 层合成 = 导出 1×；Pixelorama 编辑回读仅 2 px 差异（C4 改金发高光 `#D9A94E`，其余 `#D0AE96→#F0D4BC`）。README 增加批 1 条目表、LICENSES 追加 6 行。未改 `src/`、`tests/`、`public/`、`scripts/`，未写 `src/assets/characters/`，未动 P-05；`ref/` 不入库。状态：待产品负责人评审；批 1 PR #45（`https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/45`）。



- **标准人物 R1C1 入库（2026-12-24，P-02 v2 / R2A，分支 `art/p-02-v2-round2`）**：D-025 裁决 Q1–Q9 通过（Q7 订正：公告板在角色身后、角色盖板下沿；T-017 记 PLAY_AREA minY 220→240 / x 夹紧 [20,340] / maxY 616）。产品负责人复核批准「R1C1 逐像素重绘」为标准并沉淀入角色资产库：`docs/art/character-library/standard-r1c1/`（`p02v2_r1c1_human-adventurer.pxo` 8,120 B / 1× 2,505 B / 2× 2,751 B / 对比板 111,393 B / meta.json；40×56、26×50、24 色、5 层、Pixelorama 编辑 2 px）；新增 `character-library/README.md`、`WORKFLOW.md`、`palette-p02v2.json`、`docs/art/tools/build_p02v2_standard.py`；`p02-spec.md` 升 v2.0（`p02-spec-v1.md` 存档、删除 v2 草案）、`style-guide.md` v2.0（§1.4/§2.2/§3/§4/§6）、D-025、TASKS、LICENSES、`p02-v2-analysis.md` Q7 订正已回写。自检：40×56、24 色全 ∈ 新 32 色角色板、alpha 0/255、2× 最近邻、`.pxo` 重开 5 层。未改 `src/`、`tests/`、`public/`、`scripts/`；未写 `src/assets/characters/`。下一步：按 `WORKFLOW.md` 做 R2A 第 1 行 C2–C6，与 R1C1 凑齐批 1（6 个）交 PR。



## 2026-12-24 · P-02 定稿 2.0 Round 1 交付（待审）

- **分支 / 基准**：`art/p-02-final-revision` / `c318660`（派单 69e3e14 不存在）；未动 P-05 分支（保留 claim 3c4aa70），P-05 量产暂缓。

- **交付**：`docs/art/p02-v2-analysis.md`、`docs/art/p02-spec.md v2.0`、`docs/art/p02-v2/src/*.pxo`（2，Pixelorama 实际编辑保存，5 层）、`docs/art/p02-v2/drafts/*.png`（1×+2×）、`docs/art/p02-v2/sample-compare.png`（98,553 B）、`docs/art/tools/build_p02v2_samples.py`、`docs/art/tools/pack_p02v2_pxo.py`；TASKS P-02 行/卡、DECISIONS D-025、LICENSES。

- **实测**：19 角色 6/6/7；bbox 150–225×232–304、躯干 126–192×220–291、色 10,861–19,239、网格 5–8/5–6 px；全图 alpha 0 50.30% / 255 0% / 半透明 49.70%。

- **结论**：需改规范 → 40×56 画布/主体 32×50/锚点 (20,55)/32 色共享角色色板(≤24/角色)/6 层 37 变体（Hair 8、Detail 6）推荐 A；像素硬规则维持。

- **样张**：a 13 色 1,137 B sha1 b25c5c36…；b 19 色 1,535 B sha1 59ffcdfc…；`.pxo` a 5,612 B 54e3d620… / b 6,427 B 8d77cda5…；1×/2× 验证、2× 2×2 最近邻。

- **下一步**：回信待总调度裁决 Q1–Q9；批准后 R2A 19 整身 → R2B 37 层变体 → 另派落盘；P-05 量产等 P-02 v2 批复。



## 2026-12-24 · T-017 · 大厅场景 v2（摇杆/交互键/3 视角行走动画/19 预设角色名册/坐标 v2）（实现，待验收）



- **范围**：`src/world/{scene,move,touch,anim}.ts`、`src/render/roster.ts`（新增）、`src/render/scene.ts`、`src/views/hall.ts`、`src/views/profile.ts`、`src/app.ts`、`src/domain/profile.ts`（charId）、`src/style.css`；测试 `tests/{scene,assets,anim,roster,app,profile,profilePanel,board}.test.ts`；e2e `scratch/t017-e2e/e2e_t017.py`。

- **验证**：`pnpm verify` 17 文件 227 用例；`dist/app.js` 62.63 kB / `dist/style.css` 12.95 kB；`pack_zip` zip 52,784 B / 10 files / unzipped 114,492 B / sha256 `4a608b8c…`；`audit_zip.py` 与官方 `audit_artifact.py` PASS 0 warning；hex 16/7；grep 0；http 0；`saveImageToPhotosAlbum` 字面 =1。e2e_t017（390×844 HTTP）：摇杆走位 180,470→223,470、facing side、移动帧变化；键盘 ArrowUp 到 y=244 nearBoard → 交互键 enabled/data-near=1/hint 显示；点交互键进任务大厅 8 卡；返回回出生点且交互键隐藏；`errs=[]`；截图 `out/t017-hall-390.png`、`out/t017-near-board-390.png`。

- **素材现状**：roster 目录与 P-09 场景未落盘 → 创建页空名册占位态、大厅走新 rect 代码占位（`HALL_V2_READY=false` + 道具尺寸守卫挡住 v1 素材）；美术落 main 后 rebase，名册自动出现，hall 改 true 复跑 e2e。

- **下一步**：T-017 验收；等 P-02 v3 / P-09 素材落盘后 rebase 收口；T-018 公告栏面板待本单合并后另派。



## 2026-12-24 · T-018 · 任务公告栏面板 v2（参考图 #2 结构 + P-10 槽位预留）（实现，待验收）



- **范围**：`src/views/board.ts`（overlay/三 Tab/筛选行/纸卡/空态/底部发布悬赏；原 list/detail/publish 与全部动作/存储/事件保留）、`src/style.css`（S3 面板 v2 段：hsl/rgba 占位皮肤 + 13 个 `--skin-*` P-10 槽位，源码无新增 hex）；测试 `tests/board.test.ts`（旧文案断言同步 + T-018 新增 9 例）、`tests/app.test.ts`（任务大厅→任务公告栏文案）；e2e `scratch/t018-e2e/e2e_t018.py`。

- **验证**：`pnpm verify` 17 文件 236 用例；`dist/app.js` 67.94 kB / `dist/style.css` 22.71 kB；`pack_zip` zip 56,167 B / 10 files / unzipped 129,554 B / sha256 `a555b339…`；`audit_zip.py` 与官方 `audit_artifact.py` PASS 0 warning；源码 style.css hex 7（dist css 72 = esbuild 转 hsl→hex）；grep localStorage/clipboard/execCommand 0；http 0；`saveImageToPhotosAlbum` 字面 1、`r.onclick=` 1。e2e_t018（390×844 HTTP）：大厅交互键开面板 → 三 Tab → 分类 代码 4/美工 4/全部 8 → 详情 → 接取 → 返回列表变已接取 → 关闭回大厅；`errs=[]`；截图 `out/t018-list-390.png`、`out/t018-mine-empty-390.png`、`out/t018-detail-390.png`、`out/t018-publish-390.png` 目检通过。

- **下一步**：T-018 验收合并；P-10 素材到位后另起换肤小 PR（只改 `:root --skin-*` 槽位）；T-017 素材收口仍待 P-02 v3 名册 / P-09 场景落盘。



- **P-02 v3 垂直样张（2026-12-24，D-026，分支 `art/p-02-v3-walk`，基准 main `a6a1f20`〔原 `192dbc1`，复核后 rebase〕）**：按用户预览反馈四点改角色系统为「19 定稿预设 + 3 视角×3 帧行走」，R2B 37 层取消。新增 `docs/art/p02-spec-v3.md`，`p02-spec.md` v2.0 标 R2B 部分已被取代；`DECISIONS.md` D-026。只交 `standard-r1c1` 样张：`standard-r1c1.pxo` 33,182 B（9 帧×5 层，Pixelorama v1.2.5-stable）、`sheet-1x.png` 120×168 5,442 B、`compare.png` 1440×900 185,201 B ≤300 KB、`meta.json` 4,213 B 追加 `walk`；2× `sheet.png` 240×336。自检：9 帧 bbox ⊆ x4..35/y5..54、第 55 行透明、24 色 ⊆ 32 色板、alpha 0/255、2× 2×2 最近邻、帧 0 = 已批准 R1C1 逐像素、每帧 5 层合成 = 1×。落库 `src/assets/characters/`：`roster.json`（12 角色）、12×`roster/<id>/front.png`（80×112，合计 30,720 B）、12×`meta.json`、`roster/standard-r1c1/sheet.png` + `meta.json`；新增角色=加目录+条目。未改业务代码/测试/文案、未改 `ref/`、未改 style-guide；未做 R2A 批 3 及其余 18 行走。**状态：待评审样张（PR #48：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/48）**；P-09 另分支 `art/p-09-scene-kit-v2`。

- **复核修正（2026-12-24，总调度 msg_f40969abe165）：背面 row1 stepA/B 补双腿交替行走（A 抬画面右脚 / B 抬画面左脚 2 px，裤脚/靴随动）+ 双臂 1 px 摆动 + 发尾 ±1 px；其余 8 帧逐像素未变（sheet diff 0）；重导 .pxo 33,182 B / sheet-1x.png 5,442 B / sheet.png 9,356 B / compare.png 185,201 B；rebase origin/main 至 `a6a1f20`（含 T-017/T-018），`pnpm verify` 17 文件 236 用例全绿，roster 自动发现路径不变。**



- **P-09 场景比例套件 v2（2026-12-24，分支 `art/p-09-scene-kit-v2`，基准 `a6a1f20`〔原 `192dbc1`，复审后 rebase〕，PR #50）**：概念复审通过后完成 4 项小修并落盘。① hall v3 氛围润色：2 盏壁挂火把（x136/222 暖晕）+ 护墙板小旗串 + 地板逐板明暗/木纹/节疤/钉头/接缝 + 左右窗格低对比斜向光斑（y184..288）+ PLAY_AREA 外环境道具（左木箱/木桶 x1..16 y197..236、右盆栽 x341..359 y198..236）；`hall.png` 720×1280 22,649 B 23 色 sha1 `05684416…` ≤80 KB。② `hall-mock-390.png` HUD 改「头像 + 昵称（标准人物）+ 职级（见习冒险者）」，移除金币/货币计数，右上保留「个人面板」，摇杆/交互键/提示保留；mock-390 27,105 B sha1 `1f7ddf85…`；`hall-mock.png` 53,470 B sha1 `54370049…`。③ 落盘 `src/assets/scenes/`：`guild-hall.png` 720×1280 22,649 B、`board.png` 152×192 2,210 B、`table.png` 128×56 890 B、`chair.png` 48×72 535 B、`rug.png` 224×128 1,250 B（同名替换 v1；`board-crest.png` 48×48 440 B 仍仅 `docs/art/p09/`）；旧 v1 替换记入 LICENSES。④ rebase `a6a1f20`（main T-017/T-018 在前），`pnpm verify` 17 文件 236 用例全绿。



## 2026-12-24 · T-019 · 大厅 v2 真素材收口（实现，待验收）



- **范围**：`src/render/scene.ts`（`HALL_V2_READY=true` + hall 尺寸守卫/抛错回退占位）、`src/render/roster.ts`（兼容 P-02 v3 真 meta：`displayName`/`walk`，缺 `name`/`tags` 时名字取 displayName、标签由 race/outfit/hair/job 合法枚举派生）、`tests/assets.test.ts`（真 hall 直贴 + 尺寸守卫/抛错回退 + y-sort 期望加 hall 层）、`tests/roster.test.ts`（真 meta 兼容用例）；e2e `scratch/t019-e2e/e2e_t019.py`。

- **验证**：`pnpm verify` 17 文件 239 用例；`dist/app.js` 133.64 kB / `dist/style.css` 22.71 kB；`pack_zip` zip 160,631 B / 36 files / unzipped 261,468 B / sha256 `877b67157ec6902046449497d9ec4276a70ac6bf0b2f371f406044c3ddb54d26`；`audit_zip.py` 与官方 `audit_artifact.py` PASS 36 files 0 warning；源码 style.css hex 7；`saveImageToPhotosAlbum` 字面 1；`localStorage` 0 / `http` 0。真素材 e2e（390×844 HTTP）：创建页 12 角色默认 standard-r1c1；r2a-r1c2 创建后 front 逐像素一致（opaque 4168 bad 0）且移动静止；standard 大厅真 hall 叠放正常；行走 down/up/right/left 各采 ≥3 帧，逐像素对比 sheet 帧全 match（含 flip 镜像）；靠近公告栏 pos 189,240 交互键 near=1 → 面板 8 卡 → 接取 → 关闭回大厅；`errs=[]`；截图 `out/t019-{create-roster,hall-stand,hall-near-board,walk-sheet}-390.png` 目检通过。

- **说明**：app.js 体积 133.64 kB 因 Vite lib 模式把 roster 的 `?url` 素材内联为 base64 data URL（12 front + 1 sheet）；zip 仍 160,631 B（平台上限 10 MiB）。P-10 换肤仍待素材。



## 2026-12-24 · T-020 · 大厅小修（底部黑边 + 摇杆常驻淡显）（实现，待验收）



- **范围**：`src/style.css`（`.scene` 暖深棕渐变底座、`.scene__frame` 底座压条 box-shadow、`.joystick` 常驻淡显/左下安全区/`is-idle`/`is-active` 加深）；`src/views/hall.ts`（摇杆初始 `is-idle`，落指切 `is-active`，松手切回 `is-idle` 并清空内联 left/top 回左下）；`tests/app.test.ts`（摇杆 class/内联复位断言 + 样式守卫新用例）。

- **验证**：verify 17 文件 240 用例；dist app.js 133.74 kB / style.css 23.10 kB；zip 160,785 B / 36 files / unzipped 261,953 B / sha256 `41d695c6175f10820514706b23954495652efa08ba5df2fa77b322c4f7130cf5`；audit_zip 与官方 audit PASS 0 warning；源码 hex 7；album 1；localStorage 0 / http 0。e2e `scratch/t020-e2e/e2e_t020.py`：390×844（背景渐变、frame 390×693 bottomGap 76、摇杆 idle opacity 0.28 → 落指 active 跟随并走位 180,470→180,433 → 松手回位；near 交互键与摇杆 overlap=false；面板 8 卡→关闭）与 360×640（满屏 bottomGap 0，底盘在屏内）均 `errs=[]`；截图 `out/t020-hall-390.png`、`t020-hall-360x640.png`、`t020-hall-near-390.png`、`t020-hall-390-rest.png` 目检通过。

- **下一步**：T-020 验收合并；P-10 换肤另派。



## 2026-12-24 · P-02 v3 批量第 1 批 · 6 个 3×3 行走 sheet（交付，待评审；PR #53：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/53）

- **分支 / 基准**：`art/p-02-v3-walk-batch1` / origin/main `63056a5`（已含 T-019 真素材收口与 T-020 大厅小修；未改业务代码）。

- **交付角色（6）**：R1C2 棕发马尾人类冒险者（`r2a-r1c2-human-ponytail-adventurer`）、R1C3 黑发蓝衣冒险者（`r2a-r1c3-blue-coat-adventurer`）、R1C4 金发精灵（绿披风）（`r2a-r1c4-elf-green-cloak`）、R1C5 矮人（棕胡须）（`r2a-r1c5-dwarf-brown-beard`）、R1C6 兽人（绿肤獠牙）（`r2a-r1c6-orc-red-loincloth`）、R2C1 棕发男冒险者（`r2a-r2c1-brown-hair-adventurer`）。

- **交付文件**：每个角色 `docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, meta.json}`（meta 追加 `walk` 块：帧序/frameBboxes/fps 8/loop [1,0,2,0]/palette/colors/sha1/export 说明）；`src/assets/characters/roster/<id>/{sheet.png 240×336, meta.json}`（`walkReady=true` + `walk` 块）；`src/assets/characters/roster.json` 6 条补 `sheet/sheetSize/sheet1x/sheetBytes/sheetSha1/walkReady=true`。`front.png` 与已批准 R2A 前视文件未动（sha1 不变）。

- **数字（每角色：.pxo / sheet-1x / roster sheet.png / compare / 色数）**：R1C2 31,592 B / 5,072 B / 8,072 B / 163,296 B / 22 色；R1C3 31,403 B / 4,996 B / 8,361 B / 176,627 B / 24 色；R1C4 32,274 B / 5,907 B / 8,150 B / 176,004 B / 24 色；R1C5 30,712 B / 5,588 B / 7,937 B / 143,487 B / 24 色；R1C6 32,307 B / 5,389 B / 8,631 B / 159,144 B / 24 色；R2C1 31,390 B / 5,089 B / 8,206 B / 175,811 B / 24 色；六角色合计 `.pxo` 189,678 B、`sheet-1x.png` 32,041 B、`roster/*/sheet.png` 49,357 B、`compare.png` 994,369 B。

- **行对比板**：`docs/art/character-library/r2a-row1-walk-compare.png`（1680×560，55,576 B；第 1 行 6 角色：标准 + 批 1 五角色，行内 3×3 walk 全部 walkReady）；`r2a-row2-walk-compare.png`（1680×560，22,084 B；C1 完成，C2–C6 标「待后续批次」）。

- **自检**：54 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行 alpha=0；alpha 仅 0/255；色数 r1c2 22、其余 24，均 ⊆ 32 色角色板（颜色均取自各角色 `palette_used`，未新增色）；2× sheet 严格 2×2 最近邻（1× 每个像素复制到 2×2）；每帧 5 层合成=1× tile；帧 0（正面待机）= 已批准 R2A 前视 1× 逐像素相同（5 层原样保留）；6 个 `.pxo` 均经 Pixelorama v1.2.5-stable `--spritesheet --frames 1-3|4-6|7-9 --scale 1` 从工程重开导出并拼 3×3，与自检 1× 逐像素一致（共 36 次 CLI 导出，含 2×）；`compare.png` 六张 143,487–176,627 B 均 ≤300 KB；`.pxo` 9 帧 ×5 层（线稿/底色/阴影/高光/道具）。

- **校验**：`pnpm verify` PASS（17 文件 240 用例，tsc + vitest + vite build）；`dist/app.js` 203.56 kB（gzip 115.12 kB）略增：6 张新 `sheet.png` 经 `?url` 内联 base64，属预期；`dist/style.css` 23.10 kB 未变。未改 `src/` 业务代码 / `tests/` / 文案 / `style-guide.md` / `ref/`；参考图只本地读取裁切，不入库不打包不描摹；P-05 仍冻结，未碰 P-10。

- **设计口径**：正面待机=已批准前视逐像素；正面/背面迈步=左右腿交替抬 2 px + 手臂 1 px 摆动（背面发尾 ±1 px，背部不画面部）；右侧迈步=前后脚跨 2–3 px + 手臂前后摆 1 px；左侧由引擎镜像；色板/比例/锚点/第 55 行透明沿用 v3 规格。

- **未做 / 下一步**：批 2（第 2 行 C2–C6，5 个）与批 3（第 3 行 7 个）行走 sheet 未开；等总调度/产品负责人复核本批后按序推进；P-10 UI 套件 v2 规格待派单。

## 2026-12-24 · P-09b 小修 · hall.png 去掉墙中央大盾徽（待评审；PR #54：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/54）
- **分支 / 基准**：`art/p-09b-hall-no-crest` / origin/main `74b59bb`（PR #53 已合并）。
- **改动**：按总调度 msg_b8fb8d15e7c5，移除 `hall.png` 墙中央大盾徽（含顶冠、两侧金色射线、小印），原处留空素灰泥；两侧蓝底金纹长旗、窗、两盏壁挂火把、旗串、地板光斑、角落木箱木桶盆栽、底部门垫徽全部保留；公告栏 `board.png` 盾徽成为唯一焦点，不再上下重复。
- **数字**：`docs/art/p09/hall.png` 720×1280 22,165 B 23 色 sha1 `55f501a74105df14caa727be559dac80025b33f3`（原 22,649 B `05684416…`；≤80 KB；alpha 全 255；2× 严格 2×2 最近邻；全色 ⊆ 32 色板）；`src/assets/scenes/guild-hall.png` 同字节；`hall-mock.png` 52,619 B `3c8e52beeb08448aeef8401bfdd96e597bb166e1`；`hall-mock-390.png` 26,690 B `c78a038896b708e3a54573c70298e8f9fbdb7cee`；`docs/art/p09/spec.md` 表格/设计说明/自检更新；其余 P-09 文件与字节未变。
- **自检**：1× 360×640 硬边绘制→2× NEAREST；2× 逐块相等；无板外色；hall 23 色；mock 仅合成预览。`pnpm verify` 17/240 通过（本次未改 src 代码/测试/文案/ref/）。
- **未做**：其余 P-09 内容不返工；未改其它场景文件。随 PR 待复核。

## 2026-12-24 · P-10 · UI 套件 v2 13 槽位（待评审；PR #55）

- **分支 / 基准**：`art/p-10-ui-kit-v2` / `origin/main` `f8d76b5`（含 P-09b PR #54）；PR #55 https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/55。
- **交付**：13 槽位 1× + @2x 落 `src/assets/ui/v2/`（26 PNG + `ui-kit.json`）；`docs/art/p10/{spec.md,palette-ui-v2.json,ui-kit-preview.png}`；生成脚本 `docs/art/tools/build_p10_ui_kit.py`。
- **尺寸 / 字节**：1×：panel-frame 48×48（732 B）、card-paper 48×48（368）、btn-gold 32×32（237）、btn-blue 32×32（232）、tab-on 48×20（204）、tab-off 48×20（214）、chip-on 40×16（195）、chip-off 40×16（203）、close-x 16×16（240）、crest 24×24（357）、cat-code 40×40（795）、cat-art 40×40（1,017）、icon-quill 16×16（239）；合计 5,033 B；@2x 合计 6,741 B；预览板 1440×1024 173,619 B ≤300 KB sha1 `51a61b657d906da44cd3077fad039c334623f964`。
- **色板**：24 色（std16 ⊆ palette-p02v2 std24 + supplement8）；`newColors=[]`；单件 5–19 色；并集 24 色 = 调色板；alpha 0/255、硬边零 AA。
- **九宫格 / 拉伸**：panel-frame/card-paper slice16（@2x 32）、btn-gold/btn-blue slice12（@2x 24）；四边中段恒色、fill 8 px 周期；tab/chip 仅水平拉伸；其余 fixed。脚本校验 `items 13 problems 0 ALL OK`。
- **设计**：原创像素重绘（木框金铆钉、米白纸卡卷角、金/蓝倒角按钮、金/深木页签 chip、金 X、P-09 自产盾徽 48→24 重采样、同族类别牌 cat-code 显示器/cat-art 调色盘+画笔、羽毛笔图标）；`ref/` 未入库/未描摹。
- **自检**：`pnpm verify` 17 文件 240 用例 PASS；`git diff --check` 通过；未改 src 代码/测试/文案/ref/style.css/其它资产；未部署。
- **状态**：待总调度复核合并；随后前端按 `ui-kit.json` 接线 13 槽位（@2x slice×2）。

## 2026-12-24 · T-021 · P-10 UI 套件换肤（13 槽位）（实现，待验收）

- **范围**：新增 `src/render/skin.ts`（manifest+glob `?url` 解析、@2x 优先、缺图回落、apply 加 `has-ui-skin`）；`src/main.ts` 启动接 `applyUiSkin()`；`src/style.css` 追加 T-021 换肤段（panel/card/btn 九宫格 border-image、tab/chip 水平拉伸、激活/按下/禁用 filter、has-ui-skin 隐藏占位像素画/✕、详情类别位）；`src/views/board.ts` 详情纸卡顶部新增 40×40 类别位 `.quest-detail__cat`；`tests/skin.test.ts` 8 例 + `tests/board.test.ts` 详情类别位断言。
- **关键修正**：首版 slice 用 manifest 1× 值 16/12，导致 @2x 木框中心填充混入内层金线、详情/发布页标题后出现大片黄块；改为源图像素口径 32/24（width 仍逻辑 16/12/8）后消失，截图复核通过。
- **验证**：verify 18 文件 248 用例；dist app.js 224.57 kB（13 张 @2x 内联 base64 属预期，+约 90 kB）/ style.css 27.39 kB；zip 286,377 B / 69 files / unzipped 429,546 B / sha256 `be513def67d19f9ea25ea4028a78e90ad27a61ee24d2fa4d97bf27b154acb3cd`；audit_zip 与官方 audit PASS 69 files 0 warning；album 1、onclick= 2、localStorage 0、http 0、源码 hex 7。e2e `scratch/t021-e2e/e2e_t021.py`：390×844 开面板 8 卡/我的委托空态/详情/发布/提交回列表/自己任务详情/关闭，13 变量非 none 且各组件 borderImageSource/背景为 data url；360×640 无横向溢出（doc/board scrollW 360==vw，overflowBtns=[]）；`errs=[]`。截图 4 张目检通过。
- **下一步**：T-021 验收合并；P-05 / P-08 待美术。

## 2026-12-24 · T-021 复审修正（同 PR #56）

- 标题带改浅象牙/浅金（>8:1）；发布表单改浅纸底深墨字+深棕描边+2px 金棕焦点+placeholder 55%；发布分类 chips 未选纸底/选中金底深字；页签/chips 选中深墨、未选浅象牙；空态话题段浅字。tests/skin.test.ts 增第 8 例；verify 18/248；e2e 390/360 复跑 `errs=[]`、无溢出；zip 286,377 B / 69 files / unzipped 429,546 B / sha256 `be513def67d19f9ea25ea4028a78e90ad27a61ee24d2fa4d97bf27b154acb3cd`；audit 双 PASS；重截 detail/publish/mine-empty 目检通过。

## 2026-12-24 · P-02 v3 批量第 2 批 · 5 个 3×3 行走 sheet（交付，待评审）；PR #57：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/57
- **分支 / 基准**：`art/p-02-v3-walk-batch2` / origin/main `01414ec`（含 P-10 UI 套件 v2 PR #55），rebase 至 `89ec09a`（含 T-021 换肤 PR #56）；未改业务代码。
- **交付角色（5）**：R2C2 黑长发女冒险者（`r2a-r2c2-long-black-hair-adventurer`）、R2C3 银发马尾女冒险者（`r2a-r2c3-silver-ponytail-adventurer`）、R2C4 金短发男冒险者（`r2a-r2c4-blond-short-hair-adventurer`）、R2C5 蓝围巾冒险者（`r2a-r2c5-blue-scarf-adventurer`）、R2C6 红围巾冒险者（`r2a-r2c6-red-scarf-adventurer`）。
- **交付文件**：每个角色 `docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, meta.json}`（meta 追加 `walk` 块：帧序/frameBboxes/fps 8/loop [1,0,2,0]/palette/colors/sha1/export 说明）；`src/assets/characters/roster/<id>/{sheet.png 240×336, meta.json}`（`walkReady=true` + `walk` 块）；`src/assets/characters/roster.json` 5 条补 `sheet/sheetSize/sheet1x/sheetBytes/sheetSha1/walkReady=true`。`front.png` 与已批准 R2A 前视文件未动（sha1 不变）。
- **数字（每角色：.pxo / sheet-1x / roster sheet.png / compare / 色数）**：R2C2 32,073 B / 5,714 B / 7,627 B / 169,474 B / 24 色；R2C3 31,588 B / 5,110 B / 7,868 B / 179,351 B / 24 色；R2C4 29,905 B / 4,438 B / 7,406 B / 150,887 B / 24 色；R2C5 30,765 B / 4,826 B / 7,349 B / 158,791 B / 24 色；R2C6 30,557 B / 5,071 B / 7,256 B / 155,402 B / 24 色；五角色合计 `.pxo` 154,888 B、`sheet-1x.png` 25,159 B、`roster/*/sheet.png` 37,506 B、`compare.png` 813,905 B。
- **行对比板**：`docs/art/character-library/r2a-row2-walk-compare.png` 更新为第 2 行 6 角色全量（1680×560，48,207 B；C1 批 1 + C2–C6 批 2 全部 walkReady）；`r2a-row1-walk-compare.png` 未变。
- **自检**：45 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行 alpha=0；alpha 仅 0/255；色数均 24，均 ⊆ 32 色角色板（颜色均取自各角色 `palette_used`，未新增色）；2× sheet 严格 2×2 最近邻（1× 每个像素复制到 2×2）；每帧 5 层合成=1× tile；帧 0（正面待机）= 已批准 R2A 前视 1× 逐像素相同（5 层原样保留）；5 个 `.pxo` 均经 Pixelorama v1.2.5-stable `--spritesheet --frames 1-3|4-6|7-9 --scale 1|2` 从工程重开导出并拼 3×3，与自检 1× 逐像素一致（共 30 次 CLI 导出）；`compare.png` 五张 150,887–179,351 B 均 ≤300 KB；`.pxo` 9 帧 ×5 层（线稿/底色/阴影/高光/道具）。
- **校验**：`pnpm verify` PASS（rebase 至 `89ec09a` 后复跑：18 文件 248 用例，tsc + vitest + vite build）；`dist/app.js` 278.01 kB（gzip 164.59 kB；含 T-021 13 张 UI skin @2x 与 12 张 roster `sheet.png` 内联 base64，属预期）、`dist/style.css` 27.39 kB。未改 `src/` 业务代码 / `tests/` / 文案 / `style-guide.md` / `ref/`；参考图只本地读取裁切，不入库不打包不描摹；P-05 仍冻结，未碰 P-10 文件。
- **设计口径**：正面待机=已批准前视逐像素；正面/背面迈步=左右腿交替抬 2 px + 手臂 1 px 摆动（背面发尾 ±1 px，背部不画面部）；右侧迈步=前后脚跨 2–3 px + 手臂前后摆 1 px；左侧由引擎镜像；色板/比例/锚点/第 55 行透明沿用 v3 规格。
- **未做 / 下一步**：第 3 行 7 个角色（批 3，需先补前视 R2A 与 roster 条目）未开；等总调度/产品负责人复核本批后按序推进。12/12 已有角色 walkReady（standard + 6 批 1 + 5 批 2）。

## 2026-12-24 · P-02 v3 批量第 3 批 · 第 3 行 7 角色前视+行走首次落盘（19/19，交付待评审）
- **分支 / 基准**：`art/p-02-v3-walk-batch3` / origin/main `664f183`（含 P-10 UI 套件 v2 PR #55、T-021 换肤；未改业务代码）。
- **交付角色（7，首次落盘）**：R3C1 蓝衣金边冒险者（`r2a-r3c1-blue-tunic-adventurer`）、R3C2 棕色皮甲冒险者（`r2a-r3c2-leather-armor-adventurer`）、R3C3 紫袍法师（`r2a-r3c3-purple-robe-mage`）、R3C4 银甲骑士（`r2a-r3c4-silver-plate-knight`）、R3C5 蓝甲长剑骑士（`r2a-r3c5-blue-knight-longsword`）、R3C6 蓝袍法杖法师（`r2a-r3c6-blue-robe-staff-mage`）、R3C7 绿兜帽弓手（`r2a-r3c7-green-hood-archer`）。
- **交付文件**：每角色 `docs/art/character-library/<id>/{<name>.pxo, <name>.png, <name>_2x.png, <name>_compare.png, <id>.pxo, sheet-1x.png, compare.png, meta.json}` + `src/assets/characters/roster/<id>/{front.png, sheet.png, meta.json}` + `roster.json` 新增 7 条（19/19 walkReady）；新增 `r2a-row3-compare.png`（1920×860 272,658 B）与 `r2a-row3-walk-compare.png`（1920×560 60,722 B）。
- **数字（每角色：色数/前视 bbox；前视 1×/2×/.pxo B；行走 .pxo/sheet-1x/roster sheet.png/compare B）**：R3C1 24 色/[7, 8, 33, 55]（前视 1,940/2,274/7,210 B；行走 31,874/6,160/7,635/173,239 B）；R3C2 24 色/[6, 7, 33, 55]（前视 2,322/2,541/7,699 B；行走 33,635/7,056/8,195/175,494 B）；R3C3 24 色/[6, 8, 33, 55]（前视 2,096/2,505/7,571 B；行走 33,793/6,954/8,370/179,974 B）；R3C4 24 色/[6, 8, 34, 55]（前视 2,169/2,252/7,335 B；行走 32,591/6,456/7,654/174,801 B）；R3C5 24 色/[4, 8, 36, 55]（前视 2,466/2,654/6,939 B；行走 35,065/7,727/8,801/143,365 B）；R3C6 24 色/[4, 8, 36, 55]（前视 2,293/2,669/7,925 B；行走 34,832/7,311/8,763/166,105 B）；R3C7 24 色/[5, 8, 35, 55]（前视 2,240/2,461/7,619 B；行走 33,232/6,679/7,923/160,473 B）。
- **合计**：前视 1× 15,526 B、2× 17,356 B、前视 `.pxo` 52,298 B、前视对比板 642,500 B；行走 `.pxo` 235,022 B、`sheet-1x.png` 48,343 B、roster `sheet.png` 57,341 B、`compare.png` 1,173,451 B；两份板 1920×860/1920×560。
- **前视自检**：7 张 40×56 RGBA、24 色 ⊆ 32 色板（取自各角色 `palette_used`）、bbox ⊆ x4..35/y5..54、第 55 行透明、无 AA；每角色 5 层 `.pxo`（线稿/底色/阴影/高光/道具）经 Pixelorama v1.2.5-stable 实际打开、在「高光」层用吸管取色并铅笔点 2 px 保存（C1 (15,25)/(24,25) `#B38670→#D0AE96`；C2 (12,23)/(26,23) `#A06C54→#D0AE96`；C3 (21,26)/(23,32) `#A06C54→#D0AE96`；C4 (15,25)/(24,25) `#B38670→#D0AE96`；C5 (25,20)/(21,21) `#B38670→#D0AE96`；C6 (15,21)/(20,23) `#B38670→#D0AE96`；C7 (17,29)/(18,29) `#A06C54→#D0AE96`）；CLI 导出 1×/2×，2× 严格 2×2 最近邻；前视对比板 7 张 920×500 目检通过。C5 前视裁边（剑/袖口 x2..37 → x4..35）同步重导并更新元数据哈希。
- **行走自检**：63 帧 bbox 全 ⊆ x4..35/y5..54、第 55 行 alpha=0；alpha 仅 0/255；色数均 24 ⊆ 32 色板；2× 严格 2×2 最近邻；每帧 5 层合成=1× tile；帧 0 = 本批已交付前视 1× 逐像素相同（5 层原样）；7 个 `.pxo` 经 Pixelorama v1.2.5-stable `--headless --spritesheet --frames 1-3|4-6|7-9 --scale 1|2` 逐行重开导出并拼 3×3，与自检 1× 逐像素一致；`check_roster_sheets.py` 19/19 flags=OK（正/背/侧迈步差异：C1 728/760/1208，C2 912/868/1396，C3 972/1064/1528，C4 920/920/1440，C5 832/808/1408，C6 692/864/1332，C7 672/756/1148；侧 A-B 800/872/1276/952/792/1020/800 px@2×）；`compare.png` 七张 140–176 KB 均 ≤300 KB。
- **校验**：`pnpm verify` PASS（18 文件 248 用例，tsc + vitest + vite build）；`dist/app.js` 389.59 kB（gzip 239.55 kB，19 张 roster `sheet.png` 经 `?url` 内联 base64 属预期）；`dist/style.css` 27.39 kB 未变。未改 `src/` 业务代码 / `tests/` / 文案 / `style-guide.md` / `ref/`；参考图只本地读取裁切，不入库不打包不描摹；P-05 仍冻结。
- **设计口径**：正面待机=前视逐像素；背面/侧面及迈步帧同 5 层拆分确定性重建；背面不画面部正面五官；迈步=左右腿交替抬 2 px + 自由手臂 1 px 摆动（持物臂/法杖/剑/弓按角色固定或分层处理）；长袍/披风下摆随步抬起 1 px；侧面脚跨 2–3 px + 手臂前后摆 1–2 px；左侧由引擎镜像。
- **未做 / 下一步**：19/19 角色（standard + 批 1 6 + 批 2 5 + 批 3 7）全部 walkReady；P-02 v3 行走批量完成，等总调度/产品负责人复核本批并合并；P-05 量产仍待规范放行。
## 2026-12-25 · P-02 v3 侧面修订 · 代表样张 3 个（r1c1 / r3c5 / r3c7，待总调度目检；分支 `art/p-02-side-views`，基准 main `1e6e9cf`）
- **背景 / 口径**：按用户侧面定稿 `ref/d9cd4091da0a326a959376dfadd12952.jpg`（本地只读，不入库/不打包/不描摹）重绘各角色 3×3 行走 sheet 的 row 2（朝右，左向仍由引擎 flip）；先交 3 个代表样张（空手 r1c1、长剑 r3c5、弓 r3c7）待目检，通过后立即补齐其余 16 个再开一张 PR。
- **改动范围**：仅 row 2 三帧（帧 6 侧待机 / 帧 7 迈步 A / 帧 8 迈步 B）；正面/背面 6 帧逐像素未动（1× 0 px）；帧 0 仍与已批准 `front.png` 逐像素一致。侧面 1× 逐像素重绘自侧面定稿并量化到已批准前视 24 色板；5 层 preedit `.pxo` → Pixelorama v1.2.5-stable 高光层 2 px 实改保存；迈步帧按前视配色重绘双腿/靴（近腿/远腿前后交替），并带动手/武器/发尾/披风/围巾随动。
- **数字（每角色：侧面 3 帧 bbox / 旧→新 1× 变化 px / 色数 / `.pxo` B / `sheet-1x.png` B / roster `sheet.png` B / `compare.png` B / `side-revision-compare.png` B）**：
  `standard-r1c1`：[[6, 5, 34, 55], [5, 5, 34, 55], [7, 5, 34, 55]] / 3,033 / 24 / 34,255 / 5,938 / 9,619 / 180,116 / 52,547
  `r2a-r3c5-blue-knight-longsword`：[[8, 8, 33, 55], [8, 8, 33, 55], [8, 8, 33, 55]] / 3,578 / 24 / 35,609 / 8,177 / 9,437 / 144,805 / 54,381
  `r2a-r3c7-green-hood-archer`：[[6, 8, 33, 55], [5, 8, 33, 55], [6, 8, 33, 55]] / 3,571 / 24 / 34,090 / 7,692 / 9,002 / 162,341 / 55,311
- **步态差异（2× 像素，全帧/腿区；括号 1×，阈值 全帧 ≥150、腿区 ≥80）**：
  r1c1 待机-A 944/620（236/155），待机-B 948/660（237/165），A-B 944/560（236/140）；
  r3c5 待机-A 908/636（227/159），待机-B 864/624（216/156），A-B 664/396（166/99）；
  r3c7 待机-A 1196/724（299/181），待机-B 1156/704（289/176），A-B 912/452（228/113）；
- **自检**：3 角色 24 色 ⊆ palette-p02v2 32 色板；alpha 仅 0/255；第 55 行透明；9 帧 bbox ⊆ x4..35/y5..54；2× 严格 2×2 最近邻；每帧 5 层合成=1×（`.pxo` 9 帧 × 5 层）；Pixelorama v1.2.5-stable CLI 从仓库 `.pxo` 逐行重开导出 1×/2× 与 `sheet-1x.png`/roster `sheet.png` 逐像素一致（`verify_pxo_exports.py` 3/3 OK）；`check_roster_sheets.py <verify-repo>` 19/19 flags=OK；`compare.png` 与 `side-revision-compare.png` 每张 ≤300 KB；行总览 `r2a-row1-walk-compare.png` / `r2a-row3-walk-compare.png` 已按新 sheet 重绘（row2 未动）。
- **未做 / 下一步**：其余 16 个角色侧面行未开，等总调度目检 3 个样张方向通过后一次补齐并开 1 张 PR；P-11 看板娘素材等侧面修订合并后再开新分支；P-05 仍冻结；未改业务代码/测试/文案/ref。

## 2026-12-25 · P-02 v3 侧面修订 · 全量 19 个补齐（r1c1–r3c7；分支 `art/p-02-side-views`，基准 main `1e6e9cf`，PR #60，待合并）
- **背景 / 放行**：3 个代表样张（r1c1/r3c5/r3c7）目检通过（总调度 `msg_3bdc0eb16edf`）；按放行要求把其余 16 个角色侧面行一次补齐在同一分支，并重绘 row1/row2/row3 行走总览板、更新 README/LICENSES/TASKS/PROGRESS/HANDOFF 与 meta。
- **口径**：仅重绘 3×3 行走 sheet 的 row 2（朝右；左向由引擎 flip）三帧（侧待机 = 参考姿态，迈步 A/B = 两腿前后交替 + 手/武器/发尾/披风/围巾随动）；正面/背面 6 帧逐像素未动（1× 0 px）；帧 0 仍与已批准 `front.png` 逐像素一致。侧面 1× 逐像素重绘自 `ref/d9cd4091da0a326a959376dfadd12952.jpg`（本地只读，不入库/不打包/不描摹），配色量化到各角色已批准前视 24 色板。
- **数字（每角色：侧面 3 帧 bbox / 旧→新 1× 变化 px / 色数 / `.pxo` B / `sheet-1x.png` B / roster `sheet.png` B / `compare.png` B / `side-revision-compare.png` B）**：
  `r1c1` `standard-r1c1`：[[6, 5, 34, 55], [5, 5, 34, 55], [7, 5, 34, 55]] / 3,033 / 24 / 34,255 / 5,938 / 9,619 / 180,116 / 52,547
  `r1c2` `r2a-r1c2-human-ponytail-adventurer`：[[5, 5, 35, 55], [4, 5, 35, 55], [6, 5, 35, 55]] / 3,094 / 22 / 33,273 / 5,931 / 9,108 / 165,117 / 52,535
  `r1c3` `r2a-r1c3-blue-coat-adventurer`：[[6, 6, 33, 55], [5, 6, 33, 55], [7, 6, 33, 55]] / 3,118 / 24 / 31,799 / 5,304 / 8,767 / 177,609 / 50,285
  `r1c4` `r2a-r1c4-elf-green-cloak`：[[6, 7, 33, 55], [5, 7, 33, 55], [7, 7, 33, 55]] / 3,393 / 24 / 33,888 / 6,906 / 9,289 / 178,026 / 53,689
  `r1c5` `r2a-r1c5-dwarf-brown-beard`：[[10, 19, 31, 55], [9, 19, 31, 55], [11, 19, 31, 55]] / 2,556 / 24 / 31,864 / 6,206 / 8,749 / 145,112 / 51,100
  `r1c6` `r2a-r1c6-orc-red-loincloth`：[[9, 9, 31, 55], [8, 9, 31, 55], [9, 9, 31, 55]] / 2,995 / 24 / 33,023 / 5,809 / 9,208 / 160,353 / 51,842
  `r2c1` `r2a-r2c1-brown-hair-adventurer`：[[7, 7, 33, 55], [6, 7, 33, 55], [8, 7, 33, 55]] / 3,191 / 24 / 32,281 / 5,736 / 9,054 / 177,144 / 52,135
  `r2c2` `r2a-r2c2-long-black-hair-adventurer`：[[6, 6, 35, 55], [5, 6, 35, 55], [7, 6, 35, 55]] / 3,518 / 24 / 32,640 / 6,277 / 8,342 / 170,745 / 51,954
  `r2c3` `r2a-r2c3-silver-ponytail-adventurer`：[[5, 6, 35, 55], [4, 6, 35, 55], [5, 6, 35, 55]] / 3,220 / 24 / 32,901 / 5,991 / 8,909 / 181,145 / 52,636
  `r2c4` `r2a-r2c4-blond-short-hair-adventurer`：[[10, 9, 30, 55], [9, 9, 30, 55], [11, 9, 30, 55]] / 2,950 / 24 / 30,311 / 4,812 / 7,942 / 152,033 / 50,217
  `r2c5` `r2a-r2c5-blue-scarf-adventurer`：[[7, 7, 33, 55], [6, 7, 33, 55], [8, 7, 33, 55]] / 3,311 / 24 / 31,279 / 5,308 / 8,087 / 160,086 / 51,416
  `r2c6` `r2a-r2c6-red-scarf-adventurer`：[[7, 6, 33, 55], [6, 6, 33, 55], [8, 6, 33, 55]] / 3,339 / 24 / 31,409 / 5,808 / 8,112 / 157,155 / 52,180
  `r3c1` `r2a-r3c1-blue-tunic-adventurer`：[[10, 8, 31, 55], [9, 8, 31, 55], [11, 8, 31, 55]] / 3,104 / 24 / 32,216 / 6,380 / 8,021 / 174,374 / 50,300
  `r3c2` `r2a-r3c2-leather-armor-adventurer`：[[8, 7, 31, 55], [7, 7, 31, 55], [9, 7, 31, 55]] / 3,276 / 24 / 34,300 / 7,492 / 8,751 / 176,502 / 50,668
  `r3c3` `r2a-r3c3-purple-robe-mage`：[[10, 8, 31, 55], [9, 8, 31, 55], [11, 8, 31, 55]] / 3,386 / 24 / 34,028 / 7,032 / 8,545 / 180,173 / 50,367
  `r3c4` `r2a-r3c4-silver-plate-knight`：[[10, 8, 30, 55], [9, 8, 30, 55], [10, 8, 30, 55]] / 3,268 / 24 / 32,743 / 6,796 / 8,130 / 175,962 / 51,188
  `r3c5` `r2a-r3c5-blue-knight-longsword`：[[8, 8, 33, 55], [8, 8, 33, 55], [8, 8, 33, 55]] / 3,578 / 24 / 35,609 / 8,177 / 9,437 / 144,805 / 54,381
  `r3c6` `r2a-r3c6-blue-robe-staff-mage`：[[6, 8, 35, 55], [5, 8, 35, 55], [7, 8, 35, 55]] / 3,773 / 24 / 35,166 / 7,795 / 9,456 / 167,188 / 53,573
  `r3c7` `r2a-r3c7-green-hood-archer`：[[6, 8, 33, 55], [5, 8, 33, 55], [6, 8, 33, 55]] / 3,571 / 24 / 34,090 / 7,692 / 9,002 / 162,341 / 55,311
- **步态差异（2× 像素，全帧/腿区；括号 1×，阈值 全帧 ≥150、腿区 ≥80，1× 亦全部达标）**：
  r1c1 待机-A 944/620（236/155），待机-B 948/660（237/165），A-B 944/560（236/140）；
  r1c2 待机-A 1272/720（318/180），待机-B 1220/740（305/185），A-B 1132/492（283/123）；
  r1c3 待机-A 844/536（211/134），待机-B 792/520（198/130），A-B 740/376（185/94）；
  r1c4 待机-A 1148/604（287/151），待机-B 1064/612（266/153），A-B 1188/612（297/153）；
  r1c5 待机-A 964/672（241/168），待机-B 888/640（222/160），A-B 884/540（221/135）；
  r1c6 待机-A 884/568（221/142），待机-B 888/600（222/150），A-B 800/456（200/114）；
  r2c1 待机-A 892/520（223/130），待机-B 876/540（219/135），A-B 880/424（220/106）；
  r2c2 待机-A 1096/608（274/152），待机-B 1076/644（269/161），A-B 1080/492（270/123）；
  r2c3 待机-A 960/532（240/133），待机-B 928/564（232/141），A-B 960/424（240/106）；
  r2c4 待机-A 772/536（193/134），待机-B 756/532（189/133），A-B 744/440（186/110）；
  r2c5 待机-A 1064/600（266/150），待机-B 1040/604（260/151），A-B 964/420（241/105）；
  r2c6 待机-A 940/544（235/136），待机-B 924/548（231/137），A-B 904/424（226/106）；
  r3c1 待机-A 712/504（178/126），待机-B 708/512（177/128），A-B 684/444（171/111）；
  r3c2 待机-A 732/452（183/113），待机-B 748/492（187/123），A-B 668/372（167/93）；
  r3c3 待机-A 704/520（176/130），待机-B 640/464（160/116），A-B 640/380（160/95）；
  r3c4 待机-A 936/680（234/170），待机-B 984/740（246/185），A-B 792/464（198/116）；
  r3c5 待机-A 908/636（227/159），待机-B 864/624（216/156），A-B 664/396（166/99）；
  r3c6 待机-A 812/352（203/88），待机-B 840/416（210/104），A-B 928/400（232/100）；
  r3c7 待机-A 1196/724（299/181），待机-B 1156/704（289/176），A-B 912/452（228/113）；
- **文件 / 元数据**：19 角色 `.pxo`（9 帧 × 5 层）与 `sheet-1x.png`、`compare.png`、`side-revision-compare.png`、roster `sheet.png`（240×336）全部同步；`docs/art/character-library/README.md` 换成全量 19 表；新增 `r2a-row2-walk-compare.png`（第 2 行 6 角色全量 54,290 B）并重绘 `r2a-row1-walk-compare.png`（60,705 B）/ `r2a-row3-walk-compare.png`（66,388 B）；`docs/art/LICENSES.md` 追加 19 角色侧面修订来源与文件 sha1；`docs/TASKS.md` P-02 行/卡更新为 19/19 已补齐待 PR；`src/assets/characters/roster.json` 19 条 `sheetBytes/sheetSha1` 同步（front.png/roster 结构未动）。
- **自检**：24 色 ⊆ palette-p02v2 32 色板（r1c2 22 色、其余 24 色）；alpha 仅 0/255；第 55 行透明；9 帧 bbox ⊆ x4..35/y5..54；2× 严格 2×2 最近邻；每帧 5 层合成=1×；Pixelorama v1.2.5-stable CLI 从仓库 `.pxo` 逐行重开导出 1×/2× 与 `sheet-1x.png`/roster `sheet.png` 逐像素一致（19/19 `px equal`）；`check_roster_sheets.py` 19/19 flags=OK；`compare.png` 145,112–181,145 B、`side-revision-compare.png` 50,217–55,311 B，均 ≤300 KB；`pnpm verify` 18 文件 248 用例 PASS（见提交说明/PR）。
- **未做 / 下一步**：PR #60 已开（base main `1e6e9cf`，待合并）并回信总调度；PR 合并后立即从新 main 切 `art/p-11-receptionist` 做 P-11 看板娘三段式；P-05 仍冻结；未改业务代码/测试/文案/ref。

## 2026-12-25 · P-11 · 公会看板娘素材（立绘抠图 + 40×56 像素正/侧/待机，待复核；分支 `art/p-11-receptionist`，基准 main `8f50b66`，PR #62）

- **状态**：已从最新 main `8f50b66` 切分支落盘并自检通过，PR #62 待总调度复核/合并。
- **交付**：`src/assets/npc/receptionist/{portrait.png,front.png,side.png,idle.png,meta.json}`；`docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,portrait-check.png,meta.json,spec.md}`。
- **数字**：立绘 1024×1536 RGBA 407,751 B（≤600 KB）138 色 alpha 0/255 opaque 434,999 px（27.66%）bbox (239,15)–(915,1526)，边缘亮中性灰白 0 / 过亮 0；像素 40×56、锚点 (20,55)、第 55 行透明，bbox front (4,5)-(33,54) / side (4,5)-(34,54)，18 色 ⊆ palette-p02v2 未新增；`front.png` 80×112 1,574 B / `side.png` 80×112 1,491 B / `idle.png` 160×112 两帧 1,931 B；1× `front-1x` 1,399 B / `side-1x` 1,410 B / `idle-1x` 1,639 B；待机 A/B 差异 22 px 限眼部 (15,17)-(24,20)，fps 4 / 250 ms / loop；`.pxo` 5 层×2 帧 8,930 B；对比板 165,601 B、立绘检查板 351,367 B。
- **自检**：像素 PIL/numpy 断言全 PASS；Pixelorama v1.2.5-stable CLI 重开 `.pxo` 导出 1×/2× 与入库 `idle-1x.png`/`idle.png`/`front-1x.png`/`front.png` 逐像素一致（帧 1 = front）；`pnpm verify` 18 文件 248 用例 PASS；`check_roster_sheets.py` 不适用（未改名册）。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p11/{pix_v3.py,pix_side.py,pix_final.py,p11_pxo.py,make_p11_boards.py,make_meta_p11.py}`（不入库）；参考 `ref/看板娘.jpg`、`ref/看板娘像素.jpg` 仅本地只读，未复制/未打包/未入库；`.pxo` 5 层×2 帧（底色/阴影/高光/发饰或围裙/线稿）可重开逐帧改。
- **未做 / 下一步**：未改 `src/` 业务代码/测试/文案/`src/style.css`/其它 P-0x 素材/`ref/`；未部署；P-05 量产仍冻结；PR #62 复核通过合并后 P-11 结项，运行时接线由前端按 T-023 另开任务。


## 2026-12-25 · P-11b · 看板娘像素稿严格重绘（参考 v2，待复核；分支 `art/p-11b-receptionist-redraw`，基准 main `90f0253`，PR #65）

- **状态**：按 `ref/看板娘像素参考-v2.jpg` 重绘完成并自检通过；PR #65 待总调度/产品负责人复核。旧 P-11 交付保留不删（main `e163a7c`/PR #62），对比板新旧同框；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-art11b`（已 `pnpm install --frozen-lockfile`），未动主 checkout 与其它 worktree。
- **交付**：`src/assets/npc/receptionist/{front.png,side.png,idle.png,meta.json}`（`portrait.png` 未动）；`docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,meta.json,spec.md}`（`portrait-check.png` 未动）；台账 `docs/TASKS.md`、`docs/art/LICENSES.md`、`PROGRESS.md`、`HANDOFF.md`、`README.md` 已登记。
- **数字**：2× front 1,694 B / side 1,608 B / idle 2,071 B；1× front-1x 1,531 B / side-1x 1,512 B / idle-1x 1,774 B；`.pxo` 5 层×2 帧 8,935 B；对比板 1520×1170 404,711 B；meta 6,713 B；spec 10,624 B。bbox 1× front (5,5)-(34,54)、side (5,5)-(33,54)；锚点 (20,55)、第 55 行透明；18 色 ⊆ palette-p02v2 未新增；idle A/B 差异 32 px bbox (14,18)-(26,22) 仅眼部；fps 4 / 250 ms / loop。
- **参考 v2 还原**：2px 弧形深棕发带 + 脑后左侧蝴蝶结/垂带；中分刘海 + 两鬓长发垂胸、侧面发尾到腰后；4×5 深棕大眼 + 1px 高光（几乎无眼白）、小嘴、腮红；白立领衬衫 + 棕领结；白泡袖→奶油袖口→棕腕带→手；束腰金方扣 + 左胯金扣小包；围裙十字/U 纹；双层裙 + 浅米滚边 + 荷叶边；短靴翻边/窄管/外扩鞋头/深鞋底。
- **自检**：像素断言全 PASS；Pixelorama v1.2.5-stable CLI 重开 `.pxo` 导出 1×/2× 与 `idle-1x.png`/`idle.png` 逐像素一致（帧 1 = front、帧 2 = idle 帧 B，均 0 差异）；`pnpm verify` 20 文件 276 用例 PASS；`check_roster_sheets.py` 不适用。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p11b/{pix_new.py,pix_side_new.py,build_p11b.py,make_board_p11b.py,make_meta_p11b.py,update_ledgers_p11b.py}` + `scratch/p11/p11_pxo.py`（不入库）；参考图仅在主仓库 `ref/` 只读，未复制/未打包/未入库。
- **未做 / 下一步**：未改 `src/` 业务代码/测试/文案/`src/style.css`/其它 P-0x 素材/`ref/`；未部署；P-05 量产仍冻结；PR #65 复核通过合并后 P-11b 结项，P-11 旧稿继续保留于历史与对比板。


## 2026-12-28 · P-11c · 看板娘像素稿严格对位版 + r2 面部轮廓圆化（参考 v2 16px 原生块逐格抽取；分支 `art/p-11c-receptionist-trace`，基准 main `f00a32d`，PR #66）

- **状态**：按产品负责人 2026-12-28「需要严格对位版，授权操作」完成严格对位重做并自检通过；同日按反馈「优化面部轮廓，使更贴近参考图圆形面部轮廓」完成 r2 圆化（front/side 各 8 px）并重检；PR #66 待复核（同一分支追加）。P-11b 已合并 main（PR #65 → `7b9db89`）；P-11/P-11b 交付保留历史不删；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-art11c`（`pnpm install --frozen-lockfile`），未动主 checkout/其它 worktree/`ref/`。
- **方法**：参考 1536×1024 = 96×64 个 16px 块；每块内部 10×10 中位色 → 连通域去棋盘假透明 → 原生 front 29×54 / side 28×54；按主体 ≤32×50 规范面积占优采样到 front 27×50 / side 26×50（不整图缩放/不裁切）；18 色板 + 外轮廓 `#080606` + 金扣 `#D9A94E`；x0=6/y0=5，锚点 (20,55)，第 55 行透明。blink 仅双眼框填 `#EEDFCD` + 2px 闭眼线。r2 面部圆化：正面额头两角/下颌两角压暗、右下颌角 `#412923`、下巴墨线 9→7 px；侧面下颌两端压暗、补一层下巴肤色、`row20 x17..20` 墨线包圆下巴（x19/x20 纳入 mask）；face 改动 front 8 px / side 8 px，bbox/18 色/idle diff/眼睛框不变。
- **交付**：`src/assets/npc/receptionist/{front.png,side.png,idle.png,meta.json}`（`portrait.png` 未改）；`docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,meta.json,spec.md}`（`portrait-check.png` 未改）；`docs/TASKS.md`、`docs/art/LICENSES.md`、`PROGRESS.md`、`HANDOFF.md`、`README.md` 已登记。
- **数字**：2× front 2,297 B / side 1,950 B / idle 2,762 B；1× front-1x 2,171 B / side-1x 1,820 B / idle-1x 2,429 B；`.pxo` 5 层×2 帧 10,387 B（`0c68a0b0…`）；对比板 1520×1170 368,940 B（`94725a20…`）；meta 9,574 B（`7a1a633b…`）；spec 15,207 B（`01f5534a…`）。bbox 1× front (6,5)-(32,54)、side (6,5)-(31,54)；18 色 ⊆ palette-p02v2 未新增；idle A/B 差异 19 px bbox (15,19)-(25,22) 仅眼部；fps 4/250 ms/loop。
- **自检**：像素断言全 PASS（含 r2 面部 front/side 各 8 px 后 bbox/18 色/idle diff 19px 不变）；Pixelorama v1.2.5-stable CLI 重开 `.pxo` 导出 1×/2× 与 `idle-1x.png`/`idle.png` 逐像素一致（帧 1=`front`、帧 2=idle 帧 B，均 0 差异）；`pnpm verify` 20 文件 276 用例 PASS；`check_roster_sheets.py` 不适用。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p11c/{build_p11c.py,make_board_p11c.py,update_ledgers_r2.py,stats.json}`（不入库；r2 在 build_p11c.py `refine_face()` 固化）；参考图仅主仓库 `ref/` 只读，未复制/未打包/未入库。
- **未做 / 下一步**：未改 `src/` 业务代码/测试/文案/`src/style.css`/其它 P-0x 素材/`ref/`；未部署；P-05 量产仍冻结；PR #66 复核合并后 P-11c 结项，P-11b 旧稿保留于 main 历史与对比板。

## 2026-12-28 · P-12 · 待机/入场界面 + 个人面板像素素材套件（待复核；分支 `art/p-12-guild-waiting-profile`，基准 main `ae41293`，PR #71：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/71）

- **状态**：按总调度 handoff `msg_2ad27a3d0783` 完成交付并自检通过，待总调度/产品负责人复核；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-art12`，主 checkout/其它 worktree 未动。
- **交付**：`src/assets/ui/waiting/{loading-bg,bar-frame,bar-fill,btn-blue-gold,guild-crest}*.png` + `kit.json`；`src/assets/ui/profile/{panel-frame,avatar-frame,divider,icon-scroll,icon-shield}*.png`（10 件 1× + 9 件 @2x + kit，共 563,504 B）；`docs/art/p12/{loading-profile-compare.png,spec.md,palette-p12.json,verify_assets.py}` + 10 个 `.pxo`；`docs/art/LICENSES.md`、`docs/TASKS.md`、`PROGRESS.md`、`HANDOFF.md` 已登记。
- **数字**：`loading-bg.png` 540×980 540,628 B `df864723…`（参考右半 `(810,18)–(1350,998)` 裁切，y≥705 重绘木地板清理烘焙 UI，新绘 16px 金框/角花；101,717 色 alpha 全 255）；矢量 UI 23 色 ⊆ `palette-p12`，alpha 0/255；`bar-frame` 96×24 slice 8 / @2x 192×48；`bar-fill` 96×24 slice 8；`btn-blue-gold` 128×44 slice 16 / @2x 256×88；`guild-crest` 96×96 / @2x 192×192；`panel-frame` 96×96 slice 32 / @2x 192×192；`avatar-frame` 96×96 slice 24 透明中心 / @2x 192×192；`divider` 192×16 repeat-x 无缝 / @2x 384×32；`icon-scroll` 32×32 / @2x 64×64；`icon-shield` 48×48 / @2x 96×96；`kit.json` 7,343 B `556d0518…`；对照板 2000×1540 1,212,785 B `5e8ee66e…`；10 个 `.pxo` 合计 948,998 B；spec 15,396 B `6623cf30…`。
- **自检**：`verify_assets.py` PASS（kit/尺寸/alpha/@2x 严格最近邻/23 色板/九宫格拉伸方向边条恒定/divider x=0↔191 接缝/loading-bg 净化区无烘焙 UI 色/10 `.pxo` round-trip）；Pixelorama v1.2.5-stable CLI 重开 10 `.pxo` × 1×/2× = 20/20 与仓库 PNG 逐像素一致；`pnpm verify` 21 文件 230 用例 PASS；`pack_zip` 120 文件 1,520,570 B（sha256 `3e73618a…`，解压 1,809,365 B）；`audit_zip` PASS 0 warning；对照板/mock 目检无排版重叠、文字可读、底部净化无残字。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p12/{build_p12.py,parts_p12.py,parts2_p12.py,export_p12.py,make_p12_board.py,stats.json}`（不入库）；参考 `ref/冒险者公会待机与个人面板参考.jpg` 只读、未入库/未打包；`.pxo` 可在 Pixelorama 重开改层。
- **未做 / 下一步**：未改 `src/` 业务代码/`src/style.css`/测试/`ref/`；未部署；P-12 合并后由 T-028 前端接入待机/个人面板，T-027 并行互不依赖。

## 2026-12-28 · T-028 · 接入 P-12 素材：待机/入场界面 + 个人面板重做（REVIEW；分支 `feat/t-028-waiting-profile`，基准 main `7b7a549`）

- **状态**：按总调度 handoff `msg_4dc0b99e9b17` 实现/验证完成，待验收与 PR 合并；基准 `origin/main 7b7a549`（含 T-027 PR #70 与 P-12 PR #71），认领 commit `79ee3c2`；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t028`，未改 `src/assets/**`、`docs/art/**`、`ref/`、业务存储/构建配置，不部署/不送审。
- **实现**：`src/render/p12.ts`（kit `import.meta.glob`、运行时相对 URL、DPR≥2 选 @2x + 双倍 slice、缺失返回 null/CSS 兜底、`applyP12Skin` 写 `--p12-*` 与 `has-p12`）；`src/views/waiting.ts`（`<main class="waiting" data-view="waiting" data-ready data-progress>`、`loading-bg.png` 540×980 主视觉、深海军蓝硬边底、顶部 `safe-area+56px`、进度条九宫格 950ms / reduced-motion 100%、完成后 `.p12-btn[data-action="enter-guild"]` + 任意位置继续、完成前不跳过、防重）；`src/app.ts`（`skipWaiting?`/`waitingDurationMs?` 测试开关、`Session.waitingShown` 单次标记、已有 profile 与创建成功统一 `enterGuild`→`showWaiting`→`showHall`，`showHall` 不重复待机）；`src/views/profile.ts`（P-12 九宫格面板/盾徽页头/头像框叠真实立绘/分隔线/`adventureRank`+确定性 `adventureExp` EXP 条/两个卷轴区块与空态/`.p12-btn` 返回）；`src/style.css` 追加 T-028 段（全 hsl/rgba/var，hex 仍 8 处/7 distinct）。
- **测试 / 数字**：`pnpm verify` 24 文件 242 用例 PASS（新增 `tests/p12.test.ts` 3 例、`tests/waiting.test.ts` 5 例；同步 `tests/app.test.ts`/`tests/profilePanel.test.ts`）；`dist/app.js` 444,476 B（gzip 262.42 kB）/ `dist/style.css` 66,999 B（gzip 12.25 kB）；`pack_zip` → zip 1,526,366 B / 120 files / unzipped 1,833,145 B / sha256 `715b25a4a4b95cfcec6900f0bbbb39f2b32cadc0547d9544ee04de3cb6c56c8f`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 120 files 0 warning；守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`/dist `new Image(`=0；源码 `src/style.css` hex 8 处/7 distinct 未新增。
- **e2e**：`scratch/t028-e2e/e2e_t028.py`（headless Edge + HTTP dist + 持久化 xhs mock；390×844 与 360×640 各 20 张截图 `scratch/t028-e2e/out/t028-*.png`，`errs=[]`）：创建角色→待机 loading（点击不跳过）→ready→点任意非按钮进大厅；刷新已有角色→待机 loading/ready→点按钮进大厅；公告栏/个人面板返回大厅无待机；空态/已发布个人面板（面板宽 358.8/331.2、九宫格/头像框/分隔线/卷轴、EXP `0 / 100`、任务行 1 条、纵向滚动到返回按钮）；T-025/T-026/T-027 回归全通；目检通过（待机主视觉完整、不遮看板娘/公告板；个人面板清晰）。
- **未做 / 下一步**：不部署、不送审；PR 待总调度/产品负责人验收合并。真机待确认：@2x 贴图 DPR 清晰度/性能、原生顶栏高度/安全区、950ms 进度动画观感、既有相册/发帖流程。


## 2026-12-28 · T-029 · 待机界面排版/文案修正 + 看板娘立绘对话按新参考图优化（REVIEW；分支 `feat/t-029-waiting-dialog`，基准 main `7ee8ada`）

- **状态**：按总调度 handoff `msg_bd217a06fe61` 实现/验证完成，状态 REVIEW，待验收与 PR 合并；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t029`；不改 `src/assets/**`、`docs/art/**`、`ref/`、存储逻辑/构建配置，不部署/不送审。
- **实现**：`src/views/waiting.ts` 初始 `setProgress(0)`、ready 清空状态文字 + `aria-label="公会已就绪"`、提示 `aria-hidden="false"`；`src/style.css` 追加 T-029 段：`.waiting__ui` 底部锚定 flex column（状态 20+8→bar 24→14→按钮≥44→8→提示），状态/提示透明无边框仅硬边文字阴影，ready 状态占位隐藏、提示 `waiting-blink`（reduced-motion 关闭）；`.npc-dialog` 半透明 `rgba(6,8,22,.74)` 暗幕露出大厅 + veil .4；人物卡 `min(48vw,200px)`/62、头像 48 `portrait.png` 头肩特写（width 218%/height auto/left -59%/top -8%，含完整头顶/领结/肩部）、关闭 48；立绘真实原图 contain（390 高约 62–63% 视口、中心约 43%，360 等比缩小不压名字牌）；右栏 4 主 ≥48 + 2 次 70% 宽 ≥44，16×16 多色图标（40+ rect、2–4 色），底部对话框 + 「看板娘 · 艾琳」+ ▼；`src/views/npcDialog.ts` 新 `NPC_TOPICS`（`tier`/新文案/顺序）、新欢迎语、`formatNpcName`/`cardName`、16×16 图标矩阵；全 hsl/rgba/var，hex 仍 8 处/7 distinct。
- **测试 / 数字**：`pnpm verify` 24 文件 244 用例 PASS（更新 `tests/npcDialog.test.ts`/`tests/waiting.test.ts`/`tests/app.test.ts`，`tests/pixel.test.ts` 增 T-029 样式断言）；`dist/app.js` 446,389 B（gzip 262.92 kB）/ `dist/style.css` 72,232 B（gzip 13.13 kB）；`pack_zip` → zip 1,527,717 B / 120 files / unzipped 1,840,291 B / sha256 `a52393691990263400e773651643c2cb91d46b034aa990c1dfbf34537b5b8cc0`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 120 files 0 warning；dist 守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`/`new Image(`=0。
- **e2e**：`scratch/t029-e2e/e2e_t029.py`（headless Edge + HTTP dist + 持久化 xhs mock）：390×844、360×640 各 20 张 + 320×568 待机 2 张（`scratch/t029-e2e/out/t029-*.png`，`errs=[]`）；待机相邻元素 gap≥8/无重叠/无边框/ready 隐藏状态与提示闪烁/无溢出；对话暗幕透明、人物卡/关闭 48、立绘比例位置、4 主+2 次/70%/图标 16×16 多色/▼/对比度/无溢出；T-025/T-026/T-027/T-028 回归全通；目检通过。
- **未做 / 下一步**：PR 待验收合并；真机确认半透明暗幕与立绘亮度对比、safe-area/原生顶栏、320×568 清晰度、既有相册/发帖流程；不部署/不送审。若需背景砖墙/彩窗/火把或头像精确裁切进一步贴近参考，由像素美术师另开任务，前端不自行改素材。

- **复核修正（PR #74）**：人物卡头像由 `object-fit:cover/50% 4%` 改为 `width:218%; height:auto; left:-59%; top:-8%; max-width:none` 头肩特写（完整头顶/脸/头发/领结/肩部，不裁额头）；`tests/pixel.test.ts` 与 e2e 增裁切比例/偏移断言；重跑 `pnpm verify` 24/244、e2e 390/360/320 全通并重截对话三态目检；`dist/style.css` 72,232 B、zip 1,527,717 B、sha256 `a5239369d10898ff45f113c7d30452692b0f3f28202d968a90b395b7a7e79f8e`。
