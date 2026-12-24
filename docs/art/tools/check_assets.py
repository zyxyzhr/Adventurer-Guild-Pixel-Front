"""P-02 分层素材验收脚本：检查 28 张分层 PNG 是否满足已审核接口（p02-spec v1.0）。

用法（仓库根目录）：
    python docs/art/tools/check_assets.py src/assets/characters
    python docs/art/tools/check_assets.py <临时目录>            # 试跑

检查项（任一失败 → 退出码 1）：
  A. 文件集：恰好 28 张、命名/目录与 p02-spec §2 一致（无缺、无多、无 manifest.json 之类的多余文件）
  B. 规格：每张 32×32、RGBA、alpha ⊆ {0,255}、颜色 ⊆ 16 色、单张 ≤ 2 KB
  C. bbox：非 Job 层不透明像素 ⊆ x 6…24 / y 0…30；Job 层 ⊆ x 6…27 / y 0…31；race_human 全透明
  D. 叠放等价：6 组概念稿组合按 Base→Outfit→Race→Hair→Detail→Job 叠放，与 build_p02_concept.compose() 结果逐像素一致
  E. 全量组合：384 组合都能按 id 取到 6 张并叠出非空、色板内、bbox 合规的合成结果
"""

from __future__ import annotations

import importlib.util
import os
import sys

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location("build_p02_concept", os.path.join(HERE, "build_p02_concept.py"))
C = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(C)

EXPECTED = (
    [f"base/base_{g}_{r}.png" for g in ("male", "female") for r in ("human", "elf", "dwarf", "orc")]
    + [f"outfit/outfit_{o}_{g}.png" for o in ("tunic", "leather", "robe", "plate") for g in ("male", "female")]
    + [f"race/race_{r}.png" for r in ("human", "elf", "dwarf", "orc")]
    + [f"hair/hair_{h}.png" for h in ("short", "long", "ponytail", "buzz")]
    + ["detail/detail_eyes.png"]
    + [f"job/job_{j}.png" for j in ("swordsman", "mage", "ranger")]
)
PALETTE = set(C.IDX_HEX.values())
MAX_BYTES = 2048


def load_layers(root: str) -> dict[str, Image.Image]:
    return {rel: Image.open(os.path.join(root, rel)).convert("RGBA") for rel in EXPECTED}


def px_of(im: Image.Image) -> dict[tuple[int, int], str]:
    """画布坐标 (x,y) → hex（仅不透明像素）。"""
    out = {}
    w, h = im.size
    px = im.load()
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 255:
                out[(x, y)] = "#%02X%02X%02X" % (r, g, b)
    return out


