"""P-02 概念评审稿生成器：6 组五维组合的分层像素角色 + 评审板。

输出：
    docs/art/p02-concept-sheet.png   （评审板，1200×900）
    （可选）--dump <dir>            把 6 张 32×32 合成图与分层图层导出到临时目录，供自检

运行（仓库根目录）：
    python docs/art/tools/build_p02_concept.py
    python docs/art/tools/build_p02_concept.py --dump C:/.../scratch/p02

设计约定（与 docs/art/style-guide.md v1.0 / docs/art/p02-spec.md 一致）：
- 画布 32×32；角色网格 19 列 × 31 行（列 c ↔ 画布 x = c + 6，行 r ↔ 画布 y = r）。
- 16 色色板；alpha 仅 0/255。
- 图层顺序：Base → Outfit → Race → Hair → Detail → Job。
- 描边：各层自带 1px 01 墨黑外轮廓，且只描在「超出身体基座 silhouette」的邻格上
  （身体轮廓由 Base 层负责；层间不描边，靠色块对比区分）。
- 武器（Job 层）允许超出 19×31 有效轮廓，限 x ≤ 27、y ≥ 0、32×32 画布内（D-009 Q4）。
"""

from __future__ import annotations

import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "p02-concept-sheet.png"))

W, H = 19, 31  # 角色网格（列 0..18，行 0..30）
CW, CH = 32, 32  # 画布
OX, OY = 6, 0  # 网格在画布中的偏移：x = c + 6, y = r

# 16 色色板（与 docs/art/style-guide.md §1 一致）
PAL = [
    ("01", "ink", "#1F1A24"),
    ("02", "ivory", "#F4E0C8"),
    ("03", "sand", "#F0C08A"),
    ("04", "tan", "#E2A675"),
    ("05", "moss", "#9CBB72"),
    ("06", "chestnut", "#7A4A24"),
    ("07", "silver", "#CFD3DC"),
    ("08", "gold", "#E0C04A"),
    ("09", "tunic", "#5B7F4A"),
    ("10", "tunicDark", "#3F5C34"),
    ("11", "leather", "#96603A"),
    ("12", "leatherDark", "#6D4426"),
    ("13", "robe", "#6A58A0"),
    ("14", "robeDark", "#463A70"),
    ("15", "plateDark", "#69727E"),
    ("16", "spark", "#7FD6FF"),
]
IDX_HEX = {idx: hx for idx, _, hx in PAL}
TOKEN_HEX = {tok: hx for _, tok, hx in PAL}

# 五维词表（与 src/domain/profile.ts 的 id 一致）
LABEL = {
    "gender": {"male": "男", "female": "女"},
    "race": {"human": "人类", "elf": "精灵", "dwarf": "矮人", "orc": "兽人"},
    "hair": {"short": "短发", "long": "长发", "ponytail": "马尾", "buzz": "圆寸"},
    "outfit": {"tunic": "布衣", "leather": "皮甲", "robe": "法袍", "plate": "轻铠"},
    "job": {"swordsman": "剑士", "mage": "法师", "ranger": "游侠"},
}

# 肤色：main / shadow（P-01 §4.2：暗部统一 04，兽人用 10）
SKIN = {
    "human": ("03", "04"),
    "elf": ("02", "04"),
    "dwarf": ("04", "04"),
    "orc": ("05", "10"),
}
# 发色：main / dark
HAIR = {
    "short": ("06", "12"),
    "long": ("01", "01"),
    "ponytail": ("07", "15"),
    "buzz": ("08", "06"),
}
# 服饰：main / dark
OUTFIT = {
    "tunic": ("09", "10"),
    "leather": ("11", "12"),
    "robe": ("13", "14"),
    "plate": ("07", "15"),
}


def grid(rows: list[str]) -> dict[tuple[int, int], str]:
    assert len(rows) == H, f"rows={len(rows)}"
    cells: dict[tuple[int, int], str] = {}
    for r, row in enumerate(rows):
        assert len(row) == W, f"row {r} len={len(row)}: {row!r}"
        for c, ch in enumerate(row):
            if ch != ".":
                cells[(r, c)] = ch
    return cells


# ---------------------------------------------------------------------------
# Base：身体基座（男 / 女）
# ---------------------------------------------------------------------------
def mk(*parts) -> str:
    """mk(('.', 6), ('S', 7), ('.', 6)) -> 19 字符行"""
    out = "".join(ch * n for ch, n in parts)
    assert len(out) == W, f"len={len(out)}: {out!r}"
    return out


_DOT = ("(DOT)", 1)  # 占位，不使用

