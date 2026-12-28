# P-12 规格 · 待机/入场界面 + 个人面板像素素材套件

- 任务：P-12（派单 `msg_2ad27a3d0783`）；基准 `origin/main` `ae41293`；分支 `art/p-12-guild-waiting-profile`；负责人：像素美术师（AI 助手，Orca 项目）。
- 范围：只新增/修改 `src/assets/ui/waiting/**`、`src/assets/ui/profile/**`、`docs/art/p12/**`、`docs/art/LICENSES.md` 与 docs 台账；未改 `src/` 业务代码、`src/style.css`、测试，未部署。
- 交付日期：2026-12-28。
- 用途：供 T-028 前端接入待机/入场界面与个人面板；前端直接按 `src/assets/ui/waiting/kit.json` 接线，不重绘素材。

## 1. 交付清单

| # | 1× 文件 | 尺寸 | 切片 slice | CSS 建议显示 | @2x 文件（严格 2×2 最近邻） | 1× B / sha1 | @2x B / sha1 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | `waiting/loading-bg.png` | 540×980 | — | 360×640（cover，50% 100%） | 无（1× 原生 540×980；见 §5 说明） | 540,628 B `df864723e0b2a583a0d68c3745b075082d8e8e52` | — |
| 2 | `waiting/bar-frame.png` | 96×24 | 8 | 96×24（宽可拉，minW 16） | `waiting/bar-frame@2x.png` 192×48 slice 16 | 366 B `e27f95c1fc0a3a2fed4317a519f4caa475c30869` | 468 B `488553f68d7879c0217939527dc694327d0dc3cd` |
| 3 | `waiting/bar-fill.png` | 96×24 | 8 | 96×24（宽可拉，minW 16） | `waiting/bar-fill@2x.png` 192×48 slice 16 | 250 B `efd4e12b3f1a47396f21dbf90e69815186de676f` | 325 B `60c6f8ffea4d1be69596c576dbf3067bcbf2768b` |
| 4 | `waiting/btn-blue-gold.png` | 128×44 | 16 | 128×44（minW 32 / minH 44） | `waiting/btn-blue-gold@2x.png` 256×88 slice 32 | 648 B `2dfd200682e3513d46e69d18a4e8a8a1aa02c05a` | 927 B `e759b1a9d7ed189458bd9363602e59b2fa42ed78` |
| 5 | `waiting/guild-crest.png` | 96×96 | —（透明底） | 96×96（可 48×48 / 64×64） | `waiting/guild-crest@2x.png` 192×192 | 2,492 B `14ae2ebfd6ab48dfe6dbfcd2b55675b74d4c9d27` | 2,862 B `738cfbb226dfe71ce5afd07e6fc70d37816211d0` |
| 6 | `profile/panel-frame.png` | 96×96 | 32 | 96×96（minW/H 64） | `profile/panel-frame@2x.png` 192×192 slice 64 | 825 B `c633d38ed27de0a22509d8d764e05fee3f2585f6` | 1,241 B `548ef0a56ae3f42544c7cbd7fcdf52c0013b042b` |
| 7 | `profile/avatar-frame.png` | 96×96 | 24 | 96×96（minW/H 48，透明中心） | `profile/avatar-frame@2x.png` 192×192 slice 48 | 718 B `efbd5d1d8a33afc0e202aada7a94d251b472865f` | 1,058 B `d91b52ce7c548fe9dbd7dea04d907919799aa62f` |
| 8 | `profile/divider.png` | 192×16 | — | 192×16（repeat-x，可整条居中） | `profile/divider@2x.png` 384×32 | 425 B `3d60d293c24e087040fffe98f394186f6024cc55` | 486 B `62afcb54927e411e8481e3598a1a85fa005b8178` |
| 9 | `profile/icon-scroll.png` | 32×32 | —（透明底） | 32×32（可整数 2×/3×） | `profile/icon-scroll@2x.png` 64×64 | 387 B `6b588132dbb5912b6f42ea3d6725e273d27dd3dd` | 458 B `f538ad1ff20ac7c145423a37057ef0241808ac6f` |
| 10 | `profile/icon-shield.png` | 48×48 | —（透明底） | 48×48 | `profile/icon-shield@2x.png` 96×96 | 808 B `fae0bd64642f13690319f8937b8080d8e176ea34` | 957 B `9d0f1f60ca9cb8cfaa02ad5666194510d4c6492e` |

