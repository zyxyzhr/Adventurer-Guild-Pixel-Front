"""P-04 场景物件概念稿生成脚本（可复现；Pillow）。

用法（仓库根目录）：
    python docs/art/tools/build_p04_concept.py --layers            # 出评审板 + 候选稿 + 合成图 + 打印自检
    python docs/art/tools/build_p04_concept.py --dump <dir>        # 额外导出 4× 局部 / 视口模拟 / 合成图供目检
    python docs/art/tools/build_p04_concept.py --layers --assets   # 概念稿/定稿：重出板 + 候选稿 + 合成图，并把 4 张按同字节写入 src/assets/scenes/
    python docs/art/tools/build_p04_concept.py --no-board          # 只出候选稿与合成图（调试）

产物（docs/art/）：
    p04-concept-sheet.png             概念评审板（4 物件 2× 原尺寸 + 合成对齐 + 4× 局部 + 390×844 视口 + 用色统计 + 自检/Q）
    p04-drafts/board.png              公告板主方案 A（280×236 RGBA，逻辑 140×118 @ 110,96）
    p04-drafts/board-b.png            公告板备选 B（240×236? 否：280×236 RGBA，仅评审板留档）
    p04-drafts/table.png              桌（224×116 RGBA，逻辑 112×58 @ 28,332）
    p04-drafts/chair.png              椅（88×124 RGBA，逻辑 44×62 @ 250,322）
    p04-drafts/rug.png                地毯（336×216 RGBA，逻辑 168×108 @ 96,432）
    p04-drafts/composite.png          合成对齐图（guild-hall.png + 4 物件按逻辑坐标叠放，720×1280 RGB）

坐标系：逻辑 360×640（源 src/world/scene.ts），文件 = 逻辑 ×2（P-04 派单口径；与 P-03 背景同倍率）。
色板：docs/art/style-guide.md §1 的 16 色；物件 RGBA、alpha 仅 0/255、零抗锯齿（全部 2×2 实心块）。
本轮为概念稿：只写 docs/art/，不写 src/assets/。
"""

from __future__ import annotations

import argparse
import hashlib
import os
import re
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
ART = os.path.join(REPO, "docs", "art")
DRAFTS = os.path.join(ART, "p04-drafts")

# ---- 16 色色板（与 docs/art/style-guide.md §1 / p02 / p03 脚本一致）----
PAL = [
    ("01", "ink", "#1F1A24", "墨黑"),
    ("02", "ivory", "#F4E0C8", "象牙"),
    ("03", "sand", "#F0C08A", "暖沙"),
    ("04", "tan", "#E2A675", "赭褐"),
    ("05", "moss", "#9CBB72", "苔绿"),
    ("06", "chestnut", "#7A4A24", "栗棕"),
    ("07", "silver", "#CFD3DC", "银灰"),
    ("08", "gold", "#E0C04A", "麦金"),
    ("09", "tunic", "#5B7F4A", "苔藓绿"),
    ("10", "tunicDark", "#3F5C34", "深林绿"),
    ("11", "leather", "#96603A", "赤褐"),
    ("12", "leatherDark", "#6D4426", "深褐"),
    ("13", "robe", "#6A58A0", "暮紫"),
    ("14", "robeDark", "#463A70", "暗紫"),
    ("15", "plateDark", "#69727E", "铁灰"),
    ("16", "spark", "#7FD6FF", "魔法青"),
]
IDX_HEX = {idx: hx for idx, _, hx, _ in PAL}
IDX_NAME = {idx: nm for idx, _, _, nm in PAL}
PAL_SET = set(IDX_HEX.values())

LPW, LPH = 360, 640
SCALE = 2
FW, FH = LPW * SCALE, LPH * SCALE  # 720 × 1280

# ---- scene.ts 权威坐标（运行时解析并硬断言）----
EXPECT = {
    "SCENE_W": 360,
    "SCENE_H": 640,
    "PLAY_AREA": {"minX": 14, "maxX": 346, "minY": 220, "maxY": 616},
    "SPAWN": {"x": 180, "y": 520},
    "board": {"x": 110, "y": 96, "w": 140, "h": 118},
    "table": {"x": 28, "y": 332, "w": 112, "h": 58},
    "chair": {"x": 250, "y": 322, "w": 44, "h": 62},
    "rug": {"x": 96, "y": 432, "w": 168, "h": 108},
}
# P-03 主方案 A 的已入库背景（只读；合成对齐用；sha1 固定以发现漂移）
ASSET_DIR = os.path.join(REPO, "src", "assets", "scenes")
BG_PATH = os.path.join(ASSET_DIR, "guild-hall.png")
BG_SHA1 = "aacd2d10b4d239f46caee173d10e18be5df21de0"

# P-03 分区（逻辑坐标；y 向下）
BAND_BEAM = (8, 24)
BAND_WALL = (24, 152)
BAND_RAIL = (152, 158)
BAND_WAINSCOT = (158, 192)
BAND_BASE = (192, 204)
BAND_FLOOR = (204, 632)

LAYER_ORDER = ("rug", "table", "chair", "board")   # 由底到顶（D-013）
ANCHORS = {                                        # 建议锚点（逻辑）
    "board": (180, 214),
    "table": (84, 390),
    "chair": (272, 384),
    "rug": (180, 486),
}
MAX_OBJ_BYTES = 16 * 1024
MAX_BOARD_BYTES = 300 * 1024


# =====================================================================
# 小工具
# =====================================================================
def h2r(hx: str) -> tuple[int, int, int]:
    hx = hx.lstrip("#")
    return tuple(int(hx[i:i + 2], 16) for i in (0, 2, 4))


def idx_rgba(idx: int) -> tuple[int, int, int, int]:
    r, g, b = h2r(IDX_HEX[f"{idx:02d}"])
    return (r, g, b, 255)


def sha1_file(path: str) -> str:
    h = hashlib.sha1()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def chamfer_rect(x0: int, y0: int, x1: int, y1: int, c: int) -> set[tuple[int, int]]:
    """倒角矩形（四角各切去 c LP 的 45° 三角）。返回 [x0,x1)×[y0,y1) 内像素集合。"""
    pts: set[tuple[int, int]] = set()
    for y in range(y0, y1):
        for x in range(x0, x1):
            dx = min(x - x0, x1 - 1 - x)
            dy = min(y - y0, y1 - 1 - y)
            if dx + dy < c:
                continue
            pts.add((x, y))
    return pts


class ObjCv:
    """逻辑像素 RGBA 画布（带透明底；1 LP = 1 画布像素，导出时 ×2 最近邻）。"""

    def __init__(self, w: int, h: int):
        self.w, self.h = w, h
        self.img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.img)

    def px(self, x: int, y: int, col: int):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.d.point((x, y), fill=idx_rgba(col))

    def rect(self, x0: int, y0: int, x1: int, y1: int, col: int):
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(self.w, x1), min(self.h, y1)
        if x1 <= x0 or y1 <= y0:
            return
        self.d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=idx_rgba(col))

    def hline(self, x0: int, x1: int, y: int, col: int):
        self.rect(x0, y, x1, y + 1, col)

    def pts(self, pts, col: int):
        c = idx_rgba(col)
        for (x, y) in pts:
            if 0 <= x < self.w and 0 <= y < self.h:
                self.d.point((x, y), fill=c)

    def outline(self, pts, col: int = 1):
        """4 邻域外扩 1 LP 描边（只在画布内、且不在 pts 内）。"""
        s = set(pts)
        c = idx_rgba(col)
        for (x, y) in s:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if (nx, ny) not in s and 0 <= nx < self.w and 0 <= ny < self.h:
                    self.d.point((nx, ny), fill=c)

    def is_col(self, x: int, y: int, col: int) -> bool:
        if not (0 <= x < self.w and 0 <= y < self.h):
            return False
        return self.img.getpixel((x, y)) == idx_rgba(col)

    def opaque_lp(self) -> set[tuple[int, int]]:
        a = self.img.getchannel("A")
        return {(x, y) for y in range(self.h) for x in range(self.w) if a.getpixel((x, y)) == 255}

    def export(self) -> Image.Image:
        """导出 2× 最近邻 RGBA（480×? → 2w×2h）。"""
        return self.img.resize((self.w * SCALE, self.h * SCALE), Image.NEAREST)


