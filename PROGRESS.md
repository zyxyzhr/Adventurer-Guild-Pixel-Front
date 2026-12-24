# 项目进度

状态以 [任务台账](docs/TASKS.md) 为准；可恢复步骤见 [交接记录](HANDOFF.md)。所有进度必须由仓库文件、提交或真实验证支撑。

## 2026-12-23 · INIT · 协作与产品基线初始化

- **范围**：确认项目是面向移动端的纯前端像素风小游戏，用于验证任务市场需求；建立多 Agent 协作文档。
- **仓库基线**：main 分支初始提交为 `f535d4303301b594e68850898cd6d4750976cd31`，已存在 MIT LICENSE。初始化时未发现应用实现文件。
- **验证**：已核验仓库元数据、main 分支和初始提交；尚未运行应用构建或测试，因为尚无已核实的应用脚手架。
- **风险**：小红书小工具的具体容器/API/审核要求尚未核实；技术栈仍为候选方案。
- **下一步**：T-001 核实首个可交付场景、平台约束和前端脚手架方案。

## 2026-12-23 · T-001 · 平台约束核实与 A+B 形态定案

- **范围**：核实小红书小工具的平台约束与开发要求（官方在线文档 2026-12-16 版 + 平台下发构建 / CLI 规范 + 笔记本端已上线参考工程实测）；定案 A+B 形态、技术栈与任务拆分。
- **结论**：小工具 = 离线 H5 zip 容器（容器注入 `window.xhs`），无跨用户共享存储 → 公开层走小红书笔记 / 评论 / 话题（A 层），小工具内只做本地任务大厅（B 层）；技术栈定原生 TS + Vite → iife 经典脚本（D-002 ACCEPTED）。
- **验证**：docs 更新（PRD v0.2 含 §9 平台约束摘要、阶段 PRD 切片表、ARCHITECTURE、DECISIONS D-002…D-006、TASKS T-002…T-010）；无运行时代码，无可运行测试。
- **风险**：话题自动成话题、`interactionOpenApi` 宿主上下文、含「报酬」文案审核口径 → 真机验证；上传 / 预览需本人小红书扫码。
- **下一步**：T-002（S0 脚手架 + 空壳 zip）。

## 2026-12-23 · T-002 · S0 工程脚手架 + 空壳 zip

- **范围**：新建 Vite + TS 工程（iife / es2017）、`public/index.html` + `manifest.json`、`scripts/pack_zip.py`、`scripts/audit_zip.py`、manifest 单测。
- **验证**：`pnpm verify` 通过（tsc + 4 tests + vite build）；`python scripts/pack_zip.py` → zip 1,593 B（sha256 1a2165e4…）；`audit_zip.py` PASS；官方 `audit_artifact.py` PASS（4 files, 0 warnings）；Edge headless 390×844 截图确认首页渲染正常。
- **风险**：Vite 8 的 CSS 经 lightningcss 处理（带 color-scheme 变量），Chrome 61 不支持的新单位（100dvh）已留回退；真机兼容待 `redapp preview` 确认。
- **下一步**：T-003（S1 角色创建 ↔ Storage）。

## 2026-12-23 · T-003 · S1 角色创建 ↔ Storage

- **范围**：`src/platform/{xhs,storage}.ts`、`src/domain/profile.ts`、`src/state/profileStore.ts`、`src/app.ts`、`src/style.css`、`src/main.ts`；新增 profile / storage / app（jsdom）三套测试。
- **验证**：`pnpm verify` 通过（4 文件 27 用例）；`python scripts/pack_zip.py` → zip 4,551 B + `audit_zip.py` PASS（产物 `app.js` 不含 localStorage / 无 module / 无外链）；官方 `audit_artifact.py` PASS；Edge CDP + mock `window.xhs`（buildVersion 9462004）端到端：创建角色 → `setStorage` → `Page.reload` 后直接进入大厅；390×844 视口 scrollWidth=390 无横向溢出。
- **风险**：`getStorage` 空串（iOS）按无数据处理；写入失败给「保存失败」提示且不进入大厅；`dev-browser` 分支只在 `import.meta.env.DEV` 下存在，生产产物已剔除 `localStorage`（grep 0 命中）。
- **下一步**：T-004（S2 公会场景 + 触控移动）。

## 2026-12-23 · T-011 · 美工轨 P-01…P-08 建账

- **范围**：`docs/TASKS.md`（主表加 P 行 + 美工轨通则 + 8 张任务卡）、`docs/ARCHITECTURE.md`（素材接口表）；无代码改动。
- **验证**：`pnpm verify` 仍通过（tsc + 27 tests + build）；文档改动无运行时影响。
- **风险**：素材接口路径是后续 T-004 的约束，若实现要改路径需同步改台账与架构。
- **下一步**：T-004（S2 场景 + 触控移动）为主；美工轨 P-01…P-04 需在 T-004 换图前认领（可并行）。

## 2026-12-23 · T-012 · S1b 角色五维自由组合

- **范围**：`src/domain/profile.ts`（schemaVersion 2；GENDERS 2 / RACES 4 / HAIRS 4 / OUTFITS 4 / JOBS 3 = 384 组合；v1→v2 `upgradeProfile`）、`src/render/avatar.ts`（16×24 像素矩形合成 `computeAvatar` + canvas 绘制 `drawAvatar`）、`src/state/profileStore.ts`（旧数据升级写回）、`src/app.ts`（五组 chip 默认选首项 + 实时预览；大厅显示头像与五维摘要）、`src/style.css`；测试 `tests/{profile,avatar,app}.test.ts`。
- **验证**：`pnpm verify` 通过（5 文件 38 用例，含 384 组合边界穷举）；zip 6,130 B + `audit_zip.py` / 官方 `audit_artifact.py` PASS；`grep -c localStorage dist/app.js` = 0；CDP + mock `window.xhs` e2e：女/矮人/圆寸/轻铠/游侠 → 保存 schemaVersion 2 → `Page.reload` 后仍进大厅；390×844 创建页 scrollHeight=844（一屏、无横向溢出）。
- **风险**：占位像素是代码绘制，P-02 分层精灵交付后替换绘制实现；P-01 / P-02 任务卡已加 T-012 备注。
- **下一步**：T-004（S2 场景 + 触控移动）。

## 2026-12-23 · P-01 规格修订 · 角色逻辑尺寸 19×31

- **范围**：`docs/TASKS.md`（P-01 目标 + 尺寸基线、P-02 备注）、`docs/DECISIONS.md`（D-008）、`docs/ARCHITECTURE.md`（占位注记）；无代码改动。
- **结论**：按用户手绘设计稿把 P-01 的角色逻辑尺寸从 16×24 改为 19×31（含 1px 描边）；像素粒度 3× 与场景 360×640 不变；19×31 可居中放进 P-02 的 32×32 画布。
- **验证**：`pnpm verify` 仍通过（文档改动，无运行时影响）。
- **风险**：`src/render/avatar.ts` 占位与 `tests/avatar.test.ts` 边界仍是 16×24 → P-02 认领时对齐 19×31。
- **下一步**：P-01 视觉规范（19×31 基线）或 T-004。

## 2026-12-24 · T-004 · S2 公会场景 + 触控移动

