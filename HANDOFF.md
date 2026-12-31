## 2026-12-31 · 总调度（T-033 最近委托轻量索引，PR #88 → `da091c1`）

- **改动**：新增 `src/domain/recentQuests.ts`（`RECENT_BOARD=1` / `RECENT_PERIOD="all"` / `RECENT_LIMIT=5` / 15 分钟槽分数编码解码 / 前 5 条构建 / 时间格式化）；`src/platform/xhs.ts` 追加 `MiniToolLike.submitScore?` / `getRankList?`、`RANKING_MIN_CLIENT_VERSION=9510`、`canFetchRankList` / `canSubmitRankScore` / `fetchRankList` / `submitRankScore`；`src/views/board.ts` 公告栏「悬赏任务」Tab 顶部「最近委托」区域（单次请求、2002 退避 3 次、1005 等隐藏、空榜空态、`mine` Tab 不显示、postNote 成功后提交分数、失败静默）；`src/style.css` `.recent*` 纯 hsl 硬边纸卡（不使用 `--skin-card-paper`）；测试新增 `tests/recentQuests.test.ts` 并扩展 `tests/xhs.test.ts` / `tests/board.test.ts`；`docs/release/submit.example.json` 送审配置追加 `apiCloudStore`（`authorizations` 保留 `photos`，新增 `advancedAbilities: ["apiCloudStore"]`，申请「用户头像和昵称」权限用于排名展示）。
- **验证**：`pnpm verify` 26 文件 288 用例 PASS（tsc + vite build）；浏览器 E2E 390×844 mock `window.xhs` 通过（5 条、榜位 1 总榜、昵称兜底、分类与时间、无溢出、无禁词、无错误）；E2E 脚本 `C:/Users/USER/AppData/Local/hermes/cache/scratch/t033-e2e/e2e_t033.py`，截图 `out/t033-board-recent-390x844.png` 目检通过。
- **合并 / 文档**：PR #88 已合并 `da091c1`；`docs/ledger-t033` 分支更新 TASKS / DECISIONS D-043 / PRD FR-018 / phase-01 PRD / ARCHITECTURE / PROGRESS / HANDOFF / docs/release 送审示例与 CHECKLIST。
- **状态 / 下一步**：未重打包 zip、未 upload、未生成新预览、未送审；真机容器排行榜 API / 错误码 / 9.51+ 门槛待验证。用户确认打包后重打包 → 双 audit → upload → preview（送审载荷含 `apiCloudStore` 与头像昵称权限）；送审仍需用户完成小红书实名认证后重新 dry-run → confirm。原 v12 预览码（appId `6b35d33979f4a900153aa5a7`）不含 T-033，待新包预览后作废。

## 2026-12-31 · 总调度（T-032 笔记话题置末与手动重输提醒，PR #84 → `8294bd6`）

- **改动**：`src/domain/quest.ts` 话题从正文首行移到末行（前空一行；`appendNoteTopic` 超长只裁正文，话题固定最后一行）；quest / accept-intent / 求接帖三套模板统一；新增 `NOTE_TOPIC_HINT` 并在 `src/views/publish.ts` 发布表单、`src/views/board.ts` 本机委托详情 / 求接表单 / 发布成功提示显示（`[data-role="note-topic-hint"]`）；不改 `tags` 传参、存储、事件、发布状态。
- **验证**：`pnpm verify` 25 文件 272 用例 PASS；Vite 构建成功（`dist/app.js` 467.17 kB / `dist/style.css` 77.26 kB）。
- **合并 / 文档**：PR #84 已合并 `8294bd6`；D-042 / FR-017；TASKS/PROGRESS/PRD/phase-01 PRD/ARCHITECTURE/HANDOFF 已同步。
- **打包上传（2026-12-31）**：用户确认「打包上传」；旧 v11 zip 备份 `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/submitted-pkg-v11.zip`；当前 `release/adventurer-guild-pixel-front-0.1.0.zip` 为 T-032 新包（1,534,915 B / 120 files / unzipped 1,865,523 B / sha256 `06861cbc1ebd5fc6a11731733b7ce7f2b368a1d8dddddcaa44645189f0613738` / md5 `357825d455a5ebb0ecd500be76a8b7de`）；`pnpm verify` 25/272 PASS，双 audit PASS；`redapp upload` dry-run→confirm 成功，fileId `red_app/BHxRcJTd5KkRPwJBYxvfWLYOsbOWD9_1w08ksAg-99apJ18.zip`；`preview.json` 与 `session.json` 已更新。
- **v12 预览 / 送审（2026-12-31）**：准备新包 submit.json（免费；`casual_game` + `photos`；未开启赞赏/AI 对话/排行榜），submit dry-run planHash `64b2f6fa185e6897fe6262f635fe720ee5f1e4db8234e78e189e62b236a4e810`；生成 v12 预览 appId `6b35d33979f4a900153aa5a7`，QR `preview-qr-v12.png`，URL `xhsdiscover://miniTool/6b35d33979f4a900153aa5a7_develop?xhsMpScreenMode=full`。用户回复「预览通过，可以送审」后 submit confirm 返回 `API_REJECTED: 请先完成实名认证`；`redapp list` 仍 `total:0 / apps:[]`，未创建送审记录；`session.json` 记 submit failed、previewReview=passed。
- **状态 / 下一步**：待用户完成本人实名认证后重新 submit dry-run → confirm；不要绕过或重复失败请求；真机复核手动重输话题并点选联想词后是否成为可点击话题。

## 2026-12-29 · 总调度（T-031 v10 预览反馈修复，PR #79 → `53a85da`）

- **改动**：`src/app.ts` 移除品牌入口、启动先走旧版加载页，加载完成后有存档进大厅/无存档进创建页；`src/style.css` `.avatar__canvas` 95×133、T-029 NPC 立绘 left -13%、移除 `.brand*`、修复 `.waiting__ui` 被 inset 兼容块复位；`tests/waiting.test.ts` / `tests/pixel.test.ts` 同步（25 文件 272 用例）。
- **实跑**：`pnpm verify` PASS；E2E `scratch/t031-e2e/e2e_t031.py` 三视口 11 步 PASS、`errors: []`；截图目检加载页 390/320、创建页、NPC 菜单 360/390。
- **合并**：PR #79 已合并 `53a85da`；台账 PR #80 合并 `634f554`；D-041 / FR-016，TASKS/PROGRESS/README/PRD/phase-01 PRD/ARCH 已同步。
- **最终产物**：`pnpm verify` 25/272 PASS；zip 1,534,665 B / 120 files / unzipped 1,865,650 B / md5 `03c248bf441f41f51bcb943e5600ca89` / sha256 `e4d6fda01946468b234dfe1fe37249189d4780d894264651181709347c269557`；双 audit PASS；pkg fileId `red_app/vvMyNI7pVpcKZjZiVLyxi-uqJmeyM4ipenItDmMq0YgkYhc.zip`；v11 appId `6b3321e8bb4689001553c135`，QR `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/preview-qr-v11.png`；v10 及更早作废，`submit` 未执行。
- **恢复**：`pnpm verify` → `python scratch/t031-e2e/e2e_t031.py D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t030/dist`（需先 build）→ `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → 官方 `audit_artifact.py` → redapp upload / preview（`D:/ai-tools/redapp-cli/prefix`）。
- **送审阻塞（2026-12-29）**：用户明确「评审通过，送审」；`submit.json` dry-run 核对通过（`appName`/`slogan` ≤14、`casual_game`、`authorizations:["photos"]`、pkg/md5 同 v11 上传包），confirm 返回 `API_REJECTED: 请先完成实名认证`；`redapp list` `total:0`，无 appId、未送审；`session.json` 该操作 failed、`previewReview` passed。恢复：用户完成小红书本人实名认证后（2026-12-29 14:45 登录后二次尝试仍 API_REJECTED: 请先完成实名认证，whoami 账号一致，list total 0，无 appId），重新 `redapp submit --source thirdAgent --file submit.json --agent --dry-run` 核对 planHash 再 `--confirm`，随后 `status`/`history`。
- **待验 / 注意**：真机扫码；图片分享 API、相册授权、WebView 61/安全区、Android/iOS、`postNote` 话题识别；旧 `settings is not registered in container` 仍待验；正式发布以平台审核结果为准。

## 2026-12-29 · 总调度收口（P-13 合并 + T-030 上线前整改 + v10 预览）

- **合并**：P-13 PR #76 → `d2b42ec`；T-030 PR #77 → `bf591e0`，收口分支 `feat/t-030-launch-p0`（原基准 `0eb8031`）。
- **独立实跑**：`pnpm verify` 25 文件 271 用例 PASS；`pack_zip` 1,534,539 B / 120 files / unzipped 1,865,879 B / sha256 `cf9b9582f1024bb3693946ed70916fb8c9bb58cbc11a0d29f2c51d685cada284` / md5 `38329fb301f0f4366bec4d7b4bb29ce8`；本地/官方审计 PASS 0 warning；触屏 E2E 三视口 11 步 PASS；`redapp dev` 0.2.0 品牌页渲染通过。
- **改动**：T-030 品牌入口、双入口发布/求接、`guild:v1:intents` 与读失败保护、置顶虚拟求接、求接名片、图片分享/卡片降级、发布状态区分、个人面板真实计数/换角色、WebView 61 CSS 回退、状态文案「可求接 / 已结束」；P-13 新简介/封面/权限字段同步；`public/manifest.json` 新简介；`submit.example.json` 回填真实 fileId/md5。
- **上传 / 预览**：pkg fileId `red_app/SbYkemKRx0j-taJa_P9DOUGVZVCS7jufUg2FFRPQdFHh6BA.zip`，封面 fileId `red_skill_tool_image/iA_3NWJRAEw759pwhHSQvQYFYjlsrOhfq89T6o1GurgFwPE.png`；v10 预览 appId `6b331b96f739ae0015b789dc`，URL `xhsdiscover://miniTool/6b331b96f739ae0015b789dc_develop?xhsMpScreenMode=full`，QR `preview-qr-v10.png`；v9 及更早作废；`submit` 未执行。
- **恢复**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → 官方 `audit_artifact.py` → redapp CLI（`D:/ai-tools/redapp-cli/prefix`）；真机重点看新简介/封面、双入口、相册授权拒绝/允许、图片分享 API、WebView 61 安全区与旧容器异常。
- **待验**：真机 `redapp preview` 扫码；图片分享 API、相册权限、`postNote` 话题、Android/iOS/WebView 61 实际表现；旧 `settings is not registered in container` 仍为待验，不阻塞预览。

