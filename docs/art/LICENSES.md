# 美术素材许可登记

按 `docs/TASKS.md`「美工轨通则」：素材必须自制或 CC0 / 可商用授权；每件交付在此登记（文件名、来源、作者、许可）。缺登记视为未验收。

| 文件 | 来源 | 作者 | 许可 | 备注 |
| --- | --- | --- | --- | --- |
| `docs/art/style-guide.md` | 自制（P-01 视觉规范初稿） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 文本规范 |
| `docs/art/palette.png` | 自制（由 `docs/art/tools/build_palette.py` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 16 色色板预览图；右下「设计稿归并预览」源自产品负责人手绘设计稿（2026-12-23，项目自有），仅作内部评审用 |
| `docs/art/tools/build_palette.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 palette.png 的脚本；字体引用系统已装微软雅黑/Consolas（不随仓库分发） |
| `docs/art/reference-notes.md` | 自制（文字说明） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 说明本地 `ref/` 参考图（产品负责人提供、不入库、不随包分发、仅作方向参考） |
| `docs/art/p02-concept-sheet.png` | 自制（由 `docs/art/tools/build_p02_concept.py` 生成） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 概念评审稿：6 组五维组合；纯像素程序化生成（网格数据 + 程序化服装），未使用参考图像素，未引入外链素材 |
| `docs/art/p02-spec.md` | 自制（文字草案） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 分层与接口草案（已审核通过 v1.0，2026-12-24） |
| `docs/art/tools/build_p02_concept.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | 生成 p02-concept-sheet.png 并输出自检断言；字体引用系统已装微软雅黑/Consolas（不随仓库分发） |
| `docs/art/tools/build_p02_assets.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 量产脚本：按 p02-spec 写 28 张分层 PNG（32×32、16 色、alpha 0/255）；本轮只试跑到临时目录 |
| `docs/art/tools/check_assets.py` | 自制（Python + Pillow 脚本） | 像素美术师（AI 助手，Orca 项目） | 项目原创，随仓库 MIT 许可分发 | P-02 量产验收脚本：文件集/规格/bbox/叠放等价/384 全量组合校验 |

> 正式素材（P-02…P-07）交付时逐件在下方追加。
