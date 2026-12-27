# P-11b · 公会看板娘像素稿严格重绘（参考 v2）规范

## 1. 来源与边界

- **派单**：BOT `msg_9f440b0d8a7f`（handoff，P-11b 看板娘像素稿严格重绘）；分支 `art/p-11b-receptionist-redraw`，从最新 `origin/main` `90f0253` 起。
- **重绘原因**：产品负责人复核 P-11 的 40×56 像素稿后判为「偏离参考素材」；P-11 交付保留不删（仍在 main `e163a7c` / PR #62 的历史中），本轮按新参考重绘，并在对比板里新旧同框。
- **权威参考**：`ref/看板娘像素参考-v2.jpg`（1536×1024，左 = 正面、右 = 朝右侧面）。旧 `ref/看板娘像素.jpg` 保留但以 v2 为准。`ref/` 目录只读、未改动、未复制进仓库、未提交、未打包；`receptionist-compare.png` 中按本轮要求嵌入 v2 裁切的正/侧作对照（注明「参考」），原图不随包分发。
- **立绘不动**：`src/assets/npc/receptionist/portrait.png` 与 `docs/art/p11/portrait-check.png` 未改（portrait 仍 407,751 B、138 色、alpha 0/255、sha1 `ead8d54ee08a4b3fbada94772fa1ba65c1a38b13`）。
- **原创 / 许可**：像素稿为项目原创逐像素重绘（非缩放/采样 AI 图；未把参考图重采样入库），作者「像素美术师（AI 助手，Orca 项目）」，随仓库 MIT 许可分发。像素用色 18 色全部 ⊆ `docs/art/character-library/palette-p02v2.json` 32 色板，**未新增颜色**（无需申请新色）。
- **运行契约（T-023 参考）**：`src/assets/npc/receptionist/{portrait.png,front.png,side.png,idle.png,meta.json}`；`src/` 业务代码/测试/文案本轮未改。

## 2. 像素规范（40×56 / 2× 最近邻）

| 文件 | 尺寸 | 内容 | 体积 | sha1 |
| --- | --- | --- | --- | --- |
| `src/assets/npc/receptionist/front.png` | 80×112（2×） | 正面待机帧 A（= idle 帧 A） | 1,694 B | `3e272e94dd3bbe9f3c6233cc701007ffb39d40d1` |
| `src/assets/npc/receptionist/side.png` | 80×112（2×） | 朝右侧面待机 | 1,608 B | `cf2ac535cbc5746069872170c5b7bbd252286904` |
| `src/assets/npc/receptionist/idle.png` | 160×112（2×） | 待机 2 帧横向：A（睁眼）\|B（眨眼） | 2,071 B | `af6195ad770750aa30750298b4f4afcd82d25e82` |
| `docs/art/p11/front-1x.png` | 40×56（1×） | 正面 1× 逻辑稿 | 1,531 B | `fef68e78aac298fc7a54f82c91a8c2a1407c78b8` |
| `docs/art/p11/side-1x.png` | 40×56（1×） | 侧面 1× 逻辑稿 | 1,512 B | `b5bba48b9ede06f7386908b8555045038ecbd3e8` |
| `docs/art/p11/idle-1x.png` | 80×56（1×） | 待机 2 帧 1×：A\|B | 1,774 B | `3b6b5d4afa13951a75b1465b83b0a17923632d00` |

**硬规格（全部已断言）**：

- 逻辑画布 **40×56**；锚点 **(20,55)**；**第 55 行透明**；主体 bbox：front (5,5)–(34,54)，side (5,5)–(33,54)，idle A/B 同 front；全部 ⊆ x4..35 / y5..54。
- alpha 仅 **0 / 255**；2× 为**严格 2×2 最近邻**（`front/side/idle` 与 1× 逐像素检验通过）。
- 用色 **18 色**（全稿并集），全部 ⊆ `palette-p02v2` 32 色板；外轮廓墨线 `#080606`；未新增颜色。18 色：`#080606 #120B0A #1C1413 #271B18 #34211C #412923 #4C3027 #57382E #613E32 #6D4537 #795E52 #85553E #A06C54 #B38670 #D0AE96 #EEDFCD #F0D4BC #D9A94E`。front A / side 各 18 色；idle B 眨眼帧 17 色（闭眼不使用 `#1C1413`），调色板以并集 18 色计。
- 5 层结构（自下而上）：**底色 / 阴影 / 高光 / 发饰或围裙 / 线稿**。
- **待机 2 帧**：`idle.png` 横向 2 帧（每帧 80×112 @2×；1× 为 80×56）；帧 A 与 `front` 逐像素相同；帧 B 为眨眼帧，A/B 1× 差异 **32 px**，bbox **(14,18)–(26,22)**，全部落在双眼框内（左眼 x14..17、右眼 x23..26，y18..22），仅眼部、无身体抖动；`fps=4`、`loop=true`、每帧 250 ms（元数据记录）。