## 2026-12-28 · 总调度收口（main 136ec6e，第三轮反馈落地）

- **合并**：PR #74 T-029（`136ec6e`，修正 `cb8d5bb` 头像裁切）。
- **独立实跑**：verify 24 文件 244 用例 PASS；pack_zip 1,527,717 B / 120 files / unzipped 1,840,291 B；audit_zip PASS 120 files 0 warning；e2e 42 张截图（含 320×568）目检通过。
- **用户三条对应**：① 进度条与按钮重叠 → flex 纵排固定间距，三档视口不重叠；② 两行文字去边框、ready 后“正在连接公会…”消失、提示硬切闪烁（reduced-motion 关闭）；③ 看板娘对话按新参考图：暗幕透出大厅、头肩特写人物卡、大金框关闭、大立绘、4 主+2 次选项与多色像素图标、金框对话框+▼；参考图存 `ref/看板娘立绘对话参考.jpg`。
- **预览/发布**：待从 main `136ec6e` 重打包、upload、生成 QR v8 并微信通知；`submit` 等用户明确“预览通过”。
- **恢复**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → redapp CLI（`D:/ai-tools/redapp-cli/prefix`）；真机重点看暗幕对比、待机三档排版、头像裁切、既有授权流程。

## 2026-12-28 · 总调度收口（main 7038599，第二轮反馈落地）

- **合并**：PR #70 T-027（`0916be3`）、PR #71 P-12（`7b7a549`）、PR #72 T-028（`7038599`）。
- **独立实跑**：T-028 `pnpm verify` 24 文件 242 用例 PASS；`pack_zip` 1,526,366 B / 120 files / unzipped 1,833,145 B；`audit_zip` PASS 120 files 0 warning；e2e 双视口 40 张截图目检通过；P-12 素材核 120 files 与 verify_assets PASS。
- **用户四条对应**：① HUD 缩略图跟随所选角色 → T-027；② 摇杆跟随手指（拇指在指下、底盘随超出半径滑移）→ T-027；③ “看板娘”提示移到头顶（公告板提示亦归位）→ T-027；④ 待机/入场界面（loading-bg 净版 + 进度条 + 进入公会 + 点击任意位置继续）与个人面板重做（深蓝金框/头像框/等级 EXP/卷轴/返回按钮）→ P-12 + T-028。
- **预览/发布**：待用 main `7038599` 重新打包、redapp upload、生成 preview QR v7 并微信通知；`submit` 等用户明确“预览通过”。
- **恢复**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → redapp CLI（`D:/ai-tools/redapp-cli/prefix`）；真机待确认 @2x 清晰度/性能、原生顶栏高度、950ms 进度动画、摇杆手感。

## 2026-12-28 · T-027 · 前端工程师（Orca bot）实现，待验收（feat/t-027-hall-fixes，基准 main ae41293，D-037）

- **状态**：实现/测试/文档完成，TASKS 置 REVIEW，待 PR 合并与验收；未部署、未送审。
- **改动**：`src/views/hall.ts`（HUD `drawChip()` + store `onReady` 重绘、`chip.dataset.charId`；摇杆 base 跟随超出半径位移并复位；hint 移入 `.scene__frame` + `placeHint` 目标锚定 NPC/公告板；导入 `NPC_RECT`/`PROP_RECTS`）、`src/style.css`（`.scene__hint` 改 `top:10%; transform:translate(-50%,-100%)`、nowrap；去 `bottom:24%`；`.scene` `touch-action:none` 保持）、`tests/app.test.ts`（摇杆/提示/样式断言扩展）、`tests/hall.test.ts`（新增 2 例）、`docs/{TASKS,DECISIONS,PRD,ARCHITECTURE,RELEASE-CHECKLIST}.md`、`README.md`、`PROGRESS.md`、`HANDOFF.md`；e2e 脚本不入库（`scratch/t027-e2e/e2e_t027.py`）。
- **实跑**：`pnpm verify` 22 文件 232 用例；`dist/app.js` 430,520 B / `dist/style.css` 58,058 B；zip 959,794 B / 100 files / unzipped 1,246,576 B / sha256 `618f247341933fb074d8bbba33e9f5cee78f490c7b898f46b36bb39ae6aae5d4`；`audit_zip` 与官方 `audit_artifact` 双 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick==2`、`localStorage`/`http`/`clipboard`/`execCommand`/`innerHTML`=0、`src/style.css` hex 8/7 distinct；e2e 390×844 + 360×640 每视口 15 张截图 `scratch/t027-e2e/out/t027-*.png`，`errs=[]`，HUD 像素 diff=0、摇杆/提示断言全通，目检通过。
- **恢复/复跑**：`pnpm verify` → `python scratch/t027-e2e/e2e_t027.py` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/...` → 官方 `audit_artifact.py`。
- **未做/下一步**：等总调度验收/PR；真机待确认摇杆手感、软键盘与提示位置；P-12 待机/个人面板素材由像素美术师并行制作，合并后另发 T-028 集成单。

## 2026-12-28 · 总调度收口（main 5aad36c，用户六条反馈已落地）

- **合并**：PR #66 P-11c（`1292635`）、PR #67 T-025（`16db23e`）、PR #68 T-026（`5aad36c`）；当前无未提交代码。
- **独立实跑**：T-026 `pnpm verify` 21 文件 230 用例 PASS；`pack_zip` 959,574 B / 100 files / unzipped 1,245,861 B；`audit_zip` PASS 100 files 0 warning；e2e 20 张截图目检通过（scratch 位于 t026 worktree，未入库）。
- **用户六条对应**：①看板娘桌后 → T-025；②顶部 56px 避让 → T-025；③全站 8bit 像素统一 → T-026；④公告栏去 demo/说明仅留置顶 → T-025，单卡木纹收尾 → T-026；⑤`postNote.tags` 写 `#冒险者公会任务单` → T-025（真机待确认）；⑥未填姓名聚焦姓名栏 → T-025。
- **预览/发布**：待用 main `5aad36c` 重新打包、redapp upload、生成 preview QR v5 并微信通知；`submit` 等用户明确“预览通过”。
- **恢复**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → redapp CLI（`D:/ai-tools/redapp-cli/prefix`）；真机待确认 tags 话题点击、顶栏高度、软键盘聚焦滚动。

## 2026-12-28 · T-026 · 前端工程师（Orca bot）实现，待验收（feat/t-026-pixel8-unify，基准 main 16db23e，D-036）

- **状态**：实现/测试/文档完成，TASKS 置 REVIEW，待 PR 合并与验收；未部署、未送审。
- **改动**：`src/style.css`（T-026 段：全局直角/硬边像素框/硬 offset 阴影/focus-visible/44px/16px/reduced-motion；场景硬边色带；单卡木纹纹章；发布清晰像素页头；个人面板/对话像素化）、`tests/app.test.ts`（场景 CSS 断言同步）、`tests/pixel.test.ts`（新建 8 例）、`docs/{TASKS,DECISIONS,PRD,ARCHITECTURE,RELEASE-CHECKLIST}.md`、`README.md`、`PROGRESS.md`、`HANDOFF.md`；e2e 脚本不入库（`scratch/t026-e2e/e2e_t026.py`）。
- **实跑**：`pnpm verify` 21 文件 230 用例；`dist/app.js` 429,827 B / `dist/style.css` 58,036 B；zip 959,574 B / 100 files / unzipped 1,245,861 B / sha256 `49b1baab719e43da418fabe9f19c680c2299b60de8677f096c9b6083298a8894`；audit_zip 与官方 audit_artifact 双 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`=0、`http`=0、src hex 8/7 distinct；e2e 390×844 + 360×640 共 20 张截图目检通过（`scratch/t026-e2e/out/`），样式扫描/对比度/触控/16px/顶栏避让全通、`errs=[]`。
- **恢复/复跑**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/...` → 官方 `audit_artifact.py` → `python scratch/t026-e2e/e2e_t026.py`。
- **未做/下一步**：等总调度验收/PR；真机待确认新像素描边观感/性能、P-10 贴图加载态、软键盘与顶栏避让（沿用 T-025 口径）；不改素材/业务存储。

## 2026-12-25 · T-023 实现完成待验收（feat/t-023-receptionist-dialog，原基准 main d41465e，rebase e163a7c 含 P-11，D-034）