- 清单/接线数据：`src/assets/ui/waiting/kit.json`（7,343 B `556d0518536782cd318bb8d16b830713605e5753`），含每个文件的 `file / w / h / slice / borderImage / stretch / repeat / display / at2x / note`，顶层 `scale2xSuffix:"@2x"`。
- 素材合计（10 个 1× + 9 个 @2x + kit.json）：563,504 B（其中 loading-bg 540,628 B，其余全部矢量 UI 合计 15,701 B）。
- 说明：未新增 `bar-fill-exp.png`；个人面板 EXP 条复用 `bar-fill.png`（参考图 EXP 条本身为黄/金色，与待机进度条同色系）。如需独立色可另开任务追加。

## 2. 视觉与像素规范

- 像素粒度：所有矢量 UI 素材为 1× 逻辑像素硬边 RGBA，alpha 仅 0 / 255，无半透明、无抗锯齿；`@2x` 为严格 2×2 最近邻（PNG 尺寸与切片同步 ×2），已由 `verify_assets.py` 逐像素校验。
- 绘制方式：Python + Pillow 逐像素确定性绘制（脚本在本地 scratch，不依赖外部素材；`.pxo` 为可编辑源）。未引入其他版权素材。
- 矢量 UI 调色板：23 色，见 `docs/art/p12/palette-p12.json`（`vectorAssetColors`）；全部矢量素材 0 板外色。分组：
  - 金（暗→亮 8）：`#3A2114 #8A5126 #B8742C #D99A3A #E3A947 #F7C55C #FFE08A #FFF3C4`
  - 蓝/墨（10）：`#070B18 #0E1428 #12244A #141C34 #163A73 #1A2442 #1E4D96 #22305A #2A66BE #3E84DE`
  - 木/羊皮（5）：`#8A5A38 #C8925E #E8B981 #F9D9A8 #FFF0D2`
- 参考图取色采样（色板对齐依据，记录不强制矢量件使用）：面板底 `#181D33`/`#171E31`、金框 `#E5A647`、按钮蓝 `#2654A1`/`#2C5AB2`、按钮金 `#C47A39`、EXP 填充 `#F8D965`、进度槽底 `#182D5A`、羊皮纸 `#F9C987`、盾蓝 `#174277`、标题金 `#E7D374`。
- `loading-bg.png` 为参考图右半 1:1 裁切 + 底部/边框像素补绘，保留参考插画原色（101,717 色，未量化；alpha 全 255），以保持与参考主视觉一致；补绘区域只用上列木/金/墨色板色。
- 九宫格实现要点：
  - 所有九宫格件在 slice 以内保留端帽角饰/高光；中段沿拉伸方向强制列/行恒定（`bar-frame`、`bar-fill` 中段 x=8..87 列恒定；`panel-frame`、`btn-blue-gold`、`avatar-frame` 四边中段与中心恒定），确保 border-image stretch 无重复边缘/拉伸纹。
  - `avatar-frame` 中心透明（alpha 0），四角为 L 形相片角标 + 铆钉；作为 overlay 盖在头像容器上。
  - `divider` x=0 与 x=191 边缘列逐像素相同，可 `background-repeat: repeat-x`；中线/菱形花纹周期 192px。
