# 交接记录

每次交接追加独立记录，不覆盖历史。接手者先核对最新分支、提交和文件差异。

## 2026-12-23 · INIT · ChatGPT

- **分支与基准**：main / `f535d4303301b594e68850898cd6d4750976cd31`。
- **目标与边界**：按 agent-collab-dev-skill 初始化协作结构和产品文档；不写业务代码，不覆盖现有许可证。
- **变更**：新增 README、AGENTS、PROGRESS、HANDOFF、PRD、阶段 PRD、架构、决策、任务台账和 PR 模板。
- **验证**：核验目标仓库公开可访问、默认分支 main、拥有写入权限、存在一个初始提交；该提交仅新增 MIT LICENSE。尚未运行脚本级 --check、构建或测试。
- **遗留与风险**：平台嵌入规范、技术栈、角色美术资源、埋点方案和市场验证指标需进一步确认。
- **恢复步骤**：重新读取 AGENTS.md；运行 `git status --short --branch` 与 `git log -5 --oneline`；检查 T-001 后再认领。
- **下一步**：T-001 核实平台与产品验收范围。此记录对应文档初始化，不代表小游戏已实现或已部署。

## 2026-12-23 · T-001 · Hermes Agent

- **分支与基准**：feat/t-001-platform-constraints / `8f65176`。
- **目标与边界**：只改文档，不写业务代码。
- **变更**：PRD 改为 A+B 形态并补 FR-009 / FR-010 与 §9 平台约束摘要；阶段 PRD 改为 Walking skeleton 切片 S0–S8 与可追踪验收；ARCHITECTURE 定技术选型（原生 TS + Vite / iife / es2017）、模块与数据模型；DECISIONS 落定 D-002 并新增 D-003…D-006；TASKS 增 T-002…T-010。
- **验证**：仅文档一致性自查；无构建 / 测试可跑（尚无代码）。
- **遗留与风险**：见 PROGRESS 对应条目。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -5 --oneline` → 认领 T-002。
- **下一步**：T-002（S0 工程脚手架 + 空壳 zip）。

## 2026-12-23 · T-002 · Hermes Agent

- **分支与基准**：feat/t-002-walking-skeleton-scaffold / `95eb4aa`。
- **目标与边界**：S0 空壳 zip（脚手架 + 构建 + 打包 + 审计）；不写业务逻辑。
- **变更**：package.json（vite 8.4.5 / typescript 7.1.2 / vitest 5.1.2 / jsdom 31.3.0 / @types/node 26.6.12）+ pnpm-lock.yaml、tsconfig.json、vite.config.ts（lib → iife，target es2017）、.gitignore、public/{index.html,manifest.json}、src/{main.ts,style.css}、tests/manifest.test.ts、scripts/{pack_zip.py,audit_zip.py}、README（本地命令表）。
- **验证**：`pnpm verify` PASS（4 tests）；`python scripts/pack_zip.py` → release/adventurer-guild-pixel-front-0.1.0.zip 1,593 B；`python scripts/audit_zip.py` PASS；官方 audit_artifact.py PASS；Edge headless 390×844 截图 OK。未跑真机 preview（里程碑前）。
- **遗留与风险**：CSS 现代单位 / 选择器在 Chrome 61 会丢弃（已留回退）；官方 audit 脚本不在仓库内（从平台 skill 目录手动跑）。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify` → `python scripts/pack_zip.py`。
- **下一步**：T-003（S1 角色创建 ↔ Storage）。

## 2026-12-23 · T-003 · Hermes Agent

- **分支与基准**：feat/t-003-character-storage / `cdff9e2`。
- **目标与边界**：S1 角色创建 ↔ Storage（B 层首个可交互切片）；不碰场景 / 任务 / 卡片。
- **变更**：`src/platform/xhs.ts`、`src/platform/storage.ts`、`src/domain/profile.ts`、`src/state/profileStore.ts`、`src/app.ts`、`src/main.ts`、`src/style.css`；测试 `tests/profile.test.ts`、`tests/storage.test.ts`、`tests/app.test.ts`（jsdom）。
- **验证**：`pnpm verify` PASS（27 tests）；zip 4,551 B、`audit_zip.py` PASS、官方 audit PASS；Edge CDP + mock `window.xhs` e2e：创建 → 存储 → reload 恢复；390×844 视口无溢出。
- **遗留与风险**：真机 `redapp preview` 未跑（里程碑前）；ANALYTICS 事件尚未接（T-005/T-007 做）；角色「重置 / 删除」未提供（无需）。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify` → `python scripts/pack_zip.py`。
- **下一步**：T-004（S2 公会场景 + 触控移动），未认领。

## 2026-12-23 · T-011 · Hermes Agent

- **分支与基准**：docs/t-011-art-track-ledger / `ed1edd4`。
- **目标与边界**：把方案文档里的美工轨 P-01…P-08 落进仓库台账；只改文档，不动代码。
- **变更**：`docs/TASKS.md`（T-011 行 + P-01…P-08 行 + 「美工轨（P 系列）」通则与 8 张任务卡）、`docs/ARCHITECTURE.md`（素材接口表）、`PROGRESS.md`、`HANDOFF.md`。
- **验证**：文档改动；`pnpm verify` 复跑通过。
- **遗留与风险**：P-01…P-08 均为 TODO 待认领；接口路径（`src/assets/...`）在 T-004 引入 assets 时落实。
- **恢复步骤**：`git status --short --branch` → `pnpm verify`。
- **下一步**：T-004（S2）或美工轨 P-01（视觉规范）。

## 2026-12-23 · T-012 · Hermes Agent

- **分支与基准**：feat/t-012-character-builder / `4fd831f`。
- **目标与边界**：角色创建从「外观 + 职业」改为五维自由组合（gender / race / hair / outfit / job）+ 实时像素预览 + v1 自动升级；不改平台层、不改 Storage key。
- **变更**：`src/domain/profile.ts`、`src/render/avatar.ts`（新）、`src/state/profileStore.ts`、`src/app.ts`、`src/style.css`、`tests/{profile,avatar,app}.test.ts`；文档 `docs/{PRD,DECISIONS(D-007),ARCHITECTURE,TASKS(P-01/P-02 备注)}.md`、`docs/phase-01/PRD.md`、README、PROGRESS、HANDOFF。
- **验证**：`pnpm verify` PASS（38 tests）；zip 6,130 B、audit PASS；`localStorage` 0 命中；CDP mock e2e（创建 → 存储 → reload 恢复）+ 390×844 截图（一屏无溢出）。
- **遗留与风险**：`guild:v1:profile` 仍是 key 名（值是 schemaVersion 2）；真机 `redapp preview` 未跑；P-02 分层精灵规格待美工认领时更新。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify` → `python scripts/pack_zip.py`。
- **下一步**：T-004（S2 公会场景 + 触控移动），未认领。

## 2026-12-23 · P-01 规格修订 · Hermes Agent

- **分支与基准**：docs/p-01-spec-19x31 / `1f51a30`。
- **目标与边界**：按设计稿 19×31 更新 P-01 规格；只改文档，不动代码。
- **变更**：`docs/TASKS.md`（P-01 目标 + 尺寸基线、P-02 备注）、`docs/DECISIONS.md`（D-008）、`docs/ARCHITECTURE.md`（占位注记）、`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`pnpm verify` PASS（38 tests）。
- **遗留与风险**：`src/render/avatar.ts` 占位仍是 16×24，P-02 认领时改 19×31。
- **恢复步骤**：`git status --short --branch` → `pnpm verify`。
- **下一步**：P-01（视觉规范，19×31 基线）或 T-004。

## 2026-12-24 · T-004 · 前端工程师（Orca bot）

- **分支与基准**：feat/t-004-guild-scene-touch / `26037c2`（独立 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t004`，未动主工作区的 art 分支与 `docs/art/`）。
- **目标与边界**：S2 公会场景（360×640 逻辑坐标单屏）+ 4 向虚拟方向键 + 边界夹紧 + 公告板热点 → 任务大厅占位入口；角色占位对齐 19×31。不做任务大厅本体（T-005）、不做翻转 / 行走帧 / 摇杆 / 点地面走、不持久化位置、不改 storage key 与 profile schema、不改素材与 `docs/art/`。
- **变更**：`src/views/hall.ts`（场景视图 + 方向键 + 热点 + 等比适配 + 阻止误滚动）、`src/views/board.ts`（任务大厅占位）、`src/views/dom.ts`；`src/world/scene.ts`（逻辑尺寸 / PLAY_AREA / SPAWN / 热点与物件矩形）、`src/world/move.ts`（stepMove / clampToPlay）、`src/world/touch.ts`（方向键映射）；`src/render/assets.ts`（`./assets/...` 加载 + 缺失回落 null）、`src/render/scene.ts`（占位绘制）；`src/render/avatar.ts`（19×31 + `drawAvatarRect`）；`src/app.ts`（视图切换 + cleanup）；`src/style.css`；`vite.config.ts`（复制 `src/assets` → `dist/assets` + `assetsInlineLimit: 0`）；测试 `tests/{avatar,app,assets,scene}.test.ts`；文档 `docs/{TASKS,ARCHITECTURE}.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`pnpm verify` PASS（7 文件 56 用例）；zip 8,858 B、`audit_zip.py` PASS、官方 `audit_artifact.py` PASS（4 files, 0 warnings）；`grep -c localStorage dist/app.js` = 0；390×844 CDP + mock `window.xhs` e2e 通过（进场景 → 触控移动且 `scrollY=0` → 点公告板进占位任务大厅 → 返回）；创建页 scrollHeight=844 一屏；截图确认无溢出、场景与占位视图渲染正常。
- **遗留与风险**：路径写死的占位布局（`PROP_RECTS` / `HOTSPOTS`）待 P-04 定稿坐标；背景倍率口径待 P-01；P-02 分层角色接口未冻结，角色仍是代码占位；场景里角色显示尺寸为 1 逻辑像素 = 1 场景像素，P-01 定稿若改倍率只改 CSS / 渲染缩放；真机 `redapp preview` 未跑；`scripts/audit_zip.py` 的 `ALLOWED_SUFFIXES` 不含 `.mp3`（P-08 交付时会 FAIL，属美工/台账侧事项）。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify` → `python scripts/pack_zip.py` → 用 CDP 脚本（390×844 + mock `window.xhs`）复跑 e2e。
- **下一步**：等产品负责人验收 T-004 PR；通过后总调度合并，再开 T-005（S3 任务大厅）。