# =====================================================================
# scene.ts 解析
# =====================================================================
def read_scene_ts() -> dict:
    path = os.path.join(REPO, "src", "world", "scene.ts")
    s = open(path, encoding="utf-8").read()

    def num(name: str) -> int:
        m = re.search(rf"export const {name} = (-?\d+);", s)
        assert m, name
        return int(m.group(1))

    out = {"SCENE_W": num("SCENE_W"), "SCENE_H": num("SCENE_H")}
    m = re.search(r"export const PLAY_AREA = \{ minX: (\d+), maxX: (\d+), minY: (\d+), maxY: (\d+) \}", s)
    assert m, "PLAY_AREA"
    out["PLAY_AREA"] = {"minX": int(m.group(1)), "maxX": int(m.group(2)),
                        "minY": int(m.group(3)), "maxY": int(m.group(4))}
    m = re.search(r"export const SPAWN = \{ x: (\d+), y: (\d+) \}", s)
    assert m, "SPAWN"
    out["SPAWN"] = {"x": int(m.group(1)), "y": int(m.group(2))}
    m = re.search(r"id: \"board\".*?rect: \{ x: (\d+), y: (\d+), w: (\d+), h: (\d+) \}", s, re.S)
    assert m, "board hotspot"
    out["board"] = {"x": int(m.group(1)), "y": int(m.group(2)), "w": int(m.group(3)), "h": int(m.group(4))}
    for k in ("table", "chair", "rug"):
        m = re.search(rf"{k}: \{{ x: (\d+), y: (\d+), w: (\d+), h: (\d+) \}}", s)
        assert m, k
        out[k] = {"x": int(m.group(1)), "y": int(m.group(2)), "w": int(m.group(3)), "h": int(m.group(4))}
    return out


def rect_set(r: dict) -> set[tuple[int, int]]:
    return {(x, y) for y in range(r["y"], r["y"] + r["h"]) for x in range(r["x"], r["x"] + r["w"])}


# =====================================================================
# 物件绘制（逻辑像素坐标，局部原点 = 物件矩形左上角）
# =====================================================================
def paint_rug() -> ObjCv:
    """地毯 168×108：象牙边带 + 金线 + 深褐砖红场 + 四角绿 + 中心菱形徽章（ref 652 几何纹）。"""
    W, H = 168, 108
    cv = ObjCv(W, H)
    # 外墨线 / 象牙边带 / 金线 / 场
    cv.pts(chamfer_rect(0, 0, W, H, 10), 1)
    cv.pts(chamfer_rect(1, 1, W - 1, H - 1, 9), 2)
    cv.pts(chamfer_rect(9, 9, W - 9, H - 9, 7), 8)
    cv.pts(chamfer_rect(10, 10, W - 10, H - 10, 6), 12)

    fx0, fy0, fx1, fy1 = 10, 10, W - 10, H - 10

    # 边带花纹：每 14 LP 一组（绿菱形 5×5 + 金点 2×2）
    def motif(cx: int, cy: int):
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1), (2, 0), (-2, 0), (0, 2), (0, -2)):
            cv.px(cx + dx, cy + dy, 10)
        cv.px(cx, cy, 12)
        cv.px(cx + 1, cy, 9)
        cv.px(cx, cy + 1, 9)

    for cx in range(15, W - 12, 14):
        motif(cx, 5)
        motif(cx, H - 6)
        cv.rect(cx + 7, 4, cx + 9, 6, 8)
        cv.rect(cx + 7, H - 8, cx + 9, H - 6, 8)
    for cy in range(15, H - 12, 14):
        motif(5, cy)
        motif(W - 6, cy)
        cv.rect(4, cy + 7, 6, cy + 9, 8)
        cv.rect(W - 8, cy + 7, W - 6, cy + 9, 8)

    # 四角倒三角（深林绿 10 + 苔藓绿 9 亮边）
    T = 20
    corners = ((fx0, fy0, 1, 1), (fx1 - 1, fy0, -1, 1), (fx0, fy1 - 1, 1, -1), (fx1 - 1, fy1 - 1, -1, -1))
    for (cx, cy, sx, sy) in corners:
        for dy in range(T):
            for dx in range(T - dy):
                x, y = cx + sx * dx, cy + sy * dy
                if 0 <= x < W and 0 <= y < H:
                    cv.px(x, y, 10 if (dx + dy) < T - 3 else 9)

    # 中心菱形徽章（绿边 → 暖沙 → 赭褐 → 象牙 → 深褐 → 麦金 → 深林绿心）
    mcx, mcy, a, b = 84, 54, 44, 27
    for y in range(fy0, fy1):
        for x in range(fx0, fx1):
            v = abs(x - mcx) / a + abs(y - mcy) / b
            if v > 1.0:
                continue
            if v > 0.90:
                col = 10
            elif v > 0.84:
                col = 9
            elif v > 0.66:
                col = 3
            elif v > 0.58:
                col = 4
            elif v > 0.40:
                col = 2
            elif v > 0.27:
                col = 12
            elif v > 0.15:
                col = 8
            else:
                col = 10
            cv.px(x, y, col)

    # 场中小菱形点缀（象牙 02 / 麦金 08）
    def diamond(cx: int, cy: int, r: int, col: int):
        for dy in range(-r, r + 1):
            span = r - abs(dy)
            for dx in range(-span, span + 1):
                cv.px(cx + dx, cy + dy, col)

    for (px, py) in ((34, 30), (134, 30), (34, 78), (134, 78)):
        diamond(px, py, 3, 2)
        cv.px(px, py, 8)
    for (px, py) in ((24, 54), (144, 54), (84, 20), (84, 88)):
        diamond(px, py, 2, 9)
        cv.px(px, py, 2)

    # 下沿内影 2 LP（深林绿压暗 → 用 01 太硬，用 9/10 交替不行；取 10 深林绿）
    # 保持平面感：不加投影（Q7 推荐地毯不投影）
    return cv


def paint_table() -> ObjCv:
    """桌 112×58：俯视桌面（赭褐 04 面 + 赤褐 11 边）+ 桌沿 + 4 腿（前 2 长 / 后 2 短）。"""
    W, H = 112, 58
    cv = ObjCv(W, H)

    # 后腿（暗，短）：x32..42 / x71..81, y35..53
    for lx in (32, 71):
        leg = {(x, y) for y in range(35, 53) for x in range(lx, lx + 10)}
        cv.outline(leg, 1)
        cv.pts(leg, 12)
        cv.rect(lx + 1, 36, lx + 2, 52, 6)

    # 前腿（长）：x6..17 / x95..106, y35..57
    for lx in (6, 95):
        leg = {(x, y) for y in range(35, 57) for x in range(lx, lx + 11)}
        cv.outline(leg, 1)
        cv.pts(leg, 6)
        cv.rect(lx + 1, 36, lx + 4, 56, 11)
        cv.rect(lx + 2, 37, lx + 2, 55, 4)
        cv.rect(lx + 8, 36, lx + 10, 56, 12)

    # 桌沿（前沿厚边）：x5..107 y30..35
    rim = {(x, y) for y in range(30, 35) for x in range(5, 107)}
    cv.outline(rim, 1)
    cv.pts(rim, 12)
    cv.rect(6, 31, 106, 32, 6)

    # 桌面：x4..108 y1..30，倒角 5
    top = chamfer_rect(4, 1, 108, 30, 5)
    cv.outline(top, 1)
    cv.pts(top, 11)
    inner = chamfer_rect(7, 4, 105, 27, 4)
    cv.pts(inner, 4)
    for (x, y) in inner:
        if y == 4 or x == 7:
            cv.px(x, y, 3)          # 上/左受光
        elif y >= 25 or x >= 102:
            cv.px(x, y, 11)         # 右/下内影
    # 拼板缝（竖 2 条，虚线）+ 木纹短划
    for sx in (37, 74):
        for y in range(6, 26):
            if y % 5 != 1:
                cv.px(sx, y, 11)
    for (gx, gy) in ((18, 10), (20, 10), (22, 10), (49, 15), (51, 15), (53, 15),
                     (86, 11), (88, 11), (86, 21), (88, 21), (58, 24), (60, 24),
                     (28, 22), (30, 22), (93, 16), (95, 16)):
        cv.px(gx, gy, 12)
    return cv


