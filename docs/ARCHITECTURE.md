# 架构与运行边界

## 技术选型（T-001 定案，见 D-002）

- 语言：TypeScript；构建：Vite（lib 模式，单入口 iife 单包）。
- 产物：`dist/` = `index.html` + `app.js` + `style.css` + `manifest.json` + `assets/`；zip 的根目录必须有 `index.html`。
- 目标：Chrome/WebView 61 基线，ES2017；无 `type="module"`、无动态 import、无内联脚本 / 行内事件。
- 持久化：`src/platform/storage.ts` 的 `KeyValueStore` 适配层 → `window.xhs.miniTool.setStorage/getStorage`（客户端 9.46+）；仅开发态（`import.meta.env.DEV`，构建时被剔除）回退 `localStorage`。
- 平台能力优先级：`postNote`、`interactionOpenApi`（9.49+）、文件读写（9.49+）；排行榜 `submitScore` / `getRankList`（9.51+ 内测，T-033 仅作可选「最近委托」轻量索引，缺能力 / 未授权 / 失败隐藏）；云存储为内测，不作依赖。

## 当前实现（T-004 核实）

- S0 空壳件：Vite 8 + TypeScript 7 工程（`pnpm verify` = tsc + vitest + vite build）。
- S1 角色创建 ↔ Storage：`src/platform/xhs.ts`（buildVersion / clientVersion 判定）、`src/platform/storage.ts`（`KeyValueStore`：xhs / dev-browser / memory 三种）、`src/domain/profile.ts`（五张选项表、校验、v1→v2 升级）、`src/render/avatar.ts`（19×31 像素矩形合成 + canvas 绘制，D-008 基线）、`src/state/profileStore.ts`（`guild:v1:profile` 读写 + 升级写回）、`src/app.ts`（create / hall / board 视图切换）。
- S1b 角色五维自由组合（T-012）：性别 × 种族 × 发型 × 服饰 × 职业（武器）共 384 组合，创建页实时像素预览。
- `dist/` 产物：`index.html`、`app.js`（iife 经典脚本）、`style.css`、`manifest.json`。
- 打包：`python scripts/pack_zip.py` → `release/adventurer-guild-pixel-front-0.1.0.zip`（T-010 实跑 48,734 B，10 files，含 `assets/cards/quest-card-frame.png`）；`scripts/audit_zip.py` PASS（25 条文本规则，T-010 起）、官方 `audit_artifact.py` PASS（10 files, 0 warnings）。
- S2 公会场景 v2（T-017 / D-027）：`src/views/hall.ts`（全屏 `.scene` 100dvh + 画布等比 contain、虚拟摇杆（左半屏落点圆心/半径 32/死区 20%/pointerId+setPointerCapture）、情境交互键 `.scene__action`（仅 `nearBoard` 时显示可点，点按朝上开公告板）、提示胶囊 `.scene__hint`、HUD chip + 右上个人面板按钮、键盘 Arrow 4 向多键斜向、50ms tick 循环、`.scene__frame` data-pos/facing/frame/flip 钩子）、`src/world/scene.ts`（坐标 v2：PLAY_AREA {20,340,240,600}、SPAWN {180,470}、PROP_RECTS（board 76×96 / table 64×28 / chair 24×36 / rug 112×64）、HOTSPOTS、INTERACT_ZONE {122,84,116,172}、`nearBoard`、BLOCKERS、角色 40×56 脚底锚点 (20,55)）、`src/world/move.ts`（MOVE_SPEED 96、`stepVector` 归一化 + 轴分离碰撞 + 夹紧、`keysToVector`）、`src/world/touch.ts`（摇杆几何：`inJoystickZone` / `joystickVector` / `clampThumb`）、`src/world/anim.ts`（facing down/up/side + flip、帧序列 [1,0,2,0]@125ms、停止回帧 0）、`src/render/roster.ts`（`import.meta.glob` 自动发现 `src/assets/characters/roster/<id>/{meta.json,front.png,sheet.png}`、排序、`findRosterEntry`、`dimsFromMeta`、精灵加载器）、`src/render/scene.ts`（`drawScene` 2× 变换 + 关闭平滑；背景 → 地毯 → 公告板 → y-sort(椅 396 / 桌 396 / 角色 pos.y，同 y 角色在上)；占位背景墙 y<176/地板 ≥176/木纹；`HALL_V2_READY=false` 闸门（P-09 未落不贴旧 hall）+ 道具尺寸守卫（v2 素材 = rect×2 才直贴）；`drawActor` sheet 行走帧 / front 静止 / `drawAvatarRect` 回落；`drawRosterPortrait` 创建页与面板头像）。`src/render/assets.ts` 素材接口路径不变（5 张场景素材）。
- S2b 看板娘与离线对话（T-023 / D-034）：`src/world/scene.ts` 新增 `NPC_FOOT=(56,404)`、`NPC_RECT={36,349,40,56}`、`NPC_HOTSPOT_RECT={32,346,48,60}`、`NPC_BLOCKER={40,390,32,14}`（追加进 `BLOCKERS`）、`NPC_INTERACT_ZONE={24,356,72,72}`（**T-025 改**：`NPC_FOOT=(56,389)`、`NPC_RECT={36,334,40,56}`、`NPC_HOTSPOT_RECT={32,330,48,60}`、`NPC_INTERACT_ZONE={24,360,72,84}`，删除 `NPC_BLOCKER`）/ `nearNpc(pos)`、`sceneActionTarget(pos)`（公告板优先）；`src/render/npc.ts` 运行时相对路径加载 `./assets/npc/receptionist/{idle,front,portrait}.png`（`new Image()` + onload/onerror 静默兜底，`meta.json` 可选 `?raw` glob，`displayName/name` 回落「看板娘·艾琳」；`drawNpc` idle 2 帧 600ms 循环 → 缺 idle 回落 front → 缺图返回 false 由 CSS 占位）；`src/render/scene.ts` y-sort 增看板娘层（T-025 脚底 389，桌脚 396 之前由桌子后画遮下半身；主角 pos.y 按 y-sort 排序）；`src/views/npcDialog.ts` 离线视觉小说式底部浮层（`closed→intro→menu→reply`，6 选项，`role=dialog`/`aria-modal`/Esc/焦点归还/触控 ≥44px，立绘槽 48% 宽 + 缺图剪影占位）；`src/views/hall.ts` 看板娘热点按钮（点击开对话）、单一 `.scene__action` 双目标（公告板优先，「与看板娘交谈」）、提示胶囊、E 键、idle 动画定时器、`openNpcDialogFor` 首次回调；`src/app.ts` 并行读取 profile/events/quests 计算 `npcTalked`/`hasPublished` 并透传 `onNpcTalked`（首次写 `npc_talked` 一次）/`onOpenBoard`；`src/platform/events.ts` 末尾追加 `npc_talked`（共 9 项）。
- S3 任务公告栏面板 v2（T-005 起，T-018 / D-028）：`src/views/board.ts`（全屏木框 overlay `main.screen.board[role=dialog][aria-modal]`：标题条 `.board__bar`（纹章位 `[data-slot=crest]` + 「冒险者公会 · 任务公告栏」+ ✕ `data-action=close-board`）/ 两 Tab `role=tab`（悬赏任务 `all` / 我的委托 `mine`，T-025 去第三 Tab「接取指引」；无分类筛选行/无排序控件；顶部 padding 用 `--xhs-top-safe`）/ 纸卡列表 `article.quest-card`（`cat-code|cat-art` 插画槽位、合并徽章 `类别 · 待接取/已接取`、谢礼标签+文本、`accept-card` 蓝按钮经 `postNote` 发求接帖（T-025） / `detail` 金按钮查看详情、整卡可点）/ 空状态一行短句（mine 带 `empty-publish`）/ 无 `.topic-guide` 任务墙块与副标语（T-025），底部固定 `.board__foot` 仅 `发布悬赏`；详情 `.board__scroll--detail` + 纸卡 `.quest-detail` + 原 `.quest-actions` 全动作不变（`saveBtn.onclick` 同步栈唯一相册调用点 T-016b 原样）；发布页移入 `.board__sheet` 纸卡内胆、表单逻辑未动；overlay 行为：`html/body.board-open` 锁滚动、`main.focus` 管理、Esc 关闭、cleanup 归还焦点）；`src/domain/quest.ts`（`Quest` 类型、`SEED_QUESTS`（T-025 清空为 `[]`，保留导出兼容）/ `PINNED_QUEST` 置顶征集、`isQuest`、`mergeQuests` / `filterQuests` / `findQuest`、`categoryLabel` / `statusLabel` / `publisherLabel` / `formatQuestDate`，`QUEST_CATEGORIES` 两类）；`src/state/questStore.ts`（`guild:v1:quests` 读写 + 容错）；封面样式在 `src/style.css` 的「S3 任务公告栏面板 v2」段（hsl/rgba 占位皮肤 + `--skin-*` P-10 槽位，缺图 none 回落）。
- 视觉系统（T-026 / D-036）：`src/style.css` 末尾追加 T-026 像素段（全部 hsl/rgba、无新增 hex）：全局直角（`border-radius:0 !important`）+ 硬边描边/硬 offset 阴影 + 2px 金色 focus-visible；`button{min-height:44px}`、输入 16px、`--font-pixel` 系统等宽仅用于 `.counter`；场景背景改硬边像素色带（`repeating-linear-gradient` 0/8/16px 硬停），`.scene__frame` 去模糊落影；创建页/大厅 HUD/公告栏/发布/个人面板/立绘对话逐页硬边像素化（P-10 13 贴图槽位与 `has-ui-skin` 机制保持）；公告栏单卡列表加木纹像素格 + `.board__list::after` 纹章收尾，发布/详情页 `.board__head` 独立金边深蓝页头（不贴返回条不裁字）；对话改纯色/硬阶深蓝底 + 2px 金边 + 内 1px 深色间隔 + 方形硬边选项（无渐变、无模糊阴影、按压位移）；`prefers-reduced-motion` 关闭平滑过渡。验证新增 `tests/pixel.test.ts`（8 例）与 e2e 全元素样式扫描（radius 0/无平滑渐变与模糊/触控≥44/输入 16px/对比≥4.5）。
- 大厅交互小修（T-027 / D-037）：`src/views/hall.ts` 抽 `drawChip()` 在初始与 `createSpriteStore` `onReady` 时重绘 HUD 80×112 缩略图（entry 由 `findRosterEntry(list, profile.charId)` 选中，`chip.dataset.charId`），修复 sprite 异步加载后停在旧五维头像；摇杆 `moveThumb` 在 `clampThumb` 夹紧拇指的同时把超出半径位移写入 `base.style.transform`，底盘跟随手指、拇指绝对位置=手指，松手复位；`.scene__hint` 移入 `.scene__frame`，CSS `top:10%; transform:translate(-50%,-100%)`，`placeHint` 按目标写 `dataset.target`/`scene__hint--npc|board`/left·top 百分比（NPC `15.556%/51.563%`、公告板 `50.000%/14.063%`），不再共用底部中央；`.scene` `touch-action:none` 保留；不改 NPC 立绘/交互区/素材/存储。测试新增 `tests/hall.test.ts` 2 例并扩展 `tests/app.test.ts` 摇杆/提示/样式断言；e2e 追加 HUD 像素比对、触控拖动、双目标提示截图。
- 待机/入场 + 个人面板（T-028 / D-038）：`src/render/p12.ts` 用 `import.meta.glob("../assets/ui/waiting/kit.json", { eager: true, import: "default" })` 读 P-12 kit，按 `devicePixelRatio >= 2` 解析 @2x 文件与双倍 slice（bar 8/16、btn 16/32、panel 32/64、avatar 24/48），写 `--p12-*` 变量与 `html.has-p12`；素材走运行时相对 URL `./assets/ui/<file>`（不 inline 进 app.js），缺 kit/缺图返回 null 走 CSS 深蓝金边兜底。`src/views/waiting.ts` 渲染 `<main class="waiting" data-view="waiting" data-ready data-progress>`：`loading-bg.png`（540×980）等比 contain、顶部 `env(safe-area-inset-top)+56px`、深海军蓝硬边像素带，底部净空区「正在连接公会…」+ 九宫格 `bar-frame/bar-fill`（950ms，`prefers-reduced-motion` 直接 100%）+ 完成后启用 `.p12-btn[data-action="enter-guild"]`「进入公会」与「点击任意位置继续」；完成前点击不跳过、完成后任意非按钮区域或按钮进入、`entered` 防重。`src/app.ts` `startApp` 调 `applyP12Skin()`，`AppOptions` 增测试用 `skipWaiting?`/`waitingDurationMs?`，`Session.waitingShown` 保证同会话只一次，已有 profile 与创建成功统一 `enterGuild()` → `showWaiting()` → `showHall()`（`showHall` 不重复待机）。`src/views/profile.ts` 重做：`panel-frame` 九宫格 + 盾徽页头 + `avatar-frame` 叠真实立绘 canvas + 昵称/五维/加入日期 + `divider` + `adventureRank`/确定性 `adventureExp`（EXP 条 `x / 100`）+ 发布/接取卷轴区块与空态 + `.p12-btn` 返回按钮；`profile_opened`/onBack 保留。`src/style.css` 追加 T-028 段（全 hsl/rgba/var，hex 仍 8 处/7 distinct）。测试新增 `tests/p12.test.ts` 3 例、`tests/waiting.test.ts` 5 例，同步 `tests/app.test.ts`/`tests/profilePanel.test.ts`；e2e 追加待机 loading/ready/进入与个人面板空态/已发布态。
- S5 接取 + 个人面板 + 本地事件（T-007）：`src/state/acceptedStore.ts`（新：`guild:v1:accepted` 读写，`loadAccepted` / `appendAccepted`）、`src/platform/events.ts`（新：`guild:v1:events` 本地事件，写失败静默）、`src/domain/quest.ts`（`applyAccepted` / `canAcceptQuest` / `adventureRank` / `normalizeAcceptedList` / `QUEST_FILTERS` 加「我接取的」）、`src/views/board.ts`（读 accepted 合成、详情接取按钮与状态行、5 chip）、`src/views/profile.ts`（新：`renderProfilePanel`，只读展示角色资料 + 成长反馈 + 我发布的 + 我接取的）、`src/views/hall.ts`（HUD 加「个人面板」按钮，其余不动）、`src/app.ts`（`showProfile` + 5 个事件埋点）。种子任务仍不落存储：接取态记在 `guild:v1:accepted`，运行时由 `applyAccepted(quests, accepted)` 纯函数合成（返回新对象，不改入参 / 种子常量，不碰 `guild:v1:quests` 与 `mergeQuests`）。**T-025**：个人面板去副标题/等级说明/「关于本工具」披露段，空态一行短句，不再展示旧 accepted 列表；公告栏去 `accepted` 只读 Tab（文件读写保留兼容）。
- S6 任务单卡片 + postNote（T-008；T-015 换 P-06 模板；T-016 相册保存移入 click 同步栈）：`src/render/card.ts`（`CARD_W=1080` / `CARD_H=1440`、`FRAME_PATH` / `loadCardFrame`（1500 ms 超时，成功缓存、失败不缓存）/ `ZONES` / `wrapText` / `renderQuestCard` / `buildQuestCardDataUrl`（**async**，第三参 loader 可注入）/ `drawQuestCard`；模板通道 `drawImage(frame,0,0,1080,1440)` + T1–T8 八区动态字（p06-spec §3，只用 ink/ivory/robeDark，无字面 hex，不画任何静态标签）；模板失败 / 超时 / 抛错 → 降级旧占位版式 `drawPlaceholderCard` 仍 `{ok:true}`；无 canvas / toDataURL 抛错 → `{ ok:false, reason:"no-image" }`）、`src/platform/xhs.ts`（可选类型 `postNote?` / `writeTempFile?` / `saveImageToPhotosAlbum?`、`PostNoteOptions` / `PostNoteImageResource` 与薄封装 `postQuestNote` / `writeTempImage` / `canSaveImage`（T-016 删异步 `saveImage`，`canSaveImage` 只按方法名前缀/后缀探测、不在包内写完整方法名）、导出 `isMiniToolOk`）、`src/domain/quest.ts`（`NOTE_CONTENT_MAX=1000` / `NOTE_TOPIC` / `NOTE_TOPIC_HINT` / `buildNoteTitle` / `buildNoteContent`；T-032 起 `appendNoteTopic` 将话题固定末行，超长只裁正文）、`src/state/questStore.ts`（`markPostedToNote`：只写 `guild:v1:quests`，坏数据 / 找不到 → `not-found` 不写不覆盖、已标记 → `already` 不写、失败 `write-failed`）、`src/platform/events.ts`（末尾追加事件 `quest_posted_to_note` 共 6 个）、`src/views/board.ts`（me 详情 `.quest-actions` 内「发布到任务墙」/「再次发布到任务墙」+ 状态行 + `[data-err="post-note"]` + 条件显示的「保存卡片到相册」兜底；列表 me 卡 `quest-badge--posted`「已发任务墙」；`postToWall`；T-016 删 `saveCardToAlbum`，改 `prepareSaveCard` 预生成 dataUrl 缓存（`BoardOptions.cardBuilder?` 可注入；未就绪禁用「卡片准备中…」）+ 兜底按钮 click 回调**同步**直接调 `tool.saveImageToPhotosAlbum({ filePath: url })`（全包唯一调用点，JS-MEDIA-001）后 `.then` 更新 notice/error；notice `data-notice="posted"` / `"saved-card"`）。不承诺审核结果（只写「已唤起发布页，发布结果以小红书为准。」），`postedToNote:true` 仅在 postNote 成功（已唤起）后写；postNote 不可用 / 失败不写标记不记事件。真机 `postNote` / `writeTempFile` 返回形态与相册 `photos` 授权未验证（留 T-010）。
- S7 评论区接单引导 + 话题引导（T-009）：`src/platform/xhs.ts`（追加 `CommentMediaBean` / `CommentDraftPayload` / `InteractionOpenApiOptions` / `InteractionOpenApiResult`、`MiniToolLike.interactionOpenApi?` 与 `canOpenComment` / `openCommentDraft`，同步方法存在 + buildVersion ≥ 9490 判定；成功 = 不抛且（无 errMsg 或 `:ok`）且 `routed !== false`，`routed:false` → `not-routed`；不改既有函数）、`src/domain/quest.ts`（`COMMENT_DRAFT_MAX=120` / `buildCommentDraft` 话术模板，含昵称与任务标题）、`src/platform/events.ts`（末尾追加 `comment_guide_opened`，共 7 个）、`src/views/board.ts`（可接种子详情在「接取任务」后加评论区接单区：说明行 + 条件按钮 `[data-action="comment-guide"]`「去评论区接单」+ `[data-err="comment-guide"]` + 常驻可选中话术 `[data-role="comment-draft"]`（`user-select: text`）+ 手动指引 + 可选中话题行；`openCommentGuide` 点击即记事件、卡图 filePath 可选进 `media_bean`、snapshot `{v:1,q:id}` ≤ 2KB、`saveToAlbum:false`；列表底部静态 `.topic-guide` 话题块；me / 已接取（我）/ 已被接走不加接单区，T-007 文案不动）、`src/style.css`（`.comment-guide*` / `.comment-draft` / `.topic-guide*`，仅 `var(--*)`）。不改 schema、不存 noteId / noteUrl；`hall.ts` 未动。真机未验证：`interactionOpenApi` 宿主上下文（评论落到哪条笔记）/ 返回字段 / snapshot 读取入口 / media_bean 用 writeTempFile 产物是否被接受 / 调用后小工具关闭的返回路径 / WebView 61 长按选中复制（留 T-010）。
- S8 合规审计 + 送审件（T-010）：`scripts/audit_zip.py` 文本规则 19 → **25 条**（+`prompt(`、`a[download]`、`target=_blank`、`location.(href|assign|replace)`、传感器事件、`document.write(`；不加 `new Image(`——`src/render/assets.ts:60` 合法）；`docs/RELEASE-CHECKLIST.md`（14 节，逐条实跑输出）；`docs/release/{preview,submit}.example.json`（送审载荷模板，`authorizations` 在 submit 载荷、不在 `manifest.json`，D-019）；`src/views/profile.ts` 个人面板底部静态披露块 `[data-role="disclosure"]`（`.profile__disclosure`，三条短句，`src/style.css` 仅 `var(--*)`）；`.gitignore` 加 `ref/` 且 `release/` 收窄为 `/release/`（使 `docs/release/` 可入库）；`tests/profilePanel.test.ts` +1 用例。
- T-033 最近委托轻量索引（2026-12-31 / D-043 / FR-018）：`src/domain/recentQuests.ts`（`RECENT_BOARD=1` / `RECENT_PERIOD="all"` / `RECENT_LIMIT=5` / `RANKING_MIN_CLIENT_VERSION=9510` / `RECENT_ANCHOR_MS=Date.UTC(2024,0,1)` / `RECENT_SLOT_MS=15min` / `RANKING_MAX_SCORE=1_000_000`；`encodeRecentQuestScore(postedAt, category)` = `floor((postedAt-anchor)/slot)*2 + (art?1:0)`，越界返回 null；`decodeRecentQuestScore`；`buildRecentQuestEntries(rows, nowMs, limit)` 过滤非法 / 未来超过 1 个时间槽的分数、昵称 trim/截断 24 字/空值兜底「匿名冒险者」、按 score 降序取前 5；`formatRecentQuestTime` 本地时区 MM-DD HH:mm）；`src/platform/xhs.ts`（`MiniToolLike.submitScore?` / `getRankList?`、`RankPeriod`、`canFetchRankList` / `canSubmitRankScore` 按方法存在 + 同步 buildVersion ≥9510、`fetchRankList(board, period)` 返回 `{ok:true, rows}` 或 `{ok:false, reason:"unavailable"|"failed", code?}` 保留 `errCode`、`submitRankScore(board, score)` 失败不抛出）；`src/views/board.ts`（`RecentStatus = hidden|loading|ready|empty`；公告栏「悬赏任务」Tab 在 `board-local-hint` 后插入 `section[data-role="recent-quests"][data-state]`「最近委托」+「最多显示 5 条」+ 列表 + 指引行，纯展示；打开公告栏时 `loadRecentQuests()` 请求一次 `getRankList({board:1, period:"all"})`，`2002` 退避 500/1000/2000ms 最多 3 次，`1005/1006/10003` 与其他失败 / 版本不足隐藏，`data: []` 显示空态；`postToWall` 的 `postNote` 成功后调用 `submitRankScore(RECENT_BOARD, encodeRecentQuestScore(quest.createdAt, quest.category))`，失败静默不阻断 `markPostedToNote` / 提示 / 事件，成功后若可读榜则静默刷新；unmount 清定时器并递增 seq；`mine` Tab 不显示）；`src/style.css` 末尾 `.recent*` 纯 hsl 纸色硬边样式（不使用 `--skin-card-paper` 大面积背景，避免九宫格装饰覆盖标题/提示）；不改存储 schema / 事件 / 依赖。真机容器 `getRankList` / `submitScore` 与错误码仅按文档与单测 mock，待新预览验证。
- 真机与窄屏：390×844 与 320×568 只读 e2e 通过（scrollWidth===innerWidth、控件不越界、披露块完整）；T-033 浏览器 E2E（390×844，mock `window.xhs`）公告栏展示 5 条最近委托、无溢出、无控制台错误；真机 `redapp preview` / `submit` 与软键盘未验证（需本人扫码）。

