# 决策记录



只记录有依据的取舍。状态为 PROPOSED 的内容不是已批准决策。



## D-001 · 首阶段采用纯前端验证形态



- **日期**：2026-12-23

- **状态**：ACCEPTED

- **关联任务**：T-001

- **背景**：项目用于低成本验证用户是否愿意进入公会、创建角色及参与任务发布/接取流程。

- **决定依据**：产品所有者明确要求首阶段为纯前端像素风可交互小游戏，并计划通过小红书小工具进行市场验证。

- **决定**：首阶段不建设后端、真实账户体系、真实支付、资金托管或跨用户实时同步；使用本地模拟数据验证交互意愿。

- **影响**：本地发布/接取行为仅为演示和意愿验证，不代表真实订单或已撮合任务。

- **风险与回滚**：若后续验证要求跨用户共享或真实履约，另行评估后端和合规边界，不在本阶段暗中扩展。



## D-002 · 前端技术栈：原生 TypeScript + Vite



- **日期**：2026-12-23

- **状态**：ACCEPTED（落定原 PROPOSED 候选）

- **关联任务**：T-001（决策）· T-002（落地）

- **背景**：原候选为 TypeScript + React + Vite。平台约束核实后：小工具交付的是 Chrome/WebView 61 基线的离线 H5 zip，必须是经典脚本、ES2017，zip 建议 ≤2 MiB。

- **决定依据**：产品所有者授权 Hermes Agent 决定框架；第一阶段只有 4–6 个视图，状态简单（本地 profile + quests），不依赖组件生态。

- **决定**：原生 TypeScript + Vite（无 UI 框架）。Vite lib 模式构建单个 iife 经典脚本 `app.js`（target es2017，CSS 抽成 `style.css`）；`index.html`、`manifest.json` 放 `public/` 原样进产物；视图用自写 `render(state)` 重绘 + 事件委托。

- **影响**：无 React 运行时，包体更小、兼容性风险最低。若后续确需 React，按同一构建约束（iife / es2017）引入，目录结构不变。

- **风险与回滚**：交互复杂时需手写；超过 6 个视图或出现复杂局部更新需求时重新评估。回滚 = 换 React 重建入口，接口与数据模型不变。



## D-003 · 形态：A+B 组合（本地任务大厅 + 小红书公开层）



- **日期**：2026-12-23

- **状态**：ACCEPTED

- **关联任务**：T-001

- **背景**：需求希望「用户上传任务单，在小工具里持久化，其他用户也能看到」。核实平台能力后：小工具页面不联网；没有跨用户共享存储；云存储（9.51+，内测）是「用户 × 小工具」隔离的个人数据，且创作者不可见用户存储内容；排行榜（9.51+，内测）只有数值。

- **决定**：

  - **B 层（本地）**：小工具内只做本地任务大厅——预置任务 + 本地发布 + 本地接取 + 个人面板；持久化走 `window.xhs` Storage。

  - **A 层（公开）**：发布任务时用 Canvas 生成「任务单卡片」，`postNote` 唤起小红书笔记发布页，由用户发布成公开笔记（= 其他用户可见）；接取他人任务在笔记评论区完成（`interactionOpenApi` 草稿，或用户手动评论）；「逛别人的任务」给话题 `#冒险者公会任务单` 的引导。

  - 不把云存储、排行榜等内测能力作为核心依赖。

- **影响**：PRD 增 FR-009 / FR-010，改写 FR-003 / FR-005 的语义；「任务大厅」不再声称展示其他用户的任务。

- **风险与回滚**：话题标签是否自动成话题、`interactionOpenApi` 的宿主上下文待真机确认；若 A 层链路不可用，退化为纯 B 层（本地演示）+ 手动分享，不改 B 层数据模型。



## D-004 · 任务分类：代码任务 / 美工任务



- **日期**：2026-12-23

- **状态**：ACCEPTED

- **关联任务**：T-001

- **背景**：原 PRD 的示例任务类型是 Vibe Coding、小说初稿、绘画。

- **决定**：第一阶段任务分类只设「代码任务」「美工任务」两类（`category: 'code' | 'art'`）；文字类任务不做。

- **影响**：发布表单与任务列表的分类单选；种子任务两类各 3–4 条。

- **风险与回滚**：新增分类只改数据与选项，不改存储结构。