def paint_chair() -> ObjCv:
    """椅 44×62：正面木椅（拱形压顶 + 细中板 + 细侧柱 + 座面 + 横撑 + 4 腿）。"""
    W, H = 44, 62
    cv = ObjCv(W, H)

    # 靠背中板 x19..25 y9..29
    splat = {(x, y) for y in range(9, 29) for x in range(19, 25)}
    cv.outline(splat, 1)
    cv.pts(splat, 11)
    cv.rect(20, 10, 22, 28, 4)
    cv.rect(23, 10, 25, 28, 12)

    # 侧柱 x6..10 / x34..38, y9..29
    for sx in (6, 34):
        post = {(x, y) for y in range(9, 29) for x in range(sx, sx + 4)}
        cv.outline(post, 1)
        cv.pts(post, 6)
        cv.rect(sx + 1, 10, sx + 2, 28, 11)
        cv.rect(sx + 3, 10, sx + 3, 28, 12)

    # 压顶（拱形横档）：x4..40 y2..10，倒角 4
    crest = chamfer_rect(4, 2, 40, 10, 4)
    cv.outline(crest, 1)
    cv.pts(crest, 11)
    for (x, y) in crest:
        if y == 3 and 9 <= x <= 34:
            cv.px(x, y, 3)
        if y == 4 and 8 <= x <= 35 and (x < 15 or x > 28):
            cv.px(x, y, 4)
        if y == 9 and 5 <= x <= 38:
            cv.px(x, y, 12)
    cv.rect(7, 5, 9, 7, 8)
    cv.rect(35, 5, 37, 7, 8)
    cv.px(7, 5, 2)
    cv.px(35, 5, 2)

    # 横撑 x10..34 y47..50
    strt = {(x, y) for y in range(47, 50) for x in range(10, 34)}
    cv.outline(strt, 1)
    cv.pts(strt, 12)
    cv.rect(11, 47, 33, 48, 6)

    # 后腿 x13..18 / x26..31, y39..54
    for lx in (13, 26):
        leg = {(x, y) for y in range(39, 54) for x in range(lx, lx + 5)}
        cv.outline(leg, 1)
        cv.pts(leg, 12)
        cv.rect(lx + 1, 41, lx + 1, 53, 6)

    # 前腿 x5..11 / x33..39, y39..58
    for lx in (5, 33):
        leg = {(x, y) for y in range(39, 58) for x in range(lx, lx + 6)}
        cv.outline(leg, 1)
        cv.pts(leg, 6)
        cv.rect(lx + 1, 40, lx + 2, 57, 11)
        cv.rect(lx + 1, 41, lx + 1, 56, 4)
        cv.rect(lx + 4, 40, lx + 5, 57, 12)

    # 座面：x3..41 y27..36（座板面）+ 前沿 y36..40
    seat_top = chamfer_rect(3, 27, 41, 36, 3)
    cv.outline(seat_top, 1)
    cv.pts(seat_top, 11)
    for (x, y) in seat_top:
        if y in (28, 29) and 6 <= x <= 37:
            cv.px(x, y, 4)
        if y >= 34:
            cv.px(x, y, 12)
    seat_lip = chamfer_rect(3, 36, 41, 40, 2)
    cv.outline(seat_lip, 1)
    cv.pts(seat_lip, 12)
    cv.rect(5, 37, 39, 38, 6)
    return cv


