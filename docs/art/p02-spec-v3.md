# P-02 角色规范 v3.0（p02-spec-v3）

状态：**待评审（v3.0 草案，2026-12-24，D-026；垂直样张 = `standard-r1c1` 3×3 行走 sheet）**。产品负责人/总调度评审通过后回写 `docs/art/style-guide.md`，并放行其余 18 个行走 sheet。
依据：`docs/DECISIONS.md` D-026（用户预览反馈四项：行走三视角动画 / 比例统一 / 场景布局 / 公告栏重绘）；`docs/art/p02-spec.md` v2.0（画布、锚点、32 色板、硬规则继续有效）；`docs/art/p02-v2-analysis.md` §3（19 角色五维映射）；`docs/art/character-library/README.md`、`WORKFLOW.md`。
取代关系：**本文件取代 `p02-spec.md` v2.0 中「R2B 37 层变体 / 384 组合」部分**；v2.0 其余部分（40×56、主体 ≤32×50、锚点、32 色板、零 AA/硬边/alpha 0 255/无字无 logo/原创重绘）继续适用。**R2B 37 层变体取消**；R2A 19 个定稿前视整身全部保留，作为「正面待机帧」。

## 1. 角色模型：19 定稿预设 + 3 视角 × 3 帧行走

- 定稿角色表 = 19 个固定角色（R2A 3 行 6/6/7），与「元气骑士」角色名册的固定预设一致；不再做五维自由组合拆层。五维字段（race/outfit/hair/detail/job）仅保留为 `roster.json` 的检索/展示标签。
- 每个角色 = 1 张 3×3 行走 sheet：**行 = 视角 [0 正面/朝下, 1 背面/朝上, 2 右侧（朝右）]**；**列 = 帧 [0 待机, 1 迈步 A, 2 迈步 B]**。朝左由引擎水平镜像右侧行（不另存左侧行）。
- 行走循环 [1,0,2,0] @ 8 fps（约 0.5 s / 2 步循环）；待机用列 0。引擎可只读 `sheet.png` 按 80×112（2×）切帧，或读 `sheet-1x.png` 40×56 切帧。

### 1.1 单帧硬规格

- 单帧逻辑画布 **40×56**；主体轮廓上限 **32×50**，实时 bbox 落于 `x=4..35`、`y=5..54`（含 1 px 描边）；**第 55 行全透明**（alpha=0）。
- 锚点：脚底中心 **(20,55)**（连续坐标，主体底边 y=54 的下边线）。九帧使用同一画布/同一锚点，不得整帧漂移。
- 硬规则：零抗锯齿、硬边、alpha 仅 0/255、无渐变/外发光/文字/数字/logo；项目原创逐像素重绘；定稿参考图只读不入库、不打包、不描摹入库。
- 色板：`docs/art/character-library/palette-p02v2.json` 的 32 色共享角色板；单角色 **≤24 色**（标准人物 `standard-r1c1` 24 色；行走帧须全部 ⊆ 该角色既有色或 32 色板，建议沿用 R2A 定稿色）。

### 1.2 行走可读性（最低要求）

- 正面/背面：迈步 A/B 用**左右腿前后错位 1–2 px**（抬脚离地上移 2 px + 对侧腿保持落地）+ **手臂 1 px 上下起伏**；不要整身平移；双脚仍落在同一锚点带内。
- 侧面（朝右）：迈步 A/B **前后脚跨 2–3 px**（一脚向前迈、一脚向后蹬），**手臂前后摆 1 px**；头部/身体不整体平移；靴尖朝右。
- 背面：不画面部（无眼睛/无嘴/无鼻），后发覆盖整个头部，发尾/短披有 1 px 左右摆动位移；服装背面可保留上衣/腰带/裤/靴结构。
- 待机帧：正面待机 = 已批准的 R2A 前视 1× 定稿（逐像素相同，5 层原样）；背面/侧面待机为新建（双腿并立/略分，手臂自然垂下）。

## 2. 交付文件与命名

### 2.1 可编辑源 + 评审材料（`docs/art/character-library/<id>/`）

| 文件 | 规格 |
| --- | --- |
| `<id>.pxo` | Pixelorama v1.2.5-stable 工程，**9 帧 × 5 层**；层名固定 `线稿 / 底色 / 阴影 / 高光 / 道具`；帧顺序 `0 front-idle, 1 front-stepA, 2 front-stepB, 3 back-idle, 4 back-stepA, 5 back-stepB, 6 side-idle, 7 side-stepA, 8 side-stepB`；fps=8。须能重新打开逐帧修改。 |
| `sheet-1x.png` | 120×168 RGBA（每帧 40×56，NEAREST 无缩放），docs/评审用。 |
| `compare.png` | 定稿裁切 ↔ 3 视角 × 3 帧放大（整数倍），≤300 KB；微软雅黑 `fontmode="1"` 零抗锯齿；参考裁切仅评审，不随包。 |
| `meta.json` | 在既有 v2 `meta.json` 上追加 `walk` 块（见 §2.3）与新文件字节/sha1。 |

`<id>` 规则：标准人物 `standard-r1c1`；其余 R2A 条目沿用资产库目录同名（`r2a-r1c2-…` … `r2a-r2c6-…` 等）。本次样张只交 `standard-r1c1/standard-r1c1.pxo`、`sheet-1x.png`、`compare.png`、更新后的 `meta.json` 与 README/许可/台账。