### 2.1 参考 v2 特征对照（本轮逐条还原）

| 参考 v2 特征 | 新稿 P-11b 实现 |
| --- | --- |
| 深棕发带 + 脑后左侧蝴蝶结/垂下的发束 | 正面头顶 2px 弧形深棕带（`vest` + 小高光）；画面左侧发缘有蝴蝶结环/结/垂带；侧面脑后左侧上下两环 + 结（`belt` 折面 + `vest_d` 折痕）+ 垂带，环凸出轮廓形成 notches |
| 棕色长发及腰：中分刘海 + 两鬓垂到胸前，侧面发尾在身后 | 正面中分刘海（14–18 行分缝）、两鬓长发束垂至 31 行胸前；侧面发尾落至腰后 30–33 行，前发束 25–31 行压在衬衫前襟 |
| 脸：大而深的眼睛（深棕瞳孔 + 高光点，几乎没有眼白）、小嘴、奶油肤色 | 正面双眼 4×5（`ink` 顶、`ink2` 中、`deep` 下、`dark` 下缘，1px `cream` 高光于左上），无眼白；嘴 2px `skin_dp`；奶油肤色 + 腮红/脸缘 shade |
| 白色立领衬衫 + 棕色领结系带 | `cream` 立领/衬衫前襟，深棕领结（结 + 两翼 + 垂带）；白泡袖 → 奶油袖口 → 棕腕带 → 手（对照参考手臂顺序） |
| 深棕束腰，前面金色方扣，腰侧皮带挂小皮包 | 深棕 `vest_d` 束腰 + `belt` 腰带；正面金方扣 5×4 `gold` 框 + `dark` 内芯；小皮包在正面画面左侧（她右胯，按参考实际像素）`belt` 包身 + 金扣/奶油高光；侧面小包在腰前侧 |
| 米白围裙带「十字」纹样（正面下摆中央） | 围裙上窄 36 行 → 下摆外扩 43–44 行 → 中央垂片 45 行；中央十字 39–42 行（`hair_l` 竖/横）+ 两侧 U 形浅纹 `hair_hi`（41–42 行） |
| 深棕裙摆两层、下摆浅米色滚边 | 上层裙 34–43 行 `skirt`；43 行浅棕 `hair_hi` 滚边；下层 44–45 行 `hair_d`；46–48 行米白荷叶边（46 满行、47/48 收窄 + `shade` 褶影） |
| 深棕短靴 | 正面 49 行翻边靴口 `hair_d` → 50–51 行窄靴管 4px → 52–53 行外扩鞋头 6px + 深色鞋底 `vest_d`；侧面近靴 `belt`、远靴 `vest`，靴口高光/鞋底阴影 |
| 头身比约 1:2 chibi；正面双臂自然下垂；侧面朝右、手臂贴身、发尾向后 | 正面 5–54 行主体（头 5–25、身 26–48、靴 49–54），双臂垂于身侧；侧面朝右、耳/鼻/下巴在右，手臂贴身，发尾在后 |

## 3. `.pxo`（5 层 × 2 帧，可逐帧编辑）

- 文件：`docs/art/p11/receptionist.pxo`，**8,935 B**，sha1 `a2ea139c1e67d7062846c73ac4634b6220d9aff3`；pxo_version 8，40×56，fps 4。
- 层（自下而上）：底色 / 阴影 / 高光 / 发饰或围裙 / 线稿；帧 1 = 待机 A（= `front` 逐像素），帧 2 = 待机 B（眨眼）；每帧 5 层 cel 独立可改。
- 验证（Pixelorama **v1.2.5-stable CLI** 重开导出，非仅文本描述）：
  - `--spritesheet --frames 1-2 --scale 1` → 与 `docs/art/p11/idle-1x.png` 逐像素一致（0 差异）；
  - `--spritesheet --frames 1-2 --scale 2` → 与 `src/assets/npc/receptionist/idle.png` 逐像素一致（0 差异）；
  - `--export --scale 1` / `--scale 2` 的帧 1 输出（`_0001.png`）→ 分别与 `front-1x.png` / `front.png` 逐像素一致；帧 2 与 idle 帧 B 一致。