def main(argv: list[str]) -> int:
    if not argv:
        print("usage: check_assets.py <dir>")
        return 2
    root = argv[0]
    errors: list[str] = []

    # ---- A. 文件集 ----
    found = []
    for dp, _, fns in os.walk(root):
        for fn in fns:
            rel = os.path.relpath(os.path.join(dp, fn), root).replace("\\", "/")
            found.append(rel)
    extra = sorted(set(found) - set(EXPECTED))
    missing = sorted(set(EXPECTED) - set(found))
    if extra:
        errors.append(f"多余文件: {extra}")
    if missing:
        errors.append(f"缺失文件: {missing}")
    if errors:
        print("FAIL\n" + "\n".join(errors))
        return 1

    # ---- B/C. 规格 + bbox ----
    stats = {"max_size": 0, "sizes": {}, "bbox_non_job": None, "bbox_job": None, "colors": set()}
    for rel in EXPECTED:
        path = os.path.join(root, rel)
        size = os.path.getsize(path)
        stats["sizes"][rel] = size
        stats["max_size"] = max(stats["max_size"], size)
        if size > MAX_BYTES:
            errors.append(f"{rel}: {size} B > {MAX_BYTES} B")
        im = Image.open(path)
        if im.size != (C.CW, C.CH):
            errors.append(f"{rel}: size {im.size} != 32×32")
            continue
        if im.mode != "RGBA":
            errors.append(f"{rel}: mode {im.mode} != RGBA")
        im = im.convert("RGBA")
        alphas = {p[3] for p in im.getdata()}
        if not alphas <= {0, 255}:
            errors.append(f"{rel}: alpha {sorted(alphas)}")
        pxa = px_of(im)
        off = {hx for hx in pxa.values() if hx not in PALETTE}
        if off:
            errors.append(f"{rel}: 板外色 {sorted(off)}")
        stats["colors"].update(pxa.values())
        if rel == "race/race_human.png":
            if pxa:
                errors.append("race_human.png 应为全透明")
            continue
        if not pxa:
            errors.append(f"{rel}: 空图")
            continue
        xs = [x for x, _ in pxa]
        ys = [y for _, y in pxa]
        bb = (min(xs), min(ys), max(xs), max(ys))
        if rel.startswith("job/"):
            if not (bb[0] >= 6 and bb[2] <= 27 and bb[1] >= 0 and bb[3] <= 31):
                errors.append(f"{rel}: Job bbox {bb} 越界（限 x 6…27 / y 0…31）")
            j = stats["bbox_job"]
            stats["bbox_job"] = bb if j is None else (min(j[0], bb[0]), min(j[1], bb[1]), max(j[2], bb[2]), max(j[3], bb[3]))
        else:
            if not (bb[0] >= 6 and bb[2] <= 24 and bb[1] >= 0 and bb[3] <= 30):
                errors.append(f"{rel}: bbox {bb} 超出 19×31（x 6…24 / y 0…30）")
            n = stats["bbox_non_job"]
            stats["bbox_non_job"] = bb if n is None else (min(n[0], bb[0]), min(n[1], bb[1]), max(n[2], bb[2]), max(n[3], bb[3]))

    # ---- D. 叠放等价（6 组概念稿组合）----
    layers = load_layers(root)
    ORDER = ["base", "outfit", "race", "hair", "detail", "job"]

    def stack(look: dict) -> dict[tuple[int, int], str]:
        files = {
            "base": f"base/base_{look['gender']}_{look['race']}.png",
            "outfit": f"outfit/outfit_{look['outfit']}_{look['gender']}.png",
            "race": f"race/race_{look['race']}.png",
            "hair": f"hair/hair_{look['hair']}.png",
            "detail": "detail/detail_eyes.png",
            "job": f"job/job_{look['job']}.png",
        }
        canvas: dict[tuple[int, int], str] = {}
        for name in ORDER:
            canvas.update(px_of(layers[files[name]]))
        return canvas

    eq_ok = 0
    for look in C.COMBOS:
        want = {((c + C.OX), (r + C.OY)): C.IDX_HEX[tok] for (r, c), tok in C.compose(look)[0].items()}
        got = stack(look)
        if got != want:
            diff = sorted(set(got.items()) ^ set(want.items()))
            errors.append(f"叠放不等价 {look}: {len(diff)} 处差异，例 {diff[:4]}")
        else:
            eq_ok += 1

    # ---- E. 全量 384 组合 ----
    combos = 0
    bad = 0
    for g in ("male", "female"):
        for r in ("human", "elf", "dwarf", "orc"):
            for h in ("short", "long", "ponytail", "buzz"):
                for o in ("tunic", "leather", "robe", "plate"):
                    for j in ("swordsman", "mage", "ranger"):
                        combos += 1
                        look = {"gender": g, "race": r, "hair": h, "outfit": o, "job": j}
                        c = stack(look)
                        if not c or any(hx not in PALETTE for hx in c.values()):
                            bad += 1
    if combos != 384 or bad:
        errors.append(f"全量组合检查: combos={combos}, bad={bad}")

    print(f"files: {len(found)}/{len(EXPECTED)}  OK")
    print(f"max file size: {stats['max_size']} B (limit {MAX_BYTES})")
    print(f"colors used (union): {len(stats['colors'])} / 16")
    print(f"bbox non-job union: x {stats['bbox_non_job'][0]}…{stats['bbox_non_job'][2]} / y {stats['bbox_non_job'][1]}…{stats['bbox_non_job'][3]}")
    print(f"bbox job union:     x {stats['bbox_job'][0]}…{stats['bbox_job'][2]} / y {stats['bbox_job'][1]}…{stats['bbox_job'][3]}")
    print(f"stack equivalence: {eq_ok}/6 concept combos")
    print(f"all combos stacked: {combos} (bad {bad})")
    if errors:
        print("FAIL\n" + "\n".join(errors))
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