- **范围**：新增 `src/views/{hall,board,dom}.ts`、`src/world/{scene,move,touch}.ts`、`src/render/{assets,scene}.ts`；`src/render/avatar.ts` 占位从 16×24 对齐到 19×31（D-008，颜色未改，新增 `drawAvatarRect`）；`src/app.ts` 改为 create / hall / board 视图切换并管理视图 cleanup；`src/style.css`（场景、方向键、19×31 预览 95×155、`.secondary`）；`vite.config.ts` 加自写 `guild-copy-src-assets` 插件 + `assetsInlineLimit: 0`；测试 `tests/{avatar,app,assets,scene}.test.ts`。按总调度拍板口径：360×640 固定单屏、4 向虚拟方向键、不做翻转/摇杆/点地面走、不持久化位置、代码占位不落 `src/assets/`、大厅入口为占位视图。
- **验证**：`pnpm verify` 通过（7 文件 56 用例）；`python scripts/pack_zip.py` → zip 8,858 B + `audit_zip.py` PASS + 官方 `audit_artifact.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；390×844 CDP + mock `window.xhs`（buildVersion 9462004）e2e：进入场景（`data-view=hall`，出生点 180,520）→ 按住右键 620ms 位置右移（180→245）且 `aria-pressed=true`，松手后 `aria-pressed=false` 且位置停止（停在 256,520）→ 期间 `scrollY=scrollX=0`、`scrollW=390`、`scrollH=844` → 点公告板进 `data-view=board`（任务大厅占位视图）→ 返回回到场景且位置重置 180,520；`window.__errs` 为空；截图确认 390×844 场景/创建页均一屏无溢出。
- **风险**：背景像素倍率冲突（P-01 3× vs P-03 720×1280=2×）留给 P-01 审核，代码不写死倍率；P-02 分层素材接口未冻结，角色仍为代码占位，场景 `./assets/...` 仅按 P-03/P-04 已登记路径尝试加载；真机 `redapp preview` 未跑（里程碑前）。
- **下一步**：T-005（S3 任务大厅）或产品负责人验收 T-004 PR；P-01 审核定稿后按 `docs/art/style-guide.md` 接入素材。

## 2026-12-24 · P-01 v1.0 定稿 + Q1–Q7 裁决（D-009）+ T-004 验收合并

- **范围**：`docs/art/{style-guide.md, palette.png, LICENSES.md, reference-notes.md, tools/build_palette.py}`（P-01 v1.0，PR #9）；`docs/{TASKS,DECISIONS}.md`、`PROGRESS.md`、`HANDOFF.md`（本台账 PR）。
- **裁决**：D-009（Q1 暖灰→15 铁灰 A；Q2 轻铠主=07 银灰 A；Q3 背景 CSS 等比 + 像素层整数倍 A；Q4 武器上限 32×32 内右侧 ≤3px、顶不越 y = 0；Q5 CSS 变量对齐→T-013；Q6 占位 16 色→T-013；Q7 像素素材强制 16 色、P-06/P-07 平面物料允许扩展）。
- **验证**：`pnpm verify` 通过（文档改动，56 tests 不变）；P-01 PR #9 仅 docs/art/ 5 文件；T-004 验收复跑 56 tests / zip 8,858 B / audit PASS / 390×844 CDP 三视图截图。
- **风险**：16 色板无蓝色槽位（ref 647 皇家蓝），P-02 概念稿若确需则走 §1.4 扩展登记；P-02 分层接口未冻结，角色 / 场景仍代码占位。
- **下一步**：T-013（前端工程师，占位色板 + CSS 变量对齐）；P-02 概念评审稿（像素美术师）；过审后冻结分层接口 → P-03/P-04 量产 → 资产请求按「1.素材名 2.素材尺寸要求 3.素材描述」格式交产品负责人。

## 2026-12-24 · T-013 · 占位色板 + CSS 变量对齐 16 色

- **范围**：`src/render/avatar.ts` 新增导出 `PALETTE`（P-01 §1 的 16 个 token → hex），`SKIN/OUT_MAIN/OUT_DARK/HAIR_COLOR` 与 `INK/BLADE/WOOD/GOLD/ORB/TUSK/STRING` 全部改引用 `PALETTE.*`（按 §1.2：`plate 主→silver`、`long→ink`、`BLADE→silver`、`WOOD→chestnut`、`GOLD→gold`、`TUSK/STRING→ivory`、`elf→ivory`，其余原样）；尺寸常量、坐标、绘制顺序与导出签名未动。`src/style.css`：`--accent #f0b34a → #E0C04A`、`--panel #1e1a2c → #1F1A24`、`.primary` 文字 `#1a1520 → #1F1A24`；`--bg/--ink/--muted/--line/--danger` 未动。`tests/avatar.test.ts`：旧 hex 断言改色板值，新增「16 槽唯一 + 384 组合只用色板色」与「§1.2 的 9 处微调/复用落到对应槽位」两条例。
- **验证**：`pnpm verify` PASS（7 文件 58 用例）；`python scripts/pack_zip.py` → zip 8,955 B（sha256 983d3d8f…）+ `audit_zip.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；被改的旧色值（`#f6d7b4/#9aa4b2/#26232e/#1a1520/#d7dee8/#8a6a3a/#b9862f/#f4f1e4/#e8e2d0/#f0b34a`）在 avatar/CSS 侧 0 命中（`#e8e2d0` 在 `dist/app.js` 仍有 1 处，来自 `src/render/scene.ts` 的 `PAPER`，不在 T-013 范围）；390×844 CDP + mock `window.xhs`：创建页 5 组 chip 选中、`scrollH=844` 一屏，计算样式 `--accent #e0c04a`、`--panel #1f1a24`、`.primary` color `rgb(31,26,36)`；场景 e2e 仍通过（hall → 触控右移 180→245 → `scrollY=0` → 公告板 → board → 返回 180,520，`window.__errs=[]`）；截图确认创建页与场景配色正常、无溢出。
- **验证（追加提交后复跑）**：`pnpm verify` PASS（7 文件 58 用例）；`python scripts/pack_zip.py` → zip 8,891 B；`audit_zip.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex = 恰好 16 个（=`PALETTE` 全表，0 个旧值/场景临时色）；`dist/style.css` distinct hex = 7 个（`--accent #E0C04A`、`--panel/.primary #1F1A24` + Q5 保留的 `--bg/--ink/--muted/--line/--danger`），规则体里无字面 hex；390×844 CDP 场景与创建页截图核验（创建页 canvas 底色 `rgb(31,26,36)` = `var(--panel)`，场景 e2e 全通）。
- **风险 / 遗留**：~~场景占位 11 色 / CSS 字面值~~ → 2026-12-24 总调度裁决并入本 PR 追加提交：`src/render/scene.ts` 11 色改 `PALETTE.*`（`robeDark/chestnut/leatherDark/ink/plateDark/gold/tan/leather/silver/tunicDark/ivory`，两两不同色，地毯用铁灰以避开角色服饰主色），`.avatar__canvas` → `var(--panel)`、`.scene__hotspot` → `rgba(224,192,74,…)`、`.scene__frame` → `var(--bg)`；`dist/app.js` distinct hex 现为恰好 16 色板、`dist/style.css` 只剩 `:root` 5 个按 D-009 Q5 保留的语义变量（`--bg/--ink/--muted/--line/--danger`）。真机 `redapp preview` 仍未跑。
- **下一步**：等 T-013 验收；T-005 或 P-02 概念稿。

## 2026-12-24 · T-013 占位色板 + CSS 变量对齐 16 色（验收合并）

- **范围**：`src/render/avatar.ts`（新增 `PALETTE` 16 token，角色占位色全改引用）、`src/render/scene.ts`（场景占位 11 色改 `PALETTE.*`）、`src/style.css`（`--accent` / `--panel` / `.primary` 文字对齐 + `.avatar__canvas`→`var(--panel)`、热点 rgba 改 224,192,74、`.scene__frame`→`var(--bg)`）、`tests/avatar.test.ts`（色值断言 + PALETTE 唯一 + 384 组合色 ⊆ 16 色）；文档 4 处。
- **验证**：`pnpm verify` PASS（7 文件 58 tests）；zip 8,891 B + `audit_zip.py` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex = 16 色板；390×844 CDP 截图（创建页 / 场景）正常；合并 PR #11（0c09c29）。
- **风险**：`style.css` 5 个语义变量（--bg/--ink/--muted/--line/--danger）按 D-009 Q5 保留在 16 色板外；角色 / 场景仍代码占位，待 P-02 / P-03 正式素材替换。
- **下一步**：等像素美术师 P-02 概念评审稿（art/p-02-concept）→ 审核 → 冻结分层接口 → 量产；P-03 / P-04 参考 ref 648–652；前端工程师 T-005（S3 任务大厅）先只读侦察。

## 2026-12-24 · P-02 · 概念评审稿 v1.0 过审（美术轨）

- **范围**：P-02 概念评审稿（6 组典型组合 + 分层接口草案 + 9 问）；总调度受权裁决 Q1–Q9（D-010），评审板升 v1.0，量产 / 校验脚本只试跑（不写 `src/assets/`）。
- **验证**：PR #13（art/p-02-concept，5 提交）复核并合并 main `e810c25`；总调度本地复跑 `build_p02_concept.py --layers` 复现 116,197 B；`build_p02_assets.py --out <tmp>` 28 files / 5,864 B；`check_assets.py` PASS（28/28、union 16/16 色、alpha 0/255、非 Job bbox x6…24 y0…30、Job x21…26 y2…30、6/6 叠放等价、384 组合 bad 0）；美术师报 `pnpm verify` PASS（7 files / 56 tests + build）；评审板 v1.0 已目检。
- **风险**：产品负责人审美确认未回（未回即按现稿推进量产）；16 色板无法袍蓝（用 13 暮紫）；共享层描边取男女基座交集使男性组合左侧墨线略多（目检无破形）。
- **下一步**：产品负责人审美确认 → 派 P-02 量产（art/p-02-assets，28 张 PNG）；角色接入代码任务另开；前端 T-005（feat/t-005-quest-hall）进行中。

## 2026-12-24 · T-005 · S3 任务大厅（预置任务 + 详情）