- **状态**：代码/测试/文档完成，置 REVIEW 并回信 `msg_2efc008c3483`；P-11 已随 PR #62 合并 `e163a7c` 落盘并接入，真素材 e2e 已跑（real + fallback 两态 14 张截图目检）。
- **改动**：`src/world/scene.ts`（NPC 常量/BLOCKERS +NPC/nearNpc/sceneActionTarget）、`src/render/npc.ts`（新建：运行时素材加载/meta/2 帧 idle/drawNpc）、`src/render/scene.ts`（y-sort 看板娘层）、`src/views/npcDialog.ts`（新建：离线对话浮层 6 选项/状态机/焦点/Esc）、`src/views/hall.ts`（NPC 热点/单键双目标/E/idle 动画）、`src/app.ts`（events/quests 读取、状态透传、首次写 `npc_talked`）、`src/platform/events.ts`（末尾 +`npc_talked`，9 项）、`src/style.css`（T-023 段，hsl/rgba 无新增 hex）、`tests/{npc,npcDialog,scene,events,app}.test.ts`、`docs/{DECISIONS,ARCHITECTURE,TASKS,phase-01/PRD,RELEASE-CHECKLIST}.md`、`README.md`、`PROGRESS.md`、`HANDOFF.md`。
- **实跑**：verify 20 文件 276 用例；dist app.js 432,984 B / style.css 33,780 B；zip 953,088 B / 100 files / unzipped 1,218,841 B / sha256 `533953acd67a81de1d4e6dca0298f0076e5824b253dcfffbd39908bee1c9d1a4`；audit_zip 与官方 audit_artifact 双 PASS 100 files 0 warning；saveImageToPhotosAlbum 1、onclick= 2、localStorage 0、http 0、src hex distinct 7；e2e 390×844 + 360×640 real/fallback 两态 `errs=[]`，14 张截图目检（`scratch/t023-e2e/out/`；real 为 `t023-hall-real-*`/`t023-dialog-real-*`）。
- **恢复/复跑**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/...` → 官方 `audit_artifact.py` → `python scratch/t023-e2e/e2e_t023.py`。
- **未做/下一步**：等总调度验收/PR；P-11 已接入（`src/assets/npc/` 随 main e163a7c，T-023 未改素材）；T-022 已合并 main d41465e 结项；真机 preview/submit 仍待用户扫码。

## 2026-12-25 · T-022 实现完成待验收（feat/t-022-xhs-flow，基准 main 8f50b66，D-033）

- **状态**：代码/测试/文档完成，置 REVIEW；未 push / 未开 PR（等验收口径）。
- **改动**：`src/domain/quest.ts`（`PINNED_QUEST`/`PINNED_QUEST_ID`/`guild-collect`/`NoteVariant` 扩模板）、`src/platform/events.ts`（末尾 +`quest_accept_intent_posted`，8 项）、`src/platform/xhs.ts`（`canShare`/`shareMiniTool`/`canPostNote`）、`src/views/board.ts`（置顶虚拟卡、求接帖、发布自动 postNote、接取指引、分享入口、降级）、`src/style.css`（T-022 段，hsl/rgba）、`tests/{board,app,events,xhs}.test.ts`。
- **实跑**：verify 18 文件 257 用例；dist app.js 418,002 B / style.css 28,672 B；zip 543,494 B / 95 files / unzipped 780,338 B / sha256 `8c2338a7d7ddc1cb1a2b35d3ec10e6e0a2b7ff632fb3910f2a97b33582ad8696`；audit_zip 与官方 audit_artifact 双 PASS 0 warning；album 1、onclick= 2、localStorage 0、http 0、src hex distinct 7；e2e 390×844 + 360×640 `errs=[]`，12 张截图目检（`scratch/t022-e2e/out/`）。
- **恢复/复跑**：`pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/...` → 官方 `audit_artifact.py` → `python scratch/t022-e2e/e2e_t022.py`。
- **未做/下一步**：等总调度验收/PR；T-023 看板娘等 P-11 落盘与另行开工令；真机 preview/submit 仍待用户扫码。

## 2026-12-24 · 总调度收口（main 113e0b5）

- **合并**：PR #57（P-02 批 2 → 664f183）、PR #58（P-02 批 3 → 113e0b5）、PR #56（T-021 换肤 → 89ec09a）、PR #55（P-10 → 01414ec）、PR #54（P-09b → f8d76b5）、PR #52（T-020 → 63056a5）、PR #51（T-019 → 52f7038）、PR #49（T-018 → a6a1f20）、PR #47（T-017 → 9831f0b）。
- **状态**：T-017…T-021、P-02、P-09、P-10 DONE；P-05 仍冻结；D-032 记录收口。
- **恢复步骤**：`git fetch --prune && git checkout main && git pull --ff-only` → `pnpm verify` → `pnpm build` → `python scripts/pack_zip.py`（或既有打包脚本）→ 用 `D:/ai-tools/redapp-cli/prefix` 的 redapp CLI 上传新 pkg（session 在 `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/`）→ `preview --confirm` 出新二维码，等产品负责人扫码。
- **未完成/遗留**：新包上传与预览码待本轮收尾执行；P-05 是否重启量产待产品负责人拍板。

- **R2A 批 2（第 2 行 C1–C6，2026-12-24，分支 `art/p-02-v2-round2-b2`，基准 `67d3866`）**：批 1 已验收合并（PR #45 → main `67d3866`）后，按 `WORKFLOW.md` 完成第 2 行 6 个角色：`docs/art/character-library/r2a-r2c1-brown-hair-adventurer/`、`r2a-r2c2-long-black-hair-adventurer/`、`r2a-r2c3-silver-ponytail-adventurer/`、`r2a-r2c4-blond-short-hair-adventurer/`、`r2a-r2c5-blue-scarf-adventurer/`、`r2a-r2c6-red-scarf-adventurer/`（每目录 `.pxo` 5 层 Pixelorama 保存版 / 1× 40×56 / 2× 80×112 / 单角色对比板 / `meta.json`，每角色 24 色）；行总览对比板 `character-library/r2a-row2-compare.png`（1680×860，220,653 B，sha1 `c829be7d…`）。自检均过（bbox 合规、第 55 行透明、24 色 ⊆ 32 色角色板、alpha 0/255、2× 最近邻、5 层合成=导出、Pixelorama 高光层 2 px 实际编辑）。README/LICENSES/TASKS/PROGRESS/HANDOFF 已回写。未改 `src/`、`tests/`、`public/`、`scripts/`；未写 `src/assets/characters/`；未动 P-05。**状态：待产品负责人评审批 2（PR #46）**；通过后放行批 3（第 3 行 C1–C7 含长剑/法杖/弓/紫袍/铁甲/兜帽）。

- **R2A 批 1（第 1 行 C2–C6，2026-12-24，分支 `art/p-02-v2-round2`，基准 `96260ea`）**：按 `WORKFLOW.md` 完成 5 个角色并交付批 1（6 个，含 R1C1）：`docs/art/character-library/r2a-r1c2-human-ponytail-adventurer/`、`r2a-r1c3-blue-coat-adventurer/`、`r2a-r1c4-elf-green-cloak/`、`r2a-r1c5-dwarf-brown-beard/`、`r2a-r1c6-orc-red-loincloth/`（每目录 `.pxo` 5 层 Pixelorama 保存版 / 1× 40×56 / 2× 80×112 / 单角色对比板 / `meta.json`）；行总览对比板 `character-library/r2a-row1-compare.png`（1680×860，247,633 B，sha1 `6af9ae23…`）。自检均过（22–24 色 ⊆ 32 色角色板、alpha 0/255、bbox 合规、2× 最近邻、5 层合成=导出）。README/LICENSES/TASKS/PROGRESS/HANDOFF 已回写。未改 `src/`、`tests/`、`public/`、`scripts/`；未写 `src/assets/characters/`；未动 P-05。**状态：待产品负责人评审（PR #45）**；评审通过后继续 R2A 第 2、3 行（6+7 个）。

- **标准人物 R1C1 入库（2026-12-24，P-02 v2 / R2A，分支 `art/p-02-v2-round2`）**：D-025 裁决 Q1–Q9 通过（Q7 订正：公告板在角色身后、角色盖板下沿；T-017 记 PLAY_AREA minY 220→240 / x 夹紧 [20,340] / maxY 616）。产品负责人复核批准「R1C1 逐像素重绘」为标准并沉淀入角色资产库：`docs/art/character-library/standard-r1c1/`（`p02v2_r1c1_human-adventurer.pxo` 8,120 B / 1× 2,505 B / 2× 2,751 B / 对比板 111,393 B / meta.json；40×56、26×50、24 色、5 层、Pixelorama 编辑 2 px）；新增 `character-library/README.md`、`WORKFLOW.md`、`palette-p02v2.json`、`docs/art/tools/build_p02v2_standard.py`；`p02-spec.md` 升 v2.0（`p02-spec-v1.md` 存档、删除 v2 草案）、`style-guide.md` v2.0（§1.4/§2.2/§3/§4/§6）、D-025、TASKS、LICENSES、`p02-v2-analysis.md` Q7 订正已回写。自检：40×56、24 色全 ∈ 新 32 色角色板、alpha 0/255、2× 最近邻、`.pxo` 重开 5 层。未改 `src/`、`tests/`、`public/`、`scripts/`；未写 `src/assets/characters/`。下一步：按 `WORKFLOW.md` 做 R2A 第 1 行 C2–C6，与 R1C1 凑齐批 1（6 个）交 PR。

## 2026-12-24 · P-02 定稿 2.0 Round 1（分支 art/p-02-final-revision，基准 c318660）
- **状态**：Round 1 分析 + 规范修订提案 + 2 个 Pixelorama 样张已完成，待总调度裁决 Q1–Q9；全量未动。
- **必读**：`docs/art/p02-v2-analysis.md`（19 角色实测表 + 规范判断 + 场景核算 + A/B 方案）、`docs/art/p02-spec.md v2.0`（Q1–Q9 与推荐）、`docs/art/p02-v2/sample-compare.png`。
- **样张**：`docs/art/p02-v2/src/p02v2_sample-a_human-adventurer.pxo`（5,612 B `54e3d620…`）/ `..._b_blue-knight.pxo`（6,427 B `8d77cda5…`），均 40×56、5 层（线稿/底色/阴影/高光/道具）；Pixelorama v1.2.5-stable 中实际编辑「高光」层 2 px 并保存。PNG：a 1,137 B 13 色 `b25c5c36…`、b 1,535 B 19 色 `59ffcdfc…`（2× 在 `_2x.png`）。
- **未改**：`style-guide.md`、`src/`、`tests/`、`public/`、`scripts/`、`src/assets/`、P-05 文件；`ref/` 未入库。
- **恢复步骤**：`git status --short --branch` → 读 analysis/spec → 复跑 `python docs/art/tools/pack_p02v2_pxo.py` 需先有 out 分层（Pixelorama 保存版不要被覆盖）；Pixelorama CLI `--headless --quit -- <pxo> --export -o <png> --scale 1|2`。
- **下一步**：等 Q1–Q9 裁决；批准后 R2A 19 整身（3 批）→ R2B 37 层变体 → 另派资产落盘；P-05 量产等 P-02 v2 规范批复。

## 2026-12-24 · T-017 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-017-hall-v2` / origin/main `67d3866`（claim `15a5031`）；已 rebase 到 main `192dbc1`（美术 PR #46 合并后，无冲突最后提交 `268db84`）。
- **实现要点（D-027）**：坐标 v2（PLAY_AREA/SPAWN/PROP_RECTS/INTERACT_ZONE/BLOCKERS/角色 40×56 锚点 (20,55)）；`stepVector` 归一化 + 轴分离碰撞 + 夹紧（MOVE_SPEED 96）；摇杆（左半屏落点圆心/半径 32/死区 20%/pointerId+setPointerCapture）；交互键仅 nearBoard 显示（朝上 + onOpenBoard）；HUD chip + 右上个人面板；anim（facing/flip/帧 [1,0,2,0]@125ms/停止回帧 0）；名册 `import.meta.glob` 自动发现 + `createSpriteStore`；`drawScene` 新叠放（背景→地毯→公告板→y-sort 椅/桌 396/角色）；创建页名册卡片 + 空名册占位态；`CharacterProfile.charId`（旧档运行时映射 standard-r1c1，不改写旧字段）；个人面板/创建页头像 `drawRosterPortrait`。
- **素材闸门（重要）**：P-09 未落盘，`src/assets/scenes/guild-hall.png` 仍是 v1 → `HALL_V2_READY=false` 不贴旧 hall；道具按 `naturalWidth/Height === rect×2` 尺寸守卫自动拒绝 v1 素材，全部回落新 rect 占位。roster 目录为空 → 创建页显示「角色名册还没准备好」占位态（不白屏）。美术 P-02 v3 名册 / P-09 落 main 后 rebase 收口：名册零改动自动出现；hall 把 `HALL_V2_READY` 改 true 并重跑 e2e 目检。
- **实跑数字**：`pnpm verify` 17 文件 227 用例；`dist/app.js` 62.63 kB / `dist/style.css` 12.95 kB；`pack_zip` 52,784 B / 10 files / unzipped 114,492 B / sha256 `4a608b8c85487742bb5d8b48c8b655505f36d83717e28d41ef83039509333d90`；`audit_zip` 与官方 `audit_artifact.py` PASS 0 warning；hex app 16 / css 7；grep 0；http 0。
- **e2e**：`scratch/t017-e2e/e2e_t017.py`（390×844 headless Edge + HTTP dist）：初始 pos 180,470 facing down frame 0、交互键 disabled/aria-hidden、hint hidden、无 dpad；摇杆 pointerdown(70,600)→move(100,600) → pos 223,470 facing side；松开停止；ArrowUp 0.35s → 180,441 facing up frame 2；继续至 180,244 → 交互键 enabled `data-near=1`、hint 显示；点交互键 → board view / 8 卡；返回 → 180,470 facing down、交互键隐藏；`errs=[]`；截图 `out/t017-hall-390.png`（23,460 B）、`out/t017-near-board-390.png`（34,120 B）、`out/t017-joystick-390.png`（29,970 B）、`out/t017-board-from-action-390.png`（173,309 B），目检通过。
- **未做 / 边界**：不动公告栏面板（T-018）；不动 P-06 卡片 / T-015 / T-016b 相册逻辑；不碰 docs/art 与素材落盘；不部署。

