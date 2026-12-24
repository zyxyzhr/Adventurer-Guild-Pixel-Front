"""P-02 v2 标准角色 R1C1（human-adventurer）复现脚本。

输入：ref/characters-final-sheet-20261224.png（gitignored，仅本地参考）
输出（--out，默认 docs/art/p02-v2/standard_preedit）：
  - <name>_preedit.png        40x56 RGBA 1x（Pixelorama 编辑前的分层合成）
  - <name>_preedit_2x.png     80x112 NEAREST
  - <name>_preedit.pxo        Pixelorama v1.2.5 pxo_version 8，5 层
  - <name>_preedit_compare.png 与定稿裁切对照板（<=300 KB）
  - meta.json

流程：脚本只生成 preedit；随后在 Pixelorama 中打开 .pxo，选「高光」层，
吸管取 ivory，铅笔在 (13,30)/(27,32) 补 2 px，Ctrl+S 保存，再用 CLI 导出 1x/2x。
这里刻意不自动写入库的最终文件（最终 .png/.pxo 为 Pixelorama 保存/导出版）。
"""
import argparse, hashlib, json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pack_p02v2_pxo import build_pxo

REF = ROOT / "ref" / "characters-final-sheet-20261224.png"
W, H = 40, 56
ROWS, COLS = 50, 26
OX, OY = 7, 5
AB = (11.15, 11.16, 290.0, 548.8)          # attached crop (301x560) 中角色 bbox
OB = (76, 33, 226, 322)                     # 定稿 sheet 中 R1C1 bbox
LAYERS = [("line", "线稿"), ("base", "底色"), ("shade", "阴影"), ("hi", "高光"), ("prop", "道具")]
INK = np.array([8, 6, 6], np.uint8)
IVORY = np.array([0xEE, 0xDF, 0xCD], np.uint8)
NAME = "p02v2_r1c1_human-adventurer"


def sample_target():
    ref = Image.open(REF)
    att = ref.convert("RGB").crop((70, 27, 232, 328)).resize((301, 560), Image.LANCZOS)
    A = np.asarray(att).astype(float)
    R = np.asarray(ref)
    ax0, ay0, ax1, ay1 = AB
    cw, ch = (ax1 - ax0) / COLS, (ay1 - ay0) / ROWS
    rgb = np.zeros((ROWS, COLS, 3))
    mask = np.zeros((ROWS, COLS), bool)
    ox0, oy0, ox1, oy1 = OB
    for r in range(ROWS):
        for c in range(COLS):
            xc = ax0 + (c + 0.5) * cw
            yc = ay0 + (r + 0.5) * ch
            p = A[int(yc) - 2:int(yc) + 3, int(xc) - 2:int(xc) + 3].reshape(-1, 3)
            rgb[r, c] = np.median(p, 0)
            ox = ox0 + (c + 0.2) * (ox1 - ox0) / COLS
            ox2 = ox0 + (c + 0.8) * (ox1 - ox0) / COLS
            oy = oy0 + (r + 0.2) * (oy1 - oy0) / ROWS
            oy2 = oy0 + (r + 0.8) * (oy1 - oy0) / ROWS
            mask[r, c] = R[int(oy):int(oy2) + 1, int(ox):int(ox2) + 1, 3].max() > 200
    return rgb, mask, att


def kmeans(pts, k, seed=5):
    rng = np.random.default_rng(seed)
    C = pts[rng.choice(len(pts), k, replace=False)].astype(float)
    for _ in range(60):
        lab = ((pts[:, None, :] - C[None, :, :]) ** 2).sum(2).argmin(1)
        for j in range(k):
            if (lab == j).any():
                C[j] = pts[lab == j].mean(0)
    lum = C @ np.array([0.299, 0.587, 0.114])
    return C[np.argsort(lum)]


def build_grid():
    rgb, mask, att = sample_target()
    pad = np.pad(mask, 1)
    nb = pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:]
    bd = mask & ~nb
    C = kmeans(rgb[mask & ~bd], 22, seed=5)
    Cq = np.clip(C, 0, 255).round().astype(np.uint8)
    idx = ((rgb[:, :, None, :] - C[None, None, :, :]) ** 2).sum(3).argmin(2)
    col = np.zeros((ROWS, COLS, 3), np.uint8)
    col[mask] = Cq[idx[mask]]
    col[bd] = INK
    for r in range(ROWS):
        for c in range(COLS):
            if not mask[r, c] or bd[r, c]:
                continue
            R, G, Bv = rgb[r, c]
            if r >= 21 and R > 218 and (R - G) < 24 and Bv > 170:
                col[r, c] = IVORY
    return col, mask, bd, rgb, att


