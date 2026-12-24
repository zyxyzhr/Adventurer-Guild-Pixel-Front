"""P-02 分层素材量产脚本：把 28 张分层 PNG 写到目标目录。

用法（仓库根目录）：
    python docs/art/tools/build_p02_assets.py --out src/assets/characters   # 量产（art/p-02-assets 分支）
    python docs/art/tools/build_p02_assets.py --out <临时目录>              # 试跑（--dump）
    python docs/art/tools/build_p02_assets.py --list                        # 只列清单不写盘

产物（32×32 RGBA、透明底、16 色、alpha 仅 0/255，不生成 manifest.json）：
    base/base_{gender}_{race}.png      8 = gender(2) × race(4)（肤色烘焙）
    outfit/outfit_{outfit}_{gender}.png 8 = outfit(4) × gender(2)
    race/race_{race}.png               4（race_human 全透明占位）
    hair/hair_{hair}.png               4
    detail/detail_eyes.png             1
    job/job_{job}.png                  3

图层顺序（已审核，D-010 / p02-spec v1.0）：Base → Outfit → Race → Hair → Detail → Job。
描边：各层自带 1px 01 墨黑外轮廓；Base 全外扩；Outfit 按自身性别基座排除；
      共享层（Race / Hair / Detail / Job）排除「男女基座交集」，保证同一张 PNG 在两种性别上轮廓完整。
"""

from __future__ import annotations

import argparse
import importlib.util
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("build_p02_concept", os.path.join(HERE, "build_p02_concept.py"))
C = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(C)


def _render(cells: dict[tuple[int, int], str], outline: set[tuple[int, int]]) -> Image.Image:
    """把 token 网格 + 描边格画成 32×32 RGBA。"""
    im = Image.new("RGBA", (C.CW, C.CH), (0, 0, 0, 0))
    px = im.load()
    for (r, c), tok in cells.items():
        if not (0 <= r < C.CH and 0 <= c < C.CW):
            continue
        hx = C.IDX_HEX[tok]
        px[c + C.OX, r + C.OY] = (int(hx[1:3], 16), int(hx[3:5], 16), int(hx[5:7], 16), 255)
    for (r, c) in outline:
        if not (0 <= r < C.CH and 0 <= c < C.CW):
            continue
        hx = C.IDX_HEX["01"]
        px[c + C.OX, r + C.OY] = (int(hx[1:3], 16), int(hx[3:5], 16), int(hx[5:7], 16), 255)
    return im


def _resolve(cells: dict[tuple[int, int], str], look: dict[str, str]) -> dict[tuple[int, int], str]:
    return {(r, c): C.resolve_symbol(sym, look) for (r, c), sym in cells.items()}


def _with_outline(cells: dict[tuple[int, int], str], exclude: set[tuple[int, int]]) -> tuple[dict, set]:
    outline = C.layer_outline(set(cells), exclude) if exclude is not None else C.layer_outline(set(cells), set())
    outline = {(r, c) for (r, c) in outline if 0 <= r < C.CH and 0 <= c < C.CW}
    return cells, outline


def build_layers() -> list[tuple[str, Image.Image]]:
    """返回 [(相对路径, 32×32 RGBA 图)]，共 28 张。"""
    out: list[tuple[str, Image.Image]] = []

    # 1) Base 8 张：gender × race（肤色烘焙）
    for gender in ("male", "female"):
        base_cells = C.BASE_M if gender == "male" else C.BASE_F
        for race in ("human", "elf", "dwarf", "orc"):
            look = {"gender": gender, "race": race, "hair": "short", "outfit": "tunic", "job": "swordsman"}
            cells = _resolve(base_cells, look)                      # S/s → 该种族肤色
            _, outline = _with_outline(cells, set())                # 无排除 → 全外扩
            out.append((f"base/base_{gender}_{race}.png", _render(cells, outline)))

    # 2) Outfit 8 张：outfit × gender
    for outfit in ("tunic", "leather", "robe", "plate"):
        for gender in ("male", "female"):
            look = {"gender": gender, "race": "human", "hair": "short", "outfit": outfit, "job": "swordsman"}
            cells = _resolve(C.paint_outfit(gender, outfit), look)
            _, outline = _with_outline(cells, C.body_mask(gender))  # 按自身性别基座排除
            out.append((f"outfit/outfit_{outfit}_{gender}.png", _render(cells, outline)))

    # 3) Race 4 张：race（human 全透明占位）
    for race in ("human", "elf", "dwarf", "orc"):
        # 种族特征里的 S/s 取该种族自身肤色（如精灵尖耳 02 象牙）；X/x 为矮人胡须 06/12，I 为獠牙 02
        look = {"gender": "male", "race": race, "hair": "short", "outfit": "tunic", "job": "swordsman"}
        raw = C.RACE_GRIDS[race]
        cells = _resolve(raw, look) if raw else {}
        _, outline = _with_outline(cells, C.STABLE_BODY) if cells else (cells, set())
        out.append((f"race/race_{race}.png", _render(cells, outline)))

    # 4) Hair 4 张
    for hair in ("short", "long", "ponytail", "buzz"):
        look = {"gender": "male", "race": "human", "hair": hair, "outfit": "tunic", "job": "swordsman"}
        cells = _resolve(C.HAIR_GRIDS[hair], look)                  # H/h/g → 该发型发色
        _, outline = _with_outline(cells, C.STABLE_BODY)
        out.append((f"hair/hair_{hair}.png", _render(cells, outline)))

    # 5) Detail 1 张（通用眼睛，无描边）
    look = {"gender": "male", "race": "human", "hair": "short", "outfit": "tunic", "job": "swordsman"}
    cells = _resolve(C.DETAIL, look)
    _, outline = _with_outline(cells, C.STABLE_BODY)
    out.append(("detail/detail_eyes.png", _render(cells, outline)))

    # 6) Job 3 张
    for job in ("swordsman", "mage", "ranger"):
        look = {"gender": "male", "race": "human", "hair": "short", "outfit": "tunic", "job": job}
        cells = _resolve(C.JOB_GRIDS[job], look)
        _, outline = _with_outline(cells, C.STABLE_BODY)
        out.append((f"job/job_{job}.png", _render(cells, outline)))

    return out


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", help="输出目录（量产：src/assets/characters；试跑：临时目录）")
    ap.add_argument("--list", action="store_true", help="只打印清单")
    args = ap.parse_args(argv)

    layers = build_layers()
    assert len(layers) == 28, len(layers)
    total = 0
    for rel, im in layers:
        if args.out and not args.list:
            path = os.path.join(args.out, rel)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            im.save(path, "PNG", optimize=True)
            size = os.path.getsize(path)
        else:
            from io import BytesIO

            buf = BytesIO()
            im.save(buf, "PNG", optimize=True)
            size = len(buf.getvalue())
        total += size
        print(f"{rel:<34} {size:>5} B")
    print(f"TOTAL 28 files, {total} B" + ("" if args.list or not args.out else f" -> {args.out}"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
