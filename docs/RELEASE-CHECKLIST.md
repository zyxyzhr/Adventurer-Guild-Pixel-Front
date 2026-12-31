# 发布与送审清单（S8 / T-010，口径 D-019）

> 用途：每次改版从「源码 → 打包 → 本地审计 → 官方审计 → 真机预览 → 送审」逐条复跑，把真实输出抄回本文件。
> 本文件只记录**已实跑**的结果；未执行项写「待办」并注明依赖。`docs/release/` 是载荷模板目录，不是仓库根被 `.gitignore` 忽略的 `release/`（zip 产物）。
> 最近一次更新：2026-12-29（T-031 v10 预览反馈修复收口；基准 `main=634f554`，分支 `feat/t-031-startup-loading-fixes`；D-041）。

图例：`[x]` 已过（附证据）；`[ ]` 待办（附依赖）。

---

## 1. 构建与单测

- [x] `pnpm verify`（tsc `--noEmit` + vitest + vite build）
  - 实跑（2026-12-24）：`Test Files 15 passed (15)`、`Tests 192 passed (192)`；`dist/style.css 10.91 kB`、`dist/app.js 52.28 kB`。
  - 较 T-009 合并态 +1 用例（`tests/profilePanel.test.ts` 新增披露块断言；总用例 191 → 192）。
- [x] `git status --short --branch`：实现只在 `feat/t-010-release-audit` 工作区，未跟踪文件无 `ref/`、无 zip。

## 2. 打包

- [x] `python scripts/pack_zip.py` → `release/adventurer-guild-pixel-front-0.1.0.zip`
  - 实跑：`size: 48,734 B`，`sha256: 8b622bdcc00ba46f97e1560d5d0be80c7cff3b7de242bae5384ace2e450c1bed`。
  - 文件 **10 个**（P-06 素材入包后比 T-009 多 1 个）：`app.js` 52,281 B、`style.css` 10,911 B、`assets/cards/quest-card-frame.png` 20,399 B、`assets/scenes/guild-hall.png` 10,114 B、`assets/scenes/rug.png` 3,036 B、`assets/scenes/board.png` 3,015 B、`assets/scenes/table.png` 812 B、`assets/scenes/chair.png` 697 B、`index.html` 494 B、`manifest.json` 294 B。
  - 解压合计 102,053 B（≤ 30 MiB）。

## 3. 本地审计

- [x] `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip`
  - 输出：`PASS: 10 file(s), 0 warning(s), zip 48,734 B, unzipped 102,053 B`。
- [x] 规则覆盖（T-010 Q4，`scripts/audit_zip.py` L33-60）：`BANNED_TEXT_RULES` **25 条**（原 19 + 新 6：`prompt(`、`<a[^>]+download`、`target="_blank"`、`location.(href|assign|replace)`、`DeviceMotionEvent|DeviceOrientationEvent|Accelerometer|Gyroscope`、`document.write(`）、`HTML_ONLY_RULES` 4 条。
  - 不做 `new Image(` 规则：`src/render/assets.ts:60` 用 `new Image()` 解码包内图片（合法）；外链图片由 `https?://` 规则覆盖。
  - 新规则自检（临时脚本，未入库）：对 `window.prompt('x')` / `<a href="./a.png" download>` / `<a target="_blank">` / `location.href = 'x'` / `DeviceMotionEvent` / `document.write('x')` 全部命中；对当前 `dist/{app.js,style.css,index.html,manifest.json}` 命中数 **0**。

## 4. 官方审计

- [x] `python "D:/Hermes WorkSpace/跨机协作/xhs-minitool-kit/skills/social-media/minitool-zip-builder/scripts/audit_artifact.py" release/adventurer-guild-pixel-front-0.1.0.zip`
  - 输出：`PASS: 10 file(s), 0 warning(s)`（exit 0）。
  - 说明：官方脚本只做体积与文本阈值检查，不查语法与资源引用（kit `field-notes.md` L129）。

## 5. 禁用 API 与红线

- [x] `grep -c clipboard dist/app.js` = **0**；`grep -c execCommand dist/app.js` = **0**；`grep -c localStorage dist/app.js` = **0**；`grep -cE 'https?://' dist/app.js` = **0**。
- [x] `src/` 与 `tests/` 无 `clipboard` / `execCommand` 字样（`grep -cE "clipboard|execCommand" src/*.ts src/**/*.ts tests/*.ts` 全 0）。
- [x] 经典脚本 / 无内联脚本 / 无行内事件 / 无 `type="module"`：`tests/manifest.test.ts` L30-47 + `audit_zip.py` HTML 规则。
- [x] `audit_zip.py` 文本规则（25 条）覆盖 PRD §9 的禁网、eval、WASM、iframe、`window.open` / `prompt`、外链、`a[download]`、`target=_blank`、location 跳转、geolocation、clipboard、传感器、Worker、动态 import。

## 6. 体积与后缀

- [x] zip 48,734 B ≤ 2 MiB（目标）/ ≤ 10 MiB（硬上限）；解压 102,053 B ≤ 30 MiB；文本合计远低于 5 MiB 提醒线。
- [x] 入包后缀仅 `.html .css .js .png .json`，均在 `ALLOWED_SUFFIXES`（`scripts/audit_zip.py` L26-29；`.mp3` 未开白名单，P-08 若做音频需先扩）。

## 7. 色板

- [x] `dist/app.js` distinct hex = **16**（`grep -oE '#[0-9a-fA-F]{3,8}\b' dist/app.js | sort -u | wc -l`）。
- [x] `dist/style.css` distinct hex = **7**（= 7 个 `:root` 变量：`--bg --ink --muted --accent --line --panel --danger`）；T-010 披露块样式只用 `var(--*)`。

## 8. 素材许可

- [x] `docs/art/LICENSES.md` 覆盖全部入库素材：`src/assets/scenes/guild-hall.png`（L20）、`board.png`（L30）、`table.png`（L31）、`chair.png`（L32）、`rug.png`（L33）、`src/assets/cards/quest-card-frame.png`（L42，P-06 量产件）= **6 张**，均「自制 / 项目原创 / 随仓库 MIT 许可分发」。
- [x] `src/assets/` 实有文件 6 个，与 LICENSES 一一对应；无第三方字体 / 音频 / 图片入库。
- [x] `ref/` 6 张参考图不入库：`.gitignore` 已加 `ref/`；`git ls-files | grep '^ref/'` 为空。

## 9. 存储与隐私

- [x] 持久化只走 `window.xhs` Storage（`src/platform/storage.ts`；`localStorage` 只在 `import.meta.env.DEV` 分支，构建后移除 → `grep -c localStorage dist/app.js` = 0）。
- [x] key 仅 4 个：`guild:v1:profile`、`guild:v1:quests`、`guild:v1:accepted`、`guild:v1:events`（无 schema / key 变化）。
- [x] 事件只存 `{ t, name }`，7 个事件名（`character_created / board_opened / quest_published / quest_accepted / profile_opened / quest_posted_to_note / comment_guide_opened`），不含昵称 / 任务 id / 标题 / 五维 / 设备信息；不上报（无网络 API，见 §5）。
- [x] 不采集不必要个人信息：无登录、无定位、无通讯录、无设备指纹。

## 10. 披露文案目录（未实现能力 + 数据与隐私）

