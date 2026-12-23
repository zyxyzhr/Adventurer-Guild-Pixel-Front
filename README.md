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

已完成 T-001、T-002（S0 脚手架）、T-003（S1 角色创建 ↔ Storage）、T-011（美工轨台账）与 T-012（S1b 角色五维自由组合：性别 / 种族 / 发型 / 服饰 / 职业 + 实时像素预览 + v1 自动升级）。当前产物：五维自由组合创建角色 → 写入 `guild:v1:profile`（schemaVersion 2）→ 重载恢复，进入公会占位页。下一任务 T-004（S2 场景 + 触控移动）。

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
## 产品原则

- 移动端优先，单手操作，适配窄屏。
- 先验证核心行为，不以复杂游戏系统为目标。
- 第一阶段纯前端，使用本地数据模拟任务大厅。
- 不接入真实支付、不托管资金、不承诺真实任务履约。
- 记录可观察的行为指标，避免收集非必要个人信息。