## 模块

| 模块 | 位置（规划） | 职责 | 数据边界 | 验证入口 |
| --- | --- | --- | --- | --- |
| App / Shell | src/main.ts、src/app.ts | 视图切换、全局状态、错误兜底 | 内存 | vitest + jsdom |
| Platform | src/platform/xhs.ts | `window.xhs` 能力探测（方法 + buildVersion）、postNote / writeTempFile 薄封装（T-008）、`canSaveImage`（T-016：探测相册方法存在；相册调用唯一处已移入 board click 同步栈）、interactionOpenApi 薄封装 `canOpenComment` / `openCommentDraft`（T-009，9.49+）、排行榜薄封装 `canFetchRankList` / `canSubmitRankScore` / `fetchRankList` / `submitRankScore`（T-033，9.51+）、`isMiniToolOk` | — | 单测（假 miniTool） |
| Storage | src/platform/storage.ts | 版本化读写、JSON 存值、异常处理 | guild:v1:* | 单测 + mock |
| Character | src/domain/profile.ts、src/views/create.ts | 角色创建、五维选项表、校验、v1→v2 升级 | guild:v1:profile | 单测 + DOM 测试 |
| Avatar | src/render/avatar.ts | 19×31 像素矩形合成（五维组合）+ canvas 绘制；无 canvas 时静默跳过；`drawAvatarRect` 供场景复用 | — | 单测（384 组合边界）+ 截图 |
| UI 贴图槽位 | src/style.css `:root --skin-*`（P-10，默认 none） | 木框/纸卡/按钮/Tab/chips/关闭/纹章/类别插画/羽笔 13 个槽位，缺图回落 CSS | — | 截图目检 |
| World | src/views/hall.ts、src/world/{scene,move,touch,anim}.ts、src/render/{assets,scene,roster}.ts | 公会场景 v2（360×640 固定单屏）、虚拟摇杆 8 向 + 轴分离碰撞、情境交互键、3 视角行走动画、名册自动发现、公告板热点、看板娘热点/站位/NPC 占位与 idle 动画 | 内存（不持久化位置） | 单测（移动/热点/素材回落/NPC 坐标边距）+ jsdom 视图切换 + CDP 触控 e2e |
| NPC / Dialog | src/render/npc.ts、src/views/npcDialog.ts、src/world/scene.ts（NPC 常量） | 看板娘运行时素材加载（idle/front/portrait + 可选 meta）、`drawNpc` 2 帧 idle 与回落、离线 RPG 对话浮层（intro→menu→reply，6 选项，状态感知，Esc/焦点归还/触控 ≥44px） | 读 guild:v1:events（`npc_talked` 首次）/guild:v1:quests（是否已有发布），不新增 key | 单测（素材兜底/drawNpc/对话状态机/焦点/禁词）+ jsdom 集成 + CDP e2e |
| Quest | src/domain/quest.ts、src/state/{questStore,acceptedStore}.ts、src/views/{board,publish,profile}.ts | 置顶征集 + 本机任务（T-025 去 demo 种子）+ 公告栏面板 v2（全屏 overlay/两 Tab/无筛选/纸卡/空态/详情，T-018 起，T-025 精简）+ 发布表单（T-006）+ 个人面板（T-007）+ 任务墙发布与 `postedToNote` 标记（T-008）+ 评论区接单话术与 `tags` 话题（T-009/T-025） | 读 / 写 guild:v1:quests（T-005 只读，T-006 追加写入，T-008 `markPostedToNote` 仅置 `postedToNote:true`）、读写 guild:v1:accepted（T-007） | 单测（种子合法性 / 合并 / 容错 / 表单校验 / 追加写入 / 接取记录 / 成长等级 / 笔记模板 / `markPostedToNote`）+ jsdom 视图测试 + CDP e2e |
| Recent | src/domain/recentQuests.ts、src/views/board.ts（recent 区） | 最近委托轻量索引：分数编码/解码（15 分钟时间槽 + 分类位）、前 5 条构建、时间格式化；公告栏只读展示与 2002 退避、失败隐藏 | 不读写本地存储；昵称仅内存；排行榜调用失败静默 | 单测（recentQuests/board/xhs）+ 390×844 浏览器 E2E |
| Card | src/render/card.ts | Canvas 任务单卡片（1080×1440；P-06 模板底图 + T1–T8 动态字，异步加载 + 降级占位，不挂 DOM，不画头像 / 二维码 / 外链） | —（读 `assets/cards/quest-card-frame.png`） | jsdom 假 ctx 断言（模板 + 降级）+ CDP HTTP 解码 PNG 截图 |
| Analytics | src/platform/events.ts | 本地事件（不上报；9 个事件名：T-009 的 7 项 + T-022 `quest_accept_intent_posted` + T-023 `npc_talked`，上限 100 条，写失败静默，只存 `{ t, name }`） | guild:v1:events | 单测 |