- **范围**：新增 `src/domain/quest.ts`（`Quest`、8 条 `SEED_QUESTS` 代码常量、`isQuest`、`mergeQuests`、`filterQuests`、`findQuest`、文案与 `formatQuestDate`）、`src/state/questStore.ts`（`guild:v1:quests` 只读加载 + 容错）、重写 `src/views/board.ts`（list / detail 状态机 + 单选筛选 chip「全部 / 代码 / 美工 / 我发布的」+ 空态 / 无效 id 提示；详情纯信息展示）、`src/app.ts`（`showBoard` 多传 `store`，其余视图未动）、`src/style.css`（任务卡 / 徽章 / 详情，只用 `var(--*)`）、测试 `tests/{quest,questStore,board}.test.ts`（新）与 `tests/app.test.ts`（同步占位断言）。按 Q1–Q11：种子不落存储、`guild:v1:quests` 零写入、T-005 不碰 events、种子 4 代码 + 4 美工（7 open + 1 accepted `acceptedBy: "seed"`）、日期显示「12-24」、P-05 未交付走 CSS 占位。
- **验证**：`pnpm verify` PASS（10 文件 85 用例）；`python scripts/pack_zip.py` → zip 12,398 B（sha256 f17e0473…）；`audit_zip.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex = 16、`dist/style.css` distinct hex = 7；390×844 CDP + mock `window.xhs` e2e：hall 180,520 → 公告板 → 列表（注入本地任务时 9 卡、无本地任务 8 卡、`scrollWidth=390`、返回按钮可滚到）→ 筛选 我发布的 空态可达（`data-count=0`）→ 详情 7 字段齐、无接取 / 发布按钮 → 返回列表 → 返回场景 `data-pos=180,520`、`window.__errs=[]`；截图核验列表顶部 / 列表 / 空态 / 详情无横向溢出。
- **风险**：仍为 CSS 占位（P-05 未交付）；P-06 卡片模板与 T-008 的 postNote 未做；真机 `redapp preview` 未跑；`mergeQuests` 规则（本地在前倒序、id 撞车留先到的本地一条、`publisher: "seed"` 混入本地数组会被丢弃）是 T-005 自定语义，T-006 写 `guild:v1:quests` 时须沿用。
- **下一步**：等 T-005 验收（PR 待开 → 已开）；过审后 T-006（S4 发布任务）。

## 2026-12-24 · T-005 · S3 任务大厅（验收合并）

- **范围**：预置 8 条种子任务（代码常量）+ 只读合并 `guild:v1:quests`、分类 / 来源筛选、详情 7 字段、空态与无效 id、返回链路；纯 CSS 占位（P-05 未交付）。
- **验证**：总调度在 t004 worktree 独立复跑 `pnpm verify` PASS（10 文件 85 用例）；`pack_zip` → zip 12,398 B；`audit_zip` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` 16 色 / `dist/style.css` 7 色（无新增 hex）；390×844 CDP + mock `window.xhs`：列表 8 卡 `sw=390`、筛「我发布的」空态、`seed-01` 详情 7 字段、返回场景 `pos=180,520` `errs=[]`；目检列表 / 详情截图无溢出。PR #14 合并 main `848dde1`。
- **风险**：种子文案审核口径待真机确认（PRD §8）；P-05 交付后需另开换图任务；真机 `redapp preview` 未跑。
- **下一步**：T-006（S4 发布任务表单 + 写 `guild:v1:quests`）；P-02 量产待产品负责人审美确认；T-007 / T-008 待排。

## 2026-12-24 · T-006 · S4 发布任务（本地）

- **范围**：`src/domain/quest.ts` 加 `QUEST_REWARD_MAX=20` / `QUEST_NOTE_MAX=100` / `QUEST_LOCAL_MAX=50`、`isQuest` 两项上限、`normalizeQuestInput` / `validateQuestInput` / `hasQuestErrors` / `buildLocalQuest`（id `me-<createdAt>`，撞 id 加 `-2`、`-3`…；不写 `postedToNote`）；`src/state/questStore.ts` 加 `appendStoredQuest`（裸 `Quest[]` 写回、只保留合法 `publisher:"me"` 项、坏 JSON/非数组覆盖并 `reset`、满 50 条 `full` 不写、`set` false/抛错 → `write-failed`）；`src/views/publish.ts`（新，表单：标题 / 分类 chips / 描述 / 谢礼 / 交付说明，`.counter` 与 `.is-over`、逐字段 `[data-err]`、`[data-err="form"]`、提交中禁用、`store.kind==="memory"` 给 notice）；`src/views/board.ts` 第三态 `{screen:"publish"}`、列表 chips 下方整宽「发布任务」、`mine` 空态改引导、发布成功回列表筛 `mine` + `[data-notice="published"]`（含 reset / memory 提示）、加载回调在 publish 态不重绘；`src/style.css` 加 `.board__publish` / `.field--counted` / `.field__area` / `.counter` / `.publish__notice`（全 `var(--*)`）；`tests/{quest,questStore,board,app}.test.ts` 扩到 109 用例；`docs/{TASKS,ARCHITECTURE}.md` 更新；`src/app.ts` 未改。Q1–Q14 全按裁决。
- **验证**：`pnpm verify` PASS（10 文件 109 用例）；`pack_zip` zip 14,773 B（sha256 `0d6c4ab4…`）；`audit_zip` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs`（`Input.insertText` 真输入）全通：发布表单 `scrollWidth=390`、空提交 4 条错误且零写入、提交后 `screen=list` `count=1` chip `mine`、首卡 `me-1798088155719`、notice、`xhs:guild:v1:quests` 1 条 10 键无 `postedToNote`、`events` 为 null、详情 7 字段、返回场景 `180,520`、reload 后 9 卡仍在；截图目检无横向溢出。
- **风险**：无删除入口（50 条上限已知限制）；真机软键盘遮挡未验证；P-05 CSS 占位；`isQuest` 对谢礼 / 交付说明新增两项上限（无存量数据，向后兼容）。
- **下一步**：等 T-006 验收（PR 待开 → 已开）；T-007（S5 接取 + 个人面板）依赖 T-006；T-008（卡片 + postNote）；P-02 量产待确认。

## 2026-12-24 · T-006 · S4 本地发布任务（验收合并）

- **范围**：任务大厅加「发布任务」入口 + 5 字段表单（标题 ≤20 / 分类 / 描述 ≤200 / 谢礼 ≤20 / 交付说明 ≤100，全必填）；写入 `guild:v1:quests` 裸数组（id `me-<createdAt>`、坏数据 reset、满 50 条拒绝、写失败不静默保留表单）；成功回列表筛「我发布的」+ 顶部「已发布」提示；不写 `guild:v1:events`；不做编辑/删除。
- **验证**：总调度在 t004 worktree 独立复跑 `pnpm verify` PASS（10 文件 109 用例）；`pack_zip` → zip 14,773 B；`audit_zip` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` 16 色 / `dist/style.css` 7 色；重跑 `e2e_t006.py`（390×844 + mock xhs，`Input.insertText` + `Page.reload`）：空提交 4 条错误、提交后 `count=1` 筛 mine 首卡 `me-…`、notice、详情 7 字段、返回场景 180,520 `errors=[]`、reload 后 9 卡首卡仍在且 `events=null`；目检发布表单与发布后列表截图无横向溢出。PR #18 合并 main `098d990`。
- **风险**：本机 50 条上限且无删除入口（已知限制）；`isQuest` 新增谢礼/交付说明上限（无存量数据）；软键盘遮挡未在真机验证；种子/表单文案审核口径待 T-010。
- **下一步**：T-007（S5 接取任务 + 个人面板 + FR-008 events，依赖 T-006 已 DONE）；P-02 量产待审美确认；P-03 定稿+量产待验收合并；T-008 待排。

## 2026-12-24 · P-03 · 公会场景背景（概念稿 v1.0 审核通过 + 量产落盘）

- **范围**：P-03 概念评审稿 v0.1 → v1.0（总调度受权裁决 Q1–Q7：主方案 A 石墙 + 旗/盾；B/C 备选不入库），量产落盘 `src/assets/scenes/guild-hall.png`；`docs/art/p03-spec.md` v1.0（§10 裁决结果表）；评审板状态文字改 v1.0 重出（107,562 B）；`build_p03_concept.py` 加 `--assets`；LICENSES 登记量产 PNG。
- **验证**：`python docs/art/tools/build_p03_concept.py --layers --assets` 连跑两次产物 sha1 相同（board `0498b6cf…` 107,562 B；draft = `src/assets/scenes/guild-hall.png` = `aacd2d10…` 10,114 B）；自检 A 12/16 色、B 11、C 10，off=0，留位框 hits 全 0，scene.ts 坐标硬断言过；量产 PNG 720×1280 RGB（无 alpha 通道，不透明）、12 色 0 板外色、2×2 对齐零抗锯齿；`pnpm verify` PASS（10 files / 85 tests + vite build）。PR #17（art/p-03-concept）待合并。
- **风险**：P-04 物件未交付（背景留位空着）；夜态未做（Q7 另派）；P-02 量产仍等产品负责人审美确认。
- **下一步**：总调度合并 PR #17 并写 D-013；P-04 提案（尺寸/锚点已在 p03-spec §9 获采纳，正式冻结在 P-04 任务卡）；P-02 量产（art/p-02-assets）优先于新派单。

