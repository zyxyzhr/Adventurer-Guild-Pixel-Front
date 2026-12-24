# 小红书小工具 · 送审上传件（P-07 · 定稿 v1.0）

> 由 `docs/art/tools/build_p07_concept.py --layers --assets` 生成（确定性、可复跑）；口径裁决 D-022（Q1–Q7 全 A，名称 / 简介 组 1）；规格与几何见 `docs/art/p07-spec.md` v1.0；许可登记见 `docs/art/LICENSES.md`。

## 1. 文件与规格

| 字段 | 文件 | 规格 | 字节 | sha1 |
| --- | --- | --- | ---: | --- |
| 应用图标 | `docs/release/app-icon-512.png` | 512×512（1:1）PNG RGB 不透明；主方案 A（深绿底 10 + 08 金边 24 + 盾徽 16px 格）；无文字 | 2,058 | `503c6db13ede3b018af7e491e6a37eaf63c0abfc` |
| 上传封面 | `docs/release/app-cover-1080x1440.png` | 1080×1440（3:4 精确）PNG RGB 不透明、无透明边；主方案 A（大厅场景海报）；无二维码 / URL / logo | 28,238 | `cf218c251d4b01674f56de42226959b091d8f243` |

- 两图与 `docs/art/p07-drafts/icon-a.png` / `cover-a.png` 同字节（`--assets` 断言 sha1 相等）；平台上限：图标 ≤5 MiB、封面 ≤10 MiB。
- 备选 B（图标木牌 / 封面羊皮纸公告单）只留档 `docs/art/p07-drafts/icon-b.png` / `cover-b.png`，不进 `docs/release/`（D-022 Q1 / Q2 = A）。

## 2. 名称 / 简介定稿（D-022 Q3 = 组 1）

- **名称（12 字）**：冒险者公会：像素任务大厅
- **简介（12 字）**：像素大厅里发布与接取任务
- 说明：`public/manifest.json` 的 `name` / `description` 由总调度在 P-07 台账 PR 同步为上述两串（本文件只记定稿取值，不改代码）。两组备选留档：

| 组 | 名称（字数） | 简介（字数） |
| --- | --- | --- |
| 组 1（主） · 定稿 | 冒险者公会：像素任务大厅（12） | 像素大厅里发布与接取任务（12） |
| 组 2 · 备选 | 冒险者公会·像素任务大厅（12） | 创建角色，发布与接取任务（12） |
| 组 3 · 备选 | 冒险者公会像素大厅（9） | 像素风任务大厅，本地存储（12） |

## 3. 类别建议（7 选 1）

- 建议「休闲玩法 / 游戏类」；具体 `categories[].code` 以 `redapp config` 返回为准（送审 `submit.json` 的 `categories` 必须且只能填 1 个 code，见 `docs/release/submit.example.json`）。
- 与 `public/manifest.json` 的 `type: game`、`tags: 像素/游戏/公会` 一致。

## 4. authorizations 建议

- 当前无非必须权限：`public/manifest.json` 无 `authorizations`，默认 `authorizations: []`。
- 若 T-010 后续为「保存任务单卡片到相册」声明相册权限，属**新增**授权（code 以 `redapp config` 为准；声明后会写进送审载荷 `submit.json`，不进 `manifest.json`，见 D-019 / `submit.example.json`）；封面文案 S1–S4 不提权限，文案不变（也不写「无需权限」）。

## 5. 封面文案（逐句 ↔ 实装一致性，定稿 S1–S4）

| 句 | 文案 | 位置 | 对应实装 |
| --- | --- | --- | --- |
| S1 | 冒险者公会 | 顶部横幅 | `public/manifest.json` `name`（定稿后为「冒险者公会：像素任务大厅」的前缀应用名） |
| S2 | 像素风任务大厅 · 本地发布与接取 | 标语条 | 任务大厅（T-005）+ 本地发布（写本机 `guild:v1:quests`）+ 接取（写本机 `guild:v1:accepted`），均在本机、无后端 |
| S3 | 创建像素角色 · 发布与接取任务 · 任务单卡片 | 底部第一行 | 像素角色创建（S1 / T-012 五维组合）+ 发布 + 接取 + 任务单卡片（S6 / T-008） |
| S4 | 本地存储 · 无需账号 · 离线可用 | 底部第二行 | `window.xhs.setStorage` 本地存储；`offline: true`、无网络请求；无账号 / 登录 / 云端；无跨用户同步；无真实交易 / 支付 |

- 红线自检：全部文案不含「交易 / 报酬 / 接单 / 其他用户 / 信用评级 / 真实 / 平台 / 市场 / 登录 / 云端 / 审核 / http(s)://」；不承诺审核、撮合、支付、跨用户同步；无二维码 / URL / logo。定稿无 S5（备选 B 的底行 3 未启用）。

## 6. 素材许可与来源

- 自制：由 `docs/art/tools/build_p07_concept.py`（Python + Pillow）程序化绘制，项目原创，随仓库 MIT 许可分发；无第三方图库 / logo 素材；字体不随包（生成期引用系统微软雅黑 / Consolas，烘焙为零抗锯齿位图字并落在 16 色板内，板外色 0）。
- 封面底图引用已入库并已登记的素材：P-03 `src/assets/scenes/guild-hall.png`（墙面 / 地面原像素 1:1）、P-04 `src/assets/scenes/board.png` / `rug.png` / `table.png` / `chair.png`（原像素叠放）；其余（外框 / 横幅 / 像素字）程序化自绘。未使用 P-06 模板文件（仅备选 B 用 `quest-card-frame.png` 0.5×，B 未入库）。
- 未使用 `ref/` 参考图像素，未描摹现有商业应用图标；登记条目见 `docs/art/LICENSES.md`（`docs/release/app-icon-512.png`、`docs/release/app-cover-1080x1440.png` 两行及 `docs/art/` p07 各行）。

## 7. 上传前预检

- [ ] 图标 `docs/release/app-icon-512.png`：512×512（1:1）、PNG RGB 不透明、2,058 B ≤ 5 MiB、无文字、64px 缩略可辨、sha1 `503c6db13ede3b018af7e491e6a37eaf63c0abfc`。
- [ ] 封面 `docs/release/app-cover-1080x1440.png`：1080×1440（3:4 精确）、PNG RGB 不透明、无透明边、28,238 B ≤ 10 MiB、无二维码 / URL / logo、sha1 `cf218c251d4b01674f56de42226959b091d8f243`。
- [ ] 文案：名称 / 简介 = 组 1（12 / 12 字）；封面 S1–S4 与实装一致、无红线词（脚本 `check_copy()` 硬断言）。
- [ ] `submit.json`：`submit.example.json` 已按 D-022 填 `appName`/`slogan`（组 1 名称 / 简介）；`iconFileId`/`coverFileId`/`pkgFileId`/`md5`/`categories` 占位待上传后替换；`authorizations` 见 §4。
- [ ] 复跑核对：`python docs/art/tools/build_p07_concept.py --layers --assets` 连跑两次，两图与 `submission.md` sha1 全同。
- [ ] 两图上传后记 `fileId`（图标 / 封面各一，预览与送审共用，见 `docs/RELEASE-CHECKLIST.md` §13）。
