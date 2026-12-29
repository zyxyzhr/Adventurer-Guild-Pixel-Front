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

已完成：T-001…T-029 全部结项；T-030（上线前 P0 整改：双入口发布/求接、本机求接记录、发布/分享降级、WebView 61 回退，D-040）已合并（PR #77 → `bf591e0`）；T-031（v10 预览反馈修复：初始页改回旧版加载页、创建预览比例 80:112、看板娘立绘左移，D-041）已合并（PR #79 → `53a85da`）；P-13（发布材料与实装同步：新简介、封面文案、casual_game / photos）已合并（PR #76 → `d2b42ec`）。美工轨已交付 P-01 色板、P-03 场景、P-04 家具、P-06 任务单卡片模板、P-07 上传件（P-13 同步）、P-09 大厅 v3 套件、P-10 UI 套件 v2、P-02 v3 角色名册、P-11/P-11b/P-11c 看板娘素材、P-12 待机/个人面板 UI 套件；P-05 / P-08 待交付。当前产物：`release/adventurer-guild-pixel-front-0.1.0.zip`（120 files，1,534,665 B，sha256 `e4d6fda0…`，md5 `03c248bf…`），本地 `audit_zip.py` 与官方 `audit_artifact.py` 均 PASS；`pnpm verify` 25 文件 272 用例；v11 预览待用户本人扫码（appId `6b3321e8bb4689001553c135`，QR `preview-qr-v11.png`；v10 及更早作废），`submit` 未执行（见 [发布与送审清单](docs/RELEASE-CHECKLIST.md)）。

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
- 送审载荷模板：`docs/release/preview.example.json`、`docs/release/submit.example.json`（无凭证；`submit.example.json` 已回填 pkg / icon / cover 真实 fileId 与 md5，`preview.example.json` 保留占位；`authorizations` 在 submit 载荷，不在包内 `manifest.json`，见 D-019）。
- 上传件三件已就绪（`docs/release/{app-icon-512.png,app-cover-1080x1440.png,submission.md}`，D-022；P-13 封面/文案同步）；P-13 新封面与 T-030 pkg 已上传，v10 预览二维码见 `docs/RELEASE-CHECKLIST.md` 与 session.json；`submit` 尚未执行，需用户预览通过后另行放行。
## 产品原则

- 移动端优先，单手操作，适配窄屏。
- 先验证核心行为，不以复杂游戏系统为目标。
- 第一阶段纯前端，使用本地数据模拟任务大厅。
- 不接入真实支付、不托管资金、不承诺真实任务履约。
- 记录可观察的行为指标，避免收集非必要个人信息。