## 2026-12-24 · P-01 v1.0 + T-004 验收合并（项目总调度）

- **合并记录**：PR #8（feat/t-004-guild-scene-touch，merge 08fa917）；PR #9（art/p-01-visual-spec，merge 1fc09b7）；本台账 PR（docs/ledger-t-004-p-01-done）。
- **完成**：T-004 → DONE（验收证据见任务卡「结果注记」）；P-01 → DONE（v1.0，D-009）；新建 T-013（TODO）；D-008 旧注记关闭；P-02 卡补 P-01 v1.0 补充。
- **真实验证**：`pnpm verify` PASS（7 文件 56 tests）；zip 8,858 B + `audit_zip.py` / 官方 `audit_artifact.py` PASS；`grep -c localStorage dist/app.js` = 0；390×844 CDP 截图核验 create / hall / board 三视图。
- **遗留**：T-013 待派前端工程师；P-02 概念稿待派像素美术师（先概念后量产）；`ref/` 6 张参考图仅本地不入库（登记见 `docs/art/reference-notes.md`）；`scripts/audit_zip.py` 的 ALLOWED_SUFFIXES 仍不含 `.mp3`（P-08 时处理）；真机 `redapp preview` 待里程碑前扫码。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify`；主工作区已回 main；前端 worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t004` 可删。
- **下一步**：派 T-013 给前端工程师；派 P-02 概念评审稿给像素美术师。

## 2026-12-24 · T-013 · 前端工程师（Orca bot）

- **分支与基准**：feat/t-013-placeholder-palette / `8eebbf5`（origin/main，含 P-01 v1.0 与 D-009）。
- **目标与边界**：角色占位色板对齐 P-01 的 16 色（§1.2 对应表），`src/style.css` 三处颜色对齐；不改尺寸/布局/交互/文案，不改 `--bg/--ink/--muted/--line/--danger`，不改 `docs/art/`、`src/assets/`，不引依赖，不动 T-004 的逻辑。
- **变更**：`src/render/avatar.ts`（导出 `PALETTE`；取色全部走 token；裸 hex 清零）、`src/render/scene.ts`（场景占位 11 色改 `PALETTE.*`）、`src/style.css`（`--accent`/`--panel`/`.primary` + `.avatar__canvas`、`.scene__hotspot`、`.scene__frame` 字面值改 vars）、`tests/avatar.test.ts`（旧 hex 断言 + 2 条新断言）、`docs/{TASKS,ARCHITECTURE}.md`、`PROGRESS.md`、`HANDOFF.md`（含总调度 2026-12-24 口径并入的追加提交）。
- **验证**：`pnpm verify` PASS（7 文件 58 用例）；zip 8,955 B、`audit_zip.py` PASS；`grep -c localStorage dist/app.js` = 0；旧色值（被改的 9 个 + `#f0b34a`）在 avatar/CSS 侧 0 命中；390×844 CDP 截图 + 计算样式确认 `--accent/--panel/.primary` 已变，创建页一屏、场景 e2e 仍通过。
- **遗留与风险**：~~scene.ts 场景占位 11 个非色板 hex、CSS 2 处字面值~~ → 已按总调度 2026-12-24 裁决并入本 PR 追加提交（scene 11 色改 `PALETTE.*`、`.avatar__canvas` → `var(--panel)`、`.scene__hotspot` → `rgba(224,192,74,…)`、`.scene__frame` → `var(--bg)`）；`--bg/--ink/--muted/--line/--danger` 按 D-009 Q5 保留；真机 `redapp preview` 仍未跑。
- **恢复步骤**：`git status --short --branch` → `pnpm install --frozen-lockfile` → `pnpm verify` → `python scripts/pack_zip.py` → CDP 390×844 + mock `window.xhs`。
- **下一步**：等 T-013 验收；T-005 或 P-02 概念稿。

## 2026-12-24 · T-013 验收合并（项目总调度 / 前端工程师 bot）

- **合并**：PR #11（feat/t-013-placeholder-palette，提交 3dd506d + 029dde2 + be4ac38，merge 0c09c29）；台账 PR（docs/ledger-t-013-done）。
- **完成**：T-013 → DONE；`avatar.ts` / `scene.ts` 占位色全部走 `PALETTE.*`（16 色板），`style.css` 三处对齐 + 字面量清理；5 个语义变量按 D-009 Q5 保留。
- **真实验证**：`pnpm verify` PASS（7 文件 58 tests，dist/app.js 16,360 B、style.css 4,911 B）；zip 8,891 B + audit PASS；`dist/app.js` 仅 16 色板 hex；CDP 390×844 创建页 / 场景截图核验。
- **遗留**：真机 preview 里程碑前扫码；`scripts/audit_zip.py` 仍不含 .mp3（P-08 处理）；主工作区当前被像素美术师 P-02 概念分支占用（art/p-02-concept），t004 worktree 可复用于后续 T 任务。
- **下一步**：复核 P-02 概念评审稿（像素美术师在制）；过审后冻结分层接口与模型；前端工程师 T-005（S3 任务大厅）只读侦察。

## 2026-12-24 · P-02 概念稿 v1.0（像素美术师 / 总调度验收）

- **分支与基准**：art/p-02-concept（PR #13，5 提交：7d7d15a / 5fb0589 / 0b836c6 / b0bd1bf / 21f28d5）→ main `e810c25`。
- **目标与边界**：P-02 概念评审稿过审 + 分层接口冻结；只改 `docs/art/`（含台账认领），未写 `src/assets/`、未改代码。本台账提交（docs/ledger-p02-concept）补 D-010、协作指南层序行、P-02 行/卡结果注记、P-05 供给节点、PROGRESS、HANDOFF。
- **变更**：`docs/art/p02-concept-sheet.png`（v1.0，1200×900，116,197 B）、`docs/art/p02-spec.md`（v1.0，§6 Q1–Q9 裁决表）、`docs/art/tools/build_p02_concept.py`、`docs/art/tools/build_p02_assets.py`、`docs/art/tools/check_assets.py`、`docs/art/style-guide.md` v1.1（状态订正）、`docs/art/LICENSES.md`、`docs/TASKS.md`。
- **验证**：总调度复跑 `build_p02_concept.py --layers` 复现 116,197 B（工作区无差异）；`build_p02_assets.py --out <tmp>` 28 文件 / 5,864 B（max 281 B）；`check_assets.py` PASS（28/28、384 组合 bad 0）；评审板 v1.0 目检；`pnpm verify` 在本分支复跑 PASS。
- **遗留与风险**：产品负责人审美确认未回；P-02 仍 IN_PROGRESS（量产阶段未开始）；不生成 manifest.json（命名与映射以 `docs/art/p02-spec.md` 为单一来源）。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 `docs/art/p02-spec.md` v1.0 与 D-010 → 若产品负责人确认已到，派 `art/p-02-assets`（新分支从最新 main），执行 `python docs/art/tools/build_p02_assets.py` 写 `src/assets/characters/` 并跑 `check_assets.py` + `pnpm verify`。
- **下一步**：P-02 量产派单（待审美确认）；T-005（前端工程师，feat/t-005-quest-hall）进行中；角色接入代码任务待量产完成。

## 2026-12-24 · T-005 · 前端工程师（Orca bot）