BASE_HEAD_ROWS = [
    mk((".", W)) for _ in range(3)
] + [
    mk((".", 6), ("S", 7), (".", 6)),   # 3 头顶
    mk((".", 5), ("S", 9), (".", 5)),   # 4
    mk((".", 5), ("S", 9), (".", 5)),   # 5
    mk((".", 5), ("S", 9), (".", 5)),   # 6
    mk((".", 5), ("S", 9), (".", 5)),   # 7
    mk((".", 4), ("s", 1), ("S", 9), ("s", 1), (".", 4)),  # 8 耳
    mk((".", 4), ("s", 1), ("S", 9), ("s", 1), (".", 4)),  # 9 耳
    mk((".", 5), ("S", 9), (".", 5)),   # 10
    mk((".", 5), ("S", 9), (".", 5)),   # 11
    mk((".", 5), ("S", 9), (".", 5)),   # 12
    mk((".", 6), ("S", 7), (".", 6)),   # 13 下巴
    mk((".", 8), ("S", 3), (".", 8)),   # 14 脖子
]

BASE_M_BODY_ROWS = [
    mk((".", 3), ("S", 13), (".", 3)),                          # 15 肩
    mk((".", 2), ("S", 15), (".", 2)),                          # 16
] + [mk((".", 2), ("s", 1), ("S", 13), ("s", 1), (".", 2)) for _ in range(17, 23)] + [
    mk((".", 5), ("S", 4), (".", 1), ("S", 4), (".", 5)),       # 23..26 腿
    mk((".", 5), ("S", 4), (".", 1), ("S", 4), (".", 5)),
    mk((".", 5), ("S", 4), (".", 1), ("S", 4), (".", 5)),
    mk((".", 5), ("S", 4), (".", 1), ("S", 4), (".", 5)),
    mk((".", 4), ("S", 5), (".", 1), ("S", 5), (".", 4)),       # 27 靴
    mk((".", 4), ("s", 1), ("S", 4), (".", 1), ("s", 1), ("S", 4), (".", 4)),  # 28
    mk((".", 4), ("s", 1), ("S", 4), (".", 1), ("s", 1), ("S", 4), (".", 4)),  # 29
    mk((".", W)),                                               # 30 空（描边行）
]

BASE_F_BODY_ROWS = [
    mk((".", 4), ("S", 11), (".", 4)),                          # 15 肩
    mk((".", 3), ("S", 13), (".", 3)),                          # 16
] + [mk((".", 3), ("s", 1), ("S", 11), ("s", 1), (".", 3)) for _ in range(17, 23)] + [
    mk((".", 5), ("S", 3), (".", 3), ("S", 3), (".", 5)),       # 23..26 腿
    mk((".", 5), ("S", 3), (".", 3), ("S", 3), (".", 5)),
    mk((".", 5), ("S", 3), (".", 3), ("S", 3), (".", 5)),
    mk((".", 5), ("S", 3), (".", 3), ("S", 3), (".", 5)),
    mk((".", 4), ("S", 4), (".", 3), ("S", 4), (".", 4)),       # 27 靴
    mk((".", 4), ("s", 1), ("S", 3), (".", 3), ("s", 1), ("S", 3), (".", 4)),  # 28
    mk((".", 4), ("s", 1), ("S", 3), (".", 3), ("s", 1), ("S", 3), (".", 4)),  # 29
    mk((".", W)),                                               # 30
]

BASE_M = grid(BASE_HEAD_ROWS + BASE_M_BODY_ROWS)
BASE_F = grid(BASE_HEAD_ROWS + BASE_F_BODY_ROWS)
STABLE_BODY = set(BASE_M) & set(BASE_F)


# ---------------------------------------------------------------------------
# 发型：H 主色 / h 暗色（g 发圈 08 金）
# ---------------------------------------------------------------------------
def _row(cells: dict[int, str], spec: str) -> dict[int, str]:
    """spec: 'H:6-12' / 'h:15' / 'g:15' 之类，逗号分隔。"""
    for part in spec.split(","):
        ch, rng = part.split(":")
        if "-" in rng:
            a, b = rng.split("-")
            for c in range(int(a), int(b) + 1):
                cells[c] = ch
        else:
            cells[int(rng)] = ch
    return cells


def make_hair(spec: dict[int, str]) -> dict[tuple[int, int], str]:
    out: dict[tuple[int, int], str] = {}
    for r, s in spec.items():
        for c, ch in _row({}, s).items():
            out[(r, c)] = ch
    return out


