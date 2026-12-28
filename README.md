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

已完成：T-001…T-016b（平台约束/脚手架/角色五维/场景移动/任务大厅/发布/个人面板/任务单卡片与 postNote/评论区引导/合规审计/换图/换模板/相册保存同步栈）、T-017（大厅 v2）、T-018（公告栏面板）、T-019（真素材收口）、T-020（舞台底座/摇杆常驻）、T-021（P-10 皮肤接线）、T-022（置顶征集 + postNote/share）、T-023（看板娘站位/离线 RPG 对话，D-034）、T-024（看板娘对话版式/皮肤）、T-025（用户反馈第 1 轮，D-035；PR #67）、T-026（全站 8bit 像素视觉统一，D-036；PR #68 → main 5aad36c）、T-027（大厅小修：HUD 所选角色缩略图 / 摇杆底盘跟随手指 / 看板娘与公告板提示锚头顶，D-037；PR #70 → main 7b7a549）、T-028（接入 P-12 素材：待机/入场界面 + 个人面板重做，D-038；PR #72）已合并结项；**T-029（待机排版/文案修正 + 看板娘立绘对话按新参考图优化，D-039 / FR-014）实现完成待验收**。美工轨：P-01 色板、P-03 场景、P-04 家具、P-06 任务单卡片模板、P-07 上传件、P-09 大厅 v3 套件、P-10 UI 套件 v2（13 槽位 × 1×/@2x）、P-02 v3 角色名册、P-11/P-11b/P-11c 看板娘素材（40×56 严格对位稿，PR #66）、P-12 待机/个人面板 UI 套件（10 件 1× + 9 件 @2x + kit.json，PR #71）均已落盘接入；P-05 / P-08 待交付。当前产物：`release/adventurer-guild-pixel-front-0.1.0.zip`（120 files，1,527,704 B；sha256 `b903f540…`），本地 `audit_zip.py` 与官方 `audit_artifact.py` 均 PASS；`pnpm verify` 24 文件 244 用例；真机预览与送审待用户本人扫码（见 [发布与送审清单](docs/RELEASE-CHECKLIST.md)）。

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