## 2026-12-24 · T-018 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-018-board-panel` / origin/main `9831f0b`（claim `e099684`）。
- **实现要点（D-028）**：`src/views/board.ts` 全屏 `.board` overlay（`role=dialog`/`aria-modal`、`html/body.board-open` 锁滚动、focus 管理、Esc 关闭、cleanup 归还焦点）；标题条（纹章位 + 「冒险者公会 · 任务公告栏」+ ✕ `close-board`）；三 Tab（悬赏任务/我的委托/我的接取，`data-filter` 兼容旧选择器）；筛选行（`data-cat` 全部/代码/美工 + `最新发布 ▾`，`createdAt` 降序）；纸卡 `article.quest-card`（`cat-code|cat-art` 图标槽位、合并徽章 `类别 · 待接取/已接取`、`谢礼` 标签+文本、蓝 `accept-card` / 金 `detail`、整卡可点）；空状态（mine/accepted + `empty-publish`，「这一类暂时没有悬赏」）；底部固定 `.board__foot`（发布悬赏 + 副标语）；列表底部保留 `[data-action="back"]` 返回公会场景兼容旧 e2e。详情/发布/接取/发布到任务墙/保存卡片/去评论区接单逻辑与文案全部不变（T-016b 的 `saveBtn.onclick` 同步栈原样保留）。
- **P-10 槽位**：`src/style.css` `:root` 定义 `--skin-panel-frame` / `--skin-card-paper` / `--skin-btn-gold` / `--skin-btn-blue` / `--skin-tab-on/off` / `--skin-chip-on/off` / `--skin-close-x` / `--skin-crest` / `--skin-cat-code` / `--skin-cat-art` / `--skin-icon-quill`（默认 none）；缺图纯 CSS（hsl/rgba/伪元素/裁切）占位，不破版。换肤时只改这些变量。
- **实跑数字**：`pnpm verify` 17 文件 236 用例；`dist/app.js` 67.94 kB（67,947 B）/ `dist/style.css` 22.71 kB（22,711 B）；`pack_zip` zip 56,167 B / 10 files / unzipped 129,554 B / sha256 `a555b339ce26153e803f324359e0dbfeb2d16cd49a0fc2d4a408cdc6d6455138`；`audit_zip.py` 与官方 `audit_artifact.py` PASS 0 warning；源码 style.css hex 7（无新增 hex；dist css 72 = esbuild 将 hsl/rgba 归一化为 hex）；localStorage/clipboard/execCommand 0；http 0；`saveImageToPhotosAlbum` 字面 1、`r.onclick=` 1。
- **e2e**：`scratch/t018-e2e/e2e_t018.py`（390×844 headless Edge + HTTP dist）：ArrowUp 走近 → 交互键 near=1 → 点按开面板（8 卡、三 Tab、chips 全部/代码/美工、最新发布 ▾、首卡徽章「代码 · 待接取」/谢礼「一杯热可可」/meta「发布者：公会委托 · 12-24」/蓝「接取任务」、底部发布悬赏+副标语、body 锁定、frame 844=视口、无 ¥/天数/人数）→ 我的委托空态（去发布悬赏 → publish 表单）→ 我的接取空态（无筛选行）→ 代码 4 / 美工 4 / 全部 8 → 点卡进详情（返回列表+关闭+接取+评论区话术+7 字段）→ 接取成功（notice/状态已接取/按钮消失）→ 返回列表（已接取徽章 2、首卡变查看详情）→ 关闭回大厅（board 无、body 解锁）；`errs=[]`。
- **截图**（`scratch/t018-e2e/out/`）：`t018-list-390.png`（250,909 B）、`t018-mine-empty-390.png`（149,262 B）、`t018-detail-390.png`（199,260 B）、`t018-publish-390.png`（159,114 B），目检通过。
- **未做 / 边界**：不改 P-06 卡片模板 / T-015 / T-016b 逻辑；不改 profile / publish 业务；不碰 docs/art 与 src/assets；不部署。P-10 换肤另起小 PR。

- **P-02 v3 垂直样张（2026-12-24，D-026，分支 `art/p-02-v3-walk`，基准 `a6a1f20`〔原 `192dbc1`，复核后 rebase〕）**：交付 `docs/art/p02-spec-v3.md`、`DECISIONS.md` D-026、`character-library/standard-r1c1/{standard-r1c1.pxo 9 帧×5 层, sheet-1x.png 120×168, compare.png 1440×900, meta.json}`；`src/assets/characters/roster.json` + 12×`roster/<id>/{front.png 80×112, meta.json}` + `roster/standard-r1c1/{sheet.png 240×336, meta.json}`。恢复/复现：`.pxo` 为构建脚本生成的多帧 pxo（帧序 front-idle, front-stepA, front-stepB, back-idle, back-stepA, back-stepB, side-idle, side-stepA, side-stepB；5 层名 线稿/底色/阴影/高光/道具）；Pixelorama CLI `--spritesheet --frames 1-3|4-6|7-9 --scale 1|2` 逐行导出后拼接 3×3；自检见 `docs/art/p02-spec-v3.md` §3。未改业务代码/测试/文案、未改 `ref/`、未改 style-guide。**下一步：等总调度/产品负责人评审批次样张；通过后 R2A 批 3（7 个前视）→ 其余 18 行走 sheet（6/6/6）并回写 style-guide。**
- **复核修正（2026-12-24，总调度 msg_f40969abe165）：背面 row1 stepA/B 补双腿交替行走（A 抬画面右脚 / B 抬画面左脚 2 px，裤脚/靴随动）+ 双臂 1 px 摆动 + 发尾 ±1 px；其余 8 帧逐像素未变（sheet diff 0）；重导 .pxo 33,182 B / sheet-1x.png 5,442 B / sheet.png 9,356 B / compare.png 185,201 B；rebase origin/main 至 `a6a1f20`（含 T-017/T-018），`pnpm verify` 17 文件 236 用例全绿，roster 自动发现路径不变。**