## 数据模型（Storage）

```
key: guild:v1:profile   → CharacterProfile（schemaVersion: 2，T-017 兼容扩展 charId）
  { schemaVersion: 2, charId, nickname, gender, race, hair, outfit, job, createdAt }
  旧档无 charId：upgradeProfile 运行时映射 standard-r1c1（不改写旧字段）；charId 长度 1..64
  // 选项表：GENDERS 2 / RACES 4 / HAIRS 4 / OUTFITS 4 / JOBS 3（src/domain/profile.ts）
  // v1（appearance + job）在 loadProfile 时由 upgradeProfile 升级并写回（D-007）

key: guild:v1:quests    → Quest[]（T-005 只读加载；T-006 起追加写入，裸数组不加 wrapper）
  { id, title, category: 'code' | 'art', description, rewardLabel, deliveryNote,
    publisher: 'me' | 'seed', status: 'open' | 'accepted', acceptedBy: null | 'me' | 'seed',
    createdAt, postedToNote?: true }
  // 种子任务（T-025 已清空为 SEED_QUESTS=[]，仅保留导出兼容；旧 8 条 demo 不再是默认列表）是 src/domain/quest.ts 的代码常量，
  // 不写进存储；该 key 只存用户自己发布的（publisher: 'me'）。读取时逐项校验，
  // 缺失 / 坏 JSON / 非数组 → 空数组，非法项丢弃（src/state/questStore.ts + mergeQuests）。
  // T-006 写入（appendStoredQuest）：读出 → 只保留合法且 publisher 'me' 的项 → 追加新任务
  // → 整体写回；id = me-<createdAt>（撞 id 加 -2、-3…）；发布时不写 postedToNote（T-008 由
  // markPostedToNote 在 postNote 成功后只把该条置 postedToNote:true，其它字段原样；坏数据 /
  // 找不到 → not-found 不写不覆盖、已标记 → already 不写、写失败 → write-failed）；
  // 坏 JSON / 非数组视为空并直接覆盖（reset 提示），本机最多 50 条（QUEST_LOCAL_MAX），
  // 满时不写；set 返回 false 由表单提示，不静默（D-005）。

// key 约定（D-005 / D-007 / D-014）：仅用 guild:v1:<逻辑名> 前缀，只增不改；
// 新增 key 须在 DECISIONS 记录；值均为裸 JSON（不加 wrapper）；同一个 key 只由归属模块写。
key: guild:v1:accepted → { id: string, at: number }[]   // T-007 接取记录（裸数组，上限 50，QUESTS_ACCEPTED_MAX）
  // 只记种子任务的接取：applyAccepted(quests, accepted) 纯函数运行时合成
  // （只对 publisher 'seed' 且 status 'open' 且 acceptedBy null 的项改为 accepted / 'me'）。
  // 读取：缺失 / 空串 / 坏 JSON / 非数组 / get 抛错 → []；只留合法项（id 非空 ≤64、at 有限数），
  // 同 id 去重保留最早（at 最小）一条。写入（appendAccepted）：读 → 过滤合法 → 同 id 幂等不写
  // → 满 50 条 full 不写 → 写回裸数组；坏数据覆盖为 [新记录] 并带 reset；
  // set 返回 false / 抛错 → write-failed（D-005 不静默，详情页提示并恢复按钮）。
  // 零碰 guild:v1:quests / guild:v1:events。

key: guild:v1:events    → { t, name }[]   // 仅本地，不上报
  // T-007 FR-008 / T-008 FR-009 / T-009 FR-010 / T-022 / T-023：9 个事件名（只增不改，snake_case）：
  // character_created / board_opened / quest_published / quest_accepted / profile_opened /
  // quest_posted_to_note（T-008 末尾追加）/ comment_guide_opened（T-009 末尾追加）/
  // quest_accept_intent_posted（T-022 末尾追加）/ npc_talked（T-023 末尾追加，首次打开看板娘对话记一次）；
  // 只存 { t, name }，不含昵称 / 任务 id /
  // 标题 / 五维 / 设备信息；上限 100（EVENT_MAX，追加后 slice(-100) 保留最新）。
  // 写失败静默（吞掉、不弹错、不阻塞主流程）：D-005「写失败不得静默」约束用户数据
  // （profile / quests / accepted），events 是自用遥测，不在其列（D-014）。
```