### 2.2 运行时落库（`src/assets/characters/`，零硬编码）

```
src/assets/characters/
  roster.json
  roster/
    <id>/front.png      # 2× 80×112 RGBA（来自已批准 R2A front 2×）
    <id>/meta.json      # 角色元数据（字段见下；有 sheet 时含 walk）
    standard-r1c1/sheet.png   # 2× 240×336 RGBA（每帧 80×112，NEAREST）
```

- 本次落库 12 个前视（`standard-r1c1` + 批 1 的 5 个 + 批 2 的 6 个 = 12），`front.png` 全部 80×112、2× 最近邻；`sheet.png` 仅 `standard-r1c1` 样张。
- **`roster.json`（version 1）**：顶层 `frame`（40×56、2× 80×112、anchor [20,55]、maxBbox [4,5,35,54]、transparentRow 55）、`walk`（columns/rows/tile1x/tile2x/sheet1x/sheet2x/loop/fps/leftFacing）、`characters[]`。每个字符条目：`id`、`displayName`、`row`、`col`、`race`、`outfit`、`hair`、`detail`、`job`、`sourceDir`、`front`（相对 roster/ 路径）、`frontSize`、`frontBytes`、`frontSha1`、`sheet`（相对路径或 null）、`walkReady`，有 sheet 时另有 `sheetSize/sheet1x/sheetBytes/sheetSha1`。
- **新增角色零硬编码**：在 `roster/` 加 `<id>/front.png`（+ `meta.json`；有动画时 `sheet.png`）+ 在 `roster.json` 的 `characters[]` 追加同 id 条目即可；运行时按 `roster.json` 枚举渲染，不写死角色列表。
- `roster/<id>/meta.json`：`id/displayName/row/col/race/outfit/hair/detail/job`、`frameSize`、`anchor`、`bbox`、`colors`、`source`、`files.front.png{size,bytes,sha1}`；`standard-r1c1` 另含 `walk{sheet,size,bytes,sha1,layerCount,frameCount,fps,loop,columns,rows,frameBboxes,editableSource,compare}`。

### 2.3 元数据 `walk` 块（docs 角色目录）

```json
"walk": {
  "sheet": "sheet-1x.png", "sheet2x": "src/assets/characters/roster/<id>/sheet.png",
  "size1x": [120, 168], "size2x": [240, 336], "frames": 9, "layers": 5, "fps": 8,
  "loop": [1, 0, 2, 0], "columns": ["idle", "step_a", "step_b"], "rows": ["front", "back", "right"],
  "frameBboxes": [[7,5,33,55], ...], "palette": "palette-p02v2.json", "colors": 24,
  "sha1": {"<id>.pxo": "...", "sheet-1x.png": "...", "sheet.png": "..."}
}
```

## 3. 导出与验证

1. 构建 9 帧 × 5 层 `.pxo`（多帧 `pxo_version 8`，`frames[]` + `image_data/frames/{n}/layer_{i}`）→ Pixelorama v1.2.5-stable 打开检查/可逐帧编辑保存。
2. CLI 逐行导出（`--spritesheet --frames 1-3|4-6|7-9 --scale 1|2`，NEAREST），分别拼接为 3×3：
   - `sheet-1x.png` = 120×168；入库 `sheet.png` = 240×336（每帧 80×112）。
3. 自检清单：40×56 RGBA8；9 帧 bbox 全部在 x4..35 / y5..54；第 55 行透明；色数 ≤24 且 ⊆ 32 色板；alpha 仅 0/255；2× 240×336 为 1× 的严格 2×2 最近邻；`.pxo` 9 帧 × 5 层可重开，每帧 5 层合成 = 对应 1× tile；`sheet` 帧 0 == 已批准 R2A 1×（逐像素）；`compare.png` ≤300 KB；`roster.json` 条目数 == 目录数；所有 front.png 80×112 且 2× 最近邻。

## 4. 批量计划（样张通过后）

1. 本轮：只交 `standard-r1c1` 垂直样张 + 12 前视落库（`roster.json`）；不动业务代码。
2. 样张通过 → **R2A 批 3**（第 3 行 7 个前视整身，仍按 v2 重绘流程补齐 19 定稿预设）。
3. 其余 18 个行走 sheet 按 3 批 **6 / 6 / 6** 制作（批内沿用同一构建/导出/自检脚本）；`roster.json` 逐步把 `walkReady` 置 true 并填 `sheet`。
4. `style-guide.md` 回写仅在 v3 评审通过后进行；P-05 量产继续暂缓。

## 5. 待评审项（样张反馈请按此给结论）

- A. `standard-r1c1` 九帧画风/比例/配色是否与 R2A 定稿一致（特别是新建背面/侧面；背面无面部；侧面朝右）。
- B. 行走可读性是否足够（正面/背面抬腿 2 px + 手臂 1 px；侧面跨步 2–3 px + 摆臂 1 px）；是否需要更大步幅或增加帧数。
- C. 运行时落库结构（`roster.json` 字段、独立 `front.png` 2×、`sheet.png` 2× 240×336、`meta.json`）是否满足前端「加目录+条目即发现、零硬编码」。