HAIR_GRIDS = {
    # 短发：蓬松头盖 + 齐刘海（两处缺口露额）+ 两侧鬓角到第 7 行
    "short": make_hair({
        1: "H:6-12",
        2: "H:5-13",
        3: "H:4-14",
        4: "H:3-15",
        5: "H:3-15",
        6: "H:2-16",
        7: "H:2-16",
        8: "H:5-6,H:8-10,H:12-13,h:2,h:16",
        9: "h:15",
    }),
    # 长发：头盖同短发 + 刘海；两侧长发（耳后 1px 起，垂到肩下第 16 行）
    "long": make_hair({
        1: "H:6-12",
        2: "H:5-13",
        3: "H:4-14",
        4: "H:3-15",
        5: "H:3-15",
        6: "H:2-16",
        7: "H:2-16",
        8: "H:5-6,H:8-10,H:12-13,H:2,H:16",
        9: "H:2,H:16",
        10: "H:2-3,H:15-16",
        11: "H:2-3,H:15-16",
        12: "H:2-3,H:15-16",
        13: "H:2-3,H:15-16",
        14: "H:1-3,H:15-17",
        15: "H:1-3,H:15-17",
        16: "H:3,H:15",
    }),
    # 马尾：头盖同短发 + 左侧高马尾（第 3–12 行，发圈第 3 行第 3 列）——放左侧，避让右手武器
    "ponytail": make_hair({
        1: "H:6-12",
        2: "H:5-13",
        3: "g:3,H:1-2,H:4-14",
        4: "H:1-2,H:3-15",
        5: "H:1-2,H:3-15",
        6: "H:1,H:2-16",
        7: "H:1,H:2-16",
        8: "H:5-6,H:8-10,H:12-13,H:1-2",
        9: "H:1-2",
        10: "H:1-2",
        11: "H:1-2",
        12: "H:2",
    }),
    # 圆寸：贴头皮的短发壳（第 2–4 行）+ 1px 鬓角
    "buzz": make_hair({
        2: "H:6-12",
        3: "H:5-13",
        4: "H:4-14",
        5: "h:4,h:14",
        6: "h:4,h:14",
    }),
}


# ---------------------------------------------------------------------------
# Race：种族特征（elf 尖耳 / dwarf 胡须 / orc 獠牙）
# ---------------------------------------------------------------------------
RACE_GRIDS = {
    "human": {},
    "elf": {
        (8, 3): "S", (9, 3): "S", (9, 4): "S",
        (8, 15): "S", (9, 14): "S", (9, 15): "S",
    },
    "dwarf": {
        **{(12, c): "X" for c in range(6, 13)},
        **{(13, c): "X" for c in range(5, 14)},
        **{(14, c): "X" for c in range(5, 14)},
        **{(15, c): "X" for c in range(6, 13)},
        **{(16, c): "x" for c in range(7, 12)},
        **{(17, c): "x" for c in range(8, 11)},
    },
    "orc": {
        (12, 8): "I", (12, 10): "I",
    },
}


# ---------------------------------------------------------------------------
# Outfit：程序化绘制（按性别基座区域上色 + 款式细节）
# ---------------------------------------------------------------------------
def _region(gender: str) -> dict:
    if gender == "male":
        return {
            "shoulder": (15, range(3, 16)),
            "torso": [(r, range(4, 15)) for r in range(16, 23)],
            "sleeve": [(r, range(2, 4)) for r in range(16, 22)]
            + [(r, range(15, 17)) for r in range(16, 22)],
            "hip": (22, range(4, 15)),
            "legs": [(r, range(5, 9)) for r in range(23, 27)]
            + [(r, range(10, 14)) for r in range(23, 27)],
            "boots": [(r, range(4, 9)) for r in range(27, 30)]
            + [(r, range(10, 15)) for r in range(27, 30)],
            "center": 9,
            "side_l": 4,
            "side_r": 14,
        }
    return {
        "shoulder": (15, range(4, 15)),
        "torso": [(r, range(5, 14)) for r in range(16, 23)],
        "sleeve": [(r, range(3, 5)) for r in range(16, 22)]
        + [(r, range(14, 16)) for r in range(16, 22)],
        "hip": (22, range(5, 14)),
        "legs": [(r, range(5, 8)) for r in range(23, 27)]
        + [(r, range(11, 14)) for r in range(23, 27)],
        "boots": [(r, range(4, 8)) for r in range(27, 30)]
        + [(r, range(11, 15)) for r in range(27, 30)],
        "center": 9,
        "side_l": 5,
        "side_r": 13,
    }