- **分支与基准**：feat/t-005-quest-hall / `97afb5b`（origin/main，含 T-013 合并后的 main；worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t004`）。
- **目标与边界**：公告板占位 → 任务大厅本体（8 条预置种子 + 只读合并本机 `guild:v1:quests`；列表滚动 + 单选筛选；详情纯展示；空态 / 无效 id 提示）。不做发布表单（T-006）、接取状态机与个人面板（T-007）、任务单卡片与 postNote（T-008）、不写任何 storage key、不碰 events、不改 `docs/art/` / `src/assets/` / `hall` / `world` / `render` / profile schema。
- **变更**：`src/domain/quest.ts`（新）、`src/state/questStore.ts`（新）、`src/views/board.ts`（重写）、`src/app.ts`（`showBoard` 传 store）、`src/style.css`（`.board__*` / `.quest-card*` / `.quest-badge*` / `.quest-detail*`，全 `var(--*)`）、`tests/{quest,questStore,board}.test.ts`（新）、`tests/app.test.ts`（同步）、`docs/{TASKS,ARCHITECTURE}.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`pnpm verify` PASS（10 文件 85 用例）；zip 12,398 B + `audit_zip.py` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs` e2e 全通（见任务卡「结果注记」）；截图核验无横向溢出。
- **遗留与风险**：P-05 UI 件未交付，全部 CSS 占位（换图另开任务）；`renderBoard` 多了可选 `initial`（测试 / 后续深链用）；`mergeQuests` 语义（本地倒序在前、id 撞车留本地、混入的 `publisher: "seed"` 丢弃、非法项静默丢弃）供 T-006 沿用；详情日期用本地时区 `mm-dd`；真机 `redapp preview` 未跑。
- **恢复步骤**：`git status --short --branch` → `pnpm install --frozen-lockfile` → `pnpm verify` → `python scripts/pack_zip.py` → CDP 390×844 + mock `window.xhs` e2e（脚本 scratch/t005-e2e/e2e_t005.py）。
- **下一步**：等 T-005 验收；过审合并后 T-006（S4 发布任务）。

## 2026-12-24 · T-005 验收合并（总调度）

- **分支与基准**：feat/t-005-quest-hall（PR #14，rebase 后 19a9e6d claim → bd1e548 实现 → 594aa88 rebase 记录）→ main `848dde1`。
- **目标与边界**：S3 任务大厅列表 / 详情 / 筛选 / 空态；只读 `guild:v1:quests` 不写入；未动美工轨与 scene / render。
- **变更**：`src/domain/quest.ts`、`src/state/questStore.ts`、`src/views/board.ts`（重写）、`src/app.ts`（showBoard 传 store）、`src/style.css`（任务卡 / 徽章 / 详情，全 `var(--*)`）、`tests/{quest,questStore,board,app}.test.ts`、`docs/{TASKS,ARCHITECTURE}.md`、`PROGRESS.md`、`HANDOFF.md`；本台账提交补 D-011、T-005 行 DONE 与验收注记（PROGRESS / HANDOFF 尾部追加）。
- **验证**：总调度独立复跑 `pnpm verify` PASS（10 文件 85 用例）；zip 12,398 B；audit PASS；localStorage = 0；app.js 16 色 / style.css 7 色；CDP 390×844 列表 / 空态 / 详情 / 返回链路全通；截图已目检。
- **遗留与风险**：P-05 未交付（CSS 占位，换图另开任务）；FR-008 事件归 T-007；真机 `redapp preview` 未跑；种子文案审核口径待真机确认。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-011 与 T-005 任务卡结果注记 → 认领 T-006（发布表单）或等 P-02 审美确认派量产。
- **下一步**：T-006（S4 发布任务）；P-02 量产（待产品负责人确认）；P-03 背景排产。

## 2026-12-24 · T-006 · 前端工程师（Orca bot）

- **分支与基准**：feat/t-006-publish-quest / `af865d0`（origin/main，含 T-005 台账合并 PR #16；worktree `D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t004`）。
- **目标与边界**：S4 发布任务（本地）：大厅列表加「发布任务」入口与表单（5 字段校验 + 归一化 + 计数）→ 写 `guild:v1:quests`（裸 `Quest[]`）→ 回列表筛「我发布的」+ notice；写失败不静默不跳转（D-005）；坏数据覆盖并提示；上限 50 条。不做 events（T-007）、接取/个人面板（T-007）、卡片/postNote（T-008）、编辑/删除（Q14）、不改 `docs/art/` / `src/assets/` / `hall` / `world` / `render` / `platform` / `CharacterProfile` schema / 不新增 key 或 hex。
- **变更**：`src/domain/quest.ts`、`src/state/questStore.ts`、`src/views/publish.ts`（新）、`src/views/board.ts`、`src/style.css`、`tests/{quest,questStore,board,app}.test.ts`、`docs/{TASKS,ARCHITECTURE}.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`pnpm verify` PASS（10 文件 109 用例）；zip 14,773 B + `audit_zip.py` PASS；`grep -c localStorage dist/app.js` = 0；`dist/app.js` distinct hex 16、`dist/style.css` distinct hex 7；390×844 CDP + mock `window.xhs` e2e（`scratch/t006-e2e/e2e_t006.py`）全通，含 `Page.reload` 持久化；截图目检。
- **遗留与风险**：`isQuest` 新增谢礼 ≤20 / 交付说明 ≤100 上限（isQuest 不卡非空，表单必填）；`BoardOptions` 新增可选 `now` / `localMax` 供测试；`renderBoard` 初始态含 `publish`；50 条上限无删除入口；真机 `redapp preview` 与软键盘遮挡未跑；P-05 未交付（CSS 占位）。
- **恢复步骤**：`git status --short --branch` → `pnpm install --frozen-lockfile` → `pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → CDP 390×844 + mock `window.xhs` e2e（`scratch/t006-e2e/e2e_t006.py`）。
- **下一步**：等 T-006 验收；过审合并后 T-007（S5 接取 + 个人面板）或 T-008（任务单卡片 + postNote）。

## 2026-12-24 · T-006 验收合并（总调度）

- **分支与基准**：feat/t-006-publish-quest（PR #18，5b7442c claim → c719618 实现）→ main `098d990`。
- **目标与边界**：S4 本地发布表单 + 校验 + 写 `guild:v1:quests`；不写 events；不动美工轨与 scene/render/platform。
- **变更**：`src/domain/quest.ts`（上限常量、`normalizeQuestInput` / `validateQuestInput` / `hasQuestErrors` / `buildLocalQuest`、`isQuest` 两项上限）、`src/state/questStore.ts`（`appendStoredQuest`）、`src/views/publish.ts`（新）、`src/views/board.ts`（三态 + 发布按钮 + 成功提示）、`src/style.css`（发布表单样式，全 `var(--*)`）、`tests/{quest,questStore,board,app}.test.ts`、`docs/{TASKS,ARCHITECTURE}.md`、`PROGRESS.md`、`HANDOFF.md`；本台账提交补 D-012、T-006 行 DONE 与验收注记。
- **验证**：总调度独立复跑 `pnpm verify` PASS（10 文件 109 用例）；zip 14,773 B；audit PASS；localStorage=0；app.js 16 色 / style.css 7 色；`e2e_t006.py` CDP 全通（含 reload 持久化、events null）；截图已目检。
- **遗留与风险**：本机 50 条上限且无删除/编辑入口；软键盘遮挡待真机；P-05 仍 CSS 占位；真机 preview 未跑。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-012 与 T-006 任务卡结果注记 → 认领 T-007（S5 接取 + 个人面板 + events）或等 P-02 审美确认派量产。
- **下一步**：T-007（S5）；P-02 量产（待产品负责人确认）；P-03 定稿+量产验收；T-008。

## 2026-12-24 · P-03 定稿 + 量产（像素美术师）

- **分支与基准**：art/p-03-concept（PR #17，基准 af865d0；3 提交：36f0b76 claim → 4f768b1 概念稿 → 定稿+量产）。
- **变更**：`src/assets/scenes/guild-hall.png`（新增，量产，与 `docs/art/p03-scene-draft.png` 同字节）；`docs/art/p03-concept-sheet.png`（v1.0，107,562 B）；`docs/art/p03-spec.md` v1.0（§10 裁决 Q1–Q7、§11 复现与 sha1）；`docs/art/tools/build_p03_concept.py`（头部/面板状态文字 v1.0、裁决结果表、`--assets`）；`docs/art/LICENSES.md`；`docs/TASKS.md` P-03 行 REVIEW + 卡结果注记；PROGRESS / HANDOFF。
- **自检**：`python docs/art/tools/build_p03_concept.py --layers --assets` 连跑同 sha1（board 0498b6cf…；draft/prod aacd2d10…，10,114 B）；A 12 色 / B 11 / C 10、off=0、留位 hits 0、scene.ts 坐标断言过；`pnpm verify` PASS（10/85）。
- **遗留**：P-04 物件（公告板/桌椅/地毯）未出图（留位空着）；夜态 `guild-hall-night.png` 未做（Q7）；P-02 量产待产品负责人审美确认。
- **恢复步骤**：`git checkout main && git pull` → 读 D-013、`docs/art/p03-spec.md` v1.0 → P-04 任务卡落尺寸/锚点后派 P-04 概念稿（背景坐标见 p03-spec §3）。
- **下一步**：合并 PR #17；P-02 量产优先于新派单；P-04 概念稿。

## 2026-12-24 · P-03 验收合并（总调度）

- **分支与基准**：art/p-03-concept（PR #17，rebase 后 23ab3e7 claim → 54a413b 概念稿 → b9d1b0e finalize + 量产）→ main `b43ab56`。
- **目标与边界**：公会大厅背景层单张 PNG + spec / 评审板 / 脚本；未改代码、未动 P-04。
- **变更**：`src/assets/scenes/guild-hall.png`（新增 10,114 B）、`docs/art/{p03-concept-sheet.png,p03-scene-draft.png,p03-spec.md,tools/build_p03_concept.py,LICENSES.md}`、`docs/TASKS.md` P-03 行 / 卡、`PROGRESS.md`、`HANDOFF.md`；本台账提交补 D-013、P-03 DONE、卡内结果注记。
- **验证**：复跑脚本同 sha1；PIL 校验 720×1280 RGB 12 色 off 0；`pnpm verify` 10 文件 109 用例；评审板 v1.0 目检；rebase 前后 P-03 产物同字节。
- **遗留与风险**：换图接入（`assets.ts` / `hall.ts` 背景层）未做；P-04 未交付；夜态未做；真机 preview 未跑。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-013 与 `p03-spec.md` v1.0 → 派 P-04 概念稿或场景换图代码任务；T-007 待总调度口径。
- **下一步**：P-04（概念稿）；场景换图代码任务；T-007；P-02 量产（待产品负责人确认）。

## 2026-12-24 · T-007 · S5 接取 + 个人面板 + 本地事件（待验收）

- **分支 / 基准**：`feat/t-007-accept-profile`，基于 `e6c71a2`（claim `e4cee7c`）。
- **改动**：见 PROGRESS 同日 T-007 条目（新 `src/state/acceptedStore.ts`、`src/platform/events.ts`、`src/views/profile.ts`；改 `quest.ts` / `board.ts` / `hall.ts` / `app.ts` / `style.css` / tests / docs；D-014）。
- **验证**：`pnpm verify` PASS（13 文件 144 用例）；zip 24,018 B / audit PASS；localStorage 0；hex 16 / 7；`e2e_t007.py` 全通（接取、5 chip 一行、面板、reload 持久、events 无 PII、`__errs=[]`）。脚本与截图：`C:/Users/USER/AppData/Local/hermes/cache/scratch/t007-e2e/{e2e_t007.py,out/}`。
- **恢复步骤**：`cd D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t004`，`git checkout feat/t-007-accept-profile`；复跑 `pnpm verify && python scripts/pack_zip.py && python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip`；e2e 用 `python …/t007-e2e/e2e_t007.py "file:///D:/…/dist/index.html" <outdir>`。
- **遗留**：接取无取消 / 删除（口径不含）；events 静默写失败；P-05 未交付；真机未跑；等总调度验收合并后把 TASKS T-007 行改 DONE 并写台账。
- **下一步**：PR 开到 main 后回信 `msg_ab3fea4a06f2`；T-008 待派。

## 2026-12-24 · T-007 验收合并（总调度）

- **分支与基准**：feat/t-007-accept-profile（PR #22，e4cee7c claim → 823ac9c 实现）→ main `908e75c`。
- **目标与边界**：S5 本地接取状态机 + 个人面板 + FR-008 本地事件；新增 key `guild:v1:accepted`；允许改 app.ts / hall.ts（仅入口回调）；未动 docs/art、src/assets、world、render、storage/xhs。
- **变更**：`src/state/acceptedStore.ts`（新）、`src/platform/events.ts`（新）、`src/views/profile.ts`（新）、`src/domain/quest.ts`（AcceptedRecord / 上限 / canAcceptQuest / applyAccepted / adventureRank / filter accepted）、`src/views/board.ts`（详情四态 + 接取 + 5 chip）、`src/views/hall.ts`（HUD 个人面板按钮）、`src/app.ts`（showProfile + 埋点）、`src/style.css`（面板/接取样式）、`tests/*`（+3 新文件，144 用例）、`docs/{ARCHITECTURE,DECISIONS,TASKS}.md`（D-014）、`PROGRESS.md`、`HANDOFF.md`；本台账提交置 T-007 DONE 并补卡内结果注记。
- **验证**：`pnpm verify` 13 文件 144 用例；zip 24,018 B；audit PASS；localStorage=0；app 16 色 / css 7 色；重跑 e2e_t007.py 全通（reload 持久化、events 无 PII、errs=[]）；目检截图。
- **遗留与风险**：无取消接取 / 无删除；events 写失败静默；真机 preview 未跑；P-05 仍 CSS 占位；P-03 背景已入库但换图接入未做。
- **恢复步骤**：读 AGENTS.md → git 核对 → 读 D-014 与 T-007 卡注记 → 派 T-008 侦察或场景换图代码任务；P 轨按 P-04 回信验收。
- **下一步**：T-008（S6 任务单卡片 + postNote）；P-04 概念稿验收；场景换图代码任务；P-02 量产（待确认）→ P-05。

## 2026-12-24 · P-04 定稿 + 量产落盘（像素美术师）

- **分支与基准**：`art/p-04-concept`（PR #24）已 rebase 到 origin/main `9669380`；提交：`273159e` 认领 → `d67af1d` 概念稿 v0.1（复核通过）→ 定稿 v1.0 提交（spec v1.0、评审板 v1.0、量产 4 张、style-guide / p03-spec Q1 订正、LICENSES、TASKS P-04 → REVIEW、PROGRESS / HANDOFF）。
- **目标与边界**：P-04 场景物件定稿 + 量产（只动 `docs/art/`、`docs/TASKS.md` P-04 行/卡、`PROGRESS.md`、`HANDOFF.md`、`src/assets/scenes/{board,table,chair,rug}.png`）；未改代码、未改 `src/world/scene.ts`、`ref/` 未入库。
- **变更**：`src/assets/scenes/{board,table,chair,rug}.png`（与 `docs/art/p04-drafts/` 同字节）；`docs/art/p04-concept-sheet.png` v1.0（118,906 B，sha1 e034f99f…）；`docs/art/p04-spec.md` v1.0（§2 冲突已裁决、§11 裁决结果表、§5 锚点 / 叠放冻结）；`docs/art/tools/build_p04_concept.py` 加 `--assets` 与 v1.0 文案；`docs/art/style-guide.md` §2.4、`docs/art/p03-spec.md` §9 按 Q1 订正（1 LP = 2 文件像素，注 D-015）；`docs/art/LICENSES.md` 加量产 4 行；`docs/TASKS.md` P-04 → REVIEW + 结果注记。
- **验证**：`python docs/art/tools/build_p04_concept.py --layers --assets` 自检全 PASS（尺寸 / RGBA / alpha 0/255 / 16 色 off 0 / 2×2 / bbox 在 rect 内 / 互不踩框 0 / SPAWN 仅落地毯 / scene.ts 硬断言 / 量产与 draft 同字节 4/4 / 连跑同 sha1）；评审板 v1.0 目检无重叠越界；`pnpm verify` PASS（13 文件 144 用例）。
- **恢复步骤**：`cd D:/VSCodeProjects/Adventurer-Guild-Pixel-Front`，`git checkout art/p-04-concept`，`python docs/art/tools/build_p04_concept.py --layers --assets`；核对 4 张量产 sha1（c13c64c1… / 445930ba… / 065b5511… / 00f907fa…）与评审板 e034f99f…。
- **遗留**：PR #24 待总调度合并（P-04 置 DONE、写 D-015）；场景换图接入代码任务待派；P-02 量产等产品负责人确认；Q7 第二态本期不做。
- **下一步**：总调度合并 → 派场景换图接入（assets.ts / render/scene.ts / hall.ts）。

## 2026-12-24 · P-04 验收合并（总调度）

- **分支与基准**：art/p-04-concept（PR #24，rebase 后 273159e claim → d67af1d 概念稿 → 9adb657 定稿 + 量产）→ main `c36afb9`。
- **目标与边界**：4 张场景物件 PNG + spec / 评审板 / 脚本 + Q1 文档订正；未改代码、未动 scene.ts。
- **变更**：`src/assets/scenes/{board,table,chair,rug}.png`（新增 3,015 / 812 / 697 / 3,036 B）、`docs/art/{p04-concept-sheet.png,p04-spec.md,p04-drafts/*,tools/build_p04_concept.py,style-guide.md,p03-spec.md,LICENSES.md}`、`docs/TASKS.md` P-04 行/卡、`PROGRESS.md`、`HANDOFF.md`；本台账提交置 P-04 DONE、补卡内验收注记、写 D-015。
- **验证**：`--layers --assets` 复现同字节（临时 worktree 零差异）；PIL 校验尺寸/模式/色数；guild-hall.png 未变；评审板 v1.0 目检；`pnpm verify` 13 文件 144 用例。
- **遗留与风险**：场景换图接入代码任务未派；无落地阴影；board-b 仅留档；P-06 / P-05 未交付；真机 preview 未跑。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-015 与 `p04-spec.md` v1.0 → 派场景换图接入任务或 P-06 概念稿；T-008 按口径验收。
- **下一步**：场景换图接入（代码）；P-06 任务单卡片模板（概念稿）；P-02 量产（待确认）；T-008 验收。

## 2026-12-24 · T-008 · 前端工程师（Orca bot）

- **分支与基准**：feat/t-008-note-card / `9669380`（claim `54fa332`）。
- **目标与边界**：S6 任务单卡片 + postNote（FR-009 / AC-009），口径 D-016；不动 schema / 新 key / 美工资产 / 依赖。
- **变更**：见 PROGRESS 同名条目（`src/render/card.ts` 新、`xhs.ts` 薄封装、`quest.ts` 笔记模板、`questStore.ts` `markPostedToNote`、`events.ts` +1 事件、`board.ts` 任务墙按钮 / 兜底 / 徽章、`style.css`、tests、文档）。
- **验证**：`pnpm verify` PASS（15 文件 179 用例）；zip 34,311 B / audit PASS；app 16 色 / css 7 色 / localStorage 0；`e2e_t008.py`（390×844 + mock `window.xhs`）全通，`window.__errs=[]`；卡片 PNG 与 4 张截图目检。
- **遗留与风险**：真机 `postNote` / `writeTempFile` 返回形态与错误码、WebView 61 中文字体、相册 `photos` 授权（T-010 勾选）；P-06 卡片模板未交付（16 色占位）。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip`。
- **下一步**：T-008 验收；T-009 评论区接单与话题引导；P-06 卡片模板换图任务。

## 2026-12-24 · T-008 验收合并（总调度）

- **分支与基准**：feat/t-008-note-card（PR #26，f326737 claim → 5a322db 实现；基准 503a269）→ main `da562e2`。
- **目标与边界**：仅 me 本地任务详情「发布到任务墙」→ Canvas 1080×1440 占位卡片 → postNote 唤起 → `postedToNote:true` + 事件 `quest_posted_to_note`；失败可保存卡片到相册兜底；未动 schema、键名、manifest。
- **变更**：`src/render/card.ts`（新）、`src/platform/xhs.ts`（+76 行可选类型与封装）、`src/domain/quest.ts`、`src/state/questStore.ts`（markPostedToNote）、`src/platform/events.ts`（+1 名）、`src/views/board.ts`、`src/style.css`、tests（新 card / xhs，扩 quest / questStore / events / board）、docs D-016 / ARCHITECTURE / TASKS / PROGRESS / HANDOFF；本台账提交置 T-008 DONE 并补验收注记。
- **验证（真实数字）**：`pnpm verify` 15 文件 179 用例；`pack_zip` zip 34,311 B（9 files：app.js / style.css / index.html / manifest.json / guild-hall.png / board / chair / rug / table.png，unzipped 76,907 B）；`audit_zip` PASS（0 warning）；`grep -c localStorage dist/app.js` 0；dist/app.js distinct hex 16、style.css 7；重跑 `e2e_t008.py`（390×844 mock window.xhs）：postNote 参数 title 7 字 / content 144 字 / photo_publish / 1 图 `wxfile://tmp/card.png` / 无 http；quests 该条 `postedToNote:true` 其余字段不变；notice「已唤起发布页，发布结果以小红书为准。」；reload 保持；再次发起 quests 仍 1 条、事件第 2 次；种子详情无按钮；reject 兜底相册 notice；缺失 postNote 文案；`window.__errs=[]`；卡片 PNG 1080×1440 128,363 B 目检；截图目检。
- **遗留与风险**：真机 `postNote` / `writeTempFile` 返回形态、用户取消回调、相册 `photos`（T-010 勾选）、WebView 61 中文字体；P-06 模板未交付（占位版式）。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-016 与 ARCHITECTURE S6 段 → 派 T-009 侦察（S7 评论区引导 + 话题）；T-010 前确认 manifest photos 授权。
- **下一步**：T-009 侦察；T-010；场景换图接入（P-03/P-04）；P-06 验收换模板；P-02 量产待确认。

## 2026-12-24 · T-009 · 前端工程师（Orca bot）

- **分支与基准**：feat/t-009-comment-guide / `7507a66`（claim `48d3bd5`）。
- **目标与边界**：S7 评论区接单引导 + 话题引导（FR-010 / AC-010），口径 D-017；不改 schema / key / 美工资产 / 依赖 / hall.ts / manifest.json。
- **变更**：见 PROGRESS 同名条目（`xhs.ts` interactionOpenApi 薄封装、`quest.ts` `buildCommentDraft`、`events.ts` +1 事件、`board.ts` 接单区 + 列表话题块、`style.css`、tests、文档）。
- **验证**：`pnpm verify` PASS（15 文件 191 用例）；zip 35,210 B / 9 files / audit PASS；app 16 色 / css 7 色 / clipboard 0 / localStorage 0；`e2e_t009.py`（390×844 + mock `window.xhs`）全通，`window.__errs=[]`，5 张截图目检。
- **遗留与风险**：真机 `interactionOpenApi` 宿主上下文 / 返回字段 / snapshot 读取入口 / `media_bean` 用 writeTempFile 产物 / 调用后小工具关闭返回路径 / WebView 61 长按选中复制。
- **恢复步骤**：`git status --short --branch` → `pnpm install` → `pnpm verify` → `python scripts/pack_zip.py` → `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip`。
- **下一步**：T-009 验收；T-010（真机与窄屏、合规审计、送审件、`photos` 授权）。

## 2026-12-24 · T-009 验收合并（总调度）

- **分支与基准**：feat/t-009-comment-guide（PR #29，48d3bd5 claim → a2a146b 实现；基准 7507a66）→ main `86d6c97`。
- **目标与边界**：非 me 可接详情接单区（`interactionOpenApi` 评论草稿 + 可选中话术 + 话题行）+ 列表底部话题块；不改 schema / 键名 / hall.ts / manifest；不改 T-007 接取与既有分支文案。
- **变更**：`src/platform/xhs.ts`、`src/domain/quest.ts`、`src/platform/events.ts`、`src/views/board.ts`、`src/style.css`、tests（board / xhs / quest / events，共 15 文件 191 用例）、docs D-017 / ARCHITECTURE / TASKS / PROGRESS / HANDOFF；本台账提交置 T-009 DONE 并补验收注记。
- **验证（真实数字）**：`pnpm verify` 15 文件 191 用例；`pack_zip` 35,210 B（unzipped 80,675 B，9 files）；`audit_zip` PASS 0 warning；hex 16/7；localStorage / clipboard / execCommand 0；重跑 `e2e_t009.py` 全通过（__commentCalls[0] action post_comment / content 38 字 / media_bean wxfile://tmp/card.png / snapshot 21 B / saveToAlbum false；三种失败文案 + 按钮恢复 + events 4 次；无 writeTempFile 仍调；低版本与无 API 无按钮话术仍在；seed-04 / 已接取无接单区；`window.__errs=[]`；scrollW 390）；截图目检。
- **遗留与风险**：真机 interactionOpenApi 六项未验证（见 TASKS 卡）；P-06 模板未合并（换模板另派）；场景换图未接入。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-017 与 ARCHITECTURE S7 段 → 派 T-010 只读侦察（S8 合规 + 送审件；注意 P-07 上传件未交付、manifest photos 授权待勾）→ 查看 PR #28 P-06 定稿。
- **下一步**：T-010 侦察；P-06 定稿验收；场景换图 / 卡片换模板代码任务；P-02 量产待确认。

## 2026-12-24 · P-06 验收合并（总调度）

- **分支与基准**：art/p-06-concept（PR #28，df8c0a2 claim → 3d44699 概念稿 → 77205aa 定稿 + 量产；rebase 后基准 7507a66）→ main `1165cd6`。
- **目标与边界**：卡片模板底图 1080×1440 + spec v1.0 坐标表 + 评审板 v1.0 + 脚本 `--assets`；未改代码（渲染换模板另派）。
- **变更**：`src/assets/cards/quest-card-frame.png`（新，20,399 B）、`docs/art/{p06-concept-sheet.png,p06-spec.md,p06-drafts/*,tools/build_p06_concept.py,LICENSES.md}`、`docs/TASKS.md` P-06 行/卡、`PROGRESS.md`、`HANDOFF.md`；本台账提交置 P-06 DONE、补验收注记、写 D-018（Q1–Q9 全 A）、改 ARCHITECTURE 素材表旧路径为 `src/assets/cards/quest-card-frame.png`。
- **验证**：`--layers --assets` 复现同字节（临时 worktree 零差异）；PIL 校验；评审板 v1.0 目检；`pnpm verify` 15 文件 191 用例。
- **遗留与风险**：代码渲染字体真机未验证；无头像区；T-008 占位卡片待换模板；P-07 上传件未交付；T-010 侦察在途。
- **恢复步骤**：读 AGENTS.md → `git status --short --branch` → `git log -3 --oneline` → 读 D-018 与 `p06-spec.md` v1.0 §3 → 派「卡片换模板」代码任务与 P-07 概念稿；T-010 侦察回信后裁决。
- **下一步**：卡片换模板（代码）；P-07 上传件（美术师）；T-010 裁决与实现；场景换图接入；P-02 量产待确认。

## 2026-12-24 · T-010 · 前端工程师（Orca bot）

- **分支与基准**：`feat/t-010-release-audit` / origin/main `3e0780a`（claim 提交先行）。
- **目标与边界**：S8 合规审计 + 送审件（T-010，D-019）：本地可自动化件（审计规则、清单、载荷模板、`.gitignore`、README、窄屏 e2e）+ 个人面板最小静态披露块（Q6 = B）；不装 redapp CLI、不登录、不送审；不改 schema / 键名 / `manifest.json` / `docs/art/` / `src/assets/` / 运行时流程。
- **变更**：`scripts/audit_zip.py`（文本规则 19 → 25 条）；新 `docs/RELEASE-CHECKLIST.md`（14 节）、`docs/release/preview.example.json`、`docs/release/submit.example.json`；`src/views/profile.ts`（`[data-role="disclosure"]` 三条披露，纯静态）、`src/style.css`（`.profile__disclosure*`，仅 `var(--*)`）；`tests/profilePanel.test.ts`（+1 用例）；`.gitignore`（`ref/`、`release/` → `/release/`）；`README.md`；`docs/{ARCHITECTURE,TASKS,DECISIONS}.md`（D-019）；`PROGRESS.md`。
- **验证**：`pnpm verify` 15 文件 192 用例；`pack_zip` 48,734 B / 10 files；`audit_zip` PASS 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warnings；hex 16/7；grep 禁用词 0；`git ls-files | grep '^ref/'` 空；320×568 + 390×844 e2e 全过（截图 8 张，`t010-e2e/out/`）。
- **真机未验证表**（里程碑前 `redapp preview` + 真机，详见 `docs/RELEASE-CHECKLIST.md` §12）：postNote 返回 / 取消；writeTempFile；media_bean 接受度；saveImageToPhotosAlbum 权限；interactionOpenApi 宿主上下文 / 返回字段 / snapshot 读取 / 调用后关闭返回；WebView 61 长按选中复制；话题自动成话题；WebView 61 中文字体；软键盘遮挡；触控移动；「报酬 / 接单」文案审核口径；相册 authorizations code 与保存相册授权；类别 code；saveToAlbum:false 是否仍需相册授权。
- **遗留与风险**：P-07 上传件（图标 512×512、封面 3:4、名称 / 简介）未交付；`redapp` CLI 未装、无 `~/.skillhub-upload` 凭证；送审步骤未执行。
- **恢复步骤**：`git status --short --branch` → `pnpm verify` → `python scripts/pack_zip.py` → 官方 `audit_artifact.py <zip>` → 读 `docs/RELEASE-CHECKLIST.md` §13 送审步骤。
- **下一步**：等 T-010 验收合并；P-07 交付后核对上传件与 manifest / 文案；用户本人扫码 `redapp login / preview / submit`。

## 2026-12-24 · T-010 验收合并（PR #32）
- **变更**：`scripts/audit_zip.py` BANNED 规则 19→25；`docs/RELEASE-CHECKLIST.md`（14 节）；`docs/release/{preview,submit}.example.json`；`src/views/profile.ts` 披露块「关于本工具」+ `src/style.css`；`.gitignore`（`/release/` 收窄 + `ref/`）；README / D-019 / ARCHITECTURE / TASKS。
- **实跑验证**：verify 15/194；zip 48,734 B、10 files、sha256 8b622bdc…；audit_zip PASS；官方 audit_artifact PASS 10 files 0 warnings；hex app 16 / css 7；localStorage/clipboard/execCommand/http 0；`git ls-files | grep ref/` 空；e2e_t010 320/390 四屏 scrollWidth=innerWidth、披露块 284×142 / 354×142、banned []、errs []。
- **遗留**：P-07 上传件未交付；redapp 未装未登录；submit/preview 未执行；真机 17 项；软键盘；相册/类别 code 待 redapp config。
- **恢复步骤**：`pnpm verify` → `python scripts/pack_zip.py` → 官方 `audit_artifact.py release/adventurer-guild-pixel-front-0.1.0.zip` → `docs/RELEASE-CHECKLIST.md` §13。
- **下一步**：T-014 / T-015 侦察 → 实现 → 验收；P-07 概念稿评审；里程碑前用户扫码 preview/submit。

## 2026-12-24 · T-014 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-014-scene-assets` / origin/main `d581a7d`（claim `fcaed48` 先行）。
- **目标与边界**：T-014 场景换图接入（D-020）：2× 画布 1:1 直贴 P-03 背景与 P-04 四物件 + 叠放 y-sort；不改坐标 / 素材 / 加载逻辑 / 热区 / `PLAY_AREA` / `SPAWN` / 移动；不加碰撞。
- **变更**：`src/world/scene.ts`（`SCENE_SCALE=2` + 注释）、`src/render/scene.ts`（`drawScene` 叠放与变换）、`src/views/hall.ts`（canvas 720×1280）、`tests/assets.test.ts`、`tests/scene.test.ts`、`docs/DECISIONS.md`（D-020）、`docs/TASKS.md`（T-014 卡口径 + 结果注记 + 行状态 REVIEW）、`docs/ARCHITECTURE.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证（真实数字）**：`pnpm verify` 15 文件 194 用例；`pack_zip` 48,859 B（unzipped 102,344 B，10 files，sha256 `74ce7cc0c836b279e76a4f5d98d0955bc625a4ae102102c1264992901c94d4fc`）；`audit_zip` PASS 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warning；hex app 16 / css 7；`grep -c localStorage|clipboard|execCommand dist/app.js` = 0；`git ls-files | grep ref/` 空。
- **e2e**：`scratch/t014-e2e/e2e_t014.py`（`python -m http.server` 绑 127.0.0.1 随机端口服务 `dist/`，headless Edge）：390×844 canvas 720×1280；采样 8/8 与参考合成一致且 ∈16 色板（wall `#7A4A24` / rug `#3F5C34` / board `#F4E0C8` / table `#96603A` / chair `#E2A675` 等）；角色包围盒 664/2356 px 与无角色参考不同；`data-pos` 180,520 → 86,372 → 181,225；公告板热区 390 (195,236) / 320 (160,169) 点击均进 `board` 视图；390/320 `scrollWidth===innerWidth`；`__errs=[]`；320 下 canvas CSS 192×343。截图（目检通过）：`t014-01-scene-initial-390.png`（初始，像素块锐利）、`t014-02-behind-table-390.png`（角色在桌后）、`t014-03-under-board-390.png`（角色在公告板前、盖住板下沿）、`t014-04-scene-initial-320.png`（320 无溢出）。
- **已知限制**：无碰撞（角色可穿过桌/椅/站在桌面区域，只靠 y-sort 表现前后）；真机 WebView 61 未验证；frame 两维分别 floor 的 ≤1 px 比例舍入。
- **恢复步骤**：`git status --short --branch` → `pnpm verify` → `python scripts/pack_zip.py` → 官方 `audit_artifact.py release/…zip` → `python scratch/t014-e2e/e2e_t014.py <dist> <out>`（需本地 HTTP，勿 file://）。
- **下一步**：等 T-014 验收合并；合并后读裁决开 T-015（`feat/t-015-card-template`，基准届时 origin/main，先 claim：`docs/TASKS.md` T-015 行 + 卡；D-021；B-Q2=A 异步 + 1500 ms 超时降级旧占位 + `stubCanvas` 加 `drawImage`/`Image` 替身；e2e 走 HTTP；示例/最坏两张 1080×1440 PNG 目检）。

## 2026-12-24 · T-014 验收合并（PR #35）
- **变更**：`src/world/scene.ts`（+`SCENE_SCALE=2`）、`src/render/scene.ts`（720×1280 画布、setTransform、smoothing off、hall→rug→board→y-sort）、`src/views/hall.ts`（canvas 2×）、`tests/{assets,scene}.test.ts`、D-020、TASKS、ARCHITECTURE、PROGRESS/HANDOFF。
- **实跑验证**：verify 15/194；zip 48,859 B、10 files、sha256 74ce7cc0…；audit PASS；hex 16/7；e2e_t014（本地 HTTP、headless Edge）8 采样点与参考合成逐像素相等、热区 390/320 可点、__errs []；截图目检角色桌后遮挡与板下层级正确。
- **已知限制**：角色可穿过桌/椅并站在桌面区域（无碰撞，按 D-020 不修）。
- **下一步**：T-015 卡片换模板实现（基准 a7aa305）；P-07 定稿复核合并；P-02 量产等用户确认。

## 2026-12-24 · P-07 · 像素美术师（Orca bot）

- **分支与基准**：`art/p-07-uploads` / origin/main `4769a3a`（rebase 后，PR #34，force-with-lease）。
- **目标与边界**：P-07 上传件定稿 v1.0 + 量产（D-022 Q1–Q7 全 A，组 1 文案）：只改 `docs/art/`、`docs/release/` 与台账（TASKS / DECISIONS / PROGRESS / HANDOFF）＋ LICENSES；不写 `src/assets/`、不改业务代码、不动 `public/manifest.json` 与 `style-guide.md` 16 色本体。
- **变更**：`docs/release/app-icon-512.png`（2,058 B，sha1 `503c6db1…`）、`docs/release/app-cover-1080x1440.png`（28,238 B，sha1 `cf218c25…`）、`docs/release/submission.md`（6,019 B，sha1 `69fcf3db…`）；`docs/art/p07-spec.md` v1.0；`docs/art/p07-concept-sheet.png` v1.0（261,439 B，sha1 `f8297ca3…`）；`docs/art/tools/build_p07_concept.py`（评审板 v1.0 头部 / 裁决段 / 量产同字节行；`SUBMISSION_MD` 重写；`--assets` 断言两图 sha1 = draft A）；`docs/art/LICENSES.md`（+ `docs/release/` 两图行、p07 行更新 v1.0）；`docs/TASKS.md`（P-07 行 REVIEW + 卡结果注记）；`docs/DECISIONS.md`（D-022）；`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`python docs/art/tools/build_p07_concept.py --layers --assets` 连跑两次 13 产物 sha1 全同；icon-a 2,058 B 8/16 色 / cover-a 28,238 B 12/16 色、板外色 0；评审板 261,439 B ≤300 KB；目检头部 / 右栏 11 段 / 4× 局部 / 用色统计无重叠越界；`pnpm verify` 15 files / 194 tests PASS。
- **遗留与风险**：`manifest.json` 的 `name` / `description` 由总调度台账 PR 同步组 1；`submit.example.json` 占位（`slogan` / `iconFileId` / `coverFileId` / `categories`）送审前替换；`redapp` 未装未登录，上传 / 预览 / 送审未执行；相册 authorizations 若新增不影响封面 S1–S4。
- **恢复步骤**：`git status --short --branch` → `git log -3 --oneline` → 读 `docs/DECISIONS.md` D-022 与 `docs/art/p07-spec.md` v1.0 → `python docs/art/tools/build_p07_concept.py --layers --assets` 复跑对 sha1 → 读 `docs/release/submission.md` §7 与 `docs/RELEASE-CHECKLIST.md` §13。
- **下一步**：等总调度复核合并 PR #34；台账 PR 同步 manifest；T-010 送审（用户本人扫码）用 `docs/release/` 三件。

## 2026-12-24 · P-07 验收合并（PR #34）+ manifest 同步
- **变更**：`docs/release/app-icon-512.png`（2,058 B sha1 503c6db1…）、`docs/release/app-cover-1080x1440.png`（28,238 B sha1 cf218c25…）、`docs/release/submission.md`、`docs/art/{p07-spec.md,p07-concept-sheet.png,p07-drafts/*,tools/build_p07_concept.py,LICENSES.md}`、D-022、TASKS；台账 PR 同步 `public/manifest.json`（name/description → 组 1 12/12 字）与 `docs/release/*.example.json`、`RELEASE-CHECKLIST` §14。
- **实跑验证**：verify 15/194；pack_zip（manifest 改动后字节以台账 PR 输出为准）+ audit_zip / 官方 audit PASS；icon/cover 尺寸色数 PIL 核对；与 draft 同字节。
- **遗留**：redapp 未装未登录，upload/preview/submit 未执行；相册/类别 code 待 config；真机 17 项；软键盘。
- **下一步**：T-015 实现验收；里程碑前用户扫码 preview → submit。

## 2026-12-24 · T-015 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`feat/t-015-card-template` / origin/main `4769a3a`（claim `3b20be6` 先行；随后 rebase 到 `1c9f667`（P-07 合并 + manifest 同步），resolve HANDOFF / PROGRESS / DECISIONS 三份冲突：P-07 条目在前、T-015 在后，D-022 与 D-021 都保留；rebase 后 verify 15/199 不变，zip 49,690 B / unzipped 104,849 B / sha256 `a570565f…`）。
- **目标与边界**：T-015 卡片换模板（D-021）：P-06 底图 + T1–T8、异步加载模板 + 失败降级占位；不改 p06-spec 坐标表、不改 `postNote`/`writeTempFile` 流程、不改 schema/键名/素材。
- **变更**：`src/render/card.ts`、`src/views/board.ts`（3 处 await）、`tests/card.test.ts`（重写 14 用例）、`tests/board.test.ts`（stubCanvas + drawImage/Image 替身）、`docs/DECISIONS.md`（D-021）、`docs/TASKS.md`（T-015 卡口径 + 结果注记 + 行 REVIEW）、`docs/ARCHITECTURE.md`、`README.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证（真实数字）**：`pnpm verify` 15 文件 199 用例；`dist/app.js` 55.04 kB / `style.css` 10.91 kB；`pack_zip` 49,690 B（unzipped 104,849 B，10 files，sha256 `a570565fe84ea3663dda471363362177c29434c3e4510bc1420f7219c7d65aa0`）；`audit_zip` PASS 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warning；hex app 16 / css 7；`grep -c localStorage|clipboard|execCommand dist/app.js` = 0；`src/`+`tests/` 无 clipboard/execCommand；`git ls-files | grep ref/` 空；zip 内 `assets/cards/quest-card-frame.png` 20,399 B。
- **e2e**：`scratch/t008-e2e/e2e_t008.py` 已改本地 HTTP（参数可为 dist 目录或 URL）并重跑全通过：卡片 PNG 133,571 B（`t008-card.png`）、data URI 178,118 字符、postNote 参数合规、失败/相册/缺失路径与事件断言不变、`__errs=[]`。新 `scratch/t015-e2e/e2e_t015.py`（HTTP，390×844）：示例任务 `card-sample-390.png` 186,074 B / 1080×1440（T1 1 行 T4 3 行 T5 1 行）；最坏 20/20/200/100/12 字 `card-worst-390.png` 126,216 B / 1080×1440（T1 2 行 54px、T3 24px、T4 8 行、T5 4 行、T6 12 字、无 `…`）；两次 `__tempFileDatas.length=1`、notice「已唤起发布页，发布结果以小红书为准。」、`__errs=[]`、无禁词；两张 PNG 目检通过（全部落框、与底图标签对齐、无重影）。
- **风险 / 未验证**：真机 WebView 61 字体回退（T4 最坏可能 `…`，预期行为）；卡片 PNG / data URI 变大后 `writeTempFile` / `postNote` 真机接受度；相册授权留送审。
- **恢复步骤**：`git status --short --branch` → `pnpm verify` → `python scripts/pack_zip.py` → 官方 `audit_artifact.py release/…zip` → `python scratch/t008-e2e/e2e_t008.py D:/VSCodeProjects/Adventurer-Guild-Pixel-Front-t004/dist <out>` → `python scratch/t015-e2e/e2e_t015.py <dist> <out>`（均本地 HTTP，勿 file://）。
- **下一步**：等 T-015 验收合并；P-07 上传件交付后核对 manifest / 文案；里程碑前用户扫码 `redapp preview` / `submit`。

## 2026-12-24 · T-015 验收合并（PR #37）
- **变更**：`src/render/card.ts`（模板通道 + loadCardFrame 1500ms + async + 降级占位）、`src/views/board.ts`（3 处 await）、`tests/card.test.ts`、`tests/board.test.ts`、D-021、TASKS、ARCHITECTURE、README、PROGRESS/HANDOFF。
- **实跑验证**：verify 15/199；zip 49,690 B、10 files、sha256 a570565f…；audit PASS；hex 16/7；e2e_t015 两张 1080×1440 PNG（186,074 / 126,216 B）目检通过；e2e_t008 全通过（卡片 PNG 133,571 B）。
- **遗留**：真机 WebView 61 字体回退（最坏 T4 可能出 …）；卡片 PNG/data URI 变大后 writeTempFile/postNote 真机接受度待复核。
- **下一步**：P-02 量产（待审美确认）；P-05 / P-08 排期；用户扫码 preview → submit。

## 2026-12-24 · T-016 · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`fix/t-016-save-album-gesture` / origin/main `68bfa1e`（claim `5ce50da` 先行）。
- **触发**：平台 `preview --confirm` 拒绝（真实回执）：`JS-MEDIA-001[CRITICAL]: 相册写入调用不在 click/tap 等明确用户手势回调中（saveImageToPhotosAlbum）`。
- **变更**：`src/platform/xhs.ts`、`src/views/board.ts`、`tests/board.test.ts`、`tests/xhs.test.ts`、`docs/DECISIONS.md`（D-023）、`docs/TASKS.md`（T-016 行 REVIEW + 卡口径 + 结果注记）、`docs/ARCHITECTURE.md`、`docs/RELEASE-CHECKLIST.md`（§12 真机项 + §12b 扫描约定）、`README.md`、`PROGRESS.md`、`HANDOFF.md`。
- **方案要点**：`saveImage` 删除；`canSaveImage` 前缀/后缀探测（不写完整方法名）；`prepareSaveCard` 进入详情且出现兜底按钮时异步生成 dataUrl 缓存（`BoardOptions.cardBuilder` 可注入）；按钮未就绪禁用「卡片准备中…」；唯一调用点 `tool.saveImageToPhotosAlbum({ filePath: url })` 在 click 回调同步栈内，调用前无 await/async；`filePath` 用 dataUrl；`Promise.resolve(ret).then` 处理成功/失败/抛错；文案与事件/schema 不变。
- **验证（真实数字）**：`pnpm verify` 15 文件 204 用例；`dist/app.js` 55.56 kB / `style.css` 10.91 kB；`pack_zip` 49,948 B / 10 files / unzipped 105,368 B / sha256 `83515f04d8df52c6c1f09e7b7d175119f652c7edfc53bc19f82f8c22068e892f`；zip 内 `dist/app.js` 55,561 B；`audit_zip` PASS 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warning；`grep -o "saveImageToPhotosAlbum" dist/app.js | wc -l` = 1（zip 内 = 1）；hex 16/7；grep `localStorage|clipboard|execCommand` = 0；`http` 0；`git ls-files | grep ref/` 空。
- **e2e**：`scratch/t008-e2e/e2e_t008.py`（已改本地 HTTP）新增断言全过：`album_sync=1`（页面内同步 `b.click()` 后立即读计数增量为 1）、`album_call_count=1`、`album_filepath_prefix=data:image/png;base64,`、`save_notice=卡片已保存到相册，可手动发布笔记`、`err_after_save=""`、`errs=[]`、`app_js_save_api_literal=1`（读 dist/app.js）；postNote / 失败 / 缺失 / 事件 / storage 断言不变。`scratch/t015-e2e/e2e_t015.py` 复跑：示例 186,074 B / 最坏 126,216 B 均 1080×1440，`__errs=[]`、无禁词（不受影响）。
- **风险 / 未验证**：平台扫描可能还有其它规则；真机 `saveImageToPhotosAlbum({ filePath: dataUrl })` 是否接受（官方 js-api.md L151 口径）；若必须 temp path，改预生成期 `writeTempFile` 备好路径、click 内同步传 preparedPath。
- **下一步**：等总调度验收合并 → 重传 pkg、重跑 `preview --confirm`；如再被拒带新回执继续。

## 2026-12-24 · T-016b · 前端工程师（Orca bot）实现，待验收

- **分支与基准**：`fix/t-016b-click-literal` / origin/main `69e3e14`（claim `4c1c45e` 先行；T-016 已合并 69e3e14）。
- **根因（总调度实测）**：平台扫描器按字面找 `"click"` / `'click'` / `.onclick`，不认压缩后反引号 `` `click` ``（p3/p5 REJECT；p1/p2/p4/p6/p7 PASS，p7 即我们压缩后结构仅换双引号）。
- **变更**：`src/views/board.ts`（仅保存按钮绑定改 `saveBtn.onclick = () => {...}`，闭合 `};`；回调体同 T-016 同步调用）、`tests/board.test.ts`（守卫更新）、`docs/DECISIONS.md`（D-023 补段）、`docs/TASKS.md`（T-016b 行 REVIEW + 卡 + 结果注记）、`docs/RELEASE-CHECKLIST.md` §12b、`README.md`、`PROGRESS.md`、`HANDOFF.md`。
- **验证（真实数字）**：`pnpm verify` 15 文件 204 用例；`dist/app.js` 55.54 kB / `style.css` 10.91 kB；`pack_zip` 49,954 B / 10 files / unzipped 105,350 B / sha256 `9192cf33e89e25ccb3c794139c7388169e797e0279cf435c9ed46c9856851543`；zip 内 `dist/app.js` 55,543 B；`audit_zip` PASS 0 warning；官方 `audit_artifact.py` PASS 10 files 0 warning；`grep -o "saveImageToPhotosAlbum" dist/app.js | wc -l` = 1（zip 内 = 1）；dist 上下文（约 140 字符）：`.onclick=()=>{if(y||p)return;let t=o.querySelector(`[data-err="post-note"]`),n=x===e.id?b:null;…}` 后 `let a=i,s;try{s=a.saveImageToPhotosAlbum({filePath:n})}…`，无 `` `click` ``；hex 16/7；grep `localStorage|clipboard|execCommand` = 0；`http` 0。
- **e2e**：`scratch/t008-e2e/e2e_t008.py`（HTTP）全通过并新增 dist 上下文断言：`app_js_save_api_literal = {literal: 1, save_ctx_has_onclick: true, save_ctx_has_backtick_click: false}`；`album_sync = 1`、`album_call_count = 1`、`album_filepath_prefix = data:image/png;base64,`、`save_notice = 卡片已保存到相册，可手动发布笔记`、`err_after_save=""`、`errs=[]`；postNote / 失败 / 缺失 / 事件 / storage 断言不变。
- **约束遵守**：未动素材、未动 P-05/P-02v2 文档、未写 `docs/release` fileId。
- **下一步**：等验收合并 → 总调度重传 pkg、重跑 `preview --confirm`；如再被拒带新回执继续。

## 2026-12-24 · P-05 · 像素美术师（Orca bot）概念稿 v0.1，待裁决
- **分支与基准**：`art/p-05-concept` / origin/main `68bfa1e`（claim `3c4aa70`）。
- **目标与边界**：P-05 概念评审稿；只写 `docs/art/` 与 TASKS P-05 行/卡 + LICENSES + PROGRESS/HANDOFF；不写 `src/assets/ui/`、不改 `src/`、`tests/`、`manifest`、style-guide 16 色本体、已入库 P-03/P-04/P-06/P-07。
- **变更**：`docs/art/p05-concept-sheet.png`（1680×3289，268,391 B，sha1 `e021a7fc98ed…`）；`docs/art/p05-spec.md`；`docs/art/p05-drafts/`（13 件 ×1×/2× = 26 PNG 合计 5,269 B；mock-base 8 张 + rects.json；mock-after 6 张）；`docs/art/tools/build_p05_concept.py`（`--layers` / `--check` / `--assets` 预留）；`docs/art/tools/capture_p05_bases.py`；`docs/art/LICENSES.md`（+19 行）；`docs/TASKS.md`（P-05 行 REVIEW + 卡结果注记）；`PROGRESS.md`、`HANDOFF.md`。
- **验证**：`--layers` 连跑两次 32 产物 sha1 全同；`--check` ok；16 色内 0 扩展色、alpha 0/255、2× NEAREST；单件最大 `panel-frame-2x` 318 B，合计 5,269 B；评审板 268,391 B ≤300 KB；目检通过；`pnpm verify` 15 files / 204 tests PASS。
- **遗留与风险**：Q1–Q8 待总调度裁决；mock 为 PIL 合成（现状底图 = main 68bfa1e 的 CSS 截图，非浏览器实时）；border-image 真机行为留待换图任务；P4/P5 可裁。
- **恢复步骤**：`git status --short --branch` → `git log -3 --oneline` → 读 `docs/art/p05-spec.md` §7 Q1–Q8 与 `p05-concept-sheet.png` → `python docs/art/tools/build_p05_concept.py --layers` 复跑对 sha1（spec §2 sha1 列）。
- **下一步**：等总调度裁决 Q1–Q8；定稿 v1.0（Q 结果表 + `--assets` 量产 + 另开换图 T 任务）。

## 2026-12-24 · T-016/T-016b 验收（PR #40/#41）+ P-05 概念合并（PR #42）+ 送审进度
- **提交**：`69e3e14`、`d45ee33`、`a00f853`；台账本 PR。
- **redapp 状态**：CLI 1.0.7 装于 `D:/ai-tools/redapp-cli/prefix`；prod 登录账号 `oea3247cf40849ed1de75e8102a05`（scope base_info,skill_publish）；config：类别 `casual_game`（休闲玩法），权限含 `photos`；已上传 icon（`red_skill_tool_image/UmO1…png`）、cover（`…/wN8J…png`）、pkg（`red_app/kj5spCYrSaFGFJBbmGeY2aF7LenCyIgTCt0NGaWuX00fH1g.zip`，49,954 B，md5 6aa4284aed4415c3893236d429a8a3f8，sha256 832818a9…）；preview 成功（appId 6b2cc5278eb436001529d25b，previewUrl `xhsdiscover://miniTool/6b2cc5278eb436001529d25b_develop?xhsMpScreenMode=full`，QR `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/preview-qr.png`）；会话记录 `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/session.json`。**未 submit**（等用户明确「预览通过」）。
- **P-05**：概念稿 D-024 过审（Q1–Q8 全 A），量产暂缓；P-02 定稿 2.0（ref/647）已派 Round 1。
- **工具**：Pixelorama v1.2.5 便携版 `D:/ai-tools/pixelorama/Pixelorama-Windows-64bit/Pixelorama.exe`。