- 说明：`.pxo` 由确定性分层脚本构建（pxo_version 8），未声称在 GUI 内手工改像素；可编辑性与导出一致性以上述 Pixelorama CLI 重开结果为准。

## 4. 元数据 / 对比板

- `src/assets/npc/receptionist/meta.json` 与 `docs/art/p11/meta.json`（同字节）：`id=receptionist`、`displayName=看板娘·艾琳`、`task=P-11b`、`version=1.1`、anchor、bbox、palette_used、idle 2 帧规格（diffPixels1x=32、diffBBox1x=[14,18,26,22]）、全部文件 bytes/sha1、分层与来源说明；更新了 front/side/idle 与 1×/pxo/对比板/spec 的 bytes/sha1/bbox/色数。
- `docs/art/p11/receptionist-compare.png`（**1520×1170** RGB，**404,711 B**，sha1 `c4c95a82660fb62573d17a5237d780f91cb4a652`）：同框放参考 v2 裁出的正/侧（红框 + 「参考」标签，注明参考素材/非交付稿）、新稿 P-11b front/side 2×/4×、旧稿 P-11 front/side 2×/4×（同高同底线对齐）；另有新稿 idle A/B 4×、18 色色票、规格/自检数字、逐条特征还原与新旧差异说明。
- `docs/art/p11/portrait-check.png`：沿用 P-11，未改（1440×820 RGB，351,367 B，sha1 `b253928af62da874e3fac05f108ba8a7a3c94022`）。

## 5. 自检结果

- 像素断言（PIL/numpy，`scratch/p11b/build_p11b.py`）：front/side/idle A/B 尺寸 40×56、alpha {0,255}、第 55 行全透明、bbox front (5,5)-(34,54) / side (5,5)-(33,54)、18 色全在 32 色板内、2× 严格最近邻、idle A/B 差异 32 px 且逐像素断言落在双眼框内、5 层合成 = 1×；全部 PASS。
- `receptionist.pxo`：Pixelorama v1.2.5-stable CLI 重开导出 1×/2× 与 `idle-1x.png`/`idle.png` 逐像素一致（0 差异）；帧 1 = `front-1x.png`/`front.png`（0 差异）；帧 2 = idle 帧 B（0 差异）。
- 立绘：`portrait.png` 未改；本次未触碰 `ref/`、`src/` 业务代码/测试、其它 P-0x 素材。
- `pnpm verify`：PASS（20 文件 276 用例；`tsc --noEmit` + `vitest run` + `vite build` 全绿；见 PR/提交说明）。

## 6. 新旧差异（P-11 → P-11b）

| 项 | 旧 P-11（main `e163a7c` / PR #62） | 新 P-11b |
| --- | --- | --- |
| 参考 | `ref/看板娘像素.jpg` | `ref/看板娘像素参考-v2.jpg`（权威） |
| 发带/蝴蝶结 | 发箍较细、脑后结不明显 | 完整 2px 头顶弧带；正面/侧面蝴蝶结两环 + 结 + 垂带（侧面凸出轮廓） |
| 脸 | 眼睛带较明显眼白/高光偏大 | 4×5 深棕大眼 + 1px 高光、几乎无眼白；小嘴/腮红/中分刘海 |
| 头发 | 两侧发束较短 | 中分刘海 + 两鬓长发束垂至胸前；侧面发尾到腰后 |
| 服装 | 衬衫/领结/腰带/围裙纹样较弱 | 白立领衬衫 + 棕领结 + 白泡袖/奶油袖口/棕腕带；束腰金方扣；围裙十字 + U 纹；双层裙 + 浅米滚边 + 荷叶边；左胯金扣小包 |
| 靴 | 直筒方块靴 | 翻边靴口 + 窄靴管 + 外扩鞋头 + 深色鞋底 |
| bbox 1× | front (4,5)-(33,54) / side (4,5)-(34,54) | front (5,5)-(34,54) / side (5,5)-(33,54) |
| idle diff | 22 px (15,17)-(24,20) | 32 px (14,18)-(26,22)，仍仅眼部 |
| 用色 | 18 色 ⊆ 32 | 18 色 ⊆ 32（未新增） |

## 7. 未做 / 后续

- 未改 `src/` 业务代码/测试/文案/`src/style.css`/其它 P-0x 素材/`ref/`；未改 `portrait.png`/`portrait-check.png`；未部署；P-05 量产继续冻结。
- 运行时接线沿用 T-023 契约（`idle/front/portrait.png + meta.json`），本轮只替换像素素材与元数据，未改运行时代码；如有需要，前端/总调度可另开任务复核视觉接线效果。