- 字数上限对齐 `postNote`：标题 ≤20 字、描述 ≤200 字（正文总限 1000 字）；发布表单另设谢礼 ≤20 字（`QUEST_REWARD_MAX`）、交付说明 ≤100 字（`QUEST_NOTE_MAX`），字数按 `.length`（UTF-16）计，`isQuest` 同卡这两项上限但不卡非空（表单负责必填）。
- 配额：单 key ≤1MB、总 ≤10MB；100 条任务估算 <60KB。
- iOS 上 `getStorage` 读不到 key 时 `data` 为 `null` 或 `""` → 都按无数据处理。

## 素材接口（美工轨 P 系列，见 docs/TASKS.md）

| 路径 | 尺寸 | 来源任务 | 代码用途 |
| --- | --- | --- | --- |
| `src/assets/characters/hero.png` | 32×32 | P-02 | 主角精灵（T-004 换图） |
| `src/assets/scenes/guild-hall.png` | 720×1280 | P-03 | 公会场景背景 |
| `src/assets/scenes/board.png`、`chair.png`、`table.png`、`rug.png` | 随 P-01 | P-04 | 场景物件（公告板为热点） |
| `src/assets/ui/*` | — | P-05 | CSS 画不出的 UI 件 |
| `src/assets/cards/quest-card-frame.png` | 1080×1440 | P-06 | 任务单卡片模板底图（D-018；旧口径 `src/assets/ui/card-frame.png` 废止） |
| `src/assets/audio/*.mp3` | — | P-08（可选） | 音效 / BGM |
| `src/assets/npc/receptionist/{idle,front,portrait}.png` + `meta.json` | idle 2 帧横向 160×112（80×112/帧）、front 80×112、portrait 1024×1536、side 可选；meta 含 `displayName/name` | P-11 | 看板娘站立（idle 2 帧 600ms → front 回落）/ 对话半身立绘 / 名字条（T-023） |