## 2026-12-24 · P-09 场景比例套件 v2（复审小修完成，待合并；分支 art/p-09-scene-kit-v2，基准 a6a1f20；PR #50：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/50）
- **状态**：概念复审通过；4 项小修已完成并 rebase `origin/main` `a6a1f20`，待总调度合并。
- **交付**：`docs/art/p09/spec.md` + 8 图（hall / board / board-crest / table / chair / rug / hall-mock / hall-mock-390）；并落盘 `src/assets/scenes/{guild-hall,board,table,chair,rug}.png` 同名替换 v1（`board-crest` 仅 `docs/art/p09/`）；hall v3 加热把/旗串/地板细节/窗光斑/PLAY_AREA 外木箱木桶盆栽；mock-390 HUD=头像+昵称+职级（无货币），右上「个人面板」。
- **数字**：`hall.png` 720×1280 22,649 B 23 色 sha1 `05684416…`；`hall-mock.png` 53,470 B `54370049…`；`hall-mock-390.png` 27,105 B `1f7ddf85…`；`src/assets/scenes/` 五件与 p09 对应图同字节；道具 ≤16 色 alpha 0/255；2× 严格最近邻；hall ≤80 KB；旧 v1 替换记入 LICENSES。`pnpm verify` 17 文件 236 用例。
- **边界 / 未做**：未改 `src/` 代码/测试/文案、`ref/`、`style-guide.md`；P-05 暂缓；未开始 P-10；hall v2 渲染闸门由前端随后开。
- **恢复步骤**：1× 逻辑稿脚本在 scratch/p09（`p09_hall.py`/`p09_props.py`/`p09_mock.py`）；改脚本→重导 2×→同步 `docs/art/p09/` 与 `src/assets/scenes/`→spec/LICENSES/TASKS/PROGRESS/HANDOFF→`pnpm verify`→PR #50。
- **下一步**：PR #48 → PR #50 合并后接 P-02 v3 其余 18 角色行走 sheet 批 1（6 个）。

## 2026-12-24 · T-019 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-019-hall-v2-finalize` / origin/main `403e587`（claim `a5466e9`）。
- **实现**：`src/render/scene.ts` `HALL_V2_READY = true`，保留尺寸守卫（720×1280 才贴真 hall；尺寸不符或 drawImage 抛错回退代码占位背景不抛错）；`src/render/roster.ts` 兼容 P-02 v3 真 meta（`displayName`/`walk`、无 `name`/`tags`；名字取 `name || displayName || id`，标签缺省由 race/outfit/hair/job 合法枚举派生；五维仍回落默认值），自动发现机制不变。
- **实跑数字**：verify 17 文件 239 用例；dist app.js 133.64 kB（gzip 68.09 kB，因 lib 模式内联 roster ?url 为 data URL）/ style.css 22.71 kB；zip 160,631 B / 36 files / unzipped 261,468 B / sha256 `877b67157ec6902046449497d9ec4276a70ac6bf0b2f371f406044c3ddb54d26`；audit_zip 与官方 audit_artifact 均 PASS 36 files 0 warning；源码 hex 7；`saveImageToPhotosAlbum` 字面 1（`saveBtn.onclick` 同步栈守卫测试通过；全包 `onclick=` 2，另 1 为 T-018 关闭按钮）；localStorage 0、http 0。
- **e2e**：`scratch/t019-e2e/e2e_t019.py`（390×844 headless Edge + HTTP dist）：创建页 12 角色自动发现、默认 standard-r1c1；选 r2a-r1c2 创建 → 大厅 front 逐像素一致（opaque 4168 / bad 0）、移动后仍 frame 0 静止一致；standard 真 hall（720×1280）及桌椅地毯叠放；行走 down/up/right/left 帧逐像素对比 sheet 全 match（含向左 flip）；靠近公告栏 pos 189,240 交互键出现 → 面板 8 卡 → 接取 → 关闭回大厅；`errs=[]`。
- **截图**（`scratch/t019-e2e/out/`）：`t019-hall-stand-390.png`（45,146 B）、`t019-hall-near-board-390.png`（55,604 B）、`t019-walk-sheet-390.png`（43,007 B）、`t019-create-roster-390.png`（134,682 B）目检通过。
- **未做**：P-10 换肤待素材；不改业务逻辑/存储；不碰 docs/art 与 src/assets；不部署。

## 2026-12-24 · T-020 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-020-hall-polish` / origin/main `52f7038`（claim + 实现提交）。
- **实现（D-030）**：选 a 舞台底座——`.scene` 背景 hsl(15 25% 12%) + `linear-gradient(180deg, hsl(16 26% 15%), hsl(15 25% 12%) 46%, hsl(15 24% 9%))`，`.scene__frame` 加 `box-shadow: 0 6px 0 hsl(15 30% 20%), 0 7px 0 hsl(15 28% 14%), 0 22px 26px rgba(0,0,0,0.42)`；摇杆常驻：DOM 初始 `joystick is-idle`，CSS 左下 `left:46px; bottom:calc(34px + env(safe-area-inset-bottom,0px))`、`display:block`、`opacity:0.28`，`.is-active opacity:1`；`onPointerUp` 加回 `is-idle` 并清空内联 left/top 回位；落指/死区/pointerId/capture 逻辑不变；交互键仍右下 22px/safe-area。
- **数字**：verify 17/240；dist app.js 133.74 kB（gzip 68.12 kB，含 roster base64 属预期）/ style.css 23.10 kB；zip 160,785 B / 36 files / unzipped 261,953 B / sha256 `41d695c6175f10820514706b23954495652efa08ba5df2fa77b322c4f7130cf5`；audit_zip 与官方 audit_artifact PASS 0 warning；源码 hex 7；saveImageToPhotosAlbum 字面 1；localStorage 0、http 0。
- **e2e**：`scratch/t020-e2e/e2e_t020.py` 390×844 与 360×640 双视口，`errs=[]`；实测 390 frame 390×693 bottomGap 76、背景 rgb(38,27,23)+渐变；摇杆 idle opacity 0.28 → 落指 active opacity 1 底盘跟随落点并走位 180,470→180,433 facing up → 松手回 idle 内联清空底盘回 (14,778)；near 时交互键 rect (304,754)-(368,818) 与摇杆底盘 overlap=false；面板 8 卡→关闭正常；360×640 frame 360×640 bottomGap 0。
- **截图**（`scratch/t020-e2e/out/`）：`t020-hall-390.png`（63,382 B）、`t020-hall-360x640.png`（48,996 B）、`t020-hall-near-390.png`（75,149 B）、`t020-hall-390-rest.png`（63,077 B）目检通过。

## 2026-12-24 · P-02 v3 批量第 1 批（6 个 3×3 行走 sheet，待评审；分支 art/p-02-v3-walk-batch1，基准 63056a5；PR #53：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/53）
- **状态**：已从最新 main `63056a5` 切 `art/p-02-v3-walk-batch1` 并落盘 6 个角色行走 sheet（r1c2..r1c6 + r2c1），待总调度/产品负责人复核。
- **交付**：`docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, meta.json}` + `src/assets/characters/roster/<id>/{sheet.png, meta.json}` + `roster.json`（+ `r2a-row1-walk-compare.png` / `r2a-row2-walk-compare.png`）；数字：.pxo 合计 189,678 B、sheet-1x 合计 32,041 B、roster sheet 合计 49,357 B、compare 合计 994,369 B；色数 22/24；verify 18/248 PASS（rebase 89ec09a 后）。
- **复现 / 恢复**：构建脚本在 scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p02v3/batch1/{batch_walk.py, export_batch1.py, update_meta_batch1.py, make_compare_batch1.py}`（不入库，与 standard-r1c1 walk 样张同流程）；`.pxo` 可被 Pixelorama v1.2.5-stable 重开（`--spritesheet --frames 1-3|4-6|7-9 --scale 1|2` 逐行导出后按行拼 3×3）；帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB，5 层 线稿/底色/阴影/高光/道具。
- **下一步**：复核通过后接批 2（第 2 行 C2–C6）与批 3（第 3 行 7 个）；P-05 仍冻结；P-10 UI 套件 v2 规格待派。

## 2026-12-24 · P-09b 小修（hall.png 去墙中央盾徽；分支 art/p-09b-hall-no-crest，基准 74b59bb；PR #54：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/54）
- **状态**：已完成并待复核：`hall.png` 去掉墙中央大盾徽（含顶冠/射线/小印），留空素灰泥；`src/assets/scenes/guild-hall.png` 同步；mock/mock-390/spec/LICENSES/TASKS/PROGRESS 已更新。
- **数字**：hall 22,165 B sha1 `55f501a74105df14caa727be559dac80025b33f3` 23 色；mock 52,619 B `3c8e52be…`；mock-390 26,690 B `c78a0388…`；`pnpm verify` 17/240。
- **复现**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p09/{p09_hall.py,p09_mock.py}`（已删 WALL CREST 段，注释 P-09b）；重跑 `python p09_hall.py && python p09_mock.py`。