| 位置 | 文件:行号 | 原文 |
| --- | --- | --- |
| 任务大厅列表头 | `src/views/board.ts:177` | 「本机预置 + 你本机发布的任务 · 冒险者 …」 |
| 话题块说明 | `src/views/board.ts:253` | 「在小红书搜索这个话题，能看到别人公开出来的任务单；这里列出的是你本机上的任务。」 |
| 发布页副标题 | `src/views/board.ts:643` | 「填好后只保存在本机，刷新也在；不会出现在别人的手机上。」 |
| 个人面板成长反馈 | `src/views/profile.ts:127` | 「本地统计，仅作成长反馈，不代表真实信用或交易。」 |
| 个人面板披露块（T-010 新增，`[data-role="disclosure"]`） | `src/views/profile.ts:181-202` | 标题「关于本工具」+ 三条：①「本工具为本地演示：任务只存在本机，不提供跨用户同步或真实交易。」②「唤起发布页、评论区草稿、保存相册等平台能力取决于容器版本；不可用时给出可选中文本或手动指引。」③「不上报数据，不采集不必要的个人信息。」 |
| 存储不可用提示 | `src/app.ts:80-81` | 「当前环境不支持本地保存，角色只在本次会话有效」（及开发模式提示） |

- 未实现能力（PRD §6 非目标）与披露对应：跨用户共享 / 跨设备同步 → ①；真实支付 / 托管 / 结算 / 担保交易 → ① + 成长反馈免责；平台原生能力取决于容器版本 → ②；不采集 / 不上报 → ③ + §9。
- 红线复核：披露块与全站无「报酬 / 其他用户 / 信用评级 / 已发布成功 / 已通过审核 / http(s)://」；「接单」只允许出现在任务详情「去评论区接单」按钮（D-017 例外）；「交易」只出现在否定句（`tests/profilePanel.test.ts` 断言出现恰好 1 次且为「不提供跨用户同步或真实交易」）。

## 11. 窄屏与响应式（AC-007）

- [x] 390×844 只读 e2e（`scratch/t010-e2e/e2e_t010.py`，390 段）：列表 / 详情 / 发布页 / 个人面板 `scrollWidth === innerWidth`（390）、关键控件无越界（`clipped: []`）；scrollH 列表 1167 / 详情 1015 / 发布页 844 / 面板 865。
- [x] 320×568 只读 e2e（同脚本 320 段，新增）：`innerW=320 / scrollW=320`，`overflowX=false`，`clipped: []`；scrollH 列表 1181 / 详情 1095 / 发布页 824 / 面板 900；详情按钮宽 284（右缘 302）；发布表单输入 / 文本域宽 284（右缘 302）；披露块 284×142（left 18 / right 302）；面板返回按钮 284×47。截图 8 张目检（320 4 张 + 390 4 张）无裁切、无溢出。**320 下未发现横向溢出，本轮无 CSS 修复。**
- [x] CSS 结构：`src/style.css:35-36` `min-height:100vh` → `100dvh` 回退；`:487` `env(safe-area-inset-bottom)`。
- [ ] 软键盘遮挡（真机）：`tests/` 无软键盘覆盖；已在 TASKS T-006 / T-010 与下方真机复核表标「待真机」。

## 12. 真机复核表（全部未验证，里程碑前 `redapp preview` + 真机执行）

| # | 项 | 来源 | 状态 |
| --- | --- | --- | --- |
| 1 | `postNote` 实际返回对象 / 错误码 / 用户取消发布时的回调 | T-008 / D-016 | 待真机 |
| 1b | 保存相册按钮「卡片准备中…」就绪时延（真机模板加载 + 渲染，1500 ms 超时后降级占位仍可存） | T-016 / D-023 | 待真机 |
| 2 | `writeTempFile` 行为与返回路径 | T-008 / T-009 | 待真机 |
| 3 | `media_bean` 用 `writeTempFile` 产物是否被评论侧接受 | T-009 / D-017 | 待真机 |
| 4 | `saveImageToPhotosAlbum` 权限弹窗与失败码；T-016 起 `filePath` 直接传 dataUrl（官方 js-api.md L151），真机若拒绝需改预生成期 `writeTempFile` 备路径（调用点仍在 click 同步栈） | T-008 / T-016 | 待真机 |
| 5 | `interactionOpenApi` 宿主上下文（评论落到哪条笔记） | T-009 / D-017 | 待真机 |
| 6 | `interactionOpenApi` 返回字段与 `routed:false` 形态 | T-009 / D-017 | 待真机 |
| 7 | `miniToolSnapshotInfo` 读取入口 | T-009 / D-017 | 待真机 |
| 8 | 调用 `interactionOpenApi` 后小工具被关闭、用户从评论区返回的路径 | T-009 / D-017 | 待真机 |
| 9 | WebView 61 长按选中复制（device-capabilities L78 与 L107 并存） | T-009 / D-017 | 待真机 |
| 10 | 话题 `#冒险者公会任务单` 能否自动成话题 | D-003 / PRD §8 | 待真机 |
| 11 | WebView 61 中文字体渲染（Canvas 卡片 / 场景） | T-008 | 待真机 |
| 12 | 软键盘遮挡（发布表单） | T-006 / AC-007 | 待真机 |
| 13 | 真机触控移动与滚动防误触 | T-004 | 待真机 |
| 14 | 含「报酬 / 接单」UI 文案（发布表单「谢礼（展示用，不用写真实金额）」（`src/views/publish.ts:193`）、详情按钮「去评论区接单」）的审核口径 | T-006 / T-009 / PRD §8 | 待平台审核 |
| 15 | `authorizations` 相册权限 code 与是否被拦截 | D-019 / Q2 | 待 `redapp config`（需登录） |
| 16 | 类别 code（游戏对应网页「休闲玩法」，CLI code 未知） | Q12 | 待 `redapp config`（需登录） |
| 17 | `saveToAlbum:false` 时预览容器是否仍要求相册授权 | Q2 | 待真机 / 送审 |

## 12b. 平台安全扫描（JS-MEDIA-001，T-016）

- 规则：`JavaScript 无用户手势写入系统相册` —— 相册写入调用必须在 click/tap 同步回调内；扫描按字面 / 语法判定，不看可达性。
- 本包约定（D-023）：`dist/app.js` 中 `saveImageToPhotosAlbum` 字面出现次数必须 = 1，且唯一调用在 `board.ts` 保存按钮 click 回调同步栈内（调用前无 await/async）。验收命令：`grep -o "saveImageToPhotosAlbum" dist/app.js | wc -l` → `1`；`tests/board.test.ts` 有源码守卫。
- **T-016b 根因（实测探针 p1–p7）**：扫描器按字面找 `"click"` / `'click'` 或 `.onclick`，不认压缩后的反引号 `` `click` ``；本包保存按钮用 `saveBtn.onclick = () => {...}`（产物字面 `.onclick=`，无 `` `click` `` 包住相册调用）。新增相关按钮或相册路径时：压缩产物必须保留 `.onclick` 或字面 `"click"`，并重跑 e2e 的 `save_ctx_has_onclick / save_ctx_has_backtick_click` 断言与 grep。
- 每次改动保存按钮 / 相册路径后重跑该 grep，并在 `redapp preview --confirm` 后如再被拒带新回执派单。

## 13. 送审步骤（本机未执行；待用户本人扫码）

前置：小红书个人号登录 + 本人扫码实名；产物 `release/adventurer-guild-pixel-front-0.1.0.zip`；`docs/release/{preview,submit}.example.json` 为模板（占位 fileId / md5，**不含**凭证）。