- CSS 建议（kit.json 为权威数据；高 DPI 时把 URL 换成 `@2x` 文件并同步 slice ×2，显示尺寸不变）：
  ```css
  .p12 { image-rendering: pixelated; }
  .p12-bar { height: 24px; border: 8px solid transparent;
    border-image: url('assets/ui/waiting/bar-frame@2x.png') 16 fill / 8px / 0 stretch; }
  .p12-bar > i { position: absolute; inset: 0; width: var(--pct);
    border-image: url('assets/ui/waiting/bar-fill@2x.png') 16 fill / 8px / 0 stretch; }
  .p12-btn { border: 16px solid transparent;
    border-image: url('assets/ui/waiting/btn-blue-gold@2x.png') 32 fill / 16px / 0 stretch; }
  .p12-panel { border: 32px solid transparent;
    border-image: url('assets/ui/profile/panel-frame@2x.png') 64 fill / 32px / 0 stretch; }
  .p12-avatar { border: 24px solid transparent;
    border-image: url('assets/ui/profile/avatar-frame@2x.png') 48 fill / 24px / 0 stretch; }
  .p12-divider { width: 192px; height: 16px;
    background: url('assets/ui/profile/divider.png') repeat-x; }
  ```

## 3. 参考图使用、裁切与清理记录

- 参考图：`ref/冒险者公会待机与个人面板参考.jpg`（1536×1024，产品负责人提供；2026-12-28 派单明确「允许直接抠图使用」）。仅本地只读对照与裁切，**未入库、未打包**；`ref/` 未新增/修改任何文件。
- 参考图版式测量：
  - 左半个人面板：金框约 x160–689、y13–1002（底金线 x173–676）。
  - 右半待机/入场界面：金框约 x790–1371、y28–991（右缘列 x≈1368）。
  - 右图底部烘焙 UI：蓝地毯/UI 区 y≈730–940；「正在连接公会…」文字 y≈780–800；进度条槽/进入公会按钮 y≈810–850；「点击任意位置继续」y≈960–970。
- `loading-bg.png` 裁切：原图矩形 `(810,18)–(1350,998)`（左上 x=810,y=18，右下不含 x=1350,y=998）→ 540×980。该矩形裁掉参考原外框（左/右外缘），保留场景、看板娘、公告板、火把、双翼盾徽与「冒险者公会 / ADVENTURER GUILD」标题。
- `loading-bg.png` 补绘/清理范围：
  - 参考图坐标 y≥723（裁切后 y≥705）整段不再使用原图像素：原烘焙 UI（连接文案、进度槽、进入公会按钮、点击任意位置提示、蓝地毯与旧边框底段）全部清除；改绘深色木质地板（木板横缝、木纹、钉点、阴影，色板 wood0–wood6 + 边缘木色高光）。
  - 新绘金色像素外框：外框厚 16px，四角带角花（含内探角饰，最大约 24px），覆盖全幅外缘；底色/描边/高光取自金色板。
  - 清理结果自检：`loading-bg.png` 底部补绘区 x40–500 / y730–950 仅出现木色板色（+金色暗部 `#8A5126`）；y≥712 全带不含参考烘焙 UI 色（`#2654A1 #2C5AB2 #F8D965 #F9C987 #E5A647`），且只含木/金/墨/新框内阴影色；目检（对照板 + mock）无糊块、无残字、无重复边缘。
- `loading-bg.pxo` 图层（Pixelorama 可编辑）：`01 场景净底（裁切参考右半 y<705）`（380,700 px）、`02 木地板补绘（y≥705）`（131,572 px）、`03 金色外框与角花`（48,448 px，覆盖前两层外缘）；三层按序合成 == `loading-bg.png`。
- 其余 9 件素材全部为程序化原创绘制（未从参考图抠取像素）；盾徽/图标与参考图同风格（金翼蓝盾、羊皮卷轴、小盾徽）。

## 4. `.pxo` 可编辑源与 Pixelorama 验证

`docs/art/p12/` 共 10 个 `.pxo`（Pixelorama v1.2.5-stable 格式，含 `preview.png`、`data.json`、图层 RGBA 数据），由脚本确定性构建；未声称在 Pixelorama GUI 内手绘编辑，图层可在 Pixelorama 打开继续编辑。