- 占位优先：素材未交前由代码轨用代码 Canvas 占位（不往 `src/assets/` 放占位文件，该目录属美工轨写权限），交付后按接口路径替换。
- 素材加载路径（T-004）：`src/render/assets.ts` 用页面相对路径字符串 `./assets/<接口路径去 src/ 前缀>` 加载（如 `./assets/scenes/guild-hall.png`）；lib 模式 iife 下不能用 `import.meta.url`，也不 `import` 素材（会被打 hash）。`vite.config.ts` 的自写 `guild-copy-src-assets` 插件在 `closeBundle` 把 `src/assets/` 复制到 `dist/assets/`，并设 `assetsInlineLimit: 0` 防止小图内联成 base64。加载失败 / 未交付时 `get()` 返回 `null`，渲染层回落代码占位，`drawImage` 抛错也不外泄。
- 看板娘素材加载（T-023 / Q9）：`src/render/npc.ts` 用运行时相对路径 `./assets/npc/receptionist/{idle,front,portrait}.png` + `new Image()` onload/onerror，不用 `?url` 导入 PNG、不把图片打进 `app.js`；`meta.json` 通过 `import.meta.glob("../assets/npc/receptionist/meta.json", { eager, query: "?raw" })` 构建期可选读取（未落盘时为空表，默认名生效；落盘后重新构建进入包）。缺图时渲染层隐藏画布精灵并显示 `has-sprite` 对应的 CSS 占位（站立剪影+「看板娘」/ 立绘剪影+「看板娘」），不抛错、不阻塞。
- 场景逻辑坐标：固定 360×640 单屏、不滚动、不跟随镜头；角色脚底为锚点，可走范围 `PLAY_AREA`（x 14..346 / y 220..616），出生点 (180, 520)；舞台由 JS 等比缩放到可用区域（不依赖 `aspect-ratio`）。背景倍率已由 P-01 v1.0 / D-009 Q3 裁决（背景按 CSS 等比缩放、允许非整数倍；角色与物件等像素关键层保持整数倍），与现有 `fit()` 实现一致，代码不写死倍率。
- 占位色板（T-013）：`src/render/avatar.ts` 导出 `PALETTE`（`docs/art/style-guide.md` §1 的 16 色 token → hex）；角色占位（`avatar.ts`）与场景占位（`render/scene.ts`，墙/墙裙/地板/砖缝/地毯/毯边/木/木暗/板/板内/纸 11 层两两不同 token）全部取色都引用 `PALETTE.*`，`dist/app.js` 里只出现 16 色 hex。CSS 层（DOM 文本/面板/边框）沿用 CSS 变量 `--bg/--ink/--muted/--accent/--line/--panel/--danger`（`--accent` = 08 麦金 `#E0C04A`、`--panel` = 01 墨黑 `#1F1A24`），与像素层双层并存；`src/style.css` 规则体里除 `.primary` 文字色（色板 01）外不再写字面 hex，一律走变量。
- 待机/对话反馈修正（T-029 / D-039）：`src/views/waiting.ts` 初始 `setProgress(0)`，ready 时清空状态文字改 `aria-label="公会已就绪"`、提示 `aria-hidden="false"`；`src/style.css` T-029 段把 `.waiting__ui` 改底部锚定 flex column（状态 20+8→bar 24→14→按钮 44→8→提示），状态/提示透明无边框 + 硬边 text-shadow，ready 隐藏状态保留占位、提示 `waiting-blink` 闪烁（reduced-motion 关闭）；`.npc-dialog` 改 `rgba(6,8,22,.74)` 半透明暗幕 + 极轻硬边纹理、veil `rgba(6,8,22,.4)`；人物卡 `min(48vw,200px)`/62、头像 48 方框 `portrait.png` 头肩特写裁切（`width:218%; height:auto; left:-59%; top:-8%; max-width:none`，实际约 200% 框宽、左移约 50%、上移约 3%，含完整头顶/脸/领结/肩部）、关闭 48×48；立绘容器 `left:-5%; width:96%; height:97%`（短屏 bottom 6px）contain 居中底部（390 约 62–63% 视口、中心约 43%）；右栏 4 主（≥48）+首本次按钮额外 6px+2 次（70% 宽、≥44、右对齐）；16×16 多色像素图标（每项 40+ rect、2–4 色、CSS hsl 类着色）；底部对话框加金色 ▼ 11px；`src/views/npcDialog.ts` 新 `NPC_TOPICS`（`tier`、新文案/顺序）、`NPC_INTRO_TEXT` 新欢迎语、`formatNpcName`/`cardName` 显示「看板娘 · 艾琳」/「艾琳」（数据原值不变）、16×16 图标矩阵 `ICON_PX_CLASS`；无新素材/存储/依赖/hex。测试更新 `tests/npcDialog.test.ts`/`tests/waiting.test.ts`/`tests/app.test.ts` 并增 `tests/pixel.test.ts` T-029 段；e2e `scratch/t029-e2e` 覆盖 390/360/320。
- 角色渲染（T-017）：名册 sheet（240×336 3×3、每帧 80×112、行 down/up/side、列 待机/迈步A/迈步B）→ 场景目标 40×56（逻辑 40×56，2× 画布下 1:1 设备像素）；缺 sheet 用 front（80×112→40×56）；都缺回落 `drawAvatarRect`（19×31 旧占位）。创建页/个人面板头像用 `drawRosterPortrait`（sheet 帧 0 / front / 占位）。名册素材落盘后自动发现（`import.meta.glob`，Vite 打包 PNG 为资源 URL，同时 `guild-copy-src-assets` 仍复制 `src/assets/`）。
- 许可：来源与许可登记在 `docs/art/LICENSES.md`；预算合计 ≤1.5 MiB。