1. 版本门禁与安装（隔离 npm prefix，不写全局配置）：`node <kit>/skills/social-media/redapp-cli/scripts/ensure-cli.mjs` → 读 `CLI_VERSION_JSON`，仅 `current|installed|updated` 可继续；之后每次 `export` 同组 `npm_config_prefix/cache` 与 PATH。
2. 登录（用户扫码）：`redapp login --agent`（长驻，读 `PROMPT:<json>` 的 `qrCodePath` / `authorizeH5Url` / `userCode`；以 `RESULT_JSON.credentials.loggedIn=true` 为准；凭证落 `~/.skillhub-upload`）。
3. `redapp config --source thirdAgent --agent`：取 `categories[].code` 与 `authorizations[].code`（含相册权限 code）→ 填进 `submit.example.json` 副本的 `categories` / `authorizations`（送审实际载荷，不是 `public/manifest.json`）。
4. `redapp upload --file release/adventurer-guild-pixel-front-0.1.0.zip --type pkg --agent --dry-run` → 读 `plan.planHash` → 同命令 `--confirm <hash>` → 记 `data.fileId` 与 `data.md5`。
5. 图标 / 封面（P-07 交付后）：`redapp upload --file <icon.png> --type image ...`、`redapp upload --file <cover.png> --type image ...`，各记 `fileId`；**预览与送审共用同一组 fileId**（重复上传会返回新 fileId）。
6. `preview.json`（用 `preview.example.json` 填 `pkgFileId` / `md5` / `appName` / `version`，**无 authorizations**）→ `redapp preview --source thirdAgent --file preview.json --dry-run` → `--confirm <hash> --qr-out preview-qr.png` → 展示二维码给用户；主动说明「预览不带授权：相册相关能力（保存卡片到相册）在预览中不可用是预期行为」。
7. 用户扫码体验并**明确回复「预览通过」**后，才允许提交。
8. `submit.json`（用 `submit.example.json` 填 `appName` / `slogan` / `iconFileId` / `coverFileId` / `version` / `pkgFileId` / `md5` / `categories` / `authorizations`）→ `redapp submit --source thirdAgent --file submit.json --dry-run` → 核对 `plan.payload.authorizations` 逐字包含预期 code 且 `version` 等于 zip 内 `manifest.json` 的 `version` → `--confirm <hash>`。
9. `redapp status --source thirdAgent --app-id "<APP_ID>" --agent` / `history` 对账：`submitted` 只表示接收送审，不等于审核通过或已发布。

## 14. 未达成项（本轮不做 / 阻塞）

- [x] P-07 上传件已交付并经 P-13 同步（D-022 / D-040，PR #76 → `d2b42ec`）：`docs/release/app-icon-512.png`（512×512，2,058 B，图标未改）、`docs/release/app-cover-1080x1440.png`（1080×1440，27,518 B，sha1 `1b93458d…`，14/16 色、板外色 0）、`docs/release/submission.md`（名称「冒险者公会：像素任务大厅」12 字 / 简介「创建像素角色，生成专属委托卡」14 字，组 2 简介「创建角色，发布委托与求接帖」13 字）；新封面与新 pkg 已上传。
- [ ] `redapp` 已安装并登录、已上传 pkg/新封面并生成 v10 预览（appId `6b331b96f739ae0015b789dc`，`preview-qr-v10.png`）；`submit` 未执行（用户扫码预览并明确「预览通过」后才允许）。
- [x] 类别 / 相册权限 code 已确认：2026-12-29 `redapp config --source thirdAgent --agent` 实测 categories 含 `casual_game`，authorizations 含 `photos`（相册照片与视频，用于保存小工具生成的图片/视频）；`submit.example.json` 已填。
- [ ] 真机 17 项复核（见 §12）。
- [x] 名称 / 简介：`public/manifest.json` 已同步 P-13 组 1：`name`「冒险者公会：像素任务大厅」（12/14）、`description`「创建像素角色，生成专属委托卡」（14 字）；`docs/release/submit.example.json` 的 `appName`/`slogan` 已填组 1 并回填真实 pkg / icon / cover fileId 与 md5；`preview.example.json` 保持无 `authorizations` 模板；`title` 仍为「冒险者公会 · 像素前端」（12 字）。

## 14. T-017 大厅 v2 自检（2026-12-24）

- [x] 坐标 v2 常量守卫（`tests/scene.test.ts`：PLAY_AREA/SPAWN/四 rect/INTERACT_ZONE/BLOCKERS/角色 40×56 锚点）。
- [x] 摇杆几何与移动纯函数（死区 20%、归一化、轴分离碰撞、边界夹紧、`nearBoard`）。
- [x] 行走动画（facing/flip/帧序列 [1,0,2,0]@125ms/停止回帧 0、缺 sheet→front→占位）。
- [x] 名册自动发现（`import.meta.glob`；空目录空名册）+ 创建页空名册占位态 + `charId` 旧档映射。
- [x] e2e 390×844：摇杆 pointer 走动 / 方向键 / 靠近公告板交互键显隐与进入大厅 / 截图（`scratch/t017-e2e/out/`）。
- [ ] 美术 P-02 v3 名册（`src/assets/characters/roster/`）与 P-09 大厅 v3 场景落盘后：rebase；`HALL_V2_READY` 改 true；重跑 verify / pack_zip / audit / e2e 并目检 hall 素材。
- [x] 包体积：`dist/app.js` 62.63 kB / `style.css` 12.95 kB；zip 52,784 B（≤2 MiB 目标）；hex 16/7；grep 0；http 0。

## 15. T-018 公告栏面板 v2 自检（2026-12-24）

- [x] 全屏 overlay：标题条/纹章位/✕ close-board/Esc/锁滚动/focus 归还；三 Tab + 筛选行（全部/代码/美工 + 最新发布 ▾）。
- [x] 纸卡字段：类别插画槽位、合并徽章 `类别 · 待接取/已接取`、发布者 + MM-DD、谢礼标签 + 文本；无 ¥/金币/天数/人数（测试 + e2e `badText=false`）。
- [x] 空状态：我的委托/我的接取（图标位 + 去发布悬赏）；分类无结果「这一类暂时没有悬赏」。
- [x] 详情/发布/接取/发布到任务墙/保存卡片/去评论区接单全路径不变；T-016b 源码守卫通过（`saveBtn.onclick` 同步栈，字面 1）。
- [x] e2e 390×844：大厅交互键 → 面板 → 三 Tab → 筛选 → 详情 → 接取 → 返回 → 关闭；截图 `scratch/t018-e2e/out/` 4 张目检通过。
- [x] 包体积：`dist/app.js` 67.94 kB / `style.css` 22.71 kB；zip 56,167 B；audit PASS 0 warning；源码 hex 仍 7。
- [x] P-10 贴图到位（`src/assets/ui/v2/` 13 个槽位）后换肤 PR：T-021 接线 13 个 `--skin-*`（@2x 优先 + 九宫格 slice 源图像素 ×2 + 缺图回落 CSS），verify 18/248、pack/audit PASS、e2e 390+360 与 4 张截图目检（D-031）。

## 16. T-019 大厅 v2 真素材收口自检（2026-12-24）