| `.pxo` | 字节 / sha1 | 图层（像素数） |
| --- | --- | --- |
| `loading-bg.pxo` | 916,862 B `b84e9df4ef0606f97e9e3662f21be742d8b4e4a2` | 场景净底 380,700 / 木地板 131,572 / 金框角花 48,448 |
| `bar-frame.pxo` | 2,777 B `76f2cc52972875b19328184f28ef2e58e95fe01d` | 线稿与暗部 1,292 / 底色 887 / 高光 113 |
| `bar-fill.pxo` | 2,467 B `412bc1fbedc1d91bcf93df224d4f73f26a42d783` | 线稿与暗部 191 / 底色 856 / 高光 173 |
| `btn-blue-gold.pxo` | 3,386 B `795e6401ac1231ee8962ed2afc557bce5129aaa4` | 线稿与暗部 938 / 底色 4,157 / 高光 513 |
| `guild-crest.pxo` | 6,660 B `15d407484626f9e9b0f46d3b99148433ceb577f0` | 翅膀 2,582 / 盾身 2,242 / 纹章 564 |
| `panel-frame.pxo` | 4,090 B `b89e21f0bb2ee352c18af0c8683a38ddd63f4613` | 线稿与暗部 1,432 / 底色 7,470 / 高光 274 |
| `avatar-frame.pxo` | 3,690 B `810b0addc09e4398082207531e1bcfb71161e570` | 线稿与暗部 1,068 / 底色 1,273 / 高光 659 |
| `divider.pxo` | 2,744 B `e17f4169978d5b03d9555ba1dc3c686ff1f82678` | 线稿与暗部 396 / 底色 410 / 高光 50 |
| `icon-scroll.pxo` | 2,989 B `23240576034fce6432dadee0a72634ea27e15db2` | 羊皮纸身 342 / 上卷轴 148 / 下卷轴 148 |
| `icon-shield.pxo` | 3,333 B `e4b63f40a0e645ae418b0df6361ce548e06cba29` | 盾身 872 / 纹章 138 |

- CLI 重开校验：`D:/ai-tools/pixelorama/Pixelorama-Windows-64bit/Pixelorama.exe --headless --quit -- <pxo> --spritesheet --frames 1 --scale 1|2 -o <绝对前缀>`（输出 `<前缀>.png`）；10 个 `.pxo` × 1×/2× 共 20 次导出，与仓库 1× / @2x PNG 逐像素比较 **20/20 一致（0 diff）**。`verify_assets.py` 另做 zip 解包合成校验（round-trip 10/10）。
- 注：`-o` 需用绝对路径前缀；单帧 `--export` 不产出文件，统一用 `--spritesheet --frames 1`。

## 5. 使用说明（T-028 接入）

- `loading-bg.png` 540×980（1× only）：建议按 360×640 容器显示，`background-size: cover; background-position: 50% 100%`；或 `background-size: contain`（左右各留约 3.5px 深底 `#070B18`）。该件是插画主视觉，`image-rendering: auto`（平滑）或 `pixelated`（硬像素）皆可；其余 UI 件/图标请 `pixelated`。无 `@2x`；540×980 已高于 360 逻辑宽，直接使用即可。
- `loading-bg` 底部已净空，供前端叠加：
  - 抹掉的原烘焙 UI 位于参考图 y≈780–970（裁切后 y≈762–952，即画面高度 78%–97%），全部为新木地板；建议叠加安全区：宽 ≤82%（外框 16px + 留白），垂直 72%–96%。
  - 对照板 Mock 的叠放（360×640 逻辑，供参考非强制）：连接文案中心 y≈470（73.4%）、进度条 252×24 于 y=494（77.2%）、按钮 168×44 于 y=530（82.8%）、提示文字 y≈602（94.1%）。
  - 进度条 = `bar-frame` 打底 + `bar-fill` 按百分比定宽叠放（建议 ≥16px，否则端帽重叠）；按钮文字用 `btn-blue-gold` 九宫格 240×44/168×44 均可。