## D-005 · 持久化：window.xhs Storage 适配层



- **日期**：2026-12-23

- **状态**：ACCEPTED

- **关联任务**：T-003

- **背景**：平台不允许用 localStorage / IndexedDB / Cookie 做持久化；`window.xhs.setStorage` 等需客户端 9.46+，`data` 只接受 JSON 字符串，单 key ≤1MB、单个小工具总 ≤10MB；iOS 读不到 key 时 `data` 为 null 或 `""`。

- **决定**：所有持久化走 `src/platform/storage.ts` 的 `KeyValueStore` 接口：优先 `window.xhs.miniTool.setStorage/getStorage`（客户端 buildVersion ≥ 9460 且方法存在）；仅开发态（`import.meta.env.DEV`，构建时被移除）回退 `localStorage`；都没有时退化为内存并明确告知「数据不会保存」。

- **key 约定**：`guild:v1:profile` / `guild:v1:quests` / `guild:v1:events`；value 一律 JSON 字符串。

- **风险与回滚**：写失败不得静默，调用方必须处理 `false`；无历史数据，不做迁移。



## D-006 · 验证基线：产物审计 + mock 容器 + 真机扫码



- **日期**：2026-12-23

- **状态**：ACCEPTED

- **关联任务**：T-002

- **背景**：平台规范明确「普通浏览器直跑不能作为验收依据」，且打包前必须做产物自检与体积审计。

- **决定**：

  1. 每个切片：`pnpm verify`（tsc + vitest + vite build）→ `python scripts/pack_zip.py`（zip ≤2 MiB）→ `python scripts/audit_zip.py`（根入口 / 文件类型 / 禁用 API / 外链扫描）PASS。

  2. 行为验证：vitest 单测 + jsdom；里程碑用 Edge headless 注入 mock `window.xhs` 做端到端自测。

  3. 里程碑与送审前：跑平台官方 `audit_artifact.py`（来自平台下发 skill，不随仓库分发）+ `redapp preview` 本人扫码 → `redapp submit`。

- **风险与回滚**：`redapp dev` 模拟器未实测（可选路径）；官方 audit 不在仓库内 → 结果记入 HANDOFF。

## D-007 · 角色外观：五维自由组合 + 代码占位像素预览

- **日期**：2026-12-23
- **状态**：ACCEPTED
- **关联任务**：T-012
- **背景**：S1 的角色创建只有 `appearance`（3 选 1）与 `job`（3 选 1）两个枚举，不能自由搭配；产品要求改为「性别 / 种族 / 发型 / 服饰 / 职业（武器）」五类自由组合，并新增种族。
- **决定**：
  - `CharacterProfile` 升到 `schemaVersion: 2`：`gender / race / hair / outfit / job` 五个 id 字段；选项表集中在 `src/domain/profile.ts`（GENDERS 2 · RACES 4 · HAIRS 4 · OUTFITS 4 · JOBS 3，共 384 组合）。
  - 选项表即契约：新增选项只加一行数据（+ 绘制/素材），不改 schema；已有 id 不删除、不改名（否则旧存档失效）。
  - 预览为代码绘制的像素占位：`src/render/avatar.ts` 的纯函数 `computeAvatar()` 返回 16×24 像素矩形列表，`drawAvatar()` 以 3× 画到 canvas；`Canvas 2D` 不可用（如 jsdom）时静默跳过。P-02 主角精灵据此改为分层规格（认领时回写 P-02 任务卡）。
  - 创建页每组默认选中第一项（少 5 次必点摩擦），校验仍对五个维度逐个兜底。
  - v1 → v2 为确定性映射，`loadProfile` 时自动升级并写回：`brown → 男/人类/短发/布衣`、`silver → 女/精灵/马尾/法袍`、`indigo → 男/人类/长发/法袍`；保留 `nickname / job / createdAt`，无法识别的 v1 记录按无效处理（回创建页）。
- **影响**：`guild:v1:profile` 的 key 名不变（`v1` 是 key 命名空间，不是 schema 版本）；旧角色首次加载时会被重写为 v2 结构。
- **风险与回滚**：占位像素是临时视觉，P-02 分层精灵交付后替换 `drawAvatar` 的实现（`computeAvatar` 可留作 fallback）；回滚 = revert T-012 提交（v2 数据在旧代码里会被判为无效 → 回创建页，不会崩）。