- [x] `HALL_V2_READY=true`；hall 尺寸守卫（720×1280）与 drawImage 抛错回退占位不抛错（assets 测试）。
- [x] P-02 v3 真 meta 兼容：displayName/walk、无 name/tags → 12 角色自动发现（零硬编码），默认 standard-r1c1，标签派生「人类 · 布衣」等（roster 测试 + e2e）。
- [x] 创建页真名册 12 角色截图（`scratch/t019-e2e/out/t019-create-roster-390.png`）；选 r2a-r1c2 创建 → 大厅 front 逐像素一致（opaque 4168 / bad 0）、移动后静止一致。
- [x] 大厅真素材截图（`t019-hall-stand-390.png`）、靠近公告栏（`t019-hall-near-board-390.png`，pos 189,240，盖住板下沿不遮头）、行走侧向帧（`t019-walk-sheet-390.png`，side frame 1）目检通过。
- [x] 行走动画逐像素对比 sheet：down 行 0 / up 行 1 / right 行 2 / left 行 2+flip 全 match（每方向 ≥3 帧，bad 0）。
- [x] 交互键/摇杆/面板真素材复测：near=1 → 面板 8 卡 → 卡片接取 → 关闭回大厅；`errs=[]`。
- [x] 数字：verify 17/239；`dist/app.js` 133.64 kB（lib 模式内联 roster ?url 为 data URL）/ `style.css` 22.71 kB；zip 160,631 B / 36 files / unzipped 261,468 B / sha256 `877b6715…`；audit_zip 与官方 audit PASS 0 warning；源码 hex 7；`saveImageToPhotosAlbum` 字面 1；localStorage 0、http 0。
- [x] P-10 贴图到位后换肤 PR（T-021；D-031；只接线 `--skin-*` 与换肤段 CSS，不改业务逻辑/素材）。

## 17. T-021 P-10 UI 套件换肤自检（2026-12-24）

- [x] `src/render/skin.ts` 从 `ui-kit.json` + `assets/ui/v2/*.png` 解析 13 槽位（优先 @2x），缺图/缺 manifest 不写变量→CSS 兜底 none；`main.ts` 启动 `applyUiSkin()`，`html.has-ui-skin` 仅在解析成功时添加。
- [x] 九宫格：panel-frame/card-paper `border-image-slice: 32 fill`（@2x）width 16/12px；btn-gold/blue `24 fill` width 8px；tab `8 24 fill`、chip `6 16 fill`；全部 `image-rendering: pixelated`。
- [x] 槽位落点：木框、纸卡（卡片/详情/发布内胆/空态/纸卡）、金蓝按钮（查看详情/发布/接取/次按钮）、页签、chips、关闭 X、纹章、羽毛笔、类别插画（卡片 + 详情 `.quest-detail__cat`）。
- [x] 状态：`:active` brightness(.92)、`:disabled` grayscale+opacity、选中 brightness(1.04)；不改 DOM 事件/存储/文案；大厅 HUD/摇杆/交互键未换皮。
- [x] 测试：`tests/skin.test.ts` 8 例（manifest 13、@2x 优先、回落、全缺、default 13 非 none、apply + class、CSS 规则）；`tests/board.test.ts` 详情类别位；verify 18 文件 248 用例。
- [x] e2e `scratch/t021-e2e/e2e_t021.py`：390×844 开面板→我的委托空态→详情→发布→提交回列表→自己任务详情→关闭；360×640 换肤无横向溢出；`errs=[]`；截图 `t021-list-390.png`、`t021-detail-390.png`、`t021-publish-390.png`、`t021-mine-empty-390.png` 目检通过。
- [x] 产物：dist app.js 224.57 kB（13 张 @2x base64 内联属预期）/ style.css 27.39 kB；zip 286,377 B / 69 files / unzipped 429,546 B / sha256 `be513def67d19f9ea25ea4028a78e90ad27a61ee24d2fa4d97bf27b154acb3cd`；audit 双 PASS 0 warning；album 1、onclick= 2、localStorage 0、http 0、源码 hex 7。
- [x] 复审对比度修正：标题带浅象牙/浅金（>8:1）、发布表单浅纸底深墨字+深棕描边+2px 焦框+placeholder 55%+input≥44px、分类 chips 纸底/金底深字、页签与 chips 浅象牙/深墨、空态话题段浅字；verify 18/248，重截 detail/publish/mine-empty 目检通过。
- [ ] 总调度验收合并 + 真机预览（T-015/T-016b 平台行为待用户本人扫码）。

## 18. T-022 置顶征集 / 接取与发布跳转小红书自检（2026-12-25，D-033）

