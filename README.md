# 冒险者公会 · 像素前端

一个面向移动端的纯前端像素风 RPG 互动小游戏，用于验证「冒险者公会」任务市场的早期用户需求。

## 当前产品目标

让用户在一个轻量的公会世界中创建像素角色、探索和移动、发布任务、浏览任务大厅并接取任务。首阶段以小红书小工具/移动端 H5 场景进行低成本市场验证，不建设完整交易平台。

## 协作入口

**开始任何开发前先读 [AGENTS.md](AGENTS.md)**，并核对 [任务台账](docs/TASKS.md)、[进度](PROGRESS.md)、[交接记录](HANDOFF.md)。

| 内容 | 文档 |
| --- | --- |
| 产品目标、范围与验收 | [产品需求](docs/PRD.md) · [第一阶段 PRD](docs/phase-01/PRD.md) |
| 当前实现与候选架构 | [架构说明](docs/ARCHITECTURE.md) |
| 技术与产品取舍 | [决策记录](docs/DECISIONS.md) |
| 多 Agent 任务协作 | [AGENTS.md](AGENTS.md) |

## 项目状态

已完成：T-001…T-003（平台约束 / S0 脚手架 / S1 角色 ↔ Storage）、T-012（S1b 五维组合）、T-013（占位色板）、T-004（S2 场景 + 触控移动）、T-005（S3 任务大厅）、T-006（S4 发布任务）、T-007（S5 接取 + 个人面板 + 本地事件）、T-008（S6 任务单卡片 + postNote）、T-009（S7 评论区接单引导 + 话题引导）、T-010（S8 合规审计 + 送审件）、T-014（场景换图接入，2× 画布直贴 + y-sort）、T-015（卡片换模板，P-06 底图 + T1–T8）、T-016（相册保存移入 click 同步栈，D-023）、T-016b（相册保存按钮改 `.onclick`，D-023 补段）、T-017（大厅场景 v2：摇杆/交互键/3 视角行走动画/名册/坐标 v2，D-027；PR #47 → main 9831f0b）、T-018（任务公告栏面板 v2：全屏木框 overlay/三 Tab/纸卡列表/P-10 槽位，D-028；PR #49 → main a6a1f20）、T-019（大厅 v2 真素材收口：HALL_V2_READY=true、真 hall/名册 e2e 逐帧对图，D-029；PR #51 → 52f7038）、T-020（大厅小修：舞台底座替代底部黑边 + 摇杆常驻淡显，D-030；PR #52 → 63056a5）、T-022（公告栏置顶征集 + 接取/发布跳转小红书 postNote/share + 停前端自接取，D-033；PR #61 → main d41465e）已结项；**T-023（看板娘站位/可点 + RPG 立绘对话 + 公告板引导，离线，D-034）实现完成待验收**。美工轨：P-01 色板、P-03 场景、P-04 家具、P-06 任务单卡片模板已定稿入库，P-07 上传件（图标 / 封面 / submission.md，D-022）已定稿入库，P-02 v3 角色名册（12 角色 front + standard-r1c1 行走 sheet，PR #48 → 931e0c4）与 P-09 大厅 v3 场景套件 v2 尺寸（PR #50 → 403e587）已落盘并由 T-019 收口；P-10 UI 套件 v2（13 槽位 × 1×/@2x + ui-kit.json，PR #55 → 01414ec）已落盘并由 T-021 接线换肤；P-11 看板娘素材（portrait 1024×1536 + 40×56 正/侧/2 帧待机，PR #62 → e163a7c）已落盘并由 T-023 运行时接入；P-11b 看板娘像素稿严格重绘（按参考 v2）已合并 main（PR #65 → 7b9db89）；P-11c 看板娘像素稿严格对位版（参考 v2 的 16px 原生块逐格抽取 + r2 面部轮廓圆化，PR #66 待复核）已落盘待复核；P-05 / P-08 待交付。当前产物：`release/adventurer-guild-pixel-front-0.1.0.zip`（100 files，953,088 B），本地 `audit_zip.py` 与官方 `audit_artifact.py` 均 PASS；真机预览与送审待用户本人扫码（见 [发布与送审清单](docs/RELEASE-CHECKLIST.md)）。

## 本地运行与验证

环境：Node.js ≥ 22、pnpm 12、Python 3.11+（打包 / 审计脚本）。

| 命令 | 作用 |
| --- | --- |
| `pnpm install` | 安装依赖（lockfile：pnpm-lock.yaml） |
| `pnpm verify` | tsc 类型检查 + vitest 单测 + vite 构建 → `dist/` |
| `python scripts/pack_zip.py` | 把 `dist/` 打成 `release/adventurer-guild-pixel-front-<version>.zip`（index.html 在 zip 根）并跑审计 |
| `python scripts/audit_zip.py <zip>` | 本地结构 / 合规审计：根入口、文件类型、禁用 API、外链、内联脚本 |
| `pnpm dev` | vite 开发服务器（仅本地调试） |

注意：普通浏览器直跑不作为验收依据（平台规范）；真机验证用 `redapp preview` 扫码。

## 发布与送审

- 完整逐条清单（本地审计 / 官方审计 / 禁用 API / 体积 / 色板 / 许可 / 隐私 / 披露文案 / 真机复核 / 送审步骤）：[docs/RELEASE-CHECKLIST.md](docs/RELEASE-CHECKLIST.md)。
- 送审载荷模板：`docs/release/preview.example.json`、`docs/release/submit.example.json`（占位 fileId / md5，无凭证；`authorizations` 在 submit 载荷，不在包内 `manifest.json`，见 D-019）。
- 上传件三件已就绪（`docs/release/{app-icon-512.png,app-cover-1080x1440.png,submission.md}`，D-022）；`redapp login / upload / preview / submit` 需用户本人扫码，当前未执行。
## 产品原则

- 移动端优先，单手操作，适配窄屏。
- 先验证核心行为，不以复杂游戏系统为目标。
- 第一阶段纯前端，使用本地数据模拟任务大厅。
- 不接入真实支付、不托管资金、不承诺真实任务履约。
- 记录可观察的行为指标，避免收集非必要个人信息。
