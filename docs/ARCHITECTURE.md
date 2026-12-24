# 架构与运行边界

## 技术选型（T-001 定案，见 D-002）

- 语言：TypeScript；构建：Vite（lib 模式，单入口 iife 单包）。
- 产物：`dist/` = `index.html` + `app.js` + `style.css` + `manifest.json` + `assets/`；zip 的根目录必须有 `index.html`。
- 目标：Chrome/WebView 61 基线，ES2017；无 `type="module"`、无动态 import、无内联脚本 / 行内事件。
- 持久化：`src/platform/storage.ts` 的 `KeyValueStore` 适配层 → `window.xhs.miniTool.setStorage/getStorage`（客户端 9.46+）；仅开发态（`import.meta.env.DEV`，构建时被剔除）回退 `localStorage`。
- 平台能力优先级：`postNote`、`interactionOpenApi`（9.49+）、文件读写（9.49+）；云存储 / 排行榜为内测，不作依赖。

## 当前实现（T-012 核实）

- S0 空壳件：Vite 8 + TypeScript 7 工程（`pnpm verify` = tsc + vitest + vite build）。
- S1 角色创建 ↔ Storage：`src/platform/xhs.ts`（buildVersion / clientVersion 判定）、`src/platform/storage.ts`（`KeyValueStore`：xhs / dev-browser / memory 三种）、`src/domain/profile.ts`（五张选项表、校验、v1→v2 升级）、`src/render/avatar.ts`（16×24 像素矩形合成 + canvas 绘制）、`src/state/profileStore.ts`（`guild:v1:profile` 读写 + 升级写回）、`src/app.ts`（create / hall 两个视图）。
- S1b 角色五维自由组合（T-012）：性别 × 种族 × 发型 × 服饰 × 职业（武器）共 384 组合，创建页实时像素预览。
- `dist/` 产物：`index.html`、`app.js`（iife 经典脚本）、`style.css`、`manifest.json`。
- 打包：`python scripts/pack_zip.py` → `release/adventurer-guild-pixel-front-0.1.0.zip`（6,130 B）；`scripts/audit_zip.py` PASS，官方 `audit_artifact.py` PASS（4 files, 0 warnings）。
- 尚未开始：World / Quest / Card / Analytics 模块（T-004 起）。

## 模块