- [x] 置顶虚拟任务「征集悬赏人和冒险者」：仅 `tab=all && cat=all` 列表首位；虚拟 `pinned-recruit` + 私有 `guild-collect` 分类，不写 store/不占 id/不进 accepted；金边 + 角标「征集」/「置顶 · 征集」；详情 pinned/readOnly + 双 CTA「发布悬赏」「接取任务」；筛选/其他 Tab 隐藏。
- [x] 接取意向：普通/置顶「接取任务」→ `buildQuestCardDataUrl` → `writeTempImage` → `postNote`（`photo_publish`）；标题 `想接：`+任务标题 ≤20；正文 ≤1000 含 `#冒险者公会任务单`/`【想接的任务】【分类】【谢礼】【发布者】`/意向句「我想接这条委托，会按交付说明来做～ 具体可以在评论区商量。」；成功记 `quest_accept_intent_posted` + 提示「已唤起小红书发布页，发布结果以小红书为准」；不写 accepted、不记 `quest_accepted`、状态仍待接取。
- [x] 发布自动 postNote：提交校验 + 本地保存成功后自动 `postNote`；成功记 `quest_posted_to_note` + `markPostedToNote`，提示不承诺发布成功；失败/取消本地保留 + 详情「再发一次到小红书」重试（`data-action="post-note"`）；保留 T-016b 相册按钮与字面守卫。
- [x] `share` 薄封装：`canShare()`（buildVersion 9530+ 且方法存在）与 `shareMiniTool({type:'card'})`；详情底部次要「分享给好友」；失败/频控/半屏一行非阻塞提示、不承诺已分享；mock 单测覆盖。
- [x] 第三 Tab：id `accepted`、label「接取指引」；三步指引 + 旧 accepted 只读（无记录仅指引、无「去接取」按钮）；seed `acceptedBy:"seed"` 只读「已被接取」；事件 `EVENT_NAMES` 末尾只增 `quest_accept_intent_posted`（8 项）。
- [x] 降级：`canPostNote()` 前置判断；postNote 不可用/失败 → 不写本地/不标 postedToNote，提示 + `comment-guide`（T-009 例外文案仅此处）；正常路径不同时显示双主 CTA。
- [x] 实跑数字：`pnpm verify` 18 文件 257 用例；`dist/app.js` 418,002 B / `dist/style.css` 28,672 B；zip 543,494 B / 95 files / unzipped 780,338 B / sha256 `8c2338a7d7ddc1cb1a2b35d3ec10e6e0a2b7ff632fb3910f2a97b33582ad8696`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`=0、`http`=0、源码 distinct hex 7（occurrences 8 未新增）。
- [x] e2e `scratch/t022-e2e/e2e_t022.py`（390×844 + 360×640，headless Edge + HTTP dist + mock postNote/share）：全部断言通过、`errs=[]`、`scrollWidth===innerWidth`、无溢出；12 张截图目检通过（置顶列表/置顶详情底部/接取指引/降级/发布后列表/我的详情）。
- [ ] 真机 postNote 发布页参数与实际发布结果、share 9.53+ 频控/半屏提示、真机预览与送审（待用户本人扫码；见 §12）。
- [x] T-023 看板娘（已启动并实现完成，见 §19；P-11 真素材已随 PR #62 落盘并接入，真素材 e2e 已跑）。

## 19. T-023 看板娘站位/可点 + RPG 立绘对话 + 公告板引导自检（2026-12-25，D-034）

- [x] 场景：看板娘脚底 `(56,404)`、`NPC_RECT={36,349,40,56}`、热点 `{32,346,48,60}`、阻挡 `{40,390,32,14}`（追加 `BLOCKERS`，不挡公告板/出生点）、交互区 `{24,356,72,72}`；y-sort 在桌椅 396 之后、桌布前；`nearNpc`/`sceneActionTarget`（公告板优先）。
- [x] 入口：热点 `.scene__hotspot--npc[data-hotspot="npc"]` 点击开对话；靠近时提示胶囊「看板娘」+ 唯一 `.scene__action` 单键「与看板娘交谈」（`data-target="npc"`/`data-action="talk-npc"`，`actions:1` 无双键）；键盘 E 同口径；公告板区域仍优先。
- [x] 素材：运行时相对路径 `./assets/npc/receptionist/{idle,front,portrait}.png` + `new Image()` onload/onerror 静默；不用 `?url` 导入 PNG、PNG 不进 app.js（dist 仅 1 处路径字面）；`meta.json` 可选 `?raw` glob，默认「看板娘·艾琳」；idle 2 帧 600ms → 缺 idle 回落 front → 缺图 CSS 剪影占位不抛错。
- [x] 对话：离线 `closed→intro→menu→reply`，6 选项（发布悬赏/接任务/我的委托/征集说明/去公告板/再见），文案避开禁词；首次 intro，重开直接 menu；已有发布（events `quest_published` 或本机 quests `publisher==="me"`）提示「我的委托」；`去公告板看看` 关闭浮层并调 `onOpenBoard` 进公告板；无自由文本/网络/LLM。
- [x] UI：底部浮层 `role=dialog`+`aria-modal=true`+`aria-labelledby`；立绘槽 48%（390 实测 47.3%、360 实测 47.2%）；Esc/✕/遮罩关闭、打开聚焦关闭钮、关闭归还焦点；选项最小高 44px；hsl/rgba 无新增 hex；`src/platform/storage.ts`、`guild:v1:*`、T-022 行为未动。
- [x] 事件：`EVENT_NAMES` 末尾只增 `npc_talked`（9 项）；首次打开只写一次（重开与刷新后不重复）。
- [x] 实跑数字：`pnpm verify` 20 文件 276 用例；`dist/app.js` 432,984 B（gzip 258.94 kB）/ `dist/style.css` 33,780 B（gzip 6.94 kB）；zip 953,088 B / 100 files / unzipped 1,218,841 B / sha256 `533953acd67a81de1d4e6dca0298f0076e5824b253dcfffbd39908bee1c9d1a4`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`=0、`http`=0、源码 distinct hex 7（occurrences 8 未新增）。
- [x] e2e `scratch/t023-e2e/e2e_t023.py`（390×844 + 360×640，headless Edge + HTTP dist + xhs storage mock）：real 态（P-11 真素材）`has-sprite`、`portrait.png` 加载（naturalWidth 1024）、立绘槽 47.3%/47.2%；fallback 态（scratch 副本删除 `assets/npc/`）CSS 占位无报错；首次 intro→menu、`npc_talked` 1 次、去公告板 9 卡再返回；全部断言通过、`errs=[]`、`scrollWidth===innerWidth`、对话框四边在视口内、对比度 11.6/6.48/7.82/10.28/12.98（≥4.5）、选项最小高 44；14 张截图（fallback 10 + real 4）目检通过（`scratch/t023-e2e/out/`，real 为 `t023-hall-real-*`/`t023-dialog-real-*`）。
- [x] P-11 真素材已落盘并接入（rebase `e163a7c` 含 PR #62，zip 新增 front/idle/portrait/side/meta 5 文件）；真素材 e2e 已跑。
- [ ] 真机预览与送审（待用户本人扫码；见 §12）。

## 20. T-026 全站 8bit 像素视觉统一自检（2026-12-28，D-036）

- [x] 造型：全站 UI 直角（`border-radius:0 !important`）+ 硬边描边/硬 offset 阴影；创建页/大厅 HUD/提示/交互键/摇杆/公告栏列表详情发布/个人面板/立绘对话逐页像素化；无圆角胶囊/平滑渐变/柔光/模糊投影（e2e 全元素样式扫描 radius=0、无平滑 gradient、box-shadow/text-shadow/drop-shadow blur=0）。
- [x] P-10 复用：13 个 `--skin-*` 槽位与九宫格/`has-ui-skin` 机制未改；缺图仍回落 CSS 像素框；未改 `src/assets/**`、`docs/art/**`、P-11c 立绘与 P-10 贴图源文件；无新增图片/字体。
- [x] 观感修复：公告栏单卡列表底加像素木纹格与 `.board__list::after` 纹章收尾、返回按钮降为木牌；发布/详情页 `.board__head` 改独立深蓝金边像素页头（返回条下 6px，不裁字不叠字）。
- [x] 对话：保留 T-024 版式/8×8 图标/portrait 原图；卡片/选项/对话框/名牌/按钮改纯色/硬阶深蓝底 + 2px 金边 + 内 1px 深色间隔 + 方形硬边（无渐变/无模糊阴影/按压位移）；遮罩硬边色带+像素网格；`prefers-reduced-motion` 关闭平滑过渡。
- [x] 可用性：按钮/选项/输入最小高 ≥44px、输入字号 16px、focus-visible 2px 金色描边、文字对比度 ≥4.5（e2e 逐页关键元素）；保留 T-025 顶栏避让 top≥56、空昵称聚焦、P-11c 素材、tags 入参、对话 6 选项。
- [x] 实跑数字：`pnpm verify` 21 文件 230 用例 PASS（新增 `tests/pixel.test.ts` 8 例；`tests/app.test.ts` 场景色带断言同步）；`dist/app.js` 429,827 B / `dist/style.css` 58,036 B；zip 959,574 B / 100 files / unzipped 1,245,861 B / sha256 `49b1baab719e43da418fabe9f19c680c2299b60de8677f096c9b6083298a8894`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 100 files 0 warning；`saveImageToPhotosAlbum`=1、`onclick=`=2、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`=0；`src/style.css` hex 8 处/7 distinct 未新增。
- [x] e2e `scratch/t026-e2e/e2e_t026.py`（390×844 + 360×640，headless Edge + HTTP dist + xhs mock）：创建/大厅/公告栏列表/发布/已发布列表/置顶详情/个人面板 + 对话 intro/menu/reply，20 张截图 `scratch/t026-e2e/out/t026-*.png` 目检通过；`errs=[]`、无横向溢出/顶栏遮挡。
- [ ] 真机预览与送审（待用户本人扫码；见 §12）；真机待确认新像素描边/性能、P-10 贴图实际加载态、软键盘与顶栏避让。

## 21. T-027 大厅小修自检（2026-12-28，D-037）

- [x] HUD 缩略图：`drawChip()` 初始 + sprite store `onReady` 重绘；entry 由 `findRosterEntry(list, profile.charId)` 选中（`chip.dataset.charId`）；80×112 canvas；新增 `tests/hall.test.ts` 2 例（FakeImage 延迟 onReady + fake ctx 断言 drawImage 所选 entry/sheet，切角色仅 front 且不含旧 sheet）与 e2e 像素比对（`r2a-r3c3-purple-robe-mage` sheet 帧 0 `diff=0, alpha=3872`）。
- [x] 摇杆跟随：`moveThumb` 拇指夹 32px + base `translate(dx-clamped.x, dy-clamped.y)` 跟随手指；dx=60 thumb 32/base 28、dx=20 base 空、松手 base/thumb 复位；`.scene` `touch-action:none` 保留并断言；保留左半屏落点/键盘/按钮不误触/pointerId capture/idle 常驻。
- [x] 提示胶囊：hint 移入 `.scene__frame`，CSS `top:10%; translate(-50%,-100%)`；NPC 锚头顶 4px（15.556%/51.563%）、公告板锚本体上方 4px（50.000%/14.063%），两目标不再共用底部中央；保留 NPC 立绘/`NPC_RECT`/交互区/文案。
- [x] 实跑：`pnpm verify` 22 文件 232 用例 PASS（`dist/app.js` 430,520 B / `dist/style.css` 58,058 B）；zip 959,794 B / 100 files / unzipped 1,246,576 B / sha256 `618f247341933fb074d8bbba33e9f5cee78f490c7b898f46b36bb39ae6aae5d4`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 100 files 0 warning；字面守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`=0；`src/style.css` hex 8 处/7 distinct 未新增。
- [x] e2e `scratch/t027-e2e/e2e_t027.py`（390×844 + 360×640，headless Edge + HTTP dist + mock xhs）：每视口 15 张截图 `scratch/t027-e2e/out/t027-*.png`（新增 HUD 主图/裁切/chipcanvas、摇杆拖动、near-npc/near-board；对话/公告栏/发布/详情/个人面板回归），`errs=[]`；触控 (70,600)→(130,600) 拖动 thumb 中心 (132,602)、base 中心 98、松手复位；提示居中目标且底边不压目标、top 不同；T-025/T-026 顶栏 top≥56、P-11c 素材、样式扫描/对比度/44px/16px 等断言全通过；30 张截图目检通过。
- [ ] 真机预览与送审（待用户本人扫码；见 §12）；真机待确认摇杆手感、软键盘与提示位置；P-12 素材合并后另发 T-028。