## 2026-12-24 · P-10 UI 套件 v2 13 槽位（分支 art/p-10-ui-kit-v2，基准 f8d76b5；PR #55 https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/55）

- **状态**：已完成并待复核合并。`src/assets/ui/v2/` 26 PNG（13× 1× + 13× @2x）+ `ui-kit.json`；`docs/art/p10/{spec.md,palette-ui-v2.json,ui-kit-preview.png}`；`docs/art/tools/build_p10_ui_kit.py`；TASKS/PROGRESS/HANDOFF/LICENSES 已登记。
- **关键数字**：26 PNG 合计 11,774 B（1× 5,033 + @2x 6,741）；色板 24 色无新增；单件 5–19 色；预览板 173,619 B sha1 `51a61b657d906da44cd3077fad039c334623f964`；`pnpm verify` 17/240 PASS；规则校验 `items 13 problems 0 ALL OK`。
- **复现**：仓库根跑 `python docs/art/tools/build_p10_ui_kit.py`（Pillow；确定性）；脚本同时重写 26 PNG、ui-kit.json、palette-ui-v2.json、ui-kit-preview.png。
- **接线注意**：`ui-kit.json` `stretch`：`xy` 九宫格（`slice` 1× 逻辑 px，@2x 用 slice×2）、`x` 仅水平拉伸、`false` 固定整数倍；13 个槽位名与 `src/style.css :root` 的 `--skin-*` 一一对应（style.css 未改，默认 none）。
- **未做**：未改业务代码/测试/文案/ref/style.css/其它 P-0x 资产；未部署；`ref/bulletin-board-ui-ref-2.png` 未入库。

## 2026-12-24 · T-021 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-021-ui-skin` / origin/main `01414ec`（美术 PR #55）；claim + 实现提交；派单 msg_a590bf21f774。
- **实现（D-031）**：`src/render/skin.ts` 用 Vite glob 读 `ui-kit.json` + 贴图（优先 @2x），写 13 个 `--skin-*`，全部失败不写保留 none；`main.ts` 启动 `applyUiSkin()` 并给 html 加 `has-ui-skin`。CSS 九宫格：panel/card `slice 32 fill` width 16/12px，按钮 `24 fill` width 8px，tab `8 24 fill` 4px 8px，chip `6 16 fill` 3px 5px（@2x 源图像素口径）；按钮金黄次蓝、详情接取覆盖蓝；`has-ui-skin` 隐藏 CSS 占位像素画与 ✕ 字符（DOM 文本保留）；详情纸卡加 `.quest-detail__cat` 40×40 类别位。业务/存储/文案/素材未动。
- **数字**：verify 18/248；dist app.js 224.57 kB（含 13 张 @2x base64 属预期）/ style.css 27.39 kB；zip 286,377 B / 69 files / unzipped 429,546 B / sha256 `be513def67d19f9ea25ea4028a78e90ad27a61ee24d2fa4d97bf27b154acb3cd`；audit 双 PASS 0 warning；源码 hex 7；saveImageToPhotosAlbum 字面 1；onclick= 2；localStorage 0、http 0。
- **e2e**：`scratch/t021-e2e/e2e_t021.py` 390×844 + 360×640，`errs=[]`；截图 `out/t021-list-390.png`、`t021-detail-390.png`、`t021-publish-390.png`、`t021-mine-empty-390.png`（另 `t021-detail-mine-390.png`、`t021-list-after-390.png`、`t021-list-360x640.png`）目检通过。
- **坑**：@2x 图 `border-image-slice` 必须 ×2（manifest slice 是 1× 逻辑值）；slice 过小会把贴图内部装饰卷进中心填充区变成大色块。

## 2026-12-24 · T-021 复审修正（同 PR #56，新 head）

- 按复审 msg_d8bd9e087ef6 修对比度与表单割裂：标题带浅象牙 hsl(32 66% 88%)/eyebrow 浅金/副文 hsl(32 34% 82%)；发布表单输入框浅纸底 hsl(36 58% 88%) + 深墨字 + 1px 深棕描边 + 2px 金棕焦点 + placeholder rgba(46,36,32,.55) + input min-height 44px；发布分类 chips 纸底深字/选中金底深字；页签 chips 未选浅象牙/选中深墨；空态话题段浅字。逻辑/存储/文案/素材未动。
- verify 18/248；zip 286,377 B / 69 files / unzipped 429,546 B / sha256 `be513def67d19f9ea25ea4028a78e90ad27a61ee24d2fa4d97bf27b154acb3cd`；audit 双 PASS；e2e 390+360 `errs=[]` 无溢出；重截 `t021-detail-390.png`、`t021-publish-390.png`、`t021-mine-empty-390.png`、`t021-list-390.png` 目检通过。

## 2026-12-24 · P-02 v3 批量第 2 批（5 个 3×3 行走 sheet，待评审；分支 art/p-02-v3-walk-batch2，基准 01414ec，rebase 至 89ec09a；PR #57：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/57）
- **状态**：已从最新 main `01414ec` 切 `art/p-02-v3-walk-batch2` 并落盘 5 个角色行走 sheet（r2c2..r2c6），已 rebase 到 `89ec09a`（T-021 换肤合并）并复跑 verify，待总调度复核/合并。
- **交付**：`docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, meta.json}` + `src/assets/characters/roster/<id>/{sheet.png, meta.json}` + `roster.json`（+ 更新 `r2a-row2-walk-compare.png`）；数字：.pxo 合计 154,888 B、sheet-1x 合计 25,159 B、roster sheet 合计 37,506 B、compare 合计 813,905 B；色数均 24；verify 18/248 PASS（rebase 89ec09a 后）。
- **复现 / 恢复**：构建脚本在 scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p02v3/batch2/{batch_walk.py, export_batch2.py, update_meta_batch2.py, make_compare_batch2.py}`（不入库，与批 1 同流程）；`.pxo` 可被 Pixelorama v1.2.5-stable 重开（`--spritesheet --frames 1-3|4-6|7-9 --scale 1|2` 逐行导出后按行拼 3×3）；帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB，5 层 线稿/底色/阴影/高光/道具。
- **下一步**：复核通过后接批 3（第 3 行 7 个：需先补 R2A 前视与 roster 条目）；P-05 仍冻结；P-10 已合并（main 01414ec）、T-021 已合并（main 89ec09a），不返工。

## 2026-12-24 · P-02 v3 批量第 3 批（第 3 行 7 角色前视+行走首次落盘，19/19；待评审；分支 art/p-02-v3-walk-batch3，基准 664f183）
- **状态**：已从最新 main `664f183` 切 `art/p-02-v3-walk-batch3` 并落盘第 3 行 C1–C7 共 7 个角色的 R2A 前视 + 3×3 行走 sheet；19/19 角色齐、`roster.json` 19 条全 walkReady，待总调度/产品负责人复核。
- **交付**：每角色 `docs/art/character-library/<id>/{<name>.pxo, <name>.png, <name>_2x.png, <name>_compare.png, <id>.pxo, sheet-1x.png, compare.png, meta.json}` + `src/assets/characters/roster/<id>/{front.png, sheet.png, meta.json}` + `roster.json` 新增 7 条；新增 `r2a-row3-compare.png`（1920×860）与 `r2a-row3-walk-compare.png`（1920×560）。数字：前视合计 1× 15,526 B / 2× 17,356 B / `.pxo` 52,298 B / 对比板 642,500 B；行走合计 `.pxo` 235,022 B / `sheet-1x` 48,343 B / roster sheet 57,341 B / compare 1,173,451 B；色数均 24；verify 18/248 PASS。
- **复现 / 恢复**：构建脚本在 scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p02v3/batch3/{row3_front_final.py, pixauto_row3.py, export_front_row3.py, fix_c5_front.py, batch_walk3.py, prepare_batch3.py, export_batch3.py, make_compare_batch3.py, update_meta_batch3.py, check_delivery3.py}`（不入库，与批 1/2 同流程）；前视 `.pxo` 为单帧 5 层，行走 `.pxo` 为 9 帧×5 层（线稿/底色/阴影/高光/道具，fps 8，循环 [1,0,2,0]），帧序 front-idle/front-stepA/front-stepB/back-idle/back-stepA/back-stepB/side-idle/side-stepA/side-stepB；`.pxo` 可被 Pixelorama v1.2.5-stable 重开（前视 `--export --scale 1|2`，行走 `--spritesheet --frames 1-3|4-6|7-9 --scale 1|2` 逐行导出拼 3×3）。
- **下一步**：复核通过合并后 P-02 v3 行走批量（19/19）收口；P-05 量产仍冻结（等规范放行）；P-10 已合并（main 01414ec），不返工。
## 2026-12-25 · P-02 v3 侧面修订 · 代表样张 3 个（待目检；分支 `art/p-02-side-views`，基准 main `1e6e9cf`）
- **状态**：3 个代表样张侧面行（r1c1 空手 / r3c5 长剑 / r3c7 弓）已落盘并提交到 `art/p-02-side-views`，待总调度目检方向；通过后立即补齐其余 16 个角色并开一张 PR。
- **交付**：每角色更新 `docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, side-revision-compare.png, meta.json}` + roster `src/assets/characters/roster/<id>/{sheet.png, meta.json}`；更新 `r2a-row1-walk-compare.png` / `r2a-row3-walk-compare.png`；`docs/art/character-library/README.md`、TASKS/PROGRESS/HANDOFF 登记；新增 `side-revision-compare.png` 三张（旧→新 1×/4× + 3 帧步态条 + 指标/哈希）。
- **数字**：旧→新 1× 变化 3,033 / 3,578 / 3,571 px；步态（2× full/leg，括号 1×）：r1c1 944/620（236/155）、948/660（237/165）、944/560（236/140）；r3c5 908/636（227/159）、864/624（216/156）、664/396（166/99）；r3c7 1196/724（299/181）、1156/704（289/176）、912/452（228/113），均过 ≥150/≥80 阈值；色数均 24 ⊆ 32 色板；`check_roster_sheets.py` 19/19 flags=OK；Pixelorama CLI 重开导出 1×/2× 与入库逐像素一致；`compare.png` 3 张 144,805–180,116 B、`side-revision-compare.png` 3 张 52,547–55,311 B，均 ≤300 KB。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p02side/{side_gait.py, build_repo_side.py, verify_pxo_exports.py, make_side_boards.py, update_meta_side.py}`（不入库）；侧面定稿仅本地只读 `ref/d9cd4091da0a326a959376dfadd12952.jpg`，不入库/不打包/不描摹；`.pxo` 9 帧 × 5 层（线稿/底色/阴影/高光/道具）可重开逐帧改。
- **下一步**：等总调度目检 3 个样张（`docs/art/character-library/<id>/side-revision-compare.png`）→ 通过后 16 个一次补齐（同一分支）→ 开 PR；P-11 看板娘等侧面修订合并后切新分支；P-05 仍冻结。

## 2026-12-25 · P-02 v3 侧面修订 · 全量 19 个补齐（分支 `art/p-02-side-views`，基准 main `1e6e9cf`，PR #60，待合并）
- **状态**：3 个代表样张目检通过后，其余 16 个角色侧面行已一次补齐；19/19 全部落盘、自检与 Pixelorama 重开导出一致；PR #60 已开（base main `1e6e9cf`），待合并后开 P-11。
- **交付**：每角色更新 `docs/art/character-library/<id>/{<id>.pxo, sheet-1x.png, compare.png, side-revision-compare.png, meta.json}` + `src/assets/characters/roster/<id>/{sheet.png, meta.json}`；重绘 `r2a-row1-walk-compare.png` / `r2a-row2-walk-compare.png` / `r2a-row3-walk-compare.png`（新增 row2 全量板）；更新 `docs/art/character-library/README.md`（全量 19 表）、`docs/art/LICENSES.md`、`docs/TASKS.md`、`PROGRESS.md`、`HANDOFF.md`、`src/assets/characters/roster.json`。
- **数字（全量）**：旧→新 1× 变化 2,556–3,773 px；步态 2× 最小 full 640（r3c3 待机-B 640/464）、leg 352（r3c6 待机-A 812/352）；1× 最小 full 160 / leg 88，均 ≥150/≥80 阈值；色数 r1c2 22、其余 24 ⊆ 32 色板；`.pxo` 30,311–35,609 B、`sheet-1x.png` 4–8 KB、roster `sheet.png` 7,942–9,619 B、`compare.png` 144,805–181,145 B、`side-revision-compare.png` 50,217–55,311 B（均 ≤300 KB）。
- **验证**：`check_roster_sheets.py` 19/19 flags=OK；`verify_pxo_exports.py` 19/19 `PXO EXPORT OK ... px equal`；`pnpm verify` 18 文件 248 用例 PASS；正面/背面 6 帧与 main 逐像素 0 差异；帧 0 = 已批准 front.png 逐像素。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p02side/{side_gait.py, specs16.py, build_repo_side.py, verify_pxo_exports.py, make_side_boards.py, update_meta_side.py}`（不入库）；侧面定稿仅本地只读 `ref/d9cd4091da0a326a959376dfadd12952.jpg`，不入库/不打包/不描摹；`.pxo` 9 帧 × 5 层（线稿/底色/阴影/高光/道具）可重开逐帧改。
- **下一步**：PR #60 已开（base main `1e6e9cf`，待合并）并回信总调度；PR 合并后立即从新 main 切 `art/p-11-receptionist` 做 P-11 看板娘；P-05 仍冻结。