## 2026-12-24 · P-03 · 公会场景背景 v1.0（定稿 + 量产，验收合并）

- **范围**：P-03 主方案 A 概念评审稿 → 定稿 v1.0 → 量产 `src/assets/scenes/guild-hall.png`（720×1280 RGB 10,114 B、12 色、2×2 对齐）；`p03-spec.md` v1.0 + 可复现脚本 + LICENSES。
- **验证**：总调度复跑 `build_p03_concept.py --layers --assets`（board 0498b6cf… 107,562 B / prod aacd2d10… 10,114 B 同 draft）；PIL：720×1280 RGB、12 色 off 0、sha1 一致；目检评审板 v1.0 头部与裁决段；PR #17 rebase 到 67535b9 后合并 main `b43ab56`；`pnpm verify` PASS（10 文件 109 用例）。
- **风险**：16 色下石墙 / 地板层次有限；390×844 非整数倍缩放观感待换图后看；P-04 未交付（场景中公告板 / 桌椅 / 地毯仍缺）。
- **下一步**：P-04 场景物件（概念稿 / 量产，按 P-03 建议）；场景换图代码任务；P-02 量产待产品负责人审美确认；T-007 只读侦察中。

## 2026-12-24 · T-007 · S5 接取任务 + 个人面板 + 本地事件（实现完成，待验收）