| 模块 | 位置（规划） | 职责 | 数据边界 | 验证入口 |
| --- | --- | --- | --- | --- |
| App / Shell | src/main.ts、src/app.ts | 视图切换、全局状态、错误兜底 | 内存 | vitest + jsdom |
| Platform | src/platform/xhs.ts | `window.xhs` 能力探测（方法 + buildVersion）、postNote / interactionOpenApi 封装 | — | 单测（假 miniTool） |
| Storage | src/platform/storage.ts | 版本化读写、JSON 存值、异常处理 | guild:v1:* | 单测 + mock |
| Character | src/domain/profile.ts、src/views/create.ts | 角色创建、五维选项表、校验、v1→v2 升级 | guild:v1:profile | 单测 + DOM 测试 |
| Avatar | src/render/avatar.ts | 16×24 像素矩形合成（五维组合）+ canvas 绘制；无 canvas 时静默跳过 | — | 单测（384 组合边界）+ 截图 |
| World | src/views/hall.ts、src/world/* | 场景、移动、热点 | 内存 | 触控测试 |
| Quest | src/domain/quest.ts、src/views/board.ts 等 | 任务列表、详情、发布、接取 | guild:v1:quests | 状态机单测 |
| Card | src/render/card.ts | Canvas 任务单卡片（1080×1440） | — | mock + 截图 |
| Analytics | src/platform/events.ts | 本地事件（不上报） | guild:v1:events | 单测 |

## 数据模型（Storage）

```
key: guild:v1:profile   → CharacterProfile（schemaVersion: 2）
  { schemaVersion: 2, nickname, gender, race, hair, outfit, job, createdAt }
  // 选项表：GENDERS 2 / RACES 4 / HAIRS 4 / OUTFITS 4 / JOBS 3（src/domain/profile.ts）
  // v1（appearance + job）在 loadProfile 时由 upgradeProfile 升级并写回（D-007）

key: guild:v1:quests    → Quest[]
  { id, title, category: 'code' | 'art', description, rewardLabel, deliveryNote,
    publisher: 'me' | 'seed', status: 'open' | 'accepted', acceptedBy: null | 'me' | 'seed',
    createdAt, postedToNote?: true }

key: guild:v1:events    → { t, name }[]   // 仅本地，不上报
```

- 字数上限对齐 `postNote`：标题 ≤20 字、描述 ≤200 字（正文总限 1000 字）。
- 配额：单 key ≤1MB、总 ≤10MB；100 条任务估算 <60KB。
- iOS 上 `getStorage` 读不到 key 时 `data` 为 `null` 或 `""` → 都按无数据处理。

## 素材接口（美工轨 P 系列，见 docs/TASKS.md）

| 路径 | 尺寸 | 来源任务 | 代码用途 |
| --- | --- | --- | --- |
| `src/assets/characters/hero.png` | 32×32 | P-02 | 主角精灵（T-004 换图） |
| `src/assets/scenes/guild-hall.png` | 720×1280 | P-03 | 公会场景背景 |
| `src/assets/scenes/board.png`、`chair.png`、`table.png`、`rug.png` | 随 P-01 | P-04 | 场景物件（公告板为热点） |
| `src/assets/ui/*` | — | P-05 | CSS 画不出的 UI 件 |
| `src/assets/ui/card-frame.png` | 1080×1440 | P-06 | 任务单卡片底图（T-008） |
| `src/assets/audio/*.mp3` | — | P-08（可选） | 音效 / BGM |

- 占位优先：素材未交前由代码轨用纯色块 / Canvas 同路径同尺寸占位，交付后按文件名替换。
- 角色预览当前是 `src/render/avatar.ts` 的代码绘制占位（16×24 像素矩形合成，3× 缩放；角色逻辑尺寸基线已按 P-01 / D-008 改为 19×31，占位实现待 P-02 认领时对齐）；P-02 主角精灵需按 T-012 五维自由组合改为分层规格（见 P-02 任务卡备注）。
- 许可：来源与许可登记在 `docs/art/LICENSES.md`；预算合计 ≤1.5 MiB。

## 运行边界（平台约束决定）

- 页面不能联网：无 fetch / XHR / WebSocket；全部资源打进 zip，相对路径 `./...`。
- 禁止：eval / new Function、WASM、iframe、window.open / prompt、外链资源、`a[download]`、`target=_blank`、表单跳转、geolocation、clipboard、传感器；Worker 仅 9.53+ classic。
- 包体：zip ≤10 MiB（目标 ≤2 MiB），解压 ≤30 MiB，文本合计 ≤5 MiB。
- 单页：一个 `index.html`，视图用 JS 切换；不用 `<base href>`、不自建 CSP `<meta>`。
- 素材预算：总量 ≤1.5 MiB（美工 P 系列交付后）。

## 验证方式

| 层 | 手段 | 入口 |
| --- | --- | --- |
| 类型 + 单测 + 构建 | tsc --noEmit + vitest + vite build | `pnpm verify` |
| 打包 | zip（根目录 index.html，≤2 MiB） | `python scripts/pack_zip.py` |
| 结构 / 合规审计 | 文件类型、根入口、禁用 API、外链扫描 | `python scripts/audit_zip.py <zip>` |
| 官方审计 | audit_artifact.py（平台 skill 内，不入库） | 里程碑手动 |
| 真机 | redapp preview → submit（本人扫码） | 里程碑 |

## 平台能力使用清单

| 能力 | 版本 | 用途 |
| --- | --- | --- |
| window.xhs.miniTool.setStorage / getStorage | 9.46+ | 本地持久化 |
| window.xhs.miniTool.postNote | — | 发布任务单笔记（A 层） |
| window.xhs.miniTool.interactionOpenApi | 9.49+ | 评论区接单草稿 |
| 文件读写（writeTempFile 等） | 9.49+ | 评论附图 / 卡片图 |