def paint_outfit(gender: str, outfit: str) -> dict[tuple[int, int], str]:
    rg = _region(gender)
    cells: dict[tuple[int, int], str] = {}

    def fill(rows, ch):
        for item in rows:
            if isinstance(item, tuple):
                r, cols = item
                for c in cols:
                    cells[(r, c)] = ch
            else:
                r, cols = item
                for c in cols:
                    cells[(r, c)] = ch

    def put(r, c, ch):
        cells[(r, c)] = ch

    if outfit == "tunic":
        fill([rg["shoulder"]], "M")
        fill(rg["torso"], "M")
        fill(rg["sleeve"], "M")
        # 右侧/底部暗部
        for r in range(16, 23):
            put(r, rg["side_r"], "D")
        for r, cols in rg["sleeve"]:
            if r == 21:
                for c in cols:
                    put(r, c, "D")
        # 腰带 + 金扣
        for c in rg["hip"][1]:
            put(22, c, "D")
        put(22, rg["center"], "G")
        # 裤子 / 靴
        fill(rg["legs"], "D")
        fill(rg["boots"], "D")
        for r, cols in rg["boots"]:
            if r == 27:
                for c in cols:
                    put(r, c, "M")

    elif outfit == "leather":
        fill([rg["shoulder"]], "D")  # 肩甲
        fill(rg["torso"], "M")
        fill(rg["sleeve"], "M")
        for r, cols in rg["sleeve"]:
            if r == 21:
                for c in cols:
                    put(r, c, "D")
        # 胸甲竖缝 + 侧暗
        for r in range(16, 22):
            put(r, 6 if gender == "male" else 7, "D")
            put(r, 12 if gender == "male" else 11, "D")
            put(r, rg["side_r"], "D")
        for c in rg["hip"][1]:
            put(22, c, "D")
        put(22, rg["center"], "G")
        fill(rg["legs"], "D")
        fill(rg["boots"], "D")
        for r, cols in rg["boots"]:
            if r == 27:
                for c in cols:
                    put(r, c, "M")

    elif outfit == "robe":
        fill([rg["shoulder"]], "M")
        fill(rg["torso"], "M")
        fill(rg["sleeve"], "M")
        for r, cols in rg["sleeve"]:
            if r == 21:
                for c in cols:
                    put(r, c, "D")
        # 胸口金扣 + 腰带
        put(16, rg["center"], "G")
        for c in rg["hip"][1]:
            put(22, c, "D")
        put(22, rg["center"], "G")
        # 袍摆：盖住腿（第 23–27 行），下摆外扩到 3..15
        for r in range(23, 28):
            lo, hi = (4, 14) if r <= 25 else (3, 15)
            for c in range(lo, hi + 1):
                put(r, c, "M")
        for r in range(23, 28):
            for c in (7, 11):
                put(r, c, "D")
        for c in range(3, 16):
            put(27, c, "D")
        # 露出的鞋
        for r, cols in rg["boots"]:
            if r >= 28:
                for c in cols:
                    put(r, c, "D")

    elif outfit == "plate":
        fill([rg["shoulder"]], "M")
        fill(rg["torso"], "M")
        fill(rg["sleeve"], "M")
        # 胸甲中缝 + 侧暗
        for r in range(16, 20):
            put(r, rg["side_r"], "D")
        for c in rg["shoulder"][1]:
            if c in (rg["side_l"], rg["side_r"]):
                put(15, c, "D")
        # 腰甲 + 腰带
        for c in rg["hip"][1]:
            put(21, c, "D")
            put(22, c, "D")
        put(22, rg["center"], "G")
        for r, cols in rg["sleeve"]:
            if r == 21:
                for c in cols:
                    put(r, c, "D")
        # 腿甲（主色）+ 靴（暗色）
        fill(rg["legs"], "M")
        for r, cols in rg["legs"]:
            if r == 26:
                for c in cols:
                    put(r, c, "D")
        fill(rg["boots"], "D")
        for r, cols in rg["boots"]:
            if r == 27:
                for c in cols:
                    put(r, c, "M")

    return cells


# ---------------------------------------------------------------------------
# Detail：眼睛（K = 01 墨黑）
# ---------------------------------------------------------------------------
DETAIL = {
    (10, 7): "K", (11, 7): "K",
    (10, 11): "K", (11, 11): "K",
}