- **范围**：`src/state/acceptedStore.ts`（新，`guild:v1:accepted` 裸数组读写，`loadAccepted` / `appendAccepted`，上限 50，同 id 幂等、满 `full`、坏数据 `reset`、写失败 `write-failed`，零碰 quests / events）；`src/platform/events.ts`（新，`guild:v1:events`，5 事件名，`EVENT_MAX=100`，只存 `{ t, name }`，写失败静默，内部串行队列）；`src/domain/quest.ts`（`QUESTS_ACCEPTED_MAX=50` / `ACCEPTED_ID_MAX=64`、`QuestFilter` 加 `"accepted"`、`QUEST_FILTERS` 5 项、`filterQuests` accepted 分支、`AcceptedRecord` / `isAcceptedRecord` / `normalizeAcceptedList` / `applyAccepted` / `canAcceptQuest` / `adventureRank`）；`src/views/board.ts`（加载 `Promise.all([loadStoredQuests, loadAccepted])` + `applyAccepted` 合成、详情接取按钮与状态行、`acceptQuest` 成功 / 失败 / 满 / reset 文案与 `quest_accepted` 埋点、5 chip、`accepted` 空态、发布成功 `quest_published`）；`src/views/profile.ts`（新，`renderProfilePanel`：头像 `drawAvatar`、昵称 + 五维 + 加入日期、成长等级 / 计数 / 免责行、我发布的、我接取的（按 at 倒序，未知 id 忽略）、返回）；`src/views/hall.ts`（HUD `.scene__hudrow` + `[data-action="open-profile"]`「个人面板」+ 必填 `onOpenProfile`）；`src/app.ts`（`showProfile` + 传 `onOpenProfile` + `character_created` / `board_opened` / `profile_opened` 埋点）；`src/style.css`（T-007 段全部 `var(--*)`，零新增 hex）；`tests/{quest,board,app}.test.ts` 更新 + 新增 `tests/{acceptedStore,events,profilePanel}.test.ts`；`docs/{ARCHITECTURE,DECISIONS}.md`（D-014、key 约定、accepted / events 边界）。
- **验证**：`pnpm verify` PASS（13 文件 144 用例，vite build 通过）；`pack_zip` zip 24,018 B（sha256 `8d6c091b…`，5 files 含 P-03 `assets/scenes/guild-hall.png`）；`audit_zip` PASS（5 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs`（`e2e_t007.py`）：个人面板空态（头像 canvas 57×93、Lv.1 见习、两处空态、免责行、无禁词、scrollWidth=390）→ 公告板 8 卡 5 chip 同一行（top 均 101，各宽 66，右缘 372）→ seed-01 详情接取留详情、`状态 已接取`、`[data-notice="accepted"]`「已接取：公告板列表加分类筛选」、按钮消失、提示「已接取（我）」、`xhs:guild:v1:accepted` `[{id:seed-01,at:…}]`、`quests` 仍 null、events 记 `quest_accepted`；返回列表徽章「已接取」、筛 accepted `count=1`；个人面板「已发布 0 条 · 已接取 1 条」+ 1 行；`Page.reload` 后再进面板仍 1 条、seed-01 详情无按钮提示「已接取（我）」；再接 seed-02 后 reload 筛 accepted `count=2`；发布自己的任务详情无接取按钮 +「这是你发布的任务，等别的冒险者来接吧」；events 键仅 `name,t`，无昵称 / 标题 / 种子标题；`window.__errs=[]`；截图 7 张目检无横向溢出。
- **风险**：接取上限 50 且无取消 / 删除入口（已知限制）；events 写失败静默不可见（设计如此）；P-05 UI 件未交付（CSS 占位）；真机 `redapp preview` 未跑。
- **下一步**：等 T-007 验收（PR 待开）；T-008（任务单卡片 + postNote）；T-009 / T-010 待排。

## 2026-12-24 · T-007 · S5 接取任务 + 个人面板 + FR-008 本地事件（验收合并）

- **范围**：新增 `guild:v1:accepted`（`{id,at}[]` 上限 50）与运行时 `applyAccepted` 合成；详情接取四态（可接 / 自己发布 / 已接取（我）/ 已被接取（公会委托）），接取成功留详情 + notice，写失败/满不静默；筛选加「我接取的」共 5 项；个人面板（avatar + 昵称五维 + 加入日期 + 冒险等级 `score=发布×2+接取`、`level=1+min(4,⌊score/2⌋)` 见习/正式/资深/精锐/传说 + 已发布/已接取列表 + 免责行）；`src/platform/events.ts` 5 事件（character_created / board_opened / quest_published / quest_accepted / profile_opened）上限 100 保留最新、只 `{t,name}`、写失败静默。
- **验证**：总调度在 t004 worktree 独立复跑 `pnpm verify` PASS（13 文件 144 用例）；`pack_zip` zip 24,018 B（5 files，含 P-03 guild-hall.png）；`audit_zip` PASS（5 files, 0 warnings）；`grep -c localStorage dist/app.js`=0；`dist/app.js` 16 色 / `dist/style.css` 7 色；重跑 `e2e_t007.py`（390×844 + mock xhs + `Page.reload`）：面板空态 → 公告板 8 卡 5 chip → seed-01 接取 → accepted 1 条 / quests 仍 null / events 含 quest_accepted → chip 我接取的 count=1 → 面板 1 条 → reload 后仍在 → 再接 seed-02 count=2 → 发布自己任务详情无按钮 + 说明行 → events 仅 name/t 无 PII、`errs=[]`；目检面板与详情截图。PR #22 合并 main `908e75c`；D-014 记录口径。
- **风险**：接取/发布均无取消、删除入口（已知限制，本机 50 条上限）；events 写失败不可见（设计如此）；真机软键盘 / redapp preview 未跑；P-05 UI 件未交付仍 CSS 占位；场景背景已入库（P-03）但换图接入代码任务未做。
- **下一步**：T-008（S6 任务单卡片 + postNote，依赖 T-006/T-007 已 DONE）；P-04 场景物件概念稿在制；场景换图接入代码任务待派；P-02 量产待产品负责人审美确认。

## 2026-12-24 · P-04 · 场景物件（概念评审稿 v0.1 → 审核通过 v1.0 + 量产落盘）

- **范围**：4 张场景物件 `src/assets/scenes/{board,table,chair,rug}.png`（公告板贴墙 / 桌 / 椅 / 地毯）概念评审稿 → 复核通过 + Q1–Q9 裁决 → 定稿 v1.0 + 量产落盘；评审板 `docs/art/p04-concept-sheet.png` v1.0、规格 `docs/art/p04-spec.md` v1.0、脚本 `docs/art/tools/build_p04_concept.py`（`--layers --assets`）。
- **验证**：总调度本地复核 `art/p-04-concept` 概念稿（重跑产物同 sha1、自检数字一致、目检通过）→ 裁决 Q1–Q9 全部采纳推荐（D-015）；定稿重跑 `build_p04_concept.py --layers --assets`：4 张量产与 draft 同字节（board 3,015 B / table 812 B / chair 697 B / rug 3,036 B；280×236 / 224×116 / 88×124 / 336×216；RGBA 8-bit；12 / 6 / 8 / 8 色、off 0、alpha 0/255、2×2 零抗锯齿、互不踩框 0、SPAWN 仅落地毯），评审板 v1.0 118,906 B（sha1 e034f99f…）≤300 KB，composite 16,338 B（sha1 d537b92a…）；`pnpm verify` PASS（13 文件 144 用例）；LICENSES 登记量产 4 张；`style-guide.md` §2.4 与 `p03-spec.md` §9 已按 Q1 订正（1 LP = 2 文件像素，注 D-015）。
- **风险**：热点 / 碰撞 / 叠放接入仍待代码任务（T-004 热点不动；场景换图代码任务另派）；P-02 量产仍等产品负责人审美确认；Q7 第二态本期不做（公告板无「已查看」、椅无「被占」）。
- **下一步**：总调度合并 PR #24、P-04 置 DONE 并写 D-015；随后派「场景换图接入」代码任务（assets.ts / render/scene.ts / hall.ts 用 guild-hall + 4 物件替换占位）；P-02 量产待确认。

## 2026-12-24 · P-04 · 场景物件 v1.0（定稿 + 量产，验收合并）

- **范围**：公告板（A 绿毡 + 木框 + 角包 + 盾徽 + 5 纸；B 软木仅留档）、桌、椅、地毯 4 张透明底 2× PNG；`p04-spec.md` v1.0（Q1–Q9 裁决表、坐标/锚点/叠放冻结）+ 评审板 v1.0 + `build_p04_concept.py --layers --assets`；订正 `style-guide.md` / `p03-spec.md` 的 1 LP 口径为 2×（D-015）。
- **验证**：总调度临时 worktree 复跑 `--layers --assets` 零差异（sheet e034f99f… 118,906 B；4 张 sha1 与 draft 同）；PIL：4 张 RGBA 尺寸正确、guild-hall.png 仍 720×1280 12 色；目检评审板 v1.0 头部与裁决段；PR #24 rebase 到 9669380 后合并 main `c36afb9`；`pnpm verify` PASS（13 文件 144 用例）。
- **风险**：引擎若改最近邻缩放，2× 下采样与 1× 观感差异待换图接入后看；物件无独立落地阴影；P-06 卡片模板、P-05 UI 件未交付。
- **下一步**：场景换图接入代码任务（assets.ts / render/scene.ts / hall.ts 用 guild-hall + 4 物件替换占位）；T-008 在制（代码占位卡片）；P-02 量产待产品负责人审美确认；P-06 / P-05 待排。

## 2026-12-24 · T-008 · S6 任务单卡片 + postNote（实现，待验收）

- **范围**：`src/render/card.ts`（新：`CARD_W=1080` / `CARD_H=1440`、`drawQuestCard` / `renderQuestCard` / `buildQuestCardDataUrl` / `wrapText`，16 色占位版式：ink 底 + ivory 纸面 + gold 描边 + robeDark 标题横幅 + spark 点缀；标题 ≤2 行缩字号、描述 ≤8 行、交付说明 ≤3 行、溢出加 `…`；不画头像 / 二维码 / 外链）；`src/platform/xhs.ts`（追加可选类型 `postNote?` / `writeTempFile?` / `saveImageToPhotosAlbum?`、`PostNoteOptions` / `PostNoteImageResource`、薄封装 `postQuestNote` / `writeTempImage` / `saveImage` / `canSaveImage`，成功判定 errMsg `:ok` / 无 errMsg）；`src/domain/quest.ts`（`NOTE_CONTENT_MAX=1000`、`NOTE_TOPIC`、`buildNoteTitle`、`buildNoteContent`）；`src/state/questStore.ts`（`markPostedToNote`：只写 `guild:v1:quests`，not-found / already / write-failed）；`src/platform/events.ts`（末尾追加 `quest_posted_to_note`，共 6 个）；`src/views/board.ts`（me 详情 `.quest-actions` 内「发布到任务墙」/「再次发布到任务墙」+ 已发状态行 + `[data-err="post-note"]` + 条件显示的「保存卡片到相册」；`postToWall` / `saveCardToAlbum`；me 列表卡 `quest-badge--posted`「已发任务墙」；notice `posted` / `saved-card`）；`src/style.css`（T-008 段仅 `var(--*)`）；`tests/*`（新 `card.test.ts` / `xhs.test.ts`，扩 `quest` / `questStore` / `events` / `board`）；`docs/{ARCHITECTURE,DECISIONS,TASKS}.md`（D-016）。
- **验证**：`pnpm verify` PASS（15 文件 179 用例，vite build 通过）；`pack_zip` zip 34,311 B（sha256 `042bdec…`，9 files：app.js 48,962 B / style.css 9,483 B / guild-hall.png 10,114 B / P-04 props board 3,015 B / chair 697 B / rug 3,036 B / table 812 B / index.html 494 B / manifest.json 294 B，unzipped 76,907 B）；`audit_zip` PASS（5 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs`（`e2e_t008.py`）：发布「我的第一条任务」→ 详情按钮 354×50 → 点「发布到任务墙」→ `__postNoteCalls[0]`（title 7 字、content 144 字含 `#冒险者公会任务单`、无 http、`pageType=photo_publish`、1 张图 url `wxfile://tmp/card.png`、`writeTempFile` 收到 `data:image/png;base64,…` 171,174 字符）→ `quests` 该条 `postedToNote:true` 其它字段不变 → `[data-notice="posted"]`「已唤起发布页，发布结果以小红书为准。」、按钮变「再次发布到任务墙」+ 状态行、无禁词（已发布成功 / 已通过审核 / 已发布到小红书 / 报酬 / 接单 / 其他用户 / 信用评级）→ 列表徽章「已发任务墙」→ events 含 `quest_posted_to_note`（键仅 `name,t`，无昵称 / 标题 / 种子标题）→ `Page.reload` 后徽章 / 按钮 / 状态行仍在、再次发起后 events 第二条、quests 仍 1 条 → 种子详情无按钮 → 卡片 PNG 解码 128,363 B（1080×1440）目检无溢出 → postNote reject：错误文案 + 「保存卡片到相册」兜底（`__albumCalls[0].filePath=wxfile://tmp/card.png`，notice「卡片已保存到相册，可手动发布笔记」）→ postNote 缺失：不支持文案 + 兜底按钮 → `window.__errs=[]`、`scrollWidth=390`；截图 4 张目检。
- **风险**：`postNote` / `writeTempFile` 返回形态未真机核（依 kit 基线 `js-api.md`）；相册 `photos` 授权待 T-010 勾选；容器中文字体未验证；P-06 未交付 → 卡片 16 色占位（短任务卡面留白较多）。
- **下一步**：等 T-008 验收（PR 待开）；T-009（评论区接单与话题引导）、T-010（真机与窄屏）；P-06 卡片模板与换图任务待派。

## 2026-12-24 · T-008 · S6 任务单卡片 + postNote（验收合并）

- **范围**：`src/render/card.ts`（新，1080×1440，16 色 PALETTE，无字面 hex；标题 ≤2 行 64/56/48、描述 ≤8 行、交付说明 ≤3 行、截断 `…`）；`src/platform/xhs.ts` 追加可选类型 + 薄封装（postNote/writeTempFile/saveImageToPhotosAlbum，成功判定不抛且 errMsg 无或 `:ok`）；`src/domain/quest.ts` `NOTE_CONTENT_MAX=1000` / `NOTE_TOPIC` / `buildNoteTitle` / `buildNoteContent`；`questStore.markPostedToNote`（坏 JSON / 找不到 → not-found 不写；已标 → already 不写；只写 quests）；`EVENT_NAMES` 末尾 +`quest_posted_to_note`（6 个）；board me 详情「发布到任务墙 / 再次…」+ 状态行 + `[data-err="post-note"]` + 条件「保存卡片到相册」+ 列表徽章「已发任务墙」；style.css 只用 `var(--*)`。
- **验证**：`pnpm verify` 15 文件 179 用例；zip 34,311 B（9 files）audit PASS；hex 16/7、localStorage 0；重跑 `e2e_t008.py` 全通过（见 HANDOFF）；卡片 PNG 1080×1440 128,363 B 目检；详情/列表/失败态截图目检。
- **风险 / 未验证**：真机 postNote / writeTempFile 返回形态与取消回调；WebView 61 中文字体；相册 `photos` 授权留 T-010；卡片为占位版式，P-06 交付后换模板。
- **下一步**：T-009（S7 评论区接单引导 + 话题，待派侦察）；T-010（S8 合规 + 上传件）；场景换图接入（P-03/P-04 素材，待排）；P-06 概念评审稿在制；P-02 量产待确认。

## 2026-12-24 · T-009 · S7 评论区接单引导 + 话题引导（实现，待验收）

- **范围**：`src/platform/xhs.ts`（追加 `CommentMediaBean` / `CommentDraftPayload` / `InteractionOpenApiOptions` / `InteractionOpenApiResult`、`MiniToolLike.interactionOpenApi?`、`COMMENT_MIN_CLIENT_VERSION=9490`、`canOpenComment` / `openCommentDraft`，旧函数零改动）；`src/domain/quest.ts`（`COMMENT_DRAFT_MAX=120`、`buildCommentDraft`）；`src/platform/events.ts`（末尾追加 `comment_guide_opened`，共 7 个）；`src/views/board.ts`（可接种子详情在「接取任务」后加评论区接单区：说明行 + `[data-action="comment-guide"]`「去评论区接单」+ `[data-err="comment-guide"]` + 常驻可选中话术 `[data-role="comment-draft"]` + 手动指引 + 可选中话题行；`openCommentGuide`：卡图 filePath 可选进 `media_bean`、snapshot `{v:1,q:id}` ≤2KB、`saveToAlbum:false`、点击即记事件、成功不弹 notice、失败文案；列表底部静态 `.topic-guide` 话题块；me / 已接取（我）/ 已被接走分支不加接单区）；`src/style.css`（T-009 段仅 `var(--*)`）；`tests/*`（`board.test.ts` 旧断言改 + 新 describe 7 用例；`xhs.test.ts` +3；`quest.test.ts` +2；`events.test.ts` 7 名）；`docs/{ARCHITECTURE,DECISIONS,TASKS}.md`（D-017）。
- **验证**：`pnpm verify` PASS（15 文件 191 用例，较 T-008 +12；vite build：`dist/app.js` 51.68 kB / `dist/style.css` 10.52 kB）；`pack_zip` zip 35,210 B（sha256 `b07a904e…`，9 files，unzipped 80,675 B：app.js 51,685 B / style.css 10,528 B / guild-hall.png 10,114 B / board.png 3,015 B / rug.png 3,036 B / table.png 812 B / chair.png 697 B / index.html 494 B / manifest.json 294 B）；`audit_zip` PASS（9 files, 0 warnings）；`grep -c clipboard dist/app.js` = 0、`grep -c execCommand dist/app.js` = 0、`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；`src/` 与 `tests/` 无 `clipboard` / `execCommand` 字样；e2e_t009.py（390×844 + mock `window.xhs`，`buildVersion 9492004`）：列表话题块（标题 / 话题 `#冒险者公会任务单` / 说明，`userSelect=text`，在返回按钮之前，宽 354 右缘 372）→ seed-01 详情按钮「接取任务」354×50 +「去评论区接单」354×48（在 accept 之后）、话术 = 「嗨，我是E2E冒险者。这条「公告板列表加分类筛选」我想接！会按交付说明来做～」（38 字，`userSelect=text`）→ 点击：`__commentCalls[0]` = `{payload:{action:"post_comment", content:同上, media_bean:[{media_type:"image", cover_image_url:"wxfile://tmp/card.png"}], miniToolSnapshotInfo:'{"v":1,"q":"seed-01"}'（21 B ≤ 2048）}, saveToAlbum:false}`，`__tempFileDatas[0]` 为 `data:image/png;base64,iVBORw0K…` → 错误行为空、按钮恢复、events = `[board_opened, comment_guide_opened]` → routed:false / reject / errMsg fail 三种失败均显示「没能唤起评论区；可以长按选中上面的留言，复制后到小红书里手动评论。」、按钮恢复、events 累计 4 条 `comment_guide_opened` → 删 `writeTempFile` 后再点：`hasMediaKey:false`、`contentLen:38`、`saveToAlbum:false`、错误行清空 → `buildVersion 9480` 时 `seed-05` 详情：无按钮、话术块与话题行仍在、无错误行 → `seed-04`：无接单区、提示「已被接取（公会委托）」→ 本地接取 `seed-03` 后：无接单区、`accept` 消失、提示「已接取（我）」、notice「已接取：窄屏下按钮被挤成一排」→ 删 `interactionOpenApi` 后 `seed-01`：无按钮、无错误行、话术块与话题行仍在 → `window.__errs=[]`、`storage_keys` 仅 `xhs:guild:v1:{accepted,events,profile}`、events 键仅 `name,t` 无 PII、无禁词（已发布成功 / 已通过审核 / 已发布到小红书 / 报酬 / 其他用户 / 信用评级）、scrollW = innerW = 390（列表 1167、详情 1015、末态 949）→ 截图 5 张目检。
- **风险**：`interactionOpenApi` 宿主上下文（评论落到哪条笔记未定，kit 无目标笔记参数）、真机返回字段与 `routed:false` errMsg 形态、snapshot 读取入口未写明、`media_bean` 用 writeTempFile 产物是否被接受、真机调用后小工具关闭的返回路径、WebView 61 长按选中复制（device-capabilities 两条并存）——全部未真机核。
- **下一步**：等 T-009 验收（PR 待开）；T-010（合规审计 / 送审件 / preview 勾 photos）。

## 2026-12-24 · T-009 · S7 评论区接单引导 + 话题引导（验收合并）

- **范围**：`src/platform/xhs.ts` 仅追加 `interactionOpenApi?` 类型 + `canOpenComment` / `openCommentDraft`（+68 行）；`src/domain/quest.ts` `COMMENT_DRAFT_MAX=120`、`buildCommentDraft`；`src/platform/events.ts` 末尾 +`comment_guide_opened`（7 个）；`src/views/board.ts` 仅可接种子详情在「接取任务」后加接单区（说明行、`[data-action="comment-guide"]`「去评论区接单」、可选中话术块、长按复制指引、可选中话题行、失败错误行）+ 列表底部静态话题块；`style.css` 仅 `var(--*)`；措辞红线在 D-017 开唯一例外（按钮文案「去评论区接单」）。
- **验证**：`pnpm verify` 15 文件 191 用例；zip 35,210 B（9 files）audit PASS；hex 16/7；localStorage / clipboard / execCommand 0；重跑 `e2e_t009.py` 全通过并核对 report.json；seed-01 详情截图目检。
- **风险 / 未验证**：真机 `interactionOpenApi` 宿主上下文 / 返回字段 / snapshot 读取入口 / media_bean 接受度 / 调用后小工具被关 / WebView 61 长按复制。
- **下一步**：T-010（S8 合规审计 + 送审件，依赖 T-009 已齐）；场景换图接入（P-03/P-04，待派）；卡片换模板（待 P-06 合并后派）；P-06 定稿在制；P-02 量产待确认。

## 2026-12-24 · P-06 · 任务单卡片模板 v1.0（定稿 + 量产，验收合并）

- **范围**：1080×1440 卡片底图（深色木框 + 象牙纸 + 深林绿横幅 + 盾徽，16 色 11 色用色 0 板外色）落盘 `src/assets/cards/quest-card-frame.png`；`p06-spec.md` v1.0（T1–T8 坐标/字号/行高/行数/溢出规则 + 代码交接清单）；评审板 v1.0（234,240 B）；旧路径 `src/assets/ui/card-frame.png` / `docs/art/card-layout.md` 废止（D-018）。
- **验证**：总调度临时 worktree 重跑 `--layers --assets` 零差异（模板 A 20,399 B `ba432ded…`、sheet 234,240 B `e2b4a36f…`）；PIL 核 1080×1440 RGB 11 色；目检评审板 v1.0 头部与 sample-a / sample-worst；PR #28 合并 main `1165cd6`；`pnpm verify` PASS（15 文件 191 用例）。
- **风险**：代码 fillText 字体依赖容器系统字体（真机未验证）；无头像区；T-008 代码占位卡片待换模板。
- **下一步**：换模板代码任务（cards/quest-card-frame.png + p06-spec 坐标表替换 `src/render/card.ts` 占位版式）；P-07 上传件概念稿；T-010 侦察已派（基准 100fbf1）；P-02 量产待确认。

## 2026-12-24 · T-010 · S8 合规审计 + 送审件（实现待验收）

- **范围**：`scripts/audit_zip.py` 文本规则 19 → 25 条（+prompt / a[download] / target=_blank / location 跳转 / 传感器 / document.write；不加 `new Image(`）；新 `docs/RELEASE-CHECKLIST.md`（14 节实跑输出 + 真机复核表 + 送审步骤）与 `docs/release/{preview,submit}.example.json`；`src/views/profile.ts` 个人面板静态披露块 `[data-role="disclosure"]`（+24 行）+ `src/style.css` `.profile__disclosure*`（仅 `var(--*)`）；`tests/profilePanel.test.ts` +1 用例；`.gitignore` 加 `ref/`、`release/` → `/release/`；`README.md`、`docs/ARCHITECTURE.md`、`docs/DECISIONS.md`（D-019）、`docs/TASKS.md`（T-010 行 + 卡）、`HANDOFF.md`。
- **验证**：`pnpm verify` PASS（15 文件 192 用例）；`pack_zip` zip 48,734 B / 10 files（sha256 `8b622bdc…`）；`audit_zip` PASS 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warnings；hex 16/7；localStorage / clipboard / execCommand / http 在 `dist/app.js` 均 0；`src/`+`tests/` 无 clipboard/execCommand；`git ls-files | grep '^ref/'` 空；320×568 与 390×844 e2e（`t010-e2e/e2e_t010.py`）四屏 `scrollWidth===innerWidth`、`clipped:[]`、披露块 284×142 三条完整、`banned:[]`、`__errs:[]`、存储键仅 `profile/events`；8 张截图目检通过。
- **风险 / 未验证**：P-07 上传件（图标 512×512、封面 3:4、名称 / 简介）未交付；`redapp` 未装未登录，upload / preview / submit 未执行；相册 `authorizations` code 与类别 code 待 `redapp config`；真机 17 项（见清单 §12）；软键盘未验证。
- **下一步**：等 T-010 验收；P-07 交付后按其定稿核对 manifest / 文案并补送审；里程碑前用户扫码 preview → submit。

## 2026-12-24 · T-010 DONE（S8 合规审计 + 送审件）
- **里程碑**：PR #32 合并（`8f5cb3a`）；T-010 DONE、D-019 落账（修订 D-016 Q12 措辞：authorizations 属送审载荷 submit.json）；台账新增 T-014（场景换图接入）、T-015（卡片换模板）。
- **验证**：总调度复核 verify 15 文件 192 用例；zip 48,734 B / 10 files；audit_zip 与官方 audit_artifact 均 PASS；hex 16/7；禁用 API grep 0；320×568 + 390×844 e2e 四屏无溢出；披露块目检通过。
- **下一任务**：T-014 / T-015 只读侦察派单；P-07 等美术师概念稿；P-02 量产等产品负责人审美确认；P-05 / P-08 待排。

## 2026-12-24 · T-014 · 场景换图接入（P-03 背景 + P-04 四物件）（实现，待验收）

- **范围**：`src/world/scene.ts`（+`SCENE_SCALE=2` 与 p04-spec §5 冻结表注释）；`src/render/scene.ts`（`drawScene` 每帧 `setTransform(2,0,0,2,0,0)` + `imageSmoothingEnabled=false`，2× 画布上按 LP 1:1 直贴背景与四物件；叠放改为 背景 → 地毯 → 公告板 → y-sort(椅 384, 桌 390, 角色 pos.y，同 y 角色在上)，D-020 对 p04 §10 编号顺序的解释订正）；`src/views/hall.ts`（canvas 720×1280）；`tests/assets.test.ts`（+setTransform/平滑/顺序/y-sort 六点交错断言）、`tests/scene.test.ts`（+冻结坐标守卫）；D-020。
- **验证**：`pnpm verify` PASS（15 文件 194 用例，较 T-010 +2）；`dist/app.js` 52.57 kB / `style.css` 10.91 kB；`pack_zip` 48,859 B / 10 files / sha256 `74ce7cc0…`；`audit_zip` 与官方 `audit_artifact.py` PASS 0 warnings；hex 16/7；禁用 API grep 0。`e2e_t014.py`（本地 HTTP + headless Edge）390×844 + 320×568：canvas 720×1280、8 采样点与素材参考合成逐像素一致且全在 16 色板、角色包围盒差 664 px、走位 180,520→86,372（桌后）→181,225（板下）、公告板热点两宽度均可点进任务大厅、`scrollWidth===innerWidth`、`__errs=[]`；4 张截图目检（初始/桌后/板下/320 初始）像素锐利、遮挡正确、320 无溢出。
- **风险 / 未验证**：无碰撞（角色可穿过桌/椅、站桌面区域，已知限制）；真机 WebView 61 未验证（只读 e2e 用 headless Edge）；frame 两维 floor 的 ≤1 px 舍入。
- **下一步**：等 T-014 验收合并；T-015 卡片换模板（合并后开 `feat/t-015-card-template`，先 claim）。

## 2026-12-24 · T-014 DONE（场景换图接入 · 2× 直贴 + y-sort）
- **里程碑**：PR #35 合并（`a7aa305`）；T-014 DONE、D-020 修订 p04 §10 编号（公告板作 y-sort 参与者，脚底 214 画在桌椅角色之前）。
- **验证**：verify 15/194；zip 48,859 B / 10 files；audit+官方 audit PASS；hex 16/7；e2e HTTP 8/8 采样匹配、热区可点、320/390 无溢出；截图目检通过。
- **下一任务**：T-015 卡片换模板（放行，基准 a7aa305）；P-07 定稿量产在制；P-02 量产等审美确认。

## 2026-12-24 · P-07 · 上传件 v1.0（定稿 + 量产，待验收）

- **范围**：按 D-022（Q1–Q7 全 A，名称 / 简介 组 1）由 `build_p07_concept.py --layers --assets` 量产 `docs/release/app-icon-512.png`（= icon-a，512×512 RGB，2,058 B，8/16 色，sha1 `503c6db1…`）、`docs/release/app-cover-1080x1440.png`（= cover-a，1080×1440 RGB，28,238 B，12/16 色，sha1 `cf218c25…`）、`docs/release/submission.md`（6,019 B，sha1 `69fcf3db…`：名称 / 简介定稿 12 / 12 字 + 2 备选、类别建议 休闲玩法 / 游戏类（code 待 redapp config）、authorizations 建议、封面文案 S1–S4 一致性、许可与来源、上传前预检）；`docs/art/p07-spec.md` v1.0；评审板 v1.0（261,439 B，sha1 `f8297ca3…`）；LICENSES 追加 `docs/release/` 两图行；TASKS P-07 行 REVIEW；D-022；PROGRESS / HANDOFF 条目。
- **验证**：`--layers --assets` 连跑两次 13 产物 sha1 全同；两图与 draft A 同字节（脚本 assert）；PIL 核 512×512 / 1080×1440 均 RGB（8 / 12 色，板外色 0）；评审板 261,439 B ≤300 KB 目检头部、图标 / 封面区、4× 局部、用色统计、右栏 11 段（含裁决 / 量产同字节）无重叠越界；`pnpm verify` 15 files / 194 tests PASS；未动 manifest / style-guide 16 色本体 / src/assets/ / 业务代码 / P-03 / P-04 / P-06。
- **风险**：`manifest.json` 的 `name` / `description` 待总调度台账 PR 同步组 1 两串；`submit.example.json` 的 `slogan` / `iconFileId` / `coverFileId` / `categories` 仍为占位；`redapp` 未装未登录，上传 / 预览 / 送审未执行；若 T-010 后续声明相册权限属新增，封面 S1–S4 不提权限、文案不变。
- **下一步**：总调度复核并合并 PR #34 → 台账 PR（P-07 DONE + D-022 + manifest 同步）→ T-010 送审按 `docs/release/submission.md` §7 预检 + `docs/RELEASE-CHECKLIST.md` §13 执行。

## 2026-12-24 · P-07 DONE（上传件：图标 / 封面 / 名称简介）
- **里程碑**：PR #34 合并（`f7f891e`）；P-07 DONE、D-022 落账；`public/manifest.json` name/description 同步为组 1 两串；`docs/release/{preview,submit}.example.json` 与 `RELEASE-CHECKLIST` §14 更新。
- **验证**：--layers --assets 零差异；icon 512×512 RGB 8 色 2,058 B；cover 1080×1440 RGB 12 色 28,238 B；sheet v1.0 261,439 B；pnpm verify 15/194；pack_zip + audit + 官方 audit 复跑见 HANDOFF。
- **下一任务**：T-015 卡片换模板在制；P-02 量产等审美确认；P-05 / P-08 待排；里程碑前用户扫码 preview/submit。

## 2026-12-24 · T-015 · 卡片换模板（P-06 底图 + T1–T8）（实现，待验收）

- **范围**：`src/render/card.ts`（模板通道 `drawTemplate`：`drawImage(frame,0,0,1080,1440)` + T1–T8 按 p06-spec §3（T1 54→44 top 竖居中块 / T2 36→26 ivory center / T3 32→22 无前缀 / T4 30 8 行 / T5 30 4 行 / T6 30→22 / T7 30→22 right 968 / T8 robeDark NOTE_TOPIC）；`loadCardFrame` 1500 ms 超时；`buildQuestCardDataUrl` async + 可注入 loader；失败降级 `drawPlaceholderCard` 仍 ok:true；`ZONES` 导出）；`src/views/board.ts` 3 处 await；`tests/card.test.ts` 重写（模板 + 降级 14 用例）、`tests/board.test.ts` stubCanvas 增 `drawImage` + `Image` 替身；D-021。
- **验证**：`pnpm verify` PASS（15 文件 199 用例，较 T-014 +5）；`dist/app.js` 55.04 kB / `style.css` 10.91 kB；`pack_zip` 49,690 B / 10 files / sha256 `a570565f…`；`audit_zip` 与官方 `audit_artifact.py` PASS 0 warnings；hex 16/7；禁用 API grep 0；zip 含 `assets/cards/quest-card-frame.png`。`e2e_t008.py`（改本地 HTTP）全通过（卡片 PNG 133,571 B，data URI 178,118 字符）。`e2e_t015.py`（HTTP，390×844）示例 PNG 186,074 B / 最坏 126,216 B 均 1080×1440、两次 temp 1、notice 正确、`__errs=[]`、无禁词；两张 PNG 目检（标题/分类/谢礼/描述/交付说明/发布者/日期/话题全部落框对齐、无重影；最坏 T1 2 行 54px、T3 24px、T4 8 行、T5 4 行、无省略号）。
- **风险 / 未验证**：真机 WebView 61 字体回退（最坏 T4 可能出 `…`，预期行为）；卡片 PNG / data URI 体积变大后真机 `writeTempFile` / `postNote` 接受度；相册授权留送审。
- **下一步**：等 T-015 验收合并；P-07 上传件（美术师）；里程碑前用户扫码 preview/submit。

## 2026-12-24 · T-015 DONE（卡片换模板 · P-06 底图 + T1–T8）
- **里程碑**：PR #37 合并（`a78c6de`），rebase 到 1c9f667；T-015 DONE、D-021 落账。至此两张换图代码任务（T-014 / T-015）与美工轨 P-06 / P-07 全部完成。
- **验证**：verify 15/199；zip 49,690 B / 10 files；audit + 官方 audit PASS；hex 16/7；e2e_t008 与 e2e_t015（HTTP）通过；示例/最坏 PNG 目检通过。
- **下一步**：P-02 量产等产品负责人审美确认；P-05（UI 件）、P-08（音频，需扩 audit 白名单）待排；里程碑前用户扫码 preview → submit。

## 2026-12-24 · T-016 · 相册保存移入 click 同步栈（JS-MEDIA-001 CRITICAL）（实现，待验收）

- **范围**：`src/platform/xhs.ts`（删异步 `saveImage`；`canSaveImage` 只按方法名前缀/后缀探测；导出 `isMiniToolOk`）、`src/views/board.ts`（删 `saveCardToAlbum`；加 `prepareSaveCard` 预生成 dataUrl 缓存 + `BoardOptions.cardBuilder?`；兜底按钮未就绪禁用「卡片准备中…」，就绪后 click 回调同步直接调 `tool.saveImageToPhotosAlbum({ filePath: url })`，`.then` 更新 notice/error/busy 并重绘；全包唯一调用点）、`tests/board.test.ts`（+4：同步栈与 dataUrl、悬置预生成禁用/就绪、抛错、无按钮、源码守卫）、`tests/xhs.test.ts`（canSaveImage / isMiniToolOk）、D-023。
- **验证**：`pnpm verify` 15 文件 204 用例（+5）；`dist/app.js` 55.56 kB / `style.css` 10.91 kB；`pack_zip` zip 49,948 B / 10 files / unzipped 105,368 B / sha256 `83515f04…`；zip 内 app.js 55,561 B；`audit_zip` 与官方 `audit_artifact.py` PASS 0 warnings；`grep -o saveImageToPhotosAlbum dist/app.js | wc -l` = 1（zip 内 = 1）；hex 16/7；grep localStorage/clipboard/http 0。e2e_t008（HTTP）全通过：`album_sync=1`、`album_call_count=1`、`filePath` 前缀 `data:image/png;base64,`、notice「卡片已保存到相册，可手动发布笔记」、`errs=[]`；e2e_t015 复跑示例 186,074 B / 最坏 126,216 B 不受影响。
- **风险**：平台可能还有其它未列扫描规则；真机 `saveImageToPhotosAlbum` 接受 dataUrl 待验证（否则预生成期换 writeTempFile 路径，调用点不动）。
- **下一步**：等 T-016 验收合并；总调度重传 pkg 重跑 preview。

## 2026-12-24 · T-016b · 相册保存按钮改 `.onclick`（压缩后反引号 `click` 不被平台扫描器识别）（实现，待验收）

- **根因**：总调度 7 探针实测（p1–p7）：扫描器按字面找 `"click"` / `'click'` / `.onclick`，不认 Vite/esbuild 压缩输出的 `` `click` ``；T-016 同步栈逻辑正确（p7 同构 PASS）。
- **范围**：`src/views/board.ts`（保存按钮 `saveBtn.addEventListener("click", ...)` → `saveBtn.onclick = () => {...}`，回调体不变）、`tests/board.test.ts`（守卫改断 `saveBtn.onclick = `、无旧绑定、相册调用 1 处位于 onclick 内且其间无 await/async/`` `click` ``）、`docs/DECISIONS.md`（D-023 补段：探针矩阵与结论）、`docs/TASKS.md`（T-016b 行 REVIEW + 卡 + 结果注记）、`docs/RELEASE-CHECKLIST.md` §12b、`README.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`pnpm verify` 15 文件 204 用例；`dist/app.js` 55.54 kB / `style.css` 10.91 kB；`pack_zip` zip 49,954 B / 10 files / unzipped 105,350 B / sha256 `9192cf33…`；zip 内 app.js 55,543 B；`audit_zip` 与官方 `audit_artifact.py` PASS 0 warnings；`grep -o "saveImageToPhotosAlbum" dist/app.js | wc -l` = 1（zip 内 = 1）；dist 上下文 `…r.disabled=!n||y,r.onclick=()=>{…let a=i,s;try{s=a.saveImageToPhotosAlbum({filePath:n})}…`，无 `` `click` ``；hex 16/7；grep 0；http 0。e2e_t008（HTTP）全通过：`album_sync=1`、`album_call_count=1`、`filePath` 前缀 `data:image/png;base64,`、notice 正确、`errs=[]`、`save_ctx_has_onclick=true`、`save_ctx_has_backtick_click=false`。
- **下一步**：等 T-016b 验收合并 → 总调度重传 pkg、重跑 preview 出预览码。

## 2026-12-24 · P-05 · UI 件概念稿 v0.1（待裁决）

- **范围**：按派单 msg_8fa1074efb27 先读 `src/style.css` + `src/views/*` + `src/app.ts` + `src/world/*` 做取舍评估，结论做 5 组 13 件（P1 `panel-frame` / `panel-frame-gold` 24×24 九宫格 2 件、P2 `icon-profile` / `icon-board` / `icon-back` 16×16、P3 `icon-dim-{gender,race,hair,outfit,job}` 16×16、P4 `icon-cat-{code,art}` 12×12、P5 `icon-posted` 12×12）；不做纯色/圆角按钮、chips、输入框、dpad、徽章底色、头图/头像框、金币/谢礼、字体。交付 `docs/art/p05-concept-sheet.png`（1680×3289，268,391 B，sha1 `e021a7fc…`）、`p05-spec.md`、`p05-drafts/`（26 PNG + mock-base 8 张 + mock-after 6 张）、`tools/build_p05_concept.py` + `capture_p05_bases.py`；TASKS P-05 行 REVIEW + 卡结果注记；LICENSES 追加 P-05 行。
- **验证**：`--layers` 连跑两次 32 产物 sha1 全同；`--check` ok；16 色内 0 扩展色、alpha 0/255、2× NEAREST；1× 2,451 B + 2× 2,818 B = 5,269 B，单件最大 318 B；评审板 268,391 B ≤300 KB，fontmode="1" 零抗锯齿字；目检头部/表格/图标格/对照/用色表/右栏无重叠越界；`pnpm verify` 15 files / 204 tests PASS；未写 `src/assets/ui/`、未改 `src/`、`tests/`、`manifest`、P-03/P-04/P-06/P-07。
- **风险**：Q1–Q8 待总调度裁决（选件清单 / 九宫格方案 / 画风尺寸 / 换图代码任务 / 已发徽章 / 320 可辨 / 2× / 是否换皮）；P4/P5 属增强项可裁；border-image 中段拉伸在真机 WebView 61 待换图任务验证。
- **下一步**：回信 msg_8fa1074efb27 → 等裁决 → 定稿 v1.0（Q 结果表 + `--assets` 量产 `src/assets/ui/`）+ 另开换图 T 任务。

## 2026-12-24 · T-016 / T-016b DONE + P-05 概念过审（量产暂缓）+ 送审预览码已出
- **里程碑**：PR #40 → `69e3e14`（T-016 同步栈）、PR #41 → `d45ee33`（T-016b `.onclick`）、PR #42 → `a00f853`（P-05 概念稿 D-024）。**prod 重传 pkg 后 preview --confirm 通过**（appId 6b2cc5278eb436001529d25b），预览码/链接已交用户，等明确「预览通过」后 submit。
- **根因知识**：平台安全扫描 JS-MEDIA-001 按字面认 `"click"` / `.onclick`；Vite/esbuild 压缩把 `click` 输出成反引号导致误判（探针 p1–p7 实测）。
- **下一步**：用户扫码确认 → submit（只进审核）；像素美术师做 P-02 定稿 2.0 Round 1（分析 + Pixelorama 样张）；P-05 量产待 P-02 规范后恢复。