## 运行边界（平台约束决定）

- 页面不能联网：无 fetch / XHR / WebSocket；全部资源打进 zip，相对路径 `./...`。
- 禁止：eval / new Function、WASM、iframe、window.open / prompt、外链资源、`a[download]`、`target=_blank`、表单跳转、geolocation、clipboard、传感器；Worker 仅 9.53+ classic。
- 包体：zip ≤10 MiB（目标 ≤2 MiB），解压 ≤30 MiB，文本合计 ≤5 MiB。
- 单页：一个 `index.html`，视图用 JS 切换；不用 `<base href>`、不自建 CSP `<meta>`。
- 素材预算：总量 ≤1.5 MiB（美工 P 系列交付后）。

## T-030 上线前整改实现（2026-12-29）

- 存储与容错：`src/platform/storage.ts` 的 `getStorage` 异常收敛为 `StorageReadError`；`src/state/questStore.ts` 以 `QuestsLoadState` 区分 `ok/empty/corrupt/read-failed`，读取失败不覆盖旧值，删除/追加失败返回结果不抛未捕获异常；`src/state/intentStore.ts` 新增独立键 `guild:v1:intents`（最多 50 条，`isIntentCategory` 含 `guild-collect`，记录 `status: generated | submitted`，生成与提交分开写，读取失败视为空但不回写覆盖）。
- 发布与求接：`src/views/board.ts` 公告板底部双入口「发布委托」「发布求接帖」；委托发布成功后自动尝试 `postNote`，失败保留卡片/重试与保存到相册兜底；求接表单生成名片后先写 `generated`，`postNote` 成功才标记 `submitted`，取消/失败不标记；置顶征集作为虚拟任务支持求接但不写 `quests`；满 50 条展示整理入口并可确认删除；`canSaveImage` 仅作为可用性探测，`saveImageToPhotosAlbum` 仍在用户点击同步栈内调用。
- 卡片与分享：`src/render/card.ts` 分委托单与求接名片两套模板；`drawIntentCard` 显示真实生成日期、所选角色、昵称、职业等级、公会徽章、话题、技能/可投入时间/期望谢礼；`src/views/board.ts` 分享优先 `share({ type: 'image', image_resource })`，失败或能力缺失降级 `share({ type: 'card' })`，再失败提示保存卡片到相册。
- 入口与个人面板：`src/app.ts` 首屏展示 T-028/T-029 旧版加载页（T-031 移除品牌入口），加载完成后按存档进入大厅或创建页，`skipWaiting` 测试钩子保留；创建保存后直接进大厅；首次大厅由本地事件/状态显示看板娘 `!` 与公告板提示，对话打开后隐藏；`src/views/profile.ts` 统计本机发布数与已提交求接数（不含仅生成），展示读取失败提示与换角色入口。
- 兼容与样式：`src/style.css` 移除 `inset:` 简写，安全区采用变量基础值 + `constant()`/`env()` 的 `@supports` 分层；为旧内核提供 `aspect-ratio`、`min()`、flex `gap` 回退；创建页主按钮 sticky；`public/manifest.json` 描述同步新简介。
- 验证基线（T-031）：`pnpm verify`（tsc + vitest 25 文件 / 272 项 + vite build）；触屏 E2E 三视口 320×568 / 360×640 / 390×844（loading/create/hall/npc/board/intent/publish/share-album/delete/profile/reload），断言预览比例 80:112、NPC 立绘 `left:-13%`、加载页控件底部锚定；本地 / 官方审计脚本通过；未执行 submit、未改正式线上数据。