# ---------------------------------------------------------------------------
# Job：武器（B 剑刃 07 / W 木 06 / w 木暗 12 / G 金 08 / C 魔法青 16 / I 象牙 02）
# ---------------------------------------------------------------------------
JOB_GRIDS = {
    # 剑士：右手竖剑（剑刃 2px 宽，第 5 行尖头，第 19 行护手，第 20–22 行握柄）
    "swordsman": {
        (5, 17): "B",
        **{(r, c): "B" for r in range(6, 19) for c in (17, 18)},
        **{(19, c): "G" for c in range(16, 20)},
        **{(r, 17): "W" for r in range(20, 23)},
        (22, 18): "w",
    },
    # 法师：右手法杖（2×2 宝珠 + 金托，第 6–29 行木杆）
    "mage": {
        (3, 17): "I", (3, 18): "C",
        (4, 17): "C", (4, 18): "C",
        (5, 17): "G", (5, 18): "G",
        **{(r, 17): "W" for r in range(6, 30)},
        **{(r, 18): "w" for r in range(6, 30)},
    },
    # 游侠：右手长弓（第 16 列弓弦，第 18–19 列弓臂，第 6–22 行）
    "ranger": {
        (6, 17): "W", (6, 18): "W",
        (7, 18): "W", (7, 19): "W",
        **{(r, 19): "W" for r in range(8, 21)},
        (21, 18): "W", (21, 19): "W",
        (22, 17): "W", (22, 18): "W",
        **{(r, 16): "I" for r in range(6, 23)},
    },
}


# ---------------------------------------------------------------------------
# 合成
# ---------------------------------------------------------------------------
def resolve_symbol(sym: str, look: dict[str, str]) -> str:
    """把图层符号解析为 palette token。"""
    skin_main, skin_shadow = SKIN[look["race"]]
    hair_main, hair_dark = HAIR[look["hair"]]
    out_main, out_dark = OUTFIT[look["outfit"]]
    table = {
        "S": skin_main, "s": skin_shadow,
        "H": hair_main, "h": hair_dark, "g": "08",
        "M": out_main, "D": out_dark,
        "X": "06", "x": "12",
        "K": "01", "O": "01",
        "B": "07", "W": "06", "w": "12", "G": "08", "C": "16", "I": "02",
    }
    return table[sym]


def body_mask(gender: str) -> set[tuple[int, int]]:
    return set((BASE_M if gender == "male" else BASE_F).keys())


# 共享层（Race / Hair / Detail / Job）的描边排除掩码 = 男女身体基座的交集。
# 这样这些层的描边与性别无关 → 同一张 PNG 在男女角色上都能得到完整外轮廓
# （若按单个性别掩码，男性基座更宽，共享层左侧描边会被吞掉，女性合成时会缺口）。


def layer_outline(cells: set[tuple[int, int]], exclude: set[tuple[int, int]]) -> set[tuple[int, int]]:
    """4 邻域外扩 1px；只描在 exclude 之外的格子上。"""
    out = set()
    for (r, c) in cells:
        for dr, dc in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            p = (r + dr, c + dc)
            if p not in cells and p not in exclude:
                out.add(p)
    return out


def compose(look: dict[str, str]):
    """返回 (canvas 32×32 dict[token], layers: list[(name, dict[(r,c)]=token)])。"""
    body = body_mask(look["gender"])
    base = (BASE_M if look["gender"] == "male" else BASE_F)
    raw_layers: list[tuple[str, dict[tuple[int, int], str], set[tuple[int, int]]]] = [
        ("base", base, set()),
        ("outfit", paint_outfit(look["gender"], look["outfit"]), body),
        ("race", RACE_GRIDS[look["race"]], STABLE_BODY),
        ("hair", HAIR_GRIDS[look["hair"]], STABLE_BODY),
        ("detail", DETAIL, STABLE_BODY),
        ("job", JOB_GRIDS[look["job"]], STABLE_BODY),
    ]
    canvas: dict[tuple[int, int], str] = {}
    layers_out: list[tuple[str, dict[tuple[int, int], str]]] = []
    for name, cells, exclude in raw_layers:
        # 解析符号
        resolved = {(r, c): resolve_symbol(sym, look) for (r, c), sym in cells.items() if 0 <= r < CH and 0 <= c < CW}
        # 该层外轮廓（只描在 exclude 之外）
        if name == "base":
            outline = layer_outline(set(resolved.keys()), set())
        else:
            outline = layer_outline(set(resolved.keys()), exclude)
        outline = {(r, c) for (r, c) in outline if 0 <= r < CH and 0 <= c < CW}
        for p, tok in resolved.items():
            canvas[p] = tok
        for p in outline:
            canvas[p] = "01"
        layer_full = dict(resolved)
        for p in outline:
            layer_full[p] = "01"
        layers_out.append((name, layer_full))
    return canvas, layers_out