# ---- 纸张（公告板内）----
def draw_sheet(cv: ObjCv, x: int, y: int, w: int, h: int, *,
               base: int = 2, shade: int = 3, title: int = 4, line: int = 12,
               n_lines: int = 4, title_w: float = 0.55, pins: int = 1,
               torn: str | None = None, seal: tuple[int, int] | None = None,
               felt: int = 10):
    """画一张钉在板面上的羊皮纸（不可读文字：标题粗条 + 断词横线）。"""
    pts = {(xx, yy) for yy in range(y, y + h) for xx in range(x, x + w)}
    if torn:
        sz = 5
        cut = set()
        for i in range(sz):
            for j in range(sz - i):
                if torn == "br":
                    cut.add((x + w - 1 - j, y + h - 1 - i))
                elif torn == "bl":
                    cut.add((x + j, y + h - 1 - i))
                elif torn == "tr":
                    cut.add((x + w - 1 - j, y + i))
                else:
                    cut.add((x + j, y + i))
        pts -= cut
    # 投影 2 LP（只落在板面毡/软木上）
    for (px, py) in pts:
        for d in (1, 2):
            q = (px + d, py + d)
            if q not in pts and not (x <= q[0] < x + w and y <= q[1] < y + h) and cv.is_col(q[0], q[1], felt):
                cv.px(q[0], q[1], 1)
    cv.outline(pts, 1)
    cv.pts(pts, base)
    # 右下纸厚 1 LP 暗边
    for (px, py) in pts:
        if (px + 1, py) not in pts or (px, py + 1) not in pts:
            if (px + 1, py) not in pts and (px, py + 1) not in pts:
                cv.px(px, py, shade)
            elif (px, py + 1) not in pts:
                cv.px(px, py, shade)
    # 文字
    tx0, tx1 = x + 3, x + w - 3
    ty = y + 4
    tw = max(6, int((tx1 - tx0) * title_w))
    if ty + 2 <= y + h - 3:
        cv.rect(tx0, ty, tx0 + tw, ty + 2, title)
    ty += 5
    lens = [0.94, 0.72, 0.86, 0.6, 0.8, 0.68, 0.9, 0.55]
    for i in range(n_lines):
        if ty > y + h - 5:
            break
        end = tx0 + max(4, int((tx1 - tx0) * lens[i % len(lens)]))
        cut_at = tx0 + max(3, int((end - tx0) * 0.58))
        cv.hline(tx0, cut_at, ty, line)
        if cut_at + 3 < end - 1:
            cv.hline(cut_at + 3, end, ty, line)
        ty += 3
    # 印章（可选）
    if seal:
        sx, sy = seal
        cv.rect(sx, sy, sx + 8, sy + 8, 9)
        cv.rect(sx + 1, sy + 1, sx + 7, sy + 7, 10)
        cv.rect(sx + 2, sy + 2, sx + 6, sy + 6, 9)
        cv.px(sx + 3, sy + 3, 2)
        cv.px(sx + 4, sy + 4, 2)
    # 图钉
    if pins == 1:
        pin_xy = [(x + w // 2 - 1, y + 1)]
    elif pins == 2:
        pin_xy = [(x + 4, y + 1), (x + w - 6, y + 1)]
    else:
        pin_xy = [(x + w // 2 - 1, y + 1), (x + 4, y + 1), (x + w - 6, y + 1)]
    for (px, py) in pin_xy:
        cv.rect(px, py, px + 2, py + 2, 8)
        cv.px(px, py, 2)


def paint_board(main: bool = True) -> ObjCv:
    """公告板 140×118：木框 + 板面 + 羊皮纸 + 图钉（主 A 绿毡 + 盾徽 + 金属角包；备选 B 软木 + 素框）。"""
    W, H = 140, 118
    cv = ObjCv(W, H)

    if main:
        # 外墨线 + 木框（8 LP：1..9）
        cv.rect(0, 0, W, H, 1)
        cv.rect(1, 1, W - 1, H - 1, 6)
        cv.rect(1, 1, W - 1, 3, 11)      # 上沿受光
        cv.rect(1, 1, 3, H - 1, 11)      # 左沿受光
        cv.rect(1, H - 3, W - 1, H - 1, 12)   # 下沿暗边
        cv.rect(W - 3, 1, W - 1, H - 1, 12)   # 右沿暗边
        # 框上木纹短划
        for (gx, gy) in ((30, 5), (32, 5), (44, 5), (98, 5), (100, 5), (112, 5),
                         (30, 112), (46, 112), (96, 112), (110, 112),
                         (5, 30), (5, 32), (5, 56), (5, 78), (5, 96),
                         (134, 34), (134, 58), (134, 80), (134, 98)):
            cv.px(gx, gy, 12)
        # 内墨线 + 深林绿毡面
        cv.rect(9, 9, W - 9, H - 9, 1)
        cv.rect(10, 10, W - 10, H - 10, 10)
        # 毡面织纹点（每 4 LP 一组，只在与内墨线相距 ≥3 处）
        for yy in range(14, H - 12, 4):
            for xx in range(14, W - 12, 4):
                if (xx // 4 + yy // 4) % 2 == 0:
                    cv.px(xx, yy, 9)
        # 毡面上/左内影 1 LP（墨黑）
        cv.rect(10, 10, W - 10, 11, 1)
        cv.rect(10, 10, 11, H - 10, 1)
        # 金属角包 11×11（铁灰 15 + 银灰 07 高光 + 金铆钉 08）
        for (sx, sy) in ((0, 0), (1, 0), (0, 1), (1, 1)):
            x0 = 0 if sx == 0 else W - 11
            y0 = 0 if sy == 0 else H - 11
            plate = {(x, y) for y in range(y0, y0 + 11) for x in range(x0, x0 + 11)}
            cv.outline(plate, 1)
            cv.pts(plate, 15)
            for (x, y) in plate:
                if (x == x0 + 1 and sx == 0) or (y == y0 + 1 and sy == 0):
                    cv.px(x, y, 7)
                if (x == x0 + 9 and sx == 0) or (y == y0 + 9 and sy == 0):
                    cv.px(x, y, 15)
            mx, my = x0 + 4, y0 + 4
            cv.rect(mx, my, mx + 3, my + 3, 8)
            cv.rect(mx + 1, my + 1, mx + 2, my + 2, 6)
            cv.px(mx, my, 2)
        # 框上金钉 2×2
        for (mx, my) in ((26, 4), (48, 4), (92, 4), (114, 4),
                         (26, 110), (48, 110), (92, 110), (114, 110),
                         (4, 28), (4, 52), (4, 74), (4, 96),
                         (132, 28), (132, 52), (132, 74), (132, 96)):
            cv.rect(mx, my, mx + 2, my + 2, 8)
            cv.px(mx, my, 2)

        # 羊皮纸 5 张（不可读文字）
        draw_sheet(cv, 14, 14, 42, 44, n_lines=8, title_w=0.62, pins=1, torn="br", felt=10)
        draw_sheet(cv, 84, 12, 40, 30, n_lines=5, title_w=0.5, pins=2, felt=10)
        draw_sheet(cv, 16, 66, 48, 38, base=3, shade=4, title=12, line=12,
                   n_lines=7, title_w=0.45, pins=1, torn="tr", felt=10)
        draw_sheet(cv, 70, 48, 56, 26, n_lines=4, title_w=0.4, pins=2, seal=(108, 56), felt=10)
        draw_sheet(cv, 88, 80, 30, 24, n_lines=4, title_w=0.55, pins=1, torn="bl", felt=10)

        # 顶盾徽（贴在框顶中央，压住框与毡面）：x60..80 y4..28
        spts: dict[int, list[int]] = {}
        cx = 70
        for yy in range(4, 29):
            t = yy - 4
            if t < 18:
                half = 10
            else:
                half = max(0, int(round(10 * (1 - (t - 18) / 7.0))))
            xs = list(range(cx - half, cx + half))
            if xs:
                spts[yy] = xs
        allp = {(x, yy) for yy, xs in spts.items() for x in xs}
        cv.outline(allp, 1)
        cv.pts(allp, 7)                               # 银灰盾边
        inner = set()
        for yy, xs in spts.items():
            if 2 <= yy - 4 <= 17:
                inner |= {(x, yy) for x in xs if cx - 7 <= x <= cx + 6}
            else:
                inner |= {(x, yy) for x in xs if cx - 4 <= x <= cx + 3 and yy <= 26}
        cv.pts(inner, 15)                             # 铁灰盾面
        # 金菱形盾心 + 绿宝石点
        for yy in range(8, 24):
            half = max(0, 6 - abs(yy - 16))
            for xx in range(cx - half, cx + half):
                cv.px(xx, yy, 8)
        cv.rect(cx - 2, 14, cx + 2, 18, 10)
        cv.px(cx - 1, 15, 2)
        cv.px(cx - 1, 16, 2)
    else:
        # 备选 B：素木框（8 LP）+ 软木面（赭褐 04 斑点）+ 5 张纸，无盾徽 / 无金属角包
        cv.rect(0, 0, W, H, 1)
        cv.rect(1, 1, W - 1, H - 1, 6)
        cv.rect(1, 1, W - 1, 3, 11)
        cv.rect(1, 1, 3, H - 1, 11)
        cv.rect(1, H - 3, W - 1, H - 1, 12)
        cv.rect(W - 3, 1, W - 1, H - 1, 12)
        cv.rect(9, 9, W - 9, H - 9, 1)
        cv.rect(10, 10, W - 10, H - 10, 4)
        # 软木斑（确定性）
        for yy in range(12, H - 12):
            for xx in range(12, W - 12):
                v = (xx * 5 + yy * 7) % 17
                if v == 0:
                    cv.px(xx, yy, 12)
                elif v == 3 and (xx + yy) % 2 == 0:
                    cv.px(xx, yy, 3)
        cv.rect(10, 10, W - 10, 12, 12)
        cv.rect(10, 10, 12, H - 10, 12)
        for (mx, my) in ((26, 4), (70, 4), (112, 4), (26, 110), (70, 110), (112, 110),
                         (4, 54), (132, 54)):
            cv.rect(mx, my, mx + 2, my + 2, 8)
            cv.px(mx, my, 2)

        draw_sheet(cv, 14, 14, 36, 30, n_lines=5, title_w=0.5, pins=1, felt=4)
        draw_sheet(cv, 56, 12, 40, 34, n_lines=6, title_w=0.55, pins=2, torn="br", felt=4)
        draw_sheet(cv, 102, 16, 26, 30, n_lines=4, title_w=0.6, pins=1, torn="tr", felt=4)
        draw_sheet(cv, 14, 52, 42, 34, base=3, shade=4, title=12, line=12,
                   n_lines=7, title_w=0.45, pins=1, felt=4)
        draw_sheet(cv, 64, 52, 56, 44, n_lines=9, title_w=0.5, pins=2, seal=(104, 82), felt=4)
    return cv


# =====================================================================
# 合成 / 检查
# =====================================================================
def load_bg() -> Image.Image:
    assert os.path.exists(BG_PATH), f"缺少已入库背景 {BG_PATH}（P-03 产物）"
    got = sha1_file(BG_PATH)
    assert got == BG_SHA1, f"guild-hall.png 与 P-03 产出的 sha1 不一致：{got}"
    im = Image.open(BG_PATH)
    assert im.size == (FW, FH) and im.mode == "RGB", (im.size, im.mode)
    return im.convert("RGB")


def composite(bg: Image.Image, exports: dict[str, Image.Image], scene_ts: dict) -> Image.Image:
    """按 D-013 叠放顺序把 4 件贴到 720×1280 背景上（每件按逻辑坐标 ×2 落位）。"""
    im = bg.convert("RGBA")
    for key in LAYER_ORDER:
        o = exports[key]
        r = scene_ts[key]
        assert o.size == (r["w"] * SCALE, r["h"] * SCALE), (key, o.size)
        im.alpha_composite(o, (r["x"] * SCALE, r["y"] * SCALE))
    out = im.convert("RGB")
    assert out.size == (FW, FH)
    return out


def check_object(key: str, cv: ObjCv, img2x: Image.Image, scene_ts: dict, bytes_len: int) -> dict:
    """单件硬自检：尺寸 / 通道 / alpha / 色板 / 2×2 对齐 / bbox / 与别的热点及 SPAWN 的关系 / 体积。"""
    r = scene_ts[key]
    assert img2x.mode == "RGBA", (key, img2x.mode)
    assert img2x.size == (r["w"] * SCALE, r["h"] * SCALE), (key, img2x.size)
    # alpha 仅 0/255
    alphas = set(img2x.getchannel("A").getdata())
    assert alphas <= {0, 255}, (key, alphas)
    assert 255 in alphas, key
    # 用色
    colors = img2x.getcolors(maxcolors=1 << 20)
    opaque = [(n, c) for n, c in colors if c[3] == 255]
    hexes = {"#%02X%02X%02X" % (c[0], c[1], c[2]) for _, c in opaque}
    off = sorted(hexes - PAL_SET)
    assert not off, f"{key} 板外色 {off}"
    cnt = {"#%02X%02X%02X" % (c[0], c[1], c[2]): n for n, c in opaque}
    # 2×2 对齐（零抗锯齿）
    px = img2x.load()
    for y in range(0, img2x.height, 2):
        for x in range(0, img2x.width, 2):
            c0 = px[x, y]
            assert px[x + 1, y] == c0 and px[x, y + 1] == c0 and px[x + 1, y + 1] == c0, (key, x, y)
    # bbox（逻辑 LP，相对物件矩形左上角）
    lp = cv.opaque_lp()
    xs = [p[0] for p in lp]
    ys = [p[1] for p in lp]
    bbox = (min(xs), min(ys), max(xs) + 1, max(ys) + 1)
    assert 0 <= bbox[0] and 0 <= bbox[1] and bbox[2] <= r["w"] and bbox[3] <= r["h"], (key, bbox)
    # 场景坐标下的像素：与别的物件矩形 / SPAWN 的关系
    scene_px = {(x + r["x"], y + r["y"]) for (x, y) in lp}
    overlap_other = {}
    for other in LAYER_ORDER:
        if other == key:
            continue
        ov = len(scene_px & rect_set(scene_ts[other]))
        overlap_other[other] = ov
    spawn_here = (scene_ts["SPAWN"]["x"] - r["x"], scene_ts["SPAWN"]["y"] - r["y"]) in lp
    assert bytes_len <= MAX_OBJ_BYTES, (key, bytes_len)
    return {
        "key": key, "colors": len(hexes), "off": off, "counts": cnt,
        "bbox_lp": bbox, "bbox_scene": (bbox[0] + r["x"], bbox[1] + r["y"],
                                         bbox[2] + r["x"], bbox[3] + r["y"]),
        "bytes": bytes_len, "opaque_px": len(lp), "hits": overlap_other,
        "spawn_hit": spawn_here, "rect": r,
    }


def check_geometry(checks: dict, scene_ts: dict):
    """跨物件 / 与 P-03 分区 / scene.ts 的硬断言。"""
    # scene.ts 坐标就是本轮派单冻结值
    for k, v in EXPECT.items():
        assert scene_ts[k] == v, f"scene.ts 与预期不一致 {k}: {scene_ts[k]} != {v}"
    # 物件互不踩框（各自矩形与别的物件矩形不相交）
    for a in LAYER_ORDER:
        for b in LAYER_ORDER:
            if a == b:
                continue
            assert checks[a]["hits"][b] == 0, f"{a} 的像素踩到 {b} 的矩形：{checks[a]['hits']}"
    # SPAWN 只落在地毯上（设计如此：出生点站毯上）
    assert checks["rug"]["spawn_hit"] is True, "地毯应覆盖 SPAWN (180,520)"
    for k in ("board", "table", "chair"):
        assert checks[k]["spawn_hit"] is False, f"{k} 不应覆盖 SPAWN"
    # 公告板：贴墙，下沿 = 214（墙带 24..204 下方 10 LP，与 P-03 留位一致），bbox 满框
    b = scene_ts["board"]
    assert b["y"] == 96 and b["y"] + b["h"] == 214, b
    assert BAND_WALL[0] <= b["y"] and b["y"] + b["h"] <= BAND_FLOOR[0] + 10
    assert checks["board"]["bbox_lp"] == (0, 0, b["w"], b["h"]), checks["board"]["bbox_lp"]
    assert checks["board"]["bbox_lp"] == (0, 0, b["w"], b["h"]), checks["board"]["bbox_lp"]
    # 地毯完全在木地板区
    rg = scene_ts["rug"]
    assert BAND_FLOOR[0] <= rg["y"] and rg["y"] + rg["h"] <= BAND_FLOOR[1], rg
    # 桌 / 椅在墙线以下、地板区内
    for k in ("table", "chair"):
        rr = scene_ts[k]
        assert rr["y"] >= BAND_FLOOR[0] - 4, (k, rr)
    # 角色可行区与物件不冲突的说明：桌/椅/毯允许进入（y-sort），不硬断言 PLAY_AREA


# =====================================================================
# 评审板
# =====================================================================
def _font(name: str, size: int):
    base = r"C:\Windows\Fonts"
    p = os.path.join(base, name)
    if os.path.exists(p):
        return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def _wrap_tokens(d, font, text, maxw):
    """按 token 折行：连续字母数字/符号不拆开，中文逐字可断。"""
    toks = re.findall(r"[A-Za-z0-9_.,:×=/+\-()]+|.", text)
    lines, cur = [], ""
    for t in toks:
        if d.textlength(cur + t, font=font) > maxw and cur:
            lines.append(cur)
            cur = t
        else:
            cur += t
    if cur:
        lines.append(cur)
    return lines


def crop_4x(img720: Image.Image, lp_x: int, lp_y: int, lp_w: int, lp_h: int, out_w: int, out_h: int) -> Image.Image:
    box = (lp_x * SCALE, lp_y * SCALE, (lp_x + lp_w) * SCALE, (lp_y + lp_h) * SCALE)
    return img720.crop(box).resize((out_w, out_h), Image.NEAREST)


def checker_bg(w: int, h: int, cell: int = 12) -> Image.Image:
    im = Image.new("RGB", (w, h), "#1E1A2C")
    d = ImageDraw.Draw(im)
    for y in range(0, h, cell):
        for x in range(0, w, cell):
            if ((x // cell) + (y // cell)) % 2 == 0:
                d.rectangle([x, y, min(x + cell, w) - 1, min(y + cell, h) - 1], fill="#2A2438")
    return im


def paste_on_checker(canvas: Image.Image, obj_rgba: Image.Image, x: int, y: int):
    w, h = obj_rgba.size
    tile = checker_bg(w, h)
    tile.paste(obj_rgba, (0, 0), obj_rgba)
    canvas.paste(tile, (x, y))


def phone_mock(comp720: Image.Image, scene_ts: dict) -> Image.Image:
    """390×844 视口模拟：整场景（含物件）CSS fit 1.083×（最近邻）+ 热点细线。"""
    W, H = 390, 844
    ph = Image.new("RGB", (W, H), "#14121A")
    d = ImageDraw.Draw(ph)
    sc = W / 360.0
    sw, sh = W, int(round(640 * sc))
    top = (H - sh) // 2
    ph.paste(comp720.resize((sw, sh), Image.NEAREST), (0, top))
    for k, col in (("board", "#E0C04A"), ("table", "#7FD6FF"), ("chair", "#CFD3DC"), ("rug", "#9CBB72")):
        r = scene_ts[k]
        x0 = r["x"] * sc
        y0 = top + r["y"] * sc
        d.rectangle([x0, y0, x0 + r["w"] * sc, y0 + r["h"] * sc], outline=col, width=1)
    f = _font("msyh.ttc", 14)
    d.text((10, top // 2 - 8), "视口 390×844 · 整场景 CSS fit 1.083×（390/360 非整数）", font=f, fill="#9A93A8")
    d.text((10, top + sh + (H - top - sh) // 2 - 8), "上下留边 = 顶部状态区 / 底部安全区（游戏内为 #14121A 底）", font=f, fill="#9A93A8")
    return ph


def build_board(comp720: Image.Image, exports: dict[str, Image.Image], alt_export: Image.Image,
                checks: dict, scene_ts: dict, comp_sha1: str, out_path: str, asset_note: str = ""):
    BG, PANEL, LINE, MUTED, TEXT, GOLD = "#14121A", "#1E1A2C", "#3B3452", "#9A93A8", "#F4ECD8", "#E0C04A"
    f_cn = lambda s: _font("msyh.ttc", s)
    f_bd = lambda s: _font("msyhbd.ttc", s)
    f_mono = lambda s: _font("consola.ttf", s)
    f_monob = lambda s: _font("consolab.ttf", s)

    W, H = 1680, 2200
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    d.text((28, 20), "ADVENTURER GUILD · PIXEL FRONT", font=f_monob(12), fill=GOLD)
    ttl = "P-04 场景物件（公告板 / 桌 / 椅 / 地毯）· 概念评审稿 v1.0（已审核通过 · 2026-12-24）"
    assert d.textlength(ttl, font=f_bd(29)) <= W - 56, "title too wide"
    d.text((28, 38), ttl, font=f_bd(29), fill=TEXT)
    sub1 = "定稿 v1.0：Q1–Q9 裁决 9/9（D-015）· 2× 出图（1 LP = 2 文件像素，同背景倍率）· RGBA 8-bit · 16 色板 · alpha 仅 0/255 · 2×2 零抗锯齿 · 单件 ≤16 KB"
    assert d.textlength(sub1, font=f_cn(13)) <= W - 56, "sub1 too wide"
    d.text((28, 80), sub1, font=f_cn(13), fill=MUTED)
    sub2 = "A 入库 · B 仅留档 · 量产落盘 src/assets/scenes/{board,table,chair,rug}.png（与 draft 同字节）｜ 合成对齐基于已入库 guild-hall.png"
    assert d.textlength(sub2, font=f_cn(13)) <= W - 56, "sub2 too wide"
    d.text((28, 98), sub2, font=f_cn(13), fill=MUTED)
    d.line([(28, 120), (W - 28, 120)], fill=LINE)

    # ---- 左：② 合成对齐图 720×1280 ----
    img.paste(comp720, (28, 140))
    d.rectangle([27, 139, 28 + 720, 140 + 1280], outline=LINE, width=1)
    d.text((28, 1426), "② 合成对齐图：guild-hall.png + 地毯 → 桌 / 椅 → 公告板（按逻辑坐标 2× 落位）· 720×1280 原尺寸",
           font=f_cn(13), fill=MUTED)

    # ---- 左：① 4 物件 2× 原尺寸（棋盘格看透明）----
    d.text((28, 1458), "① 候选稿 2× 原尺寸（棋盘格 = 透明区）· 公告板 A 主方案 / B 备选（B 仅留档，不入库）",
           font=f_bd(13), fill=GOLD)
    # 公告板 A / B
    paste_on_checker(img, exports["board"], 28, 1482)
    d.rectangle([27, 1481, 28 + 280, 1482 + 236], outline=LINE, width=1)
    d.text((28, 1722), "公告板 A 主 280×236 @ (220,192) · 已入库", font=f_cn(11), fill=TEXT)
    d.text((28, 1738), "逻辑 140×118 @ (110,96) → src/assets/scenes/board.png", font=f_cn(11), fill=MUTED)
    paste_on_checker(img, alt_export, 340, 1482)
    d.rectangle([339, 1481, 340 + 280, 1482 + 236], outline=LINE, width=1)
    d.text((340, 1722), "公告板 B 备选（软木 + 素框）280×236", font=f_cn(11), fill=MUTED)
    d.text((340, 1738), "仅评审板留档 · 不入库", font=f_cn(11), fill=MUTED)
    # 地毯 / 桌 / 椅
    paste_on_checker(img, exports["rug"], 28, 1764)
    d.rectangle([27, 1763, 28 + 336, 1764 + 216], outline=LINE, width=1)
    d.text((28, 1984), "地毯 336×216 @ (192,864) · 逻辑 168×108 @ (96,432) · 已入库", font=f_cn(11), fill=TEXT)
    paste_on_checker(img, exports["table"], 384, 1764)
    d.rectangle([383, 1763, 384 + 224, 1764 + 116], outline=LINE, width=1)
    d.text((384, 1884), "桌 224×116 @ (56,664) · 已入库", font=f_cn(11), fill=TEXT)
    d.text((384, 1900), "逻辑 112×58 @ (28,332)", font=f_cn(11), fill=MUTED)
    paste_on_checker(img, exports["chair"], 620, 1764)
    d.rectangle([619, 1763, 620 + 88, 1764 + 124], outline=LINE, width=1)
    d.text((620, 1892), "椅 88×124 · 已入库", font=f_cn(11), fill=TEXT)
    d.text((620, 1908), "@ (500,644)", font=f_cn(11), fill=MUTED)
    d.text((620, 1924), "逻辑 44×62", font=f_cn(11), fill=MUTED)

    # 左下注记（逐行硬断言宽度 ≤ 左列；超宽即报错而不是悄悄溢出）
    note_w = 748 - 28
    notes = [
        "文件：docs/art/p04-drafts/{board,board-b,table,chair,rug}.png（候选稿）+ composite.png（合成图）",
        "量产路径 src/assets/scenes/{board,table,chair,rug}.png（本轮不写）· 复现 python docs/art/tools/build_p04_concept.py --layers",
        "叠放（D-013）：背景 → 地毯 → 桌 / 椅 → 角色 y-sort（脚底）→ 公告板（贴墙，脚底 214）→ UI · alpha 无半透明、阴影在物件内部像素",
    ]
    ny = 2012
    for t in notes:
        assert d.textlength(t, font=f_cn(11)) <= note_w, (t, d.textlength(t, font=f_cn(11)))
        d.text((28, ny), t, font=f_cn(11), fill=MUTED)
        ny += 20
    assert ny <= 2100, ny

    # ---- 右列：③ 4× 局部（合成图裁切）----
    RX = 790
    d.text((RX, 140), "③ 4× 最近邻局部（合成图裁切；每格逻辑 106×70 → 424×280）", font=f_bd(14), fill=GOLD)
    crops = [
        ("公告板内侧（木框 / 羊皮纸 / 盾徽）", 112, 100),
        ("桌面（赭褐面 + 赤褐边 + 桌裙 / 腿）", 22, 328),
        ("椅（压顶 / 中板 / 座面 / 腿）", 238, 316),
        ("地毯纹理（象牙边带 / 菱形徽章）", 118, 442),
    ]
    cw, ch = 424, 280
    for i, (label, lx, ly) in enumerate(crops):
        cx = RX + (i % 2) * (cw + 14)
        cy = 168 + (i // 2) * (ch + 44)
        img.paste(crop_4x(comp720, lx, ly, 106, 70, cw, ch), (cx, cy))
        d.rectangle([cx - 1, cy - 1, cx + cw, cy + ch], outline=LINE, width=1)
        d.text((cx, cy + ch + 5), f"{i + 1}  {label}", font=f_cn(12), fill=TEXT)
        d.text((cx, cy + ch + 23), f"LP ({lx},{ly})…({lx + 106},{ly + 70})", font=f_mono(10), fill=MUTED)

    # ---- 右列：④ 390×844 视口模拟 ----
    y0 = 842
    d.text((RX, y0), "④ 390×844 视口模拟（整场景合成 · CSS fit 1.083×）", font=f_bd(14), fill=GOLD)
    sub = "热点细线：金=公告板 青=桌 银=椅 绿=地毯 · 上下留边 = 顶栏 / 安全区"
    assert d.textlength(sub, font=f_cn(11)) <= 404, "viewport sub too wide"
    assert d.textlength("④ 390×844 视口模拟（整场景合成 · CSS fit 1.083×）", font=f_bd(14)) <= 404, "viewport title too wide"
    d.text((RX, y0 + 22), sub, font=f_cn(11), fill=MUTED)
    img.paste(phone_mock(comp720, scene_ts), (RX, y0 + 46))
    d.rectangle([RX - 1, y0 + 45, RX + 390, y0 + 46 + 844], outline=LINE, width=1)

    # ---- 右列旁：⑤ 用色统计（4 物件不透明像素合计）----
    SX = RX + 410
    d.text((SX, y0), "⑤ 用色统计（4 物件不透明像素合计）", font=f_bd(14), fill=GOLD)
    union_cnt: dict[str, int] = {}
    for k in ("board", "table", "chair", "rug"):
        for hx, n in checks[k]["counts"].items():
            union_cnt[hx] = union_cnt.get(hx, 0) + n
    total = sum(union_cnt.values())
    used = sum(1 for _, _, hx, _ in PAL if union_cnt.get(hx, 0) > 0)
    yy = y0 + 30
    for idx, tok, hx, nm in PAL:
        n = union_cnt.get(hx, 0)
        pct = n / total * 100
        d.rectangle([SX, yy, SX + 16, yy + 16], fill=hx, outline=LINE)
        d.text((SX + 22, yy - 1), f"{idx} {tok}", font=f_mono(10), fill=TEXT)
        bar_x, bw = SX + 118, 150
        d.rectangle([bar_x, yy + 3, bar_x + bw, yy + 13], fill="#2A2438")
        if n:
            w_bar = max(2, min(bw, int(bw * pct / 40.0)))
            d.rectangle([bar_x, yy + 3, bar_x + w_bar, yy + 13], fill=hx)
        d.text((bar_x + bw + 8, yy - 1), f"{pct:5.1f}%  {n:>7}", font=f_mono(10), fill=TEXT if n else MUTED)
        yy += 21
    d.text((SX, yy + 2), f"用色 {used}/16 · 板外色 0 · 透明像素 alpha = 0（不透明合计 {total} px）", font=f_cn(11), fill=MUTED)

    # ---- 右列面板：自检 / 坐标·锚点·bbox / 叠放 / 待拍板 Q ----
    py0 = yy + 30
    d.rectangle([SX, py0, W - 28, H - 44], fill=PANEL, outline=LINE)
    ly = py0 + 8
    TX = SX + 10

    def line(txt, font=None, col=TEXT, dy=19, indent=0):
        nonlocal ly
        d.text((TX + indent, ly), txt, font=font or f_cn(10), fill=col)
        ly += dy

    maxw = W - 28 - TX - 8

    def wrap_block(label, v):
        nonlocal ly
        parts = _wrap_tokens(d, f_cn(10), v, maxw - (d.textlength(label, font=f_cn(10)) if label else 0))
        if label:
            d.text((TX, ly), label + parts[0], font=f_cn(10), fill=TEXT)
        else:
            d.text((TX, ly), parts[0], font=f_cn(10), fill=TEXT)
        ly += 16
        for extra in parts[1:]:
            d.text((TX + 14, ly), extra, font=f_cn(10), fill=TEXT)
            ly += 16
        ly += 2

    def wrap_gold(label, v):
        nonlocal ly
        parts = _wrap_tokens(d, f_cn(10), v, maxw - d.textlength(label, font=f_cn(10)))
        d.text((TX, ly), label + parts[0], font=f_cn(10), fill=GOLD)
        ly += 16
        for extra in parts[1:]:
            d.text((TX + 14, ly), extra, font=f_cn(10), fill=GOLD)
            ly += 16
        ly += 2

    line("自检（脚本硬断言）", f_bd(13), GOLD, 22)
    bc, tc, cc, rc = checks["board"], checks["table"], checks["chair"], checks["rug"]
    for t in [
        "尺寸 = 逻辑 ×2：公告板 280×236 · 桌 224×116 · 椅 88×124 · 地毯 336×216 √",
        f"RGBA 8-bit · alpha 仅 0/255（不透明 {total} px）· 板外色 0 √",
        "零抗锯齿：全部 2×2 块同色同 alpha √",
        f"用色：板 A {bc['colors']} · 桌 {tc['colors']} · 椅 {cc['colors']} · 毯 {rc['colors']}（合计 {used}/16）√",
        f"bbox：板 {bc['bbox_lp']} 满框 · 桌 {tc['bbox_lp']} · 椅 {cc['bbox_lp']} · 毯 {rc['bbox_lp']} √",
        "互不踩框：4 件像素砸进别件矩形 = 0 √；SPAWN(180,520) 仅落在地毯上（设计）√",
        f"scene.ts 硬断言：SCENE 360×640 / PLAY_AREA 14…346×220…616 / 4 rect 一致 √",
        f"体积：板 {bc['bytes']} B · 桌 {tc['bytes']} B · 椅 {cc['bytes']} B · 毯 {rc['bytes']} B（≤16384 B）√",
        f"合成对位：背景 sha1 {BG_SHA1[:8]}… 未改 · composite {comp_sha1[:8]}… 720×1280 √",
        asset_note or "量产：未落盘",
        "裁决：Q1–Q9 = 9/9 采纳推荐（D-015）· spec v1.0 · sheet v1.0 √",
    ]:
        wrap_block(None, t)

    ly += 4
    line("坐标 · 锚点 · bbox（逻辑 LP；文件 = ×2）", f_bd(13), GOLD, 22)
    for k, label in (("board", "公告板"), ("table", "桌"), ("chair", "椅"), ("rug", "地毯")):
        r = scene_ts[k]
        c = checks[k]
        wrap_block(f"{label}：", f"rect {r['x']},{r['y']} {r['w']}×{r['h']} → 文件 {r['w'] * 2}×{r['h'] * 2} @ ({r['x'] * 2},{r['y'] * 2}) · 锚点 ({ANCHORS[k][0]},{ANCHORS[k][1]}) · bbox {c['bbox_lp']}")

    ly += 4
    line("叠放顺序（D-013 已采纳；P-04 卡再冻结）", f_bd(13), GOLD, 22)
    wrap_block(None, "背景 guild-hall.png → 地毯 → 桌 / 椅 → 角色 y-sort（脚底）→ 公告板（贴墙，脚底 214）→ UI / 热点描边 / 对话气泡")

    ly += 4
    line("裁决结果（v1.0 · 2026-12-24 · 总调度受权裁决 · D-015；详见 p04-spec）", f_bd(13), GOLD, 22)
    qs = [
        ("Q1 = A：", "采用 2× 文件（1 LP = 2 文件像素，与背景同倍率），逻辑 rect ×2 落位；本 PR 内已订正 style-guide §2.4 场景物件行与 p03-spec §9 导出规则（注明 D-015）。"),
        ("Q2 = A：", "公告板主方案 A 定稿入库（绿毡 10 + 栗棕框 06/12 + 角包 15/07 + 金钉 08 + 顶盾徽 + 5 纸）；B（软木 04）仅评审板留档，不入库。"),
        ("Q3 = A：", "纸单保持不可读横线（标题粗条 + 断词细线），无真实文字。"),
        ("Q4 = A：", "顶盾徽 ×1 + 纸 5（大 2 小 3；1 张黄化 03、1 张带绿印）。"),
        ("Q5 = A：", "桌椅同木色系成套（06/11/12 + 04 高光 + 08 钉），桌面不放道具。"),
        ("Q6 = A：", "地毯满框 168×108、四角 10 LP 倒角、无流苏。"),
        ("Q7 = A：", "本期不做第二态（公告板 / 椅保持单态）。"),
        ("Q8 = A：", "阴影画在物件内部像素：纸单 2 LP 投影 01；桌 / 椅 01 描边收边；地毯不投影。"),
        ("Q9 = A：", "RGBA 8-bit/通道（PNG-32，透明底 alpha 仅 0/255）。"),
    ]
    for label, body in qs:
        wrap_gold(label, body)

    line("复现：python docs/art/tools/build_p04_concept.py --layers --dump <dir>", f_cn(10), MUTED, 18)
    d.text((W - 28 - 430, H - 24), "docs/art/p04-concept-sheet.png（v1.0）· tools/build_p04_concept.py --layers --assets",
           font=f_cn(10), fill=MUTED)

    img = reduce_board_palette(img)
    img.save(out_path, "PNG", optimize=True)
    assert os.path.getsize(out_path) <= MAX_BOARD_BYTES, os.path.getsize(out_path)


def reduce_board_palette(im: Image.Image) -> Image.Image:
    """把评审板收敛到「16 色色板 + 界面色 + 文字/底色混合色」固定集合（无抖动）；P 模式存盘省体积。"""
    def blend(a, b, t):
        ra, rb = h2r(a), h2r(b)
        return tuple(round(ra[i] * (1 - t) + rb[i] * t) for i in range(3))

    cols = [h2r(hx) for hx in IDX_HEX.values()]
    chrome = ("#14121A", "#1E1A2C", "#3B3452", "#9A93A8", "#F4ECD8", "#E0C04A", "#2A2438")
    cols += [h2r(c) for c in chrome]
    for fg in ("#F4ECD8", "#9A93A8", "#E0C04A", "#3B3452"):
        for bg in ("#14121A", "#1E1A2C"):
            for t in (0.33, 0.66):
                cols.append(blend(fg, bg, t))
    for fg in ("#7FD6FF", "#CFD3DC", "#9CBB72", "#F4E0C8"):
        for t in (0.35, 0.65):
            cols.append(blend(fg, "#14121A", t))
    cols = list(dict.fromkeys(cols))
    pal = Image.new("P", (1, 1))
    flat = [c for rgb in cols for c in rgb]
    pal.putpalette(flat + [0] * (768 - len(flat)))
    return im.quantize(palette=pal, dither=Image.Dither.NONE)


# =====================================================================
# main
# =====================================================================
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dump", help="导出目录（4× 局部 / 视口模拟 / 合成图 / 候选稿副本）")
    ap.add_argument("--no-board", action="store_true")
    ap.add_argument("--layers", action="store_true", help="打印逐件自检（默认行为）")
    ap.add_argument("--assets", action="store_true", help="把 4 张候选稿按同字节写入 src/assets/scenes/（需先过自检）")
    args = ap.parse_args(argv)

    scene_ts = read_scene_ts()
    for k, v in EXPECT.items():
        assert scene_ts[k] == v, f"scene.ts 与脚本预期不一致 {k}: {scene_ts[k]} != {v}"

    bg = load_bg()
    os.makedirs(DRAFTS, exist_ok=True)

    cvs = {"board": paint_board(True), "table": paint_table(), "chair": paint_chair(), "rug": paint_rug()}
    alt_cv = paint_board(False)
    exports = {k: cvs[k].export() for k in LAYER_ORDER}
    alt_export = alt_cv.export()

    checks: dict[str, dict] = {}
    for k in LAYER_ORDER:
        out = os.path.join(DRAFTS, f"{k}.png")
        exports[k].save(out, "PNG", optimize=True)
        b = os.path.getsize(out)
        checks[k] = check_object(k, cvs[k], exports[k], scene_ts, b)
        c = checks[k]
        print(f"[{k}] {exports[k].width}×{exports[k].height} RGBA colors={c['colors']}/16 off={len(c['off'])} "
              f"bbox={c['bbox_lp']} bytes={c['bytes']} hits={c['hits']} spawn={c['spawn_hit']}")
    alt_out = os.path.join(DRAFTS, "board-b.png")
    alt_export.save(alt_out, "PNG", optimize=True)
    # 备选 B 也做一遍轻量校验（同尺寸/色板/alpha/2×2）
    assert alt_export.size == exports["board"].size and alt_export.mode == "RGBA"
    alt_cols = alt_export.getcolors(maxcolors=1 << 20)
    alt_hex = {"#%02X%02X%02X" % c[:3] for n, c in alt_cols if c[3] == 255}
    assert alt_hex <= PAL_SET, alt_hex - PAL_SET
    print(f"[board-b] alt colors={len(alt_hex)}/16 bytes={os.path.getsize(alt_out)}")

    check_geometry(checks, scene_ts)

    comp = composite(bg, exports, scene_ts)
    comp_path = os.path.join(DRAFTS, "composite.png")
    comp.save(comp_path, "PNG", optimize=True)
    comp_sha1 = sha1_file(comp_path)
    print(f"composite: {comp_path} ({os.path.getsize(comp_path)} bytes) sha1={comp_sha1}")

    if args.assets:
        os.makedirs(ASSET_DIR, exist_ok=True)
        for k in LAYER_ORDER:
            src_p = os.path.join(DRAFTS, f"{k}.png")
            dst_p = os.path.join(ASSET_DIR, f"{k}.png")
            data = open(src_p, "rb").read()
            open(dst_p, "wb").write(data)
            assert sha1_file(dst_p) == sha1_file(src_p), (k, dst_p)
            print(f"[assets] {dst_p} ({len(data)} B) sha1={sha1_file(dst_p)} == draft")

    asset_ok = sum(1 for k in LAYER_ORDER
                   if os.path.exists(os.path.join(ASSET_DIR, f"{k}.png"))
                   and sha1_file(os.path.join(ASSET_DIR, f"{k}.png")) == sha1_file(os.path.join(DRAFTS, f"{k}.png")))
    asset_note = (f"量产 src/assets/scenes/{{board,table,chair,rug}}.png 与 draft 同字节（{asset_ok}/4）√" if asset_ok == 4
                  else f"量产未落盘（--assets 后重出；当前 {asset_ok}/4）")

    if args.dump:
        os.makedirs(args.dump, exist_ok=True)
        comp.save(os.path.join(args.dump, "composite.png"))
        for nm, lx, ly in (("board", 112, 100), ("table", 22, 328), ("chair", 238, 316), ("rug", 118, 442)):
            crop_4x(comp, lx, ly, 106, 70, 424, 280).save(os.path.join(args.dump, f"crop-{nm}.png"))
        phone_mock(comp, scene_ts).save(os.path.join(args.dump, "phone.png"))
        for k in LAYER_ORDER:
            exports[k].save(os.path.join(args.dump, f"{k}.png"))
        alt_export.save(os.path.join(args.dump, "board-b.png"))
        print("dump ->", args.dump)

    if not args.no_board:
        out_board = os.path.join(ART, "p04-concept-sheet.png")
        build_board(comp, exports, alt_export, checks, scene_ts, comp_sha1, out_board, asset_note)
        print(f"board: {out_board} ({os.path.getsize(out_board)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