## 验证方式

| 层 | 手段 | 入口 |
| --- | --- | --- |
| 类型 + 单测 + 构建 | tsc --noEmit + vitest + vite build | `pnpm verify` |
| 打包 | zip（根目录 index.html，≤2 MiB） | `python scripts/pack_zip.py` |
| 结构 / 合规审计 | 文件类型、根入口、25 条禁用文本规则（禁网 / eval / 跳转 / 传感器等）、外链扫描 | `python scripts/audit_zip.py <zip>` |
| 窄屏 / 响应式 | 320×568 + 390×844 headless e2e（`scrollWidth===innerWidth`、控件与披露块不越界） | scratch `t010-e2e/e2e_t010.py`（不入库）；结果记 `docs/RELEASE-CHECKLIST.md` §11 |
| 官方审计 | audit_artifact.py（平台 skill 内，不入库） | 里程碑手动 |
| 真机 | redapp preview → submit（本人扫码） | 里程碑 |

## 平台能力使用清单

| 能力 | 版本 | 用途 |
| --- | --- | --- |
| window.xhs.miniTool.setStorage / getStorage | 9.46+ | 本地持久化 |
| window.xhs.miniTool.postNote | — | 发布任务单笔记（A 层，T-008；T-025 起 `PostNoteOptions.tags?`，发布/接取两处传 `tags: "#冒险者公会任务单"`，T-032 起 content 末尾独立话题行 + `NOTE_TOPIC_HINT` 提醒手动重输并点选联想词；真机是否识别为可点击话题待复核） |
| window.xhs.miniTool.writeTempFile | 9.46+ | data URI → `filePath`（T-008 卡片图；失败回退 data URI） |
| window.xhs.miniTool.saveImageToPhotosAlbum | — | 保存卡片到相册兜底（T-008；相册权限在送审载荷 `submit.json` 的 `authorizations` 声明，code 待 `redapp config`，D-019） |
| window.xhs.miniTool.interactionOpenApi | 9.49+ | 评论区接单草稿（T-009；`canOpenComment` 同步方法 + 9.49 判定；`openCommentDraft` 传 `payload.{action,content,media_bean?,miniToolSnapshotInfo?}` + `saveToAlbum:false`；真机复核列未验证） |
| 文件读写（writeTempFile 等） | 9.49+ | 评论附图 / 卡片图 |
| window.xhs.miniTool.submitScore | 9.51+（内测） | 发布悬赏 `postNote` 成功后提交最近委托分数（榜位 1：15 分钟时间槽 ×2 + 分类位；T-033 / D-043；失败静默不阻断；送审需 `apiCloudStore` + 用户头像和昵称权限） |
| window.xhs.miniTool.getRankList | 9.51+（内测） | 打开公告栏时查询榜位 1 总榜（固定返回 100 条；T-033 本地取前 5 条展示序号 / 昵称 / 分类 / 时间；`2002` 退避 3 次，`1005` 等失败隐藏；昵称不落盘） |