## 2026-12-25 · P-11 · 公会看板娘素材（待评审；分支 `art/p-11-receptionist`，基准 main `8f50b66`，PR #62：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/62）
- **状态**：立绘抠图 + 40×56 像素正/侧/待机 2 帧已落盘并自检通过；PR #62 待总调度复核。
- **交付**：`src/assets/npc/receptionist/{portrait.png,front.png,side.png,idle.png,meta.json}` + `docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,portrait-check.png,meta.json,spec.md}`；`docs/art/LICENSES.md`、`docs/TASKS.md`、`PROGRESS.md`、`HANDOFF.md` 已登记。
- **数字 / 自检**：立绘 1024×1536 RGBA 407,751 B 138 色 alpha 0/255 opaque 434,999 px bbox (239,15)–(915,1526)，边缘亮中性灰白 0；像素 40×56 锚点 (20,55) 第 55 行透明、bbox front (4,5)-(33,54)/side (4,5)-(34,54)、18 色 ⊆ 32 色板；front 80×112 1,574 B、side 80×112 1,491 B、idle 160×112 两帧 1,931 B；待机 A/B 22 px 限眼部；`.pxo` 5 层×2 帧 8,930 B，Pixelorama CLI 重开导出 1×/2× 逐像素一致；`pnpm verify` 18/248 PASS。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p11/{pix_v3.py,pix_side.py,pix_final.py,p11_pxo.py,make_p11_boards.py,make_meta_p11.py}`（不入库）；参考 `ref/看板娘.jpg`、`ref/看板娘像素.jpg` 仅本地只读，未复制/未打包/未入库。
- **下一步**：复核通过合并后 P-11 结项；运行时接线（大厅显示看板娘）由前端按 T-023 契约另开任务；P-05 量产仍冻结。


## 2026-12-25 · P-11b · 看板娘像素稿严格重绘（待评审；分支 `art/p-11b-receptionist-redraw`，基准 main `90f0253`，PR #65：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/65）
- **状态**：按 `ref/看板娘像素参考-v2.jpg` 严格重绘完成并自检通过；PR #65 待复核。独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-art11b`（`pnpm install --frozen-lockfile`），主 checkout/其它 worktree 未动。
- **交付**：`src/assets/npc/receptionist/{front.png,side.png,idle.png,meta.json}` + `docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,meta.json,spec.md}`；`portrait.png`/`portrait-check.png` 未改；台账已登记。
- **数字 / 自检**：front/side/idle 2× 1,694/1,608/2,071 B（sha1 `3e272e94…`/`cf2ac535…`/`af6195ad…`）；1× 1,531/1,512/1,774 B；`.pxo` 5 层×2 帧 8,935 B `a2ea139c…`；对比板 1520×1170 404,711 B `c4c95a82…`（参考 v2 正/侧裁切标注 + 新稿 2×/4× + 旧 P-11 2×/4× 同框）；meta 6,713 B/`3afd90cf…`；spec 10,624 B/`ce407f68…`；bbox front (5,5)-(34,54)/side (5,5)-(33,54)；18 色 ⊆ 32 色板未新增；idle diff 32 px 仅眼部；Pixelorama CLI 重开导出逐像素一致；`pnpm verify` 20/276 PASS。
- **参考 v2 还原**：深棕 2px 弧形发带 + 脑后左侧蝴蝶结/垂带；中分刘海 + 两鬓垂胸长发、侧面发尾在身后；4×5 深棕大眼 + 1px 高光（几乎无眼白）、小嘴、腮红；白立领衬衫 + 棕领结；白泡袖→奶油袖口→棕腕带→手；束腰金方扣 + 左胯小包；围裙十字/U 纹；双层裙 + 浅米滚边 + 荷叶边；短靴翻边/窄管/外扩鞋头/深鞋底。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p11b/{pix_new.py,pix_side_new.py,build_p11b.py,make_board_p11b.py,make_meta_p11b.py,update_ledgers_p11b.py}` + `scratch/p11/p11_pxo.py`（不入库）；参考图主仓库 `ref/` 只读，未复制/未打包/未入库。
- **下一步**：PR #65 复核通过合并后 P-11b 结项；旧 P-11 保留；P-05 量产仍冻结。


## 2026-12-28 · P-11c · 看板娘像素稿严格对位版 + r2 面部轮廓圆化（待评审；分支 `art/p-11c-receptionist-trace`，基准 main `f00a32d`，PR #66：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/66）
- **状态**：按产品负责人 2026-12-28「需要严格对位版，授权操作」从参考 v2 16px 原生块逐格对位重做完成并自检通过；同日按反馈完成 r2 面部轮廓圆化（front/side 各 8 px）并重检；PR #66 待复核。P-11b 已合并 main（PR #65 → `7b9db89`）；P-11/P-11b 保留历史；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-art11c`，主 checkout/其它 worktree 未动。
- **交付**：`src/assets/npc/receptionist/{front.png,side.png,idle.png,meta.json}` + `docs/art/p11/{front-1x.png,side-1x.png,idle-1x.png,receptionist.pxo,receptionist-compare.png,meta.json,spec.md}`；`portrait.png`/`portrait-check.png` 未改；台账已登记。
- **数字 / 自检**：front/side/idle 2× 2,297/1,950/2,762 B（sha1 `17c76d02…`/`7798e6e5…`/`3685bf64…`）；1× 2,171/1,820/2,429 B；`.pxo` 5 层×2 帧 10,387 B `0c68a0b0…`；对比板 1520×1170 368,940 B `94725a20…`（参考 v2 正/侧裁切 + 新 P-11c 2×/4× + 旧 P-11b 2×/4× 同框）；meta 9,574 B/`7a1a633b…`；spec 15,207 B/`01f5534a…`；bbox front (6,5)-(32,54)/side (6,5)-(31,54)；18 色 ⊆ 32 色板未新增；idle diff 19 px 仅眼部；Pixelorama CLI 重开导出逐像素一致；`pnpm verify` 20/276 PASS。
- **r2 面部轮廓圆化**：正面 8 px（额头两角/下颌两角压暗、右下颌角 `#412923`、下巴墨线 9→7 px）；侧面 8 px（下颌两端压暗、补一层下巴肤色、`row20 x17..20` 墨线包圆下巴；x19/x20 新增像素纳入 mask）；bbox/18 色/idle diff/眼睛框不变；PR #66 已追加。
- **严格对位**：参考 1536×1024=96×64 个 16px 块 → 块内中位色去棋盘 → 原生 29×54/28×54 → 面积占优采样 27×50/26×50（不整图缩放）；金扣钉回 `#D9A94E`，外轮廓 `#080606`；参考图只读未入库/未打包。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p11c/{build_p11c.py,make_board_p11c.py,update_ledgers_r2.py,stats.json}`（不入库）；参考图主仓库 `ref/` 只读。
- **下一步**：PR #66 复核通过合并后 P-11c 结项；P-11b 旧稿保留；P-05 量产仍冻结。

## 2026-12-28 · P-12 · 待机/入场界面 + 个人面板像素素材套件（待评审；分支 `art/p-12-guild-waiting-profile`，基准 main `ae41293`，PR #71：https://github.com/zyxyzhr/Adventurer-Guild-Pixel-Front/pull/71）
- **状态**：按 handoff `msg_2ad27a3d0783` 完成并自检通过；参考图已按产品负责人授权抠图清理（参考原图只读、未入库/未打包）；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-art12`，主 checkout/其它 worktree 未动；P-11c PR #66 已合并（未动）。
- **交付**：`src/assets/ui/waiting/{loading-bg.png,bar-frame.png,bar-frame@2x.png,bar-fill.png,bar-fill@2x.png,btn-blue-gold.png,btn-blue-gold@2x.png,guild-crest.png,guild-crest@2x.png,kit.json}`；`src/assets/ui/profile/{panel-frame.png,panel-frame@2x.png,avatar-frame.png,avatar-frame@2x.png,divider.png,divider@2x.png,icon-scroll.png,icon-scroll@2x.png,icon-shield.png,icon-shield@2x.png}`；`docs/art/p12/{loading-profile-compare.png,spec.md,palette-p12.json,verify_assets.py,*.pxo×10}`；`docs/art/LICENSES.md` 与台账已登记。
- **数字 / 自检**：`loading-bg.png` 540×980 540,628 B `df864723…`（裁切 `(810,18)–(1350,998)`；y≥705 清烘焙 UI 并重绘木地板；新绘 16px 金框/角花）；矢量 UI 23 色 ⊆ `palette-p12`、alpha 0/255、`@2x` 严格 2× 最近邻；切片 bar 8/16、btn 16/32、panel 32/64、avatar 24/48；divider x=0↔191 无缝；`kit.json` 7,343 B `556d0518…`；对照板 2000×1540 1,212,785 B `5e8ee66e…`；10 `.pxo` 948,998 B；spec 15,396 B `6623cf30…`；`verify_assets.py` PASS；Pixelorama CLI 20/20 逐像素一致；`pnpm verify` 21/230 PASS；`pack_zip` 120 文件 1,520,570 B（sha256 `3e73618a…`）+ `audit_zip` PASS 0 warning。
- **复现 / 恢复**：scratch `C:/Users/USER/AppData/Local/hermes/cache/scratch/p12/{build_p12.py,parts_p12.py,parts2_p12.py,export_p12.py,make_p12_board.py,stats.json}`（不入库）；参考只读；`.pxo` 可重开。
- **下一步**：复核通过合并后 P-12 结项，由 T-028 前端按 `src/assets/ui/waiting/kit.json` 接待机界面/个人面板（T-027 并行不依赖）；P-05 量产仍冻结。

