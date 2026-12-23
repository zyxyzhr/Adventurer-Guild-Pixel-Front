# 任务台账

只维护当前状态。进度见 [PROGRESS.md](../PROGRESS.md)，交接历史见 [HANDOFF.md](../HANDOFF.md)。任务编号唯一且不复用。

任务分两轨：`T-xxx` 代码轨（ walking skeleton 切片 S0–S8），`P-xx` 美工轨（视觉规范与素材，见文末「美工轨」）。

| ID | 任务 | 依赖 | 状态 | 负责人 | 分支 | 基准 | 证据或阻塞 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T-001 | 核实首个可交付场景与平台约束 | - | DONE | Hermes Agent | feat/t-001-platform-constraints | 8f65176 | 结论见下方任务卡「T-001 结论」 |
| T-002 | S0 工程脚手架 + 空壳 zip | T-001 | DONE | Hermes Agent | feat/t-002-walking-skeleton-scaffold | 95eb4aa | `pnpm verify` PASS（4 tests）；zip 1,593 B；audit_zip PASS；官方 audit PASS |
| T-003 | S1 角色创建 ↔ Storage | T-002 | DONE | Hermes Agent | feat/t-003-character-storage | cdff9e2 | `pnpm verify` PASS（27 tests）；zip 4,551 B；audit PASS；mock xhs e2e 通过 |
| T-004 | S2 公会场景 + 触控移动 | T-003 | TODO | - | - | - | 切片 S2 |
| T-005 | S3 任务大厅（预置任务 + 详情） | T-002 | TODO | - | - | - | 切片 S3 |
| T-006 | S4 发布任务（本地） | T-005 | TODO | - | - | - | 切片 S4 |
| T-007 | S5 接取任务 + 个人面板 | T-006 | TODO | - | - | - | 切片 S5 |
| T-008 | S6 任务单卡片 + postNote | T-006 | TODO | - | - | - | 切片 S6 |
| T-009 | S7 评论接单 + 话题引导 | T-008 | TODO | - | - | - | 切片 S7 |
| T-010 | S8 合规审计 + 送审件 | T-004, T-007, T-009 | TODO | - | - | - | 切片 S8 |
| T-011 | 美工轨任务台账（P-01…P-08） | T-001 | IN_PROGRESS | Hermes Agent | docs/t-011-art-track-ledger | ed1edd4 | 文档整理，实施中 |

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

### T-011 · 美工轨任务台账（P-01…P-08）

- **目标**：把方案文档（仓库外）里的美工轨 P-01…P-08 落到仓库台账：主表登记 + 美工轨通则 + 各任务卡 + 素材接口路径。
- **可改**：docs/TASKS.md、docs/ARCHITECTURE.md、PROGRESS.md、HANDOFF.md。
- **禁改**：不改 src/、tests/、public/；不新增依赖；不替美工任务认领（状态保持 TODO）。
- **依赖与风险**：依据 T-001 的切片计划（S2–S8 素材供给节点）。风险：接口路径与后续代码实现不一致 → T-004 引入 assets 时按本卡路径实现并回填架构。
- **验收**：P-01…P-08 在主表可见、状态 TODO、依赖与供给节点清晰；每项有规格、验收标准与许可登记要求；`pnpm verify` 仍通过。
- **检查与回退**：只改文档；回退 = revert 本任务提交。