def build_layers(col, mask, bd):
    lum = col @ np.array([0.299, 0.587, 0.114])
    lum[~mask] = 0
    lay = np.full((ROWS, COLS), "", dtype=object); lay[~mask] = None
    line = bd | (mask & (lum < 20))
    prop = np.zeros((ROWS, COLS), bool)
    for r in range(ROWS):
        for c in range(COLS):
            if not mask[r, c] or line[r, c]:
                continue
            R, G, Bv = [int(v) for v in col[r, c]]
            is_belt = (29 <= r <= 34) and (4 <= c <= 21) and (R > Bv + 12)
            is_buckle = (29 <= r <= 34) and (9 <= c <= 15) and (R > 120 and G > 80)
            is_strap = (21 <= r <= 30) and (5 <= c <= 8 or c in (16, 17, 18)) and (R > Bv + 12) and R < 200
            is_bracer = (25 <= r <= 35) and (c <= 4 or c >= 21) and (R > Bv + 10) and R > 55
            is_tail = (34 <= r <= 42) and (c <= 8 or c >= 17) and min(R, G, Bv) > 120
            prop[r, c] = is_belt or is_buckle or is_strap or is_bracer or is_tail
    rest = mask & ~line & ~prop
    vals = np.sort(lum[rest]); n = len(vals)
    lo = vals[int(0.36 * n)]; hi = vals[int(0.85 * n)]
    for r in range(ROWS):
        for c in range(COLS):
            if not mask[r, c]:
                continue
            if line[r, c]: lay[r, c] = "line"
            elif prop[r, c]: lay[r, c] = "prop"
            elif lum[r, c] <= lo: lay[r, c] = "shade"
            elif lum[r, c] >= hi: lay[r, c] = "hi"
            else: lay[r, c] = "base"
    comp = np.zeros((H, W, 4), np.uint8)
    limgs = {k: np.zeros((H, W, 4), np.uint8) for k, _ in LAYERS}
    for r in range(ROWS):
        for c in range(COLS):
            if not mask[r, c]:
                continue
            x, y = OX + c, OY + r
            comp[y, x, :3] = col[r, c]; comp[y, x, 3] = 255
            limgs[lay[r, c]][y, x, :3] = col[r, c]; limgs[lay[r, c]][y, x, 3] = 255
    return comp, limgs


def palette_of(comp):
    px = comp[comp[..., 3] > 0][:, :3]
    cols = sorted({tuple(int(v) for v in p) for p in px}, key=lambda c: (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114, c))
    return ["#%02X%02X%02X" % c for c in cols]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "docs/art/p02-v2/standard_preedit"))
    args = ap.parse_args()
    out = Path(args.out); out.mkdir(parents=True, exist_ok=True)
    if not REF.exists():
        sys.exit(f"missing ref (gitignored): {REF}")
    col, mask, bd, rgb, att = build_grid()
    comp, limgs = build_layers(col, mask, bd)
    acc = np.zeros((H, W, 4), np.uint8)
    for k, _ in LAYERS:
        a = limgs[k]; m = a[..., 3] > 0
        acc[m, :3] = a[m, :3]; acc[m, 3] = 255
    assert np.array_equal(acc, comp)
    im = Image.fromarray(comp, "RGBA")
    im.save(out / f"{NAME}_preedit.png")
    im.resize((W * 2, H * 2), Image.NEAREST).save(out / f"{NAME}_preedit_2x.png")
    lp = [(ln, Image.fromarray(limgs[k], "RGBA")) for k, ln in LAYERS]
    build_pxo(lp, out / f"{NAME}_preedit.pxo", NAME)
    t = att.crop((11, 11, 290, 549)).resize((208, 400), Image.LANCZOS)
    bg = Image.new("RGBA", (W, H), (31, 23, 17, 255)); bg.alpha_composite(im)
    board = Image.new("RGB", (920, 500), (24, 21, 32)); d = ImageDraw.Draw(board)
    board.paste(t, (20, 56))
    board.paste(bg.convert("RGB").crop((OX, OY, OX + COLS, OY + ROWS)).resize((208, 400), Image.NEAREST), (260, 56))
    board.paste(bg.convert("RGB").resize((320, 448), Image.NEAREST), (520, 30))
    d.text((20, 26), "TARGET (owner attachment)", fill=(244, 224, 200))
    d.text((260, 26), "REDRAW 1x (26x50 on 40x56)", fill=(244, 224, 200))
    d.text((520, 12), "8x nearest (40x56 canvas)", fill=(244, 224, 200))
    d.text((20, 472), f"{len(palette_of(comp))} colors | alpha 0/255 | bbox {im.getbbox()} | anchor (20,55)", fill=(207, 211, 220))
    board.save(out / f"{NAME}_preedit_compare.png", optimize=True)
    meta = {
        "name": NAME, "size": [W, H], "grid": [COLS, ROWS], "offset": [OX, OY], "anchor": [20, 55],
        "colors": len(palette_of(comp)), "palette_preedit": palette_of(comp), "bbox": im.getbbox(),
        "layers": {ln: int((limgs[k][..., 3] > 0).sum()) for k, ln in LAYERS},
        "note": "preedit output: Pixelorama manual edit adds ivory at (13,30),(27,32) on hi layer; see library final .pxo",
    }
    (out / "meta_preedit.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps(meta, ensure_ascii=False))


if __name__ == "__main__":
    main()