def bbox(cells) -> tuple[int, int, int, int] | None:
    pts = list(cells)
    if not pts:
        return None
    rs = [p[0] for p in pts]
    cs = [p[1] for p in pts]
    return min(cs) + OX, min(rs) + OY, max(cs) + OX, max(rs) + OY


def verify_image(im: Image.Image) -> dict:
    """校验 RGBA 图：alpha 仅 0/255，颜色都在 16 色内。"""
    px = list(im.convert("RGBA").getdata())
    alphas = sorted({p[3] for p in px})
    colors = sorted({"#%02X%02X%02X" % (p[0], p[1], p[2]) for p in px if p[3] == 255})
    off = [c for c in colors if c not in IDX_HEX.values()]
    return {"alphas": alphas, "colors": colors, "off": off}


def self_check(look: dict[str, str]) -> dict:
    canvas, layers = compose(look)
    body = body_mask(look["gender"])
    tokens = set(canvas.values())
    off = [t for t in tokens if t not in IDX_HEX]
    # 本体（base + outfit + race + hair + detail）与 Job 层分别统计 bbox（画布坐标）
    non_job = {p for p in canvas if p not in JOB_GRIDS[look["job"]]}
    # 更准确：按层重算
    layers_non_job: dict[tuple[int, int], str] = {}
    for name, cells in layers:
        if name != "job":
            layers_non_job.update(cells)
    bb_non_job = bbox(layers_non_job.keys())
    bb_all = bbox(canvas.keys())
    bb_job = bbox(layers[-1][1].keys())
    img_info = verify_image(canvas_rgba(canvas))
    return {
        "canvas": canvas,
        "layers": layers,
        "img": img_info,
        "off_palette": off,
        "token_count": len(tokens),
        "bbox_non_job": bb_non_job,
        "bbox_all": bb_all,
        "bbox_job": bb_job,
    }


COMBOS = [
    {"gender": "male", "race": "human", "hair": "short", "outfit": "tunic", "job": "swordsman"},
    {"gender": "female", "race": "elf", "hair": "ponytail", "outfit": "robe", "job": "mage"},
    {"gender": "male", "race": "dwarf", "hair": "long", "outfit": "plate", "job": "ranger"},
    {"gender": "female", "race": "orc", "hair": "buzz", "outfit": "leather", "job": "swordsman"},
    {"gender": "female", "race": "human", "hair": "short", "outfit": "tunic", "job": "ranger"},
    {"gender": "male", "race": "elf", "hair": "ponytail", "outfit": "leather", "job": "mage"},
]


def combo_label(look: dict[str, str]) -> str:
    parts = [LABEL["gender"][look["gender"]], LABEL["race"][look["race"]],
             LABEL["hair"][look["hair"]], LABEL["outfit"][look["outfit"]], LABEL["job"][look["job"]]]
    return " · ".join(parts)


def canvas_rgba(canvas: dict[tuple[int, int], str]) -> Image.Image:
    im = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
    px = im.load()
    for (r, c), tok in canvas.items():
        hx = IDX_HEX[tok]
        px[c + OX, r + OY] = (int(hx[1:3], 16), int(hx[3:5], 16), int(hx[5:7], 16), 255)
    return im


def _font(name: str, size: int):
    return ImageFont.truetype("C:/Windows/Fonts/" + name, size)