## 2026-12-28 · T-028 · 接入 P-12 素材：待机/入场界面 + 个人面板重做（REVIEW；分支 `feat/t-028-waiting-profile`，基准 main `7b7a549`）
- **状态**：按 handoff `msg_4dc0b99e9b17` 实现并验证完成，状态 REVIEW，待验收/PR 合并；基准 `7b7a549`（含 T-027 PR #70、P-12 PR #71）；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t028`；未改 `src/assets/**`、`docs/art/**`、`ref/`、业务存储/构建配置；不部署、不送审。
- **实现**：新增 `src/render/p12.ts`（kit glob + 运行时相对 URL + DPR @2x/双 slice + 缺图兜底）与 `src/views/waiting.ts`（loading/ready 待机页，950ms 本地进度、reduced-motion 100%、完成前点击不跳过、完成后按钮/任意位置进入、防重）；`src/app.ts` 接 `enterGuild`/`showWaiting`/`Session.waitingShown`、`AppOptions.skipWaiting?`/`waitingDurationMs?`、`startApp` 调 `applyP12Skin()`；`src/views/profile.ts` 按 P-12 重做（panel-frame/avatar-frame/divider/盾徽/icon-scroll/btn/EXP 条与确定性 `adventureExp`/空态/任务行/返回）；`src/style.css` 追加 T-028 段（全 hsl/rgba/var）。
- **数字 / 自检**：`pnpm verify` 24 文件 242 用例 PASS（新增 `tests/p12.test.ts` 3 例、`tests/waiting.test.ts` 5 例）；`dist/app.js` 444,476 B / `dist/style.css` 66,999 B；`pack_zip` zip 1,526,366 B / 120 files / unzipped 1,833,145 B / sha256 `715b25a4a4b95cfcec6900f0bbbb39f2b32cadc0547d9544ee04de3cb6c56c8f`；`audit_zip.py` + 官方 `audit_artifact.py` 双 PASS 0 warning；守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`=0、`src/style.css` hex 8 处/7 distinct。
- **e2e**：`scratch/t028-e2e/e2e_t028.py` 390×844 + 360×640 各 20 张截图 `scratch/t028-e2e/out/t028-*.png`，`errs=[]`：创建→待机 loading/ready→非按钮进大厅；刷新已有角色→待机 loading/ready→按钮进大厅；公告栏/个人面板返回无待机；个人面板空态/已发布态断言 + 目检；T-025/T-026/T-027 回归全通。
- **下一步**：PR 待验收合并；真机确认 @2x 贴图 DPR 清晰度/性能、原生顶栏高度/安全区、950ms 动画观感、既有相册/发帖流程；不部署/不送审。


## 2026-12-28 · T-029 · 待机界面排版/文案修正 + 看板娘立绘对话按新参考图优化（REVIEW；分支 `feat/t-029-waiting-dialog`，基准 main `7ee8ada`）
- **状态**：按 handoff `msg_bd217a06fe61` 实现并验证完成，状态 REVIEW，待验收/PR 合并；基准 `7ee8ada`；独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t029`；未改 `src/assets/**`、`docs/art/**`、`ref/`、存储/构建配置；不部署、不送审。
- **实现**：`src/views/waiting.ts` 初始进度 0、ready 清空状态文字+`aria-label="公会已就绪"`、提示 `aria-hidden=false`；`src/style.css` T-029 段：待机 `.waiting__ui` 底部锚定 flex column（状态 20+8→bar 24→14→按钮≥44→8→提示），状态/提示无边框仅硬边 text-shadow，ready 隐藏状态保留占位、提示 `waiting-blink` 闪烁（reduced-motion 关闭）；对话半透明暗幕 `rgba(6,8,22,.74)` 露出大厅、人物卡特写（48px 头像头肩特写（width 218%/left -59%/top -8%）、卡宽 min(48vw,200px)/高 62）、关闭 48×48、原立绘 contain（390 约 62–63% 视口/中心 43%，360 等比不压名字牌）、4 主（≥48）+2 次（70%、≥44）与 16×16 多色像素图标、底部对话框金边深蓝 +「看板娘 · 艾琳」+ ▼；`src/views/npcDialog.ts` 新选项层级/文案/顺序、新欢迎语、`formatNpcName`/`cardName`、16×16 图标矩阵；无新增素材/hex/存储/依赖。
- **数字 / 自检**：`pnpm verify` 24 文件 244 用例 PASS；`dist/app.js` 446,389 B / `dist/style.css` 72,232 B；`pack_zip` zip 1,527,717 B / 120 files / unzipped 1,840,291 B / sha256 `a52393691990263400e773651643c2cb91d46b034aa990c1dfbf34537b5b8cc0`；`audit_zip.py` + 官方 `audit_artifact.py` 双 PASS 0 warning；守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`/`new Image(`=0、`src/style.css` hex 8 处/7 distinct。
- **e2e**：`scratch/t029-e2e/e2e_t029.py` 390×844 + 360×640 各 20 张 + 320×568 待机 2 张 `scratch/t029-e2e/out/t029-*.png`，`errs=[]`；待机三档间距/无重叠/无边框/ready 行为、对话暗幕/人物卡/立绘比例/4+2 选项/多色图标/▼/对比度/无溢出、T-025/T-026/T-027/T-028 回归全通；目检通过。
- **下一步**：PR 待验收合并；真机确认暗幕对比/safe-area/极小屏清晰度/既有相册发帖；背景更接近参考（砖墙/彩窗/火把）或头像裁切微调由像素美术师另开任务；不部署/不送审。

- **复核修正（PR #74）**：头像改 `width:218%; height:auto; left:-59%; top:-8%; max-width:none` 头肩特写（原 cover/50% 4% 仍露全身）；测试/e2e 增比例偏移断言，重跑 verify 24/244、e2e 三档目检通过；zip 1,527,717 B、sha256 `a5239369…`。