## 22. T-028 接入 P-12 待机/入场 + 个人面板重做自检（2026-12-28，D-038）

- [x] 素材接线：`src/render/p12.ts` 读 `src/assets/ui/waiting/kit.json`（`import.meta.glob` 元数据），运行时相对 URL `./assets/ui/<file>`；`devicePixelRatio>=2` 选 `@2x` 与双倍 slice（bar 8/16、btn 16/32、panel 32/64、avatar 24/48），缺 kit/缺图返回 null 走 CSS 深蓝金边兜底；`applyP12Skin` 写 `--p12-*` 与 `html.has-p12`；未改 `src/assets/**`、`docs/art/**`、`ref/`。
- [x] 待机触发：`startApp` 已有 profile 与创建角色保存成功后先待机再大厅；`Session.waitingShown` 同会话单次；`showHall` 不重复出现（公告栏/个人面板返回无待机）；`AppOptions.skipWaiting?`/`waitingDurationMs?` 仅测试用，生产默认展示；新会话/刷新重新展示；只本地模拟进度，不联网/不写存储。
- [x] 待机版式/交互：`<main class="waiting" data-view="waiting" data-ready data-progress>`；深海军蓝 `hsl(228 52% 7%)` + 硬边像素带；顶部 `env(safe-area-inset-top)+56px`；`loading-bg.png` 540×980 `alt="冒险者公会"` 等比 contain 完整显示（盾徽/标题/看板娘/公告板不裁切）；390×844 与 360×640 无横向/纵向溢出；「正在连接公会…」+ `bar-frame/bar-fill` 九宫格进度条（loading 部分填充、ready 100%，`prefers-reduced-motion` 直接 100%）；完成后启用 `.p12-btn[data-action="enter-guild"]`「进入公会」≥44px + 「点击任意位置继续」；完成前点击（含按钮）不跳过；完成后点按钮或任意非按钮区域进入、`entered` 防重；对比度 ≥4.5。
- [x] 个人面板：`panel-frame` 九宫格、`guild-crest` 盾徽页头「冒险者公会 / 个人面板」、`avatar-frame` 叠 80×112 canvas 真实像素立绘（sprite `onReady` 重绘）、昵称/五维/加入日期、`divider` 金色分隔线、`adventureRank` + 确定性 `adventureExp`（EXP 条 `x / 100`，空态 0/100）、`我发布的 N 条`/`我接取的 0 条` 卷轴区块与空态/任务行、`.p12-btn` 返回（`data-action="back"`，保留 `profile_opened`/onBack）；面板宽 `min(92vw,360px)`、top≥56、纵向滚动无横向溢出；延续 T-026 直角/硬边/44px/16px 与 T-025 精简文案。
- [x] 实跑：`pnpm verify` 24 文件 242 用例 PASS（新增 `tests/p12.test.ts` 3 例、`tests/waiting.test.ts` 5 例）；`dist/app.js` 444,476 B（gzip 262.42 kB）/ `dist/style.css` 66,999 B（gzip 12.25 kB）；`pack_zip` → zip 1,526,366 B / 120 files / unzipped 1,833,145 B / sha256 `715b25a4a4b95cfcec6900f0bbbb39f2b32cadc0547d9544ee04de3cb6c56c8f`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 120 files 0 warning；守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`=0；dist `new Image(`=0；`src/style.css` hex 8 处/7 distinct 未新增（全部 hsl/rgba/var）。
- [x] e2e `scratch/t028-e2e/e2e_t028.py`（390×844 + 360×640，headless Edge + HTTP dist + 持久化 xhs mock）：每视口 20 张截图 `scratch/t028-e2e/out/t028-*.png` 目检通过；创建角色→待机 loading（点非按钮不跳过）→ready→点非按钮进大厅；刷新已有角色→待机 loading/ready→点按钮进大厅；公告栏/个人面板返回大厅无 `.waiting`；待机 frame/art top≥56、controls 在 frame 内、主视觉 natural 540×980、按钮≥44、对比度；个人面板空态与已发布态（面板宽 358.8/331.2、九宫格/头像框/分隔线/卷轴、EXP `0 / 100`、任务行 1 条、滚动与返回可用）；T-025/T-026/T-027 回归（HUD 紫袍法师、摇杆跟手、NPC/公告板提示、公告栏两 Tab/tags/置顶详情、样式扫描）全通，`errs=[]`。
- [ ] 真机预览与送审（待用户本人扫码；见 §12）；真机待确认 @2x 贴图 DPR 清晰度/性能、原生顶栏高度/安全区、950ms 动画观感、既有相册/发帖流程。

## 23. T-029 待机排版/文案修正 + 看板娘对话新参考图优化自检（2026-12-28，D-039）

- [x] 待机排版：`.waiting__ui` 底部锚定 flex column（状态固定 20 + 8→进度条 24→间距 14→按钮 ≥44→间距 8→提示）；390×844、360×640、320×568 实测任意相邻元素 gap≥8 且无重叠、不溢出、不遮看板娘/公告板；状态/提示 border 0、透明底、无阴影，纯文字 + 硬边 text-shadow；ready 状态文字清空并 `aria-label="公会已就绪"`、占位隐藏不跳动，提示显示并 `waiting-blink` 1.2s steps 闪烁，reduced-motion 关闭并保持可见；未 ready 点击不跳过、ready 点按钮/非按钮进入防重；`setProgress(0)` 初始化进度条。
- [x] 对话版式：`.npc-dialog` `rgba(6,8,22,.74)` 半透明暗幕 + 极轻硬边纹理（无 blur），veil `.4`，大厅 canvas 透出可见；人物卡 `min(48vw,200px)`/高 62、头像 48px 方框 `portrait.png` `object-fit:cover; object-position:50% 4%`、姓名 16px 白粗/副标题 12px 金「公会看板娘」；关闭 48×48 金框粗 ✕ 与卡顶对齐；立绘真实原图 contain，390 实测 62–63% 视口、中心 43%，360 等比缩小不压人物卡/名字牌/对话框；右栏 4 主（≥48，满宽）+首本次额外 6px→2 次（70% 宽、≥44、右对齐），6 项不溢出；`NPC_TOPICS` 新文案/顺序/`tier`；首屏 `NPC_INTRO_TEXT` 新欢迎语；16×16 多色像素图标（每项 40+ rect、2–4 色、20px、crispEdges、CSS hsl 着色）；显示名「看板娘 · 艾琳」、短名「艾琳」；底部对话框金边深蓝、正文 14px/1.55 米白、金色 ▼ 11px；role/aria/焦点/Esc/遮罩/board/bye 保留。
- [x] 实跑：`pnpm verify` 24 文件 244 用例 PASS（更新 `tests/npcDialog.test.ts`/`tests/waiting.test.ts`/`tests/app.test.ts`，`tests/pixel.test.ts` 增 T-029 样式断言）；`dist/app.js` 446,389 B（gzip 262.92 kB）/ `dist/style.css` 72,232 B（gzip 13.13 kB）；`pack_zip` → zip 1,527,717 B / 120 files / unzipped 1,840,291 B / sha256 `a52393691990263400e773651643c2cb91d46b034aa990c1dfbf34537b5b8cc0`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 120 files 0 warning；dist 守卫 `saveImageToPhotosAlbum=1`、`onclick==2`、`localStorage`/`clipboard`/`execCommand`/`http`/`innerHTML`/`new Image(`=0；`src/style.css` hex 8 处/7 distinct 未新增。
- [x] e2e `scratch/t029-e2e/e2e_t029.py`（390×844、360×640 各 20 张 + 320×568 待机 2 张，headless Edge + HTTP dist + 持久化 xhs mock，`errs=[]`）：待机 loading/ready 间距≥8/无重叠/状态隐藏占位/提示闪烁/无边框/按钮≥44/无溢出；对话 intro/menu/reply 暗幕透明可见大厅、人物卡/关闭 48/立绘比例与位置/4+2 选项宽度 70%/图标 16×16 40+ rect 2–4 色/▼/无溢出/对比度；T-025/T-026/T-027/T-028 回归全通；关键截图 `t029-waiting-boot-loading-390x844.png`、`t029-waiting-boot-ready-390x844.png`、`t029-waiting-320-loading-320x568.png`、`t029-waiting-320-ready-320x568.png`、`t029-dialog-intro-390x844.png`、`t029-dialog-menu-390x844.png`、`t029-dialog-menu-360x640.png`、`t029-dialog-reply-390x844.png` 目检通过。
- [ ] 真机预览与送审（待用户本人扫码；见 §12）；真机待确认暗幕+立绘亮度/对比度、safe-area/原生顶栏高度、320×568 极小屏字重、既有相册/发帖流程；如需背景砖墙/彩窗/火把或头像裁切更贴近参考，由像素美术师另开任务。

- [x] 复核修正（PR #74）：头像由 cover/50% 4% 改为 width 218%/height auto/left -59%/top -8%/max-width none，48px 框内显示艾琳头肩特写（完整头顶/脸/头发/领结/肩部，不裁额头）；`tests/pixel.test.ts` 与 e2e 断言图像/容器宽比 1.90–2.10、dx −55%～−45%、dy −10%～−2%、高宽比 1.5±0.03；重跑 verify 24/244、e2e 390×844/360×640/320×568 全通并重截对话 intro/menu/reply 目检；`dist/style.css` 72,232 B、zip 1,527,717 B、sha256 `a5239369d10898ff45f113c7d30452692b0f3f28202d968a90b395b7a7e79f8e`。

## 24. P-13 发布材料 + T-030 上线前整改自检（2026-12-29，D-040）

- [x] 合并基线：P-13 PR #76 合并至 `main` `d2b42ec`；T-030 沿用 `feat/t-030-launch-p0`，原基准 `0eb8031`，已 fast-forward 到 `d2b42ec`。P-13 只改 `docs/art/**` 与 `docs/release/**`；未提交审核。
- [x] 发布材料：`docs/release/app-cover-1080x1440.png` 27,518 B / 1080×1440 RGB / 14 色板内、板外 0 / sha1 `1b93458d…`；简介「创建像素角色，生成专属委托卡」（14 字），名称保留「冒险者公会：像素任务大厅」；封面 S2「像素风任务大厅 · 委托与求接帖」、S3「创建像素角色 · 发布委托与求接帖 · 双卡片」；图标 512×512 / 2,058 B 未改；`public/manifest.json` 描述同步。封面新 P-09 v3 场景吸附 16 色经目检无溢出/遮挡。
- [x] 配置核对：`redapp config --source thirdAgent --agent` 实测 categories 含 `casual_game`，authorizations 含 `photos`（用于保存卡片到相册）；`docs/release/submit.example.json` 已填 `["casual_game"]` / `["photos"]` 并回填真实 `pkgFileId` / `md5` / `iconFileId` / `coverFileId`；`preview.example.json` 未改且不带 authorizations。
- [x] 代码范围：品牌入口、双入口「发布委托 / 发布求接帖」、本机 `guild:v1:intents`（generated/submitted、读取失败不覆盖、最多 50）、quests 读失败保护与满额整理、置顶虚拟求接、求接名片模板、图片分享优先 + card 降级、发布状态区分、个人面板真实计数与换角色、首次大厅提示、待机页不在主流程强制、WebView 61 CSS 回退、状态文案「可求接 / 已结束」；无后端/支付/真实交易/跨用户同步。
- [x] `pnpm verify`：25 文件 / 271 用例 PASS（tsc + vitest + vite build）；`dist/app.js` 465.70 kB、`dist/style.css` 78.50 kB（Vite 输出）；守卫 `saveImageToPhotosAlbum` 字面 1、`onclick=` 2、dist `localStorage` 0。
- [x] 打包与审计：zip 1,534,539 B / 120 files / unzipped 1,865,879 B / md5 `38329fb301f0f4366bec4d7b4bb29ce8` / sha256 `cf9b9582f1024bb3693946ed70916fb8c9bb58cbc11a0d29f2c51d685cada284`；`audit_zip.py` PASS 120 files 0 warning；官方 `audit_artifact.py` PASS 120 files 0 warning。
- [x] 触屏 E2E：`scratch/t030-e2e/e2e_t030.py`（真实 `dist` + mock `window.xhs` + CDP 触摸），320×568 / 360×640 / 390×844 三视口 11 步全部 PASS（brand/create/hall/npc/board/intent/publish/share-album/delete/profile/reload），`errors: []`，54 张截图目检无重叠/横向溢出。
- [x] 开发模拟器：`redapp dev --dir dist --no-open --agent` 启动 0.2.0 工作台，`http://127.0.0.1:65402/` 加载渲染品牌入口页（截图 `scratch/t030-e2e/out/sim-big.png`）；仅验证加载渲染，未完成跨源容器内交互与相册授权验证；旧 `settings is not registered in container` 异常仍列待验。
- [x] 上传与新预览：pkg 上传 fileId `red_app/SbYkemKRx0j-taJa_P9DOUGVZVCS7jufUg2FFRPQdFHh6BA.zip`（md5 与本地一致）；P-13 新封面上传 fileId `red_skill_tool_image/iA_3NWJRAEw759pwhHSQvQYFYjlsrOhfq89T6o1GurgFwPE.png`；图标沿用未变旧 fileId `red_skill_tool_image/UmO1ZklXegYIG_Tk5D3HHoPMvRlZ5VlBkk5lRI37fZrzcj0.png`；v10 预览 appId `6b331b96f739ae0015b789dc`，URL `xhsdiscover://miniTool/6b331b96f739ae0015b789dc_develop?xhsMpScreenMode=full`，QR `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/preview-qr-v10.png`。v9 及更早预览码作废。
- [ ] 真机预览扫码与 17 项真机/平台验证（图片分享 API、相册授权拒绝/允许、WebView 61 与安全区、Android/iOS、`postNote` 话题、`settings is not registered in container`）；真实 `redapp submit` 未执行，必须等用户明确「预览通过」。


## 25. T-031 v10 预览反馈修复自检（2026-12-29，D-041）

- [x] 合并基线：PR #79 `feat/t-031-startup-loading-fixes` 已合并 `53a85da`；台账 PR #80 合并 `634f554`；最终包从 `634f554` 打包。仅改前端/测试/文档，未改素材、存储 schema、发布/求接/分享/相册/隐私口径。
- [x] 用户三项修复：① 初始页由品牌入口改回 T-028/T-029 旧版加载页（`loading-bg.png` + 进度条 + 进入公会，控件底部锚定），加载完成后有存档进大厅、无存档进创建页，创建保存后直接进大厅；修复 T-030 inset 兼容块误覆盖 `.waiting__ui` 导致控件跑顶；② `.avatar__canvas` 95×155 → 95×133，恢复 80:112 原始比例；③ T-029 看板娘立绘容器 `left:-5% → -13%`，右侧选项按钮不再遮挡人物。
- [x] `pnpm verify`：25 文件 / 272 用例 PASS（tsc + vitest + vite build）；`dist/app.js` 466.70 kB、`dist/style.css` 77.26 kB；守卫 `saveImageToPhotosAlbum` 字面 1、`onclick=` 2、dist `localStorage` 0、`new Image(` 0；`src/style.css` hex 8 处/7 distinct 未新增。
- [x] 打包与审计：zip 1,534,665 B / 120 files / unzipped 1,865,650 B / md5 `03c248bf441f41f51bcb943e5600ca89` / sha256 `e4d6fda01946468b234dfe1fe37249189d4780d894264651181709347c269557`；`audit_zip.py` 与官方 `audit_artifact.py` 双 PASS 120 files 0 warning。
- [x] 触屏 E2E：`scratch/t031-e2e/e2e_t031.py`（真实 `dist` + mock `window.xhs` + CDP 触摸），320×568 / 360×640 / 390×844 三视口 11 步 PASS（loading/create/hall/npc/board/intent/publish/share-album/delete/profile/reload），`errors: []`；断言创建预览宽高比 80:112、NPC 立绘 left ≤ -11%、加载页无品牌入口；截图目检加载页 390/320、创建页、对话菜单 360/390 正常。
- [x] 上传与 v11 预览：pkg 上传 fileId `red_app/vvMyNI7pVpcKZjZiVLyxi-uqJmeyM4ipenItDmMq0YgkYhc.zip`（md5 与本地一致 `03c248bf…`）；图标/封面沿用 P-13 已上传 fileId；v11 预览 appId `6b3321e8bb4689001553c135`，URL `xhsdiscover://miniTool/6b3321e8bb4689001553c135_develop?xhsMpScreenMode=full`，QR `C:/Users/USER/.redapp-cli/Adventurer-Guild-Pixel-Front/submit-0.1.0/preview-qr-v11.png`；v10 及更早预览码作废；`submit` 未执行。
- [ ] 真机预览扫码与待验项（图片分享 API、相册授权拒绝/允许、WebView 61 与安全区、Android/iOS、`postNote` 话题、旧 `settings is not registered in container`）；必须等用户明确「预览通过」后再另行确认送审。
- [ ] 送审尝试（2026-12-29，用户「评审通过，送审」）：`submit.json`（无 `_notes`/无 `appId`，`casual_game` + `photos`，pkg/md5 与 v11 上传一致）dry-run 核对 payload 一致后 confirm → 平台 `API_REJECTED: 请先完成实名认证`；`redapp list` `total: 0`，未创建 appId、未送审；待用户在小红书完成本人实名认证后重新 dry-run → confirm。 2026-12-29 14:45 用户登录后二次核对：whoami 账号一致、submit.json/pkg 哈希一致、previewReview passed、重新 dry-run（planHash `3afcb152…`）后 confirm 仍返回 `API_REJECTED: 请先完成实名认证`，list total 0；未创建 appId。


## 26. T-033 最近委托轻量索引自检（2026-12-31，D-043）

- [x] 合并基线：PR #88 `feat/t-033-recent-leaderboard` 已合并 `da091c1`；仅改 `src/domain/recentQuests.ts`、`src/platform/xhs.ts`、`src/views/board.ts`、`src/style.css`、`tests/*` 与文档 / 送审示例；未改本地存储 schema / 事件 / 素材 / 依赖。
- [x] 功能：公告栏「悬赏任务」Tab 顶部「最近委托」最多 5 条（榜位 1 总榜），条目显示序号 + 昵称 + 分类 + 15 分钟粒度时间；昵称不落盘、空值兜底「匿名冒险者」；`postNote` 成功后提交分数，失败静默；`2002` 有限退避 3 次，`1005` / `1006` / `10003` / 其他失败 / 版本不足隐藏；空数组空态；「我的委托」Tab 不显示；不提供跳转，指引 `#冒险者公会任务单` 笔记。
- [x] `pnpm verify`：26 文件 / 288 用例 PASS（tsc + vitest + vite build）；`dist/app.js` 471.11 kB、`dist/style.css` 78.61 kB。
- [x] 浏览器 E2E：`scratch/t033-e2e/e2e_t033.py`（390×844，mock `window.xhs`）公告栏展示 5 条、`scrollWidth=390`、`errs=[]`；截图 `out/t033-board-recent-390x844.png` 目检通过；发现 `.recent` 误用九宫格背景压字，改为纯 hsl 纸色后复测。
- [x] 送审配置：`docs/release/submit.example.json`/`submission.md` 已加 `apiCloudStore` 到 `authorizations` 与 `advancedAbilities`，保留 `photos`；注明排行榜会申请「用户头像和昵称」权限用于排名展示；`public/manifest.json` / `preview` 不带 `authorizations`。
- [ ] 重打包、双 audit、upload、新预览与送审：`release/adventurer-guild-pixel-front-0.1.0.zip` 仍为 T-032 包，T-033 未重打包 / 未上传 / 未生成新预览；待用户确认「打包上传」后执行，v12 预览码待新包预览后作废。
- [ ] 真机 / 容器待验：`getRankList` / `submitScore` 返回结构与可用性、客户端 9.51+ 门槛、未授权 1005 降级、榜单未就绪 2002 退避、权限申请与展示文案；仅按在线文档与单测 mock，未真机验证。