def build_board(results: list[dict], out_path: str) -> None:
    BG = "#14121A"
    PANEL = "#1E1A2C"
    LINE = "#3B3452"
    INK = "#F4ECD8"
    MUTED = "#9A93A8"
    GOLD = "#E0C04A"
    f_cn = lambda s: _font("msyh.ttc", s)
    f_bd = lambda s: _font("msyhbd.ttc", s)
    f_mono = lambda s: _font("consola.ttf", s)
    f_monob = lambda s: _font("consolab.ttf", s)

    Wb, Hb = 1200, 900
    img = Image.new("RGB", (Wb, Hb), BG)
    d = ImageDraw.Draw(img)

    d.text((28, 22), "ADVENTURER GUILD · PIXEL FRONT", font=f_monob(12), fill=GOLD)
    d.text((28, 40), "P-02 主角精灵 · 概念评审稿 v1.0（已审核通过 · 2026-12-24）", font=f_bd(28), fill=INK)
    d.text((28, 82), "6 组典型组合 · 32×32 画布 / 19×31 有效轮廓（含 1px 描边）· 16 色色板 · 8× 最近邻放大",
           font=f_cn(13), fill=MUTED)
    d.line([(28, 104), (Wb - 28, 104)], fill=LINE)

    S = 8
    sprite_px = CW * S  # 256
    card_w = sprite_px
    cols_x = [28, 28 + card_w + 22, 28 + (card_w + 22) * 2]
    rows_y = [118, 118 + 262 + 14]

    for i, res in enumerate(results):
        look = res["look"]
        cx = cols_x[i % 3]
        cy = rows_y[i // 3]
        # 卡片背景
        d.rounded_rectangle([cx - 2, cy - 2, cx + card_w + 2, cy + 256 + 46], radius=8, fill=PANEL, outline=LINE)
        im = canvas_rgba(res["canvas"]).resize((sprite_px, sprite_px), Image.NEAREST)
        img.paste(im, (cx, cy), im)
        # 网格线：每 1 逻辑像素 8px；5 格加粗线？ 统一细线 + 有效轮廓框
        for gx in range(0, sprite_px + 1, S):
            d.line([(cx + gx, cy), (cx + gx, cy + sprite_px)], fill="#2A2438", width=1)
        for gy in range(0, sprite_px + 1, S):
            d.line([(cx, cy + gy), (cx + sprite_px, cy + gy)], fill="#2A2438", width=1)
        # 19×31 有效轮廓框（x 6..24, y 0..30 → 画布格 6..24 / 0..30 含端点 → 左边 6*8, 右边 25*8）
        bx0 = cx + 6 * S
        bx1 = cx + 25 * S
        by0 = cy + 0 * S
        by1 = cy + 31 * S
        d.rectangle([bx0, by0, bx1, by1], outline="#3E8E7E", width=1)
        # 编号 + 标签
        d.text((cx + 4, cy + 262), f"{i + 1}", font=f_monob(14), fill=GOLD)
        d.text((cx + 20, cy + 260), combo_label(look), font=f_bd(14), fill=INK)
        ids = f"{look['gender']}/{look['race']}/{look['hair']}/{look['outfit']}/{look['job']}"
        d.text((cx + 20, cy + 280), ids, font=f_mono(11), fill=MUTED)

    # ---- 右侧信息栏 ----
    sx = cols_x[2] + card_w + 24
    sw = Wb - 28 - sx
    d.rounded_rectangle([sx, 118, Wb - 28, 118 + 618], radius=8, fill=PANEL, outline=LINE)
    d.text((sx + 12, 130), "自检结果（脚本）", font=f_bd(14), fill=GOLD)
    bnj = [r["bbox_non_job"] for r in results]
    bjb = [r["bbox_job"] for r in results]
    ux0, uy0, ux1, uy1 = min(b[0] for b in bnj), min(b[1] for b in bnj), max(b[2] for b in bnj), max(b[3] for b in bnj)
    jx0, jy0, jx1, jy1 = min(b[0] for b in bjb), min(b[1] for b in bjb), max(b[2] for b in bjb), max(b[3] for b in bjb)
    n_off = sum(len(r["off_palette"]) + len(r["img"]["off"]) for r in results)
    lines = [
        f"板外色：{n_off}（16 色内）",
        "alpha：仅 0 / 255",
        f"本体 bbox：x {ux0}…{ux1} / y {uy0}…{uy1}",
        f"（{ux1 - ux0 + 1}×{uy1 - uy0 + 1}，限 19×31）",
        f"Job 层：x {jx0}…{jx1} / y {jy0}…{jy1}",
        f"（右 ≤ 27、上 ≥ 0：达标）",
        "画布：32×32 / 16 色内",
    ]
    yy = 156
    for ln in lines:
        d.text((sx + 12, yy), ln, font=f_cn(12), fill=INK)
        yy += 20
    d.line([(sx + 12, yy + 6), (Wb - 40, yy + 6)], fill=LINE)
    d.text((sx + 12, yy + 14), "图层顺序", font=f_bd(14), fill=GOLD)
    for j, ln in enumerate(["Base", "→ Outfit", "→ Race", "→ Hair", "→ Detail", "→ Job"]):
        d.text((sx + 12 + (j % 2) * 110, yy + 38 + (j // 2) * 20), ln, font=f_mono(12), fill=INK)
    d.text((sx + 12, yy + 108), "描边", font=f_bd(14), fill=GOLD)
    for j, ln in enumerate(["01 墨黑 1px，各层自带", "仅描在身体基座之外，", "共享层按男女基座交集排除", "层间不描边（靠色块对比）"]):
        d.text((sx + 12, yy + 130 + j * 18), ln, font=f_cn(11), fill=MUTED)
    d.text((sx + 12, yy + 204), "注意", font=f_bd(14), fill=GOLD)
    for j, ln in enumerate(["16 色无蓝槽位：法袍用", "13 暮紫（Q5 已裁决：", "暂不申请第 17 色）"]):
        d.text((sx + 12, yy + 226 + j * 18), ln, font=f_cn(11), fill=MUTED)
    d.text((sx + 12, yy + 294), "状态（v1.0）", font=f_bd(14), fill=GOLD)
    for j, ln in enumerate(["已审核通过：2026-12-24，", "总调度受权裁决 Q1–Q9", "（详见 p02-spec §6）。", "层序 Race 压 Outfit 为正式变更；", "不生成 manifest.json。"]):
        d.text((sx + 12, yy + 316 + j * 18), ln, font=f_cn(11), fill=MUTED)

    # ---- 底部：1× 原尺寸 + 色板条 ----
    by = 752
    d.text((28, by), "1× 原尺寸（32×32 PNG，1:1）", font=f_bd(12), fill=GOLD)
    x = 28 + 196
    for i, res in enumerate(results):
        im1 = canvas_rgba(res["canvas"])
        # 棋盘底
        d.rectangle([x - 1, by + 16 - 1, x + 32, by + 48], fill="#1E1A2C", outline=LINE)
        img.paste(im1, (x, by + 16), im1)
        d.text((x + 10, by + 50), str(i + 1), font=f_monob(10), fill=MUTED)
        x += 44

    py = 824
    d.text((28, py), "16 色色板（style-guide v1.0）", font=f_bd(12), fill=GOLD)
    x = 28
    sw_w = 44
    for idx, tok, hx in PAL:
        d.rectangle([x, py + 20, x + sw_w - 4, py + 48], fill=hx, outline=LINE)
        d.text((x + 4, py + 52), idx, font=f_monob(10), fill=MUTED)
        x += sw_w
    d.text((x + 8, py + 24), "→ 全部角色仅用以上 16 色；", font=f_cn(11), fill=MUTED)
    d.text((x + 8, py + 42), "   alpha 仅 0 / 255。", font=f_cn(11), fill=MUTED)

    d.text((Wb - 28 - 330, 876), "docs/art/p02-concept-sheet.png · 生成：tools/build_p02_concept.py",
           font=f_cn(10), fill=MUTED)

    img.save(out_path, "PNG", optimize=True)


def main(argv: list[str]) -> int:
    results = []
    print("== P-02 concept self-check ==")
    for i, look in enumerate(COMBOS):
        res = self_check(look)
        res["look"] = look
        results.append(res)
        # 硬断言：违反任一约束直接失败
        assert not res["off_palette"], res["off_palette"]
        assert not res["img"]["off"], res["img"]["off"]
        assert set(res["img"]["alphas"]) <= {0, 255}, res["img"]["alphas"]
        x0, y0, x1, y1 = res["bbox_non_job"]
        assert 6 <= x0 and x1 <= 24 and 0 <= y0 and y1 <= 30, res["bbox_non_job"]
        jx0, jy0, jx1, jy1 = res["bbox_job"]
        assert jx0 >= 6 and jx1 <= 27 and jy0 >= 0 and jy1 <= 31, res["bbox_job"]
        print(f"[{i + 1}] {combo_label(look)}  ({look['gender']}/{look['race']}/{look['hair']}/{look['outfit']}/{look['job']})")
        print(f"    off_palette={res['off_palette']}  colors={res['token_count']}  alphas={res['img']['alphas']}")
        print(f"    bbox_non_job={res['bbox_non_job']}  bbox_all={res['bbox_all']}  bbox_job={res['bbox_job']}")
        if "--layers" in argv:
            for name, cells in res["layers"]:
                print(f"      layer {name:<7} pixels={len(cells):<4} bbox={bbox(cells.keys())}")

    if "--dump" in argv:
        outdir = argv[argv.index("--dump") + 1]
        os.makedirs(outdir, exist_ok=True)
        for i, res in enumerate(results):
            canvas_rgba(res["canvas"]).save(os.path.join(outdir, f"combo-{i + 1}.png"))
            for name, cells in res["layers"]:
                im = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
                px = im.load()
                for (r, c), tok in cells.items():
                    hx = IDX_HEX[tok]
                    px[c + OX, r + OY] = (int(hx[1:3], 16), int(hx[3:5], 16), int(hx[5:7], 16), 255)
                im.save(os.path.join(outdir, f"combo-{i + 1}-{name}.png"))
        print("dumped to", outdir)

    if "--no-board" not in argv:
        build_board(results, OUT)
        print(f"board written: {OUT} ({os.path.getsize(OUT)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))