- 个人面板：`panel-frame` 九宫格拉伸为任意尺寸（建议 ≥64×64）；头像 = 自己的头像图 + `avatar-frame` overlay（透明中心；96×96 固定或拉成矩形）；分段用 `divider`（192×16 居中或 repeat-x）；「我发布的 / 我接取的」配 `icon-scroll`；「冒险等级」/面板角配 `icon-shield` / `guild-crest`；EXP 条复用 `bar-frame` + `bar-fill`；按钮复用 `btn-blue-gold`。
- 高 DPI：按 `devicePixelRatio >= 2` 将 `*.png` 换为 `*@2x.png`（CSS 显示尺寸保持 `display.w/h`；九宫格 `border-image-slice` 用 slice×2，`border-width` 保持 1× CSS px）。

## 6. 自检与验证结果（2026-12-28）

- `python docs/art/p12/verify_assets.py` → `PASS — 10 assets (9 with @2x, loading-bg 1x-only), 9 vector assets colors subset (23 palette), 10 slice renders checked, divider seam OK, loading-bg clean band OK, 10 .pxo round-trip OK`。断言涵盖：kit↔文件清单一致、尺寸、RGBA alpha 0/255、@2x 严格最近邻、矢量色 ⊆ 23 色板、九宫格拉伸方向边条/中心恒定、divider 接缝、loading-bg 底部无参考 UI 色、`.pxo` 图层合成回 PNG。
- Pixelorama CLI 重开：20/20 导出逐像素一致（§4）。
- `pnpm verify`：`tsc --noEmit` 通过；`vitest run` 21 个测试文件 / 230 用例全通过；`vite build` 成功（dist/app.js 429.82 kB、style.css 58.03 kB）。
- `python scripts/pack_zip.py`：`release/adventurer-guild-pixel-front-0.1.0.zip` 1,520,570 B（sha256 `3e73618abfa2e22f5c1c5569c1ca887ba32fb281596f17dc4d2391113c585b5a`），120 文件，解压 1,809,365 B；zip 1.45 MiB ≤ 2 MiB 目标，解压 ≤30 MiB 硬上限。
- `python scripts/audit_zip.py release/adventurer-guild-pixel-front-0.1.0.zip` → `PASS: 120 file(s), 0 warning(s), zip 1,520,570 B, unzipped 1,809,365 B`；zip 内含 `assets/ui/waiting/**`（10 文件）与 `assets/ui/profile/**`（10 文件）。
- 对照板 `docs/art/p12/loading-profile-compare.png`（2000×1540，1,212,785 B `5e8ee66ed7eb63607712454926e7b87a2494346a`）：上排为参考图左/右裁切 vs 个人面板/待机界面拼装 Mock（Mock 四列为 360×640 逻辑 ×1.125），下排为全部交付素材 1×/2×/3× 展示与 23 色板；目检排版无重叠/裁切、文字可读、mock 观感与参考一致、底部清理无残字。
- 参考图合规：`ref/` 未入库、未打包；`git status` 中只有 `src/assets/ui/waiting/**`、`src/assets/ui/profile/**`、`docs/art/p12/**`、`docs/art/LICENSES.md` 与 docs 台账变更。

## 7. 已知限制 / 后续

- `loading-bg` 保留参考插画原始细节（非 23 色硬边矢量），底部补绘与上部在像素密度/笔触上以「同风格木地板」衔接；若产品负责人后续要求整张 256 色量化或重绘全图，另开任务处理。
- 参考图为 1536×1024 单张 JPG，无更高清源；540×980 为 1:1 裁切，不额外放大。
- 本任务未改业务代码/样式/测试，未部署；待 P-12 合并后由 T-028 前端接入并验收。
