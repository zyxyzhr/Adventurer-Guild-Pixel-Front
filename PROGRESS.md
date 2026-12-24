

## 2026-12-24 · P-02 定稿 2.0 Round 1 交付（待审）
- **分支 / 基准**：`art/p-02-final-revision` / `c318660`（派单 69e3e14 不存在）；未动 P-05 分支（保留 claim 3c4aa70），P-05 量产暂缓。
- **交付**：`docs/art/p02-v2-analysis.md`、`docs/art/p02-spec-v2.md`、`docs/art/p02-v2/src/*.pxo`（2，Pixelorama 实际编辑保存，5 层）、`docs/art/p02-v2/drafts/*.png`（1×+2×）、`docs/art/p02-v2/sample-compare.png`（98,553 B）、`docs/art/tools/build_p02v2_samples.py`、`docs/art/tools/pack_p02v2_pxo.py`；TASKS P-02 行/卡、DECISIONS D-025、LICENSES。
- **实测**：19 角色 6/6/7；bbox 150–225×232–304、躯干 126–192×220–291、色 10,861–19,239、网格 5–8/5–6 px；全图 alpha 0 50.30% / 255 0% / 半透明 49.70%。
- **结论**：需改规范 → 40×56 画布/主体 32×50/锚点 (20,55)/32 色共享角色色板(≤24/角色)/6 层 37 变体（Hair 8、Detail 6）推荐 A；像素硬规则维持。
- **样张**：a 13 色 1,137 B sha1 b25c5c36…；b 19 色 1,535 B sha1 59ffcdfc…；`.pxo` a 5,612 B 54e3d620… / b 6,427 B 8d77cda5…；1×/2× 验证、2× 2×2 最近邻。
- **下一步**：回信待总调度裁决 Q1–Q9；批准后 R2A 19 整身 → R2B 37 层变体 → 另派落盘；P-05 量产等 P-02 v2 批复。
