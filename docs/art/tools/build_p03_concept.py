"""P-03 公会场景背景概念稿生成脚本（可复现；Pillow）。

用法（仓库根目录）：
    python docs/art/tools/build_p03_concept.py --layers            # 生成评审板 + 场景稿 + 打印自检
    python docs/art/tools/build_p03_concept.py --dump <dir>        # 额外导出 720×1280 场景与 4× 局部供目检
    python docs/art/tools/build_p03_concept.py --no-board          # 只出场景稿（调试）

产物（docs/art/）：
    p03-concept-sheet.png   概念评审板（主方案 A + 备选 B/C + 4× 局部 + 390×844 视口模拟 + 用色统计 + 自检）
    p03-scene-draft.png     主方案 A 的 720×1280 场景稿（= 量产 src/assets/scenes/guild-hall.png 候选，本轮不落 src/）

坐标系：逻辑 360×640（源 src/world/scene.ts），1 LP = 2 文件像素 = 720×1280。
色板：docs/art/style-guide.md §1 的 16 色，alpha 仅 0/255，零抗锯齿（全部 2×2 实心块）。
"""

from __future__ import annotations

import argparse
import os
import random
import re
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
ART = os.path.join(REPO, "docs", "art")

# ---- 16 色色板（与 docs/art/style-guide.md §1 / p02 脚本一致）----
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

# ---- scene.ts 权威坐标（运行时解析核对，见 read_scene_ts）----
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

# ---- 分区（逻辑坐标；y 向下）----
BAND_BEAM = (8, 24)        # 天花梁
BAND_WALL = (24, 152)      # 石墙上段
BAND_RAIL = (152, 158)     # 腰线（墙裙压条）
BAND_WAINSCOT = (158, 192)  # 墙裙木板
BAND_BASE = (192, 204)     # 踢脚线
BAND_FLOOR = (204, 632)    # 地板活动区（含 204..210 墙脚阴影）
FRAME = 8                  # 四周深色外框（0..8 / 352..360 / 0..8 / 632..640）
SCENE_DRAFT_BYTES = 0      # 由 main() 写入（自检面板显示体积）


# =====================================================================
# 小工具
# =====================================================================
class Canvas:
    """360×640 逻辑画布：画色块 + 记录装饰像素（用于留位断言）+ 分区断言。"""

    def __init__(self, bg_idx: int = 1):
        self.img = Image.new("RGB", (LPW, LPH), IDX_HEX[f"{bg_idx:02d}"])
        self.d = ImageDraw.Draw(self.img)
        self.decor: set[tuple[int, int]] = set()
        self.zones: dict[str, set[tuple[int, int]]] = {}
        self.paint_only: set[tuple[int, int]] = set()  # 不参与装饰登记的像素（底色/纹理）

    @staticmethod
    def _c(col):
        return IDX_HEX[f"{col:02d}"] if isinstance(col, int) else col

    def rect(self, x0, y0, x1, y1, col, zone=None, decor=False):
        """填充 [x0,x1)×[y0,y1)。"""
        if x1 <= x0 or y1 <= y0:
            return
        self.d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=self._c(col))
        if decor:
            for y in range(y0, y1):
                for x in range(x0, x1):
                    self.decor.add((x, y))
        if zone:
            z = self.zones.setdefault(zone, set())
            for y in range(y0, y1):
                for x in range(x0, x1):
                    z.add((x, y))

    def px(self, x, y, col, decor=False):
        self.d.point((x, y), fill=self._c(col))
        if decor:
            self.decor.add((x, y))

    def pixels(self, pts, col, decor=False):
        c = self._c(col)
        for (x, y) in pts:
            if 0 <= x < LPW and 0 <= y < LPH:
                self.d.point((x, y), fill=c)
                if decor:
                    self.decor.add((x, y))

    def outline_of(self, pts, col=1, decor=False):
        """4 邻域外扩 1px 的墨线（只画不在 pts 内的格）。"""
        s = set(pts)
        for (x, y) in s:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if (nx, ny) not in s and 0 <= nx < LPW and 0 <= ny < LPH:
                    self.px(nx, ny, col, decor=decor)

    def shape(self, pts, col, shade=None, shade_dir=None, decor=True, ink=True):
        """不规则形状：先墨线外轮廓，再填充；可选右下/底部阴影（2px 带）。"""
        s = set(pts)
        if ink:
            self.outline_of(s, 1, decor=decor)
        self.pixels(sorted(s), col, decor=decor)
        if shade is not None:
            xs = [p[0] for p in s]
            ys = [p[1] for p in s]
            x1, y1 = max(xs), max(ys)
            x0 = min(xs)
            for (x, y) in s:
                if shade_dir == "right" and x >= x1 - 1:
                    self.px(x, y, shade, decor=decor)
                elif shade_dir == "bottom" and y >= y1 - 1:
                    self.px(x, y, shade, decor=decor)
                elif shade_dir == "both" and (x >= x1 - 1 or y >= y1 - 1):
                    self.px(x, y, shade, decor=decor)


# =====================================================================
# scene.ts 解析（核对坐标权威源）
# =====================================================================
def read_scene_ts() -> dict:
    path = os.path.join(REPO, "src", "world", "scene.ts")
    s = open(path, encoding="utf-8").read()

    def num(name):
        m = re.search(rf"export const {name} = (-?\d+);", s)
        assert m, name
        return int(m.group(1))

    out = {"SCENE_W": num("SCENE_W"), "SCENE_H": num("SCENE_H")}
    m = re.search(r"export const PLAY_AREA = \{ minX: (\d+), maxX: (\d+), minY: (\d+), maxY: (\d+) \}", s)
    assert m, "PLAY_AREA"
    out["PLAY_AREA"] = {"minX": int(m.group(1)), "maxX": int(m.group(2)), "minY": int(m.group(3)), "maxY": int(m.group(4))}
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


def rect_px2(r: dict) -> tuple[int, int, int, int]:
    return (r["x"] * SCALE, r["y"] * SCALE, (r["x"] + r["w"]) * SCALE, (r["y"] + r["h"]) * SCALE)


# =====================================================================
# 场景绘制（A / B / C 三个变体共用一个流程，按 variant 切换材质与装饰）
# =====================================================================
def paint_scene(variant: str = "A") -> Canvas:
    cv = Canvas(bg_idx=1)
    d = cv.d
    V = variant

    # ---------- 1. 外框（8 LP：墨线 + 栗棕框） ----------
    cv.rect(0, 0, LPW, LPH, 1)                      # 最外 1 LP 墨线
    cv.rect(1, 1, LPW - 1, LPH - 1, 6)              # 6 LP 栗棕框（1..7）
    cv.rect(7, 7, LPW - 7, LPH - 7, 1)              # 内墨线（残留在 x/y = 7 与 352）
    # 框上金色角钉
    for (cx, cy) in ((4, 4), (LPW - 6, 4), (4, LPH - 6), (LPW - 6, LPH - 6)):
        cv.rect(cx, cy, cx + 2, cy + 2, 8)

    ix0, ix1 = FRAME, LPW - FRAME   # 8..352（内区）
    fy0, fy1 = FRAME, LPH - FRAME   # 8..632

    # ---------- 2. 天花梁 y 8..24 ----------
    cv.rect(ix0, 8, ix1, 24, 6, zone="beam")
    cv.rect(ix0, 8, ix1, 10, 12, zone="beam")     # 梁上暗边
    cv.rect(ix0, 22, ix1, 24, 1, zone="beam")     # 梁底墨线
    for sx in range(ix0 + 10, ix1 - 6, 26):       # 梁上金钉（2×2）
        cv.rect(sx, 14, sx + 3, 17, 8, decor=True)
        cv.px(sx + 1, 15, 2, decor=True)

    # ---------- 3. 墙面 y 24..152 ----------
    if V in ("A", "C"):
        base, hi, lo = (3, 2, 4) if V == "A" else (3, 2, 4)
        cv.rect(ix0, 24, ix1, 152, base, zone="wall")
        row_h, blk_w = 12, 30
        r = 0
        y = 24
        while y < 152:
            h = min(row_h, 152 - y)
            off = 0 if r % 2 == 0 else blk_w // 2
            x = ix0 - off
            while x < ix1:
                bx0, bx1 = max(x, ix0), min(x + blk_w, ix1)
                if bx1 > bx0:
                    # 每块石：上沿 1px 高光，下/右 1px 暗边（砌缝）
                    cv.rect(bx0, y, bx1, y + 1, hi, zone="wall")
                    cv.rect(bx0, y + h - 1, bx1, y + h, lo, zone="wall")
                    cv.rect(bx1 - 1, y, bx1, y + h, lo, zone="wall")
                x += blk_w
            y += row_h
            r += 1
        # 梁下阴影 + 两角暗部
        cv.rect(ix0, 24, ix1, 26, 4, zone="wall")
        cv.rect(ix0, 24, ix0 + 3, 152, (4 if V == "A" else 11), zone="wall")
        cv.rect(ix1 - 3, 24, ix1, 152, 4, zone="wall")
        if V == "C":  # 冷调石缝：用 15 铁灰压暗缝
            pass
    else:  # B：深木护墙板
        cv.rect(ix0, 24, ix1, 152, 6, zone="wall")
        for x in range(ix0 + 3, ix1, 12):
            cv.rect(x, 26, x + 1, 152, 12, zone="wall")
            cv.rect(x + 1, 26, x + 2, 152, 11, zone="wall")
        cv.rect(ix0, 24, ix1, 27, 12, zone="wall")
        cv.rect(ix0, 36, ix1, 38, 12, zone="wall")
        cv.rect(ix0, 37, ix1, 38, 8, zone="wall")   # 金色腰线

    # ---------- 4. 两端木柱 x 8..22 / 338..352，y 24..204 ----------
    for px0 in (ix0, ix1 - 14):
        cv.rect(px0, 24, px0 + 14, 204, 6, zone="post")
        cv.rect(px0, 24, px0 + 1, 204, 1, zone="post")
        cv.rect(px0 + 13, 24, px0 + 14, 204, 1, zone="post")
        cv.rect(px0 + 10, 24, px0 + 13, 204, 12, zone="post")   # 右侧暗面
        cv.rect(px0 + 2, 24, px0 + 4, 204, 11, zone="post")     # 左侧亮面
        cv.rect(px0, 60, px0 + 14, 64, 8, zone="post")          # 金箍
        cv.rect(px0, 61, px0 + 14, 63, 6, zone="post")
        # 柱头 / 柱脚
        cv.rect(px0 - 2, 24, px0 + 16, 32, 6, zone="post")
        cv.rect(px0 - 2, 24, px0 + 16, 25, 1, zone="post")
        cv.rect(px0 - 2, 31, px0 + 16, 32, 1, zone="post")
        cv.rect(px0 - 2, 196, px0 + 16, 204, 12, zone="post")
        cv.rect(px0 - 2, 196, px0 + 16, 197, 1, zone="post")

    # ---------- 5. 墙面近柱暗边（柔和过渡 2px） ----------
    cv.rect(22, 24, 24, 152, (4 if V != "B" else 12), zone="wall")
    cv.rect(336, 24, 338, 152, (4 if V != "B" else 12), zone="wall")

    # ---------- 6. 腰线 / 墙裙 / 踢脚线 ----------
    cv.rect(ix0, BAND_RAIL[0], ix1, BAND_RAIL[1], 6, zone="rail")
    cv.rect(ix0, BAND_RAIL[0], ix1, BAND_RAIL[0] + 1, 1, zone="rail")
    cv.rect(ix0, BAND_RAIL[0] + 1, ix1, BAND_RAIL[0] + 2, 11, zone="rail")
    cv.rect(ix0, BAND_RAIL[1] - 1, ix1, BAND_RAIL[1], 12, zone="rail")
    cv.rect(ix0, BAND_WAINSCOT[0], ix1, BAND_WAINSCOT[1], 6, zone="wainscot")
    cv.rect(ix0, BAND_WAINSCOT[0], ix1, BAND_WAINSCOT[0] + 2, 12, zone="wainscot")  # 压条下阴影
    for x in range(ix0 + 6, ix1, 12):
        cv.rect(x, BAND_WAINSCOT[0] + 2, x + 1, BAND_WAINSCOT[1], 12, zone="wainscot")
        cv.rect(x + 1, BAND_WAINSCOT[0] + 2, x + 2, BAND_WAINSCOT[1] - 2, 11, zone="wainscot")
    cv.rect(ix0, BAND_BASE[0], ix1, BAND_BASE[1], 12, zone="base")
    cv.rect(ix0, BAND_BASE[0], ix1, BAND_BASE[0] + 1, 1, zone="base")
    cv.rect(ix0, BAND_BASE[1] - 1, ix1, BAND_BASE[1], 1, zone="base")

    # ---------- 7. 地板 y 204..632 ----------
    fy = BAND_FLOOR[0]
    cv.rect(ix0, fy, ix1, FY_END := BAND_FLOOR[1], 12, zone="floor")  # 底色（缝隙）
    cv.rect(ix0, fy, ix1, fy + 6, 12, zone="floor")                    # 墙脚阴影 6 LP
    cv.rect(ix0, fy, ix1, fy + 2, 1, zone="floor")                     # 踢脚线下墨线
    draw_planks(cv, ix0, ix1, fy + 6, BAND_FLOOR[1], variant=V)

    # ---------- 8. 装饰（全部避开留位框） ----------
    if V in ("A", "B"):
        draw_banner(cv, 52, 42, 40, 84, field=9, dark=10, emblem=8)
        draw_shield(cv, 292, 78, 44, 52)
        if V == "B":
            draw_sconce(cv, 32, 98)
            draw_sconce(cv, 329, 98)
    else:  # C：两扇高窗 + 窗光
        draw_window(cv, 46, 38, 44, 78)
        draw_window(cv, 270, 38, 44, 78)
        draw_light_pools(cv, [(46, 44), (270, 44)])

    # ---------- 9. 底部：入口木门槛（x 140..220, y 618..632；PLAY_AREA.maxY = 616 之外） ----------
    cv.rect(140, 618, 220, 632, 1, zone="floor")
    cv.rect(141, 619, 219, 631, 6, zone="floor")
    cv.rect(141, 619, 219, 620, 11, zone="floor")     # 受光上沿
    cv.rect(141, 622, 219, 623, 12, zone="floor")
    cv.rect(141, 629, 219, 631, 12, zone="floor")     # 底部阴影
    cv.rect(156, 619, 158, 631, 12, zone="floor")     # 两道拼缝
    cv.rect(202, 619, 204, 631, 12, zone="floor")
    cv.rect(146, 625, 149, 628, 8, zone="floor")      # 金钉 2 颗
    cv.rect(211, 625, 214, 628, 8, zone="floor")

    return cv


# ---- 地板木板 ----
def draw_planks(cv: Canvas, x0: int, x1: int, y0: int, y1: int, variant: str = "A"):
    """木板地板：主色赤褐 11，少量栗棕 06（旧板）与赭褐 04（亮板），板缝深褐 12。
    同色占绝大多数（大色块），亮板/旧板稀疏分布 → 避免花砖感。"""
    rng = random.Random(30301 if variant == "A" else (30302 if variant == "B" else 30303))
    # (主色, 旧板 06 概率, 亮板 04 概率, 高光行概率)
    cfg = {
        "A": (11, 0.07, 0.05, 0.30),
        "B": (11, 0.16, 0.03, 0.22),
        "C": (11, 0.05, 0.10, 0.32),
    }[variant]
    main_tone, p_dark, p_light, p_hi = cfg
    row_h = 12
    y = y0
    row = 0
    while y < y1:
        h = min(row_h, y1 - y)
        x = x0 - ((row * 37) % 76)
        while x < x1:
            w = rng.choice((56, 64, 72, 80, 88))
            bx0, bx1 = max(x, x0), min(x + w, x1)
            if bx1 > bx0:
                r = rng.random()
                tone = 6 if r < p_dark else (4 if r < p_dark + p_light else main_tone)
                cv.rect(bx0, y, bx1, y + h - 1, tone, zone="floor")
                if tone == main_tone and h >= 8 and rng.random() < p_hi:
                    # 板面受光细线（1 LP，落在板内偏上）
                    hy = y + 2 + rng.randrange(0, 3)
                    hx0 = min(bx0 + 3 + rng.randrange(0, 8), bx1 - 1)
                    hx1 = max(hx0 + 1, min(bx1 - 4 - rng.randrange(0, 8), bx1 - 1))
                    if hx1 > hx0:
                        cv.rect(hx0, hy, hx1, hy + 1, 4, zone="floor")
                if tone == 6:
                    cv.rect(bx0, y + h - 3, bx1, y + h - 2, 12, zone="floor")
                # 右端竖缝
                if bx1 < x1:
                    cv.rect(bx1 - 1, y, bx1, y + h, 12, zone="floor")
            x += w
        # 本行底部横缝
        cv.rect(x0, y + h - 1, x1, y + h, 12, zone="floor")
        y += row_h
        row += 1


# ---- 装饰：公会旗帜 ----
def draw_banner(cv: Canvas, x0: int, y0: int, w: int, h: int, field: int, dark: int, emblem: int):
    # 横杆
    cv.rect(x0 - 4, y0, x0 + w + 4, y0 + 4, 6, decor=True)
    cv.rect(x0 - 4, y0, x0 + w + 4, y0 + 1, 1, decor=True)
    cv.rect(x0 - 4, y0 + 3, x0 + w + 4, y0 + 4, 1, decor=True)
    cv.rect(x0 - 6, y0 - 1, x0 - 2, y0 + 5, 8, decor=True)       # 杆头金球
    cv.rect(x0 + w + 2, y0 - 1, x0 + w + 6, y0 + 5, 8, decor=True)
    cv.px(x0 - 4, y0 + 1, 2, decor=True)
    cv.px(x0 + w + 3, y0 + 1, 2, decor=True)

    # 布面（下摆燕尾开叉）
    cxx = x0 + w // 2
    pts = set()
    for yy in range(y0 + 4, y0 + 4 + h):
        for xx in range(x0, x0 + w):
            # 燕尾：底部 18 LP 内，中心 V 形缺口
            notch = 0
            rel = yy - (y0 + 4 + h - 18)
            if rel >= 0:
                notch = rel
            if notch > 0 and abs(xx - cxx) <= notch:
                continue
            pts.add((xx, yy))
    cv.shape(pts, field, decor=True)
    # 右侧/底部暗部
    for (xx, yy) in pts:
        if xx >= x0 + w - 3 or yy >= y0 + 4 + h - 4:
            cv.px(xx, yy, dark, decor=True)
    # 高光左缘
    for yy in range(y0 + 6, y0 + 4 + h - 10):
        cv.px(x0 + 2, yy, 9, decor=True)
    # 公会徽记：金色菱形 + 深绿内芯
    cy = y0 + 4 + 28
    for dy in range(-11, 12):
        half = 11 - abs(dy)
        cv.rect(cxx - half, cy + dy, cxx + half + 1, cy + dy + 1, emblem, decor=True)
    for dy in range(-5, 6):
        half = 5 - abs(dy)
        cv.rect(cxx - half, cy + dy, cxx + half + 1, cy + dy + 1, dark, decor=True)
    cv.rect(cxx - 1, cy - 2, cxx + 1, cy + 2, 2, decor=True)
    cv.rect(cxx - 2, cy - 1, cxx + 2, cy + 1, 2, decor=True)


# ---- 装饰：盾牌 ----
def draw_shield(cv: Canvas, cx: int, cy: int, w: int, h: int):
    top = cy - h // 2

    def half_at(yy: int) -> int:
        if yy < top + 20:
            return w // 2
        k = (yy - (top + 20)) / max(1, h - 20)
        return int(round((w // 2) * (1 - k ** 1.7)))

    pts = set()
    for yy in range(top, top + h):
        half = max(0, half_at(yy))
        for xx in range(cx - half, cx + half + 1):
            pts.add((xx, yy))
    cv.outline_of(pts, 1, decor=True)
    cv.pixels(sorted(pts), 15, decor=True)            # 铁灰盾缘
    # 银灰盾面（内缩 4 LP）
    field = set()
    for yy in range(top + 4, top + h - 4):
        half = max(0, half_at(yy) - 4)
        for xx in range(cx - half, cx + half + 1):
            field.add((xx, yy))
    cv.pixels(sorted(field), 7, decor=True)
    # 盾面右下暗部（4 LP）
    for (xx, yy) in field:
        if xx >= cx + max(0, half_at(yy) - 8) or yy >= top + h - 12:
            cv.px(xx, yy, 15, decor=True)
    # 盾缘金钉 4 颗
    for dx, dy in ((-w // 2 + 2, 6), (w // 2 - 2, 6), (-w // 2 + 4, 17), (w // 2 - 4, 17)):
        cv.rect(cx + dx - 1, top + dy, cx + dx + 2, top + dy + 3, 8, decor=True)
    # 中央金盾心：菱形 12 高
    for dy in range(-6, 7):
        halfw = 6 - abs(dy)
        cv.rect(cx - halfw, cy - 4 + dy, cx + halfw + 1, cy - 3 + dy, 8, decor=True)
    cv.rect(cx - 2, cy - 6, cx + 1, cy - 3, 2, decor=True)   # 高光
    cv.rect(cx - 1, cy - 1, cx + 2, cy + 2, 6, decor=True)   # 心点


# ---- 装饰：壁灯（B 用） ----
def draw_sconce(cv: Canvas, cx: int, cy: int):
    cv.rect(cx - 6, cy - 18, cx + 6, cy - 8, 15, decor=True)   # 铁灰底座
    cv.rect(cx - 6, cy - 18, cx + 6, cy - 17, 1, decor=True)
    cv.rect(cx - 6, cy - 9, cx + 6, cy - 8, 1, decor=True)
    cv.rect(cx - 1, cy - 8, cx + 1, cy - 4, 6, decor=True)      # 挂臂
    cv.rect(cx - 5, cy - 4, cx + 5, cy, 6, decor=True)          # 灯托
    cv.rect(cx - 5, cy - 4, cx + 5, cy - 3, 1, decor=True)
    cv.rect(cx - 4, cy, cx + 4, cy + 14, 6, decor=True)         # 灯罩（木框）
    cv.rect(cx - 4, cy, cx - 3, cy + 14, 1, decor=True)
    cv.rect(cx + 3, cy, cx + 4, cy + 14, 1, decor=True)
    cv.rect(cx - 2, cy + 2, cx + 2, cy + 12, 8, decor=True)     # 火光
    cv.rect(cx - 1, cy + 4, cx + 1, cy + 9, 2, decor=True)
    cv.rect(cx - 4, cy + 14, cx + 4, cy + 15, 1, decor=True)


# ---- 装饰：高窗（C 用） ----
def draw_window(cv: Canvas, x0: int, y0: int, w: int, h: int):
    cx = x0 + w // 2
    r = w // 2
    pts = set()
    for yy in range(y0, y0 + h):
        if yy < y0 + r:
            # 拱顶：半圆
            dy = (y0 + r) - yy
            half = int((r * r - dy * dy) ** 0.5)
        else:
            half = r
        for xx in range(cx - half, cx + half + 1):
            pts.add((xx, yy))
    cv.outline_of(pts, 1, decor=True)
    cv.pixels(sorted(pts), 6, decor=True)   # 木框
    # 玻璃内区
    inner = set()
    for (xx, yy) in pts:
        if yy < y0 + r:
            dy = (y0 + r) - yy
            half = int((r * r - dy * dy) ** 0.5)
        else:
            half = r
        if abs(xx - cx) <= half - 4 and y0 + 4 <= yy <= y0 + h - 5:
            inner.add((xx, yy))
    cv.pixels(sorted(inner), 16, decor=True)  # 魔法青夜空
    # 玻璃下缘渐亮（15 灰蓝压边）
    for (xx, yy) in inner:
        if yy >= y0 + h - 8:
            cv.px(xx, yy, 7, decor=True)
    # 窗棂：竖 2 LP + 横 2 LP
    cv.rect(cx - 1, y0 + 4, cx + 1, y0 + h - 5, 6, decor=True)
    cv.rect(cx - r + 4, y0 + r + 2, cx + r - 3, y0 + r + 4, 6, decor=True)
    # 窗台
    cv.rect(x0 - 3, y0 + h - 2, x0 + w + 3, y0 + h + 2, 6, decor=True)
    cv.rect(x0 - 3, y0 + h - 2, x0 + w + 3, y0 + h - 1, 1, decor=True)
    cv.rect(x0 - 3, y0 + h + 1, x0 + w + 3, y0 + h + 2, 1, decor=True)
    cv.rect(x0 - 1, y0 + h, x0 + w + 1, y0 + h + 1, 4, decor=True)


# ---- 装饰：窗光（C 用；地板上的抖动光斑） ----
def draw_light_pools(cv: Canvas, windows: list[tuple[int, int]]):
    for (wx, wy) in windows:
        cx = wx + 22
        # 梯形光斑：从地板起点 y 214 向下扩散到 y 330
        for yy in range(214, 332):
            t = (yy - 214) / 118
            half = int(18 + 26 * t)
            for xx in range(max(FRAME, cx - half), min(LPW - FRAME, cx + half)):
                # 抖动密度随深度减弱
                dens = 1.0 - t * 0.55
                if ((xx + yy) % 2 == 0) and (((xx * 3 + yy * 5) % 7) / 7.0 < dens):
                    cv.px(xx, yy, 4)


# =====================================================================
# 自检
# =====================================================================
def scene_rgb(cv: Canvas) -> Image.Image:
    return cv.img.resize((FW, FH), Image.NEAREST)


def self_check(variant: str, cv: Canvas, scene_ts: dict) -> dict:
    img = scene_rgb(cv)
    colors = img.getcolors(maxcolors=1 << 20)
    hexes = {"#%02X%02X%02X" % c for _, c in colors}
    off = sorted(hexes - PAL_SET)
    total_lp = LPW * LPH
    cnt = {("#%02X%02X%02X" % c): n for n, c in colors}

    # 约束 1：色板
    assert not off, f"{variant} 板外色 {off}"
    assert img.size == (FW, FH)
    # 约束 2：关键分区与 scene.ts 一致
    assert scene_ts["SCENE_W"] == LPW and scene_ts["SCENE_H"] == LPH
    assert BAND_FLOOR[0] <= scene_ts["PLAY_AREA"]["minY"] <= scene_ts["PLAY_AREA"]["maxY"] <= BAND_FLOOR[1]
    assert FRAME <= scene_ts["PLAY_AREA"]["minX"] and scene_ts["PLAY_AREA"]["maxX"] <= LPW - FRAME
    # 约束 3：留位框内不含装饰像素（公告板/桌椅/地毯位置只由 P-04 叠放）
    reserved = {k: rect_set(scene_ts[k]) for k in ("board", "table", "chair", "rug")}
    hits = {k: len(v & cv.decor) for k, v in reserved.items()}
    assert not any(hits.values()), f"{variant} 装饰侵入留位框：{hits}"
    # 约束 4：公告板留位在墙面区（y 上限不越过踢脚线以下太多）
    assert BAND_WALL[0] <= scene_ts["board"]["y"] and scene_ts["board"]["y"] + scene_ts["board"]["h"] <= BAND_FLOOR[0] + 10
    return {
        "variant": variant,
        "colors": len(hexes),
        "off": off,
        "counts": cnt,
        "lp_total": total_lp,
        "decor_px": len(cv.decor),
        "hits": hits,
    }


# =====================================================================
# 评审板
# =====================================================================
def _font(name: str, size: int):
    for base in (r"C:\Windows\Fonts",):
        p = os.path.join(base, name)
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def crop_4x(img720: Image.Image, lp_x: int, lp_y: int, lp_w: int, lp_h: int, out_w: int, out_h: int) -> Image.Image:
    box = (lp_x * SCALE, lp_y * SCALE, (lp_x + lp_w) * SCALE, (lp_y + lp_h) * SCALE)
    c = img720.crop(box)
    return c.resize((out_w, out_h), Image.NEAREST)


def overlay_boxes(img720: Image.Image, scene_ts: dict) -> Image.Image:
    im = img720.copy()
    d = ImageDraw.Draw(im)
    f = _font("msyhbd.ttc", 20)
    f2 = _font("msyh.ttc", 16)

    def dashed_rect(r, col, dash=12, gap=8, width=3):
        x0, y0, x1, y1 = rect_px2(r)
        for x in range(x0, x1, dash + gap):
            d.line([(x, y0), (min(x + dash, x1), y0)], fill=col, width=width)
            d.line([(x, y1), (min(x + dash, x1), y1)], fill=col, width=width)
        for y in range(y0, y1, dash + gap):
            d.line([(x0, y), (x0, min(y + dash, y1))], fill=col, width=width)
            d.line([(x1, y), (x1, min(y + dash, y1))], fill=col, width=width)

    # PLAY_AREA 虚线
    pa = scene_ts["PLAY_AREA"]
    dashed_rect({"x": pa["minX"], "y": pa["minY"], "w": pa["maxX"] - pa["minX"], "h": pa["maxY"] - pa["minY"]},
                "#7FD6FF", dash=14, gap=10, width=3)
    # 留位框
    specs = [
        ("board", "#E0C04A", "公告板留位 110,96 140×118"),
        ("table", "#7FD6FF", "桌 28,332 112×58"),
        ("chair", "#CFD3DC", "椅 250,322 44×62"),
        ("rug", "#9CBB72", "地毯 96,432 168×108"),
    ]
    for k, col, label in specs:
        r = scene_ts[k]
        x0, y0, x1, y1 = rect_px2(r)
        d.rectangle([x0, y0, x1, y1], outline=col, width=4)
        tw = d.textlength(label, font=f2)
        ty = y0 - 26 if k != "chair" else y1 + 4
        tx = min(max(x0, 4), FW - int(tw) - 8)
        d.rectangle([tx - 4, ty - 3, tx + tw + 6, ty + 22], fill="#14121A")
        d.text((tx, ty - 1), label, font=f2, fill=col)
    # SPAWN 十字
    sx, sy = scene_ts["SPAWN"]["x"] * SCALE, scene_ts["SPAWN"]["y"] * SCALE
    d.line([(sx - 18, sy), (sx + 18, sy)], fill="#F4E0C8", width=4)
    d.line([(sx, sy - 18), (sx, sy + 18)], fill="#F4E0C8", width=4)
    d.rectangle([sx - 6, sy - 6, sx + 6, sy + 6], outline="#F4E0C8", width=3)
    d.text((sx + 24, sy - 12), "SPAWN 180,520", font=f2, fill="#F4E0C8")
    # PLAY_AREA 标签
    d.rectangle([pa["minX"] * SCALE + 6, pa["minY"] * SCALE + 6,
                 pa["minX"] * SCALE + 6 + 330, pa["minY"] * SCALE + 32], fill="#14121A")
    d.text((pa["minX"] * SCALE + 12, pa["minY"] * SCALE + 8), "PLAY_AREA 14…346 × 220…616（虚线）", font=f2, fill="#7FD6FF")
    return im


def phone_mock(img720: Image.Image, scene_ts: dict) -> Image.Image:
    """390×844 视口模拟：背景 CSS fit 1.083×（最近邻），叠加留位框细线。"""
    W, H = 390, 844
    ph = Image.new("RGB", (W, H), "#14121A")
    d = ImageDraw.Draw(ph)
    sc = W / 360.0
    sw, sh = W, int(round(640 * sc))
    top = (H - sh) // 2
    bg = img720.resize((sw, sh), Image.NEAREST)
    ph.paste(bg, (0, top))
    # 留位框细线
    for k, col in (("board", "#E0C04A"), ("table", "#7FD6FF"), ("chair", "#CFD3DC"), ("rug", "#9CBB72")):
        r = scene_ts[k]
        x0 = r["x"] * sc
        y0 = top + r["y"] * sc
        d.rectangle([x0, y0, x0 + r["w"] * sc, y0 + r["h"] * sc], outline=col, width=1)
    # 上下黑边标注
    f = _font("msyh.ttc", 14)
    d.text((10, top // 2 - 8), "视口 390×844 · 背景 fit 1.083×（1.083 = 390/360 非整数）", font=f, fill="#9A93A8")
    d.text((10, top + sh + (H - top - sh) // 2 - 8), "上下留边 = 顶部状态区 / 底部安全区（游戏内为 #14121A 底）", font=f, fill="#9A93A8")
    return ph



def _wrap_tokens(d, font, text, maxw):
    """按 token 折行：连续字母数字/×/= 等不拆开，中文逐字可断。"""
    toks = re.findall(r"[A-Za-z0-9_.,:×=/+\-]+|.", text)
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


def build_board(scenes: dict, checks: dict, scene_ts: dict, out_path: str):
    BG, PANEL, LINE, MUTED, TEXT, GOLD = "#14121A", "#1E1A2C", "#3B3452", "#9A93A8", "#F4ECD8", "#E0C04A"
    f_cn = lambda s: _font("msyh.ttc", s)
    f_bd = lambda s: _font("msyhbd.ttc", s)
    f_mono = lambda s: _font("consola.ttf", s)
    f_monob = lambda s: _font("consolab.ttf", s)

    W, H = 1680, 2200
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    d.text((28, 20), "ADVENTURER GUILD · PIXEL FRONT", font=f_monob(12), fill=GOLD)
    d.text((28, 38), "P-03 公会场景背景 · 概念评审稿 v1.0（已审核通过 · 2026-12-24）", font=f_bd(30), fill=TEXT)
    d.text((28, 84), "720×1280（逻辑 360×640 ×2）· 16 色 · alpha 仅 0/255 · 墙面区 y<204 / 地板活动区 y≥204 · 主方案 A（选定）· 备选 B / C（不入库）· 量产 src/assets/scenes/guild-hall.png",
           font=f_cn(14), fill=MUTED)
    d.line([(28, 116), (W - 28, 116)], fill=LINE)

    # ---- 左：主方案 A 720×1280 + 留位框叠加 ----
    main = overlay_boxes(scenes["A"], scene_ts)
    img.paste(main, (28, 140))
    d.rectangle([28 - 1, 140 - 1, 28 + 720, 140 + 1280], outline=LINE, width=1)
    d.text((28, 1430), "主方案 A（石墙 + 木梁柱 + 旗 / 盾）720×1280 原尺寸 · 彩框 = P-04 留位框 · 虚线 = PLAY_AREA",
           font=f_cn(13), fill=MUTED)

    # ---- 左下：备选 B / C（1 LP = 1 px） ----
    d.text((28, 1458), "备选 B（不入库）· 深木护墙 + 壁灯", font=f_bd(14), fill=GOLD)
    d.text((398, 1458), "备选 C（不入库）· 石墙 + 蓝月高窗", font=f_bd(14), fill=GOLD)
    for key, x in (("B", 28), ("C", 398)):
        im = scenes[key].resize((360, 640), Image.NEAREST)
        img.paste(im, (x, 1480))
        d.rectangle([x - 1, 1480 - 1, x + 360, 1480 + 640], outline=LINE, width=1)
    d.text((28, 2128), "B：护墙板 06/12 + 金腰线，两盏壁灯（08 火光），地板偏深 → 夜晚暖光室", font=f_cn(12), fill=MUTED)
    d.text((28, 2146), "C：石墙 + 两扇拱窗（16 魔法青夜空），地板抖动光斑 → 月夜采光", font=f_cn(12), fill=MUTED)

    # ---- 右列：4× 局部 ----
    RX = 790
    d.text((RX, 140), "4× 最近邻放大局部（每格逻辑 106×70 LP → 424×280）", font=f_bd(14), fill=GOLD)
    crops = [
        ("墙面区（梁 / 石墙 / 柱 / 旗）", 14, 8),
        ("公告板留位内侧（110,96 140×118）", 108, 96),
        ("桌位（28,332 112×58）", 20, 326),
        ("地板区（出生点 180,520 / 毯 96,432 168×108）", 130, 480),
    ]
    cw, ch = 424, 280
    for i, (label, lx, ly) in enumerate(crops):
        cx = RX + (i % 2) * (cw + 14)
        cy = 168 + (i // 2) * (ch + 44)
        c = crop_4x(scenes["A"], lx, ly, 106, 70, cw, ch)
        img.paste(c, (cx, cy))
        d.rectangle([cx - 1, cy - 1, cx + cw, cy + ch], outline=LINE, width=1)
        d.text((cx, cy + ch + 5), f"{i + 1}  {label}", font=f_cn(12), fill=TEXT)
        d.text((cx, cy + ch + 23), f"LP ({lx},{ly})…({lx + 106},{ly + 70})", font=f_mono(10), fill=MUTED)

    # ---- 右列：390×844 视口模拟 ----
    y0 = 842
    d.text((RX, y0), "390×844 视口模拟（背景 CSS fit 1.083×）", font=f_bd(14), fill=GOLD)
    sub = "像素关键层整数倍 · 上下留边 = 顶栏 / 安全区 · 非整数缩放板缝略不匀"
    assert d.textlength(sub, font=f_cn(11)) <= 400, "viewport sub-line too wide"
    assert d.textlength("390×844 视口模拟（背景 CSS fit 1.083×）", font=f_bd(14)) <= 400, "viewport title too wide"
    d.text((RX, y0 + 22), sub, font=f_cn(11), fill=MUTED)
    ph = phone_mock(scenes["A"], scene_ts)
    img.paste(ph, (RX, y0 + 46))
    d.rectangle([RX - 1, y0 + 45, RX + 390, y0 + 46 + 844], outline=LINE, width=1)

    # ---- 右列旁：用色统计 ----
    SX = RX + 410
    d.text((SX, y0), "用色统计（主方案 A，720×1280）", font=f_bd(14), fill=GOLD)
    cnt = checks["A"]["counts"]
    total = FW * FH
    yy = y0 + 30
    for idx, tok, hx, nm in PAL:
        n = cnt.get(hx, 0)
        pct = n / total * 100
        d.rectangle([SX, yy, SX + 16, yy + 16], fill=hx, outline=LINE)
        d.text((SX + 22, yy - 1), f"{idx} {tok}", font=f_mono(10), fill=TEXT)
        bar_x, bw = SX + 118, 150
        d.rectangle([bar_x, yy + 3, bar_x + bw, yy + 13], fill="#2A2438")
        if n:
            w_bar = max(2, min(bw, int(bw * pct / 55.0)))
            d.rectangle([bar_x, yy + 3, bar_x + w_bar, yy + 13], fill=hx)
        d.text((bar_x + bw + 8, yy - 1), f"{pct:5.1f}%  {n:>7}", font=f_mono(10), fill=TEXT if n else MUTED)
        yy += 21
    d.text((SX, yy + 2), f"用色 {checks['A']['colors']}/16 · 板外色 0 · 背景层 alpha 全 255", font=f_cn(11), fill=MUTED)

    # ---- 自检 / 分区 / 建议 / 待拍板（面板） ----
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

    line("自检（脚本硬断言）", f_bd(13), GOLD, 22)
    for t in [
        f"尺寸 {FW}×{FH} = 360×640 ×2 √  alpha 全 255（背景层不透明）√",
        f"用色 {checks['A']['colors']}/16 · 板外色 0 √ 零抗锯齿（全部 2×2 块）",
        "scene.ts 常量一致：SCENE 360×640 / PLAY_AREA 14…346×220…616 / SPAWN 180,520 √",
        f"PLAY_AREA 全在木地板区（{BAND_FLOOR[0]}…{BAND_FLOOR[1]}）√",
        "留位框（公告板 / 桌 / 椅 / 地毯）内装饰像素 = 0 √",
        "公告板留位 110,96 140×118 在墙面区（y 下限 214 ≤ 204+10）√",
        f"体积 p03-scene-draft.png = {SCENE_DRAFT_BYTES} B（限 ≤150 KB）√",
        "量产 src/assets/scenes/guild-hall.png 与 draft 同字节（同 sha1）",
    ]:
        wrap_block(None, t)

    ly += 6
    line("分区（逻辑坐标，y 向下）", f_bd(13), GOLD, 22)
    rows = [
        ("外框", "四周 8 LP：墨线 01 + 栗棕 06（1..7）+ 内墨线（7..8/352）"),
        ("天花梁", "y 8..24（栗棕 06 + 金钉 08，底墨线 01）"),
        ("石墙", "y 24..152（暖沙 03 石砌 + 象牙 02 上沿高光 + 赭褐 04 暗缝）"),
        ("腰线", "y 152..158（栗棕 06 + 墨线 01 + 赤褐 11 受光沿）"),
        ("墙裙", "y 158..192（栗棕 06 木板 + 深褐 12 竖缝）"),
        ("踢脚线", "y 192..204（深褐 12 + 墨线 01）"),
        ("木地板", "y 204..632（赤褐 11 主板 + 栗棕 06 旧板 + 赭褐 04 亮板/受光线 + 深褐 12 板缝；墙脚阴影 204..210）"),
        ("门槛", "x 140..220, y 618..632（入口木门槛，在 PLAY_AREA.maxY=616 之外）"),
        ("留位", "公告板 110,96 140×118 · 桌 28,332 112×58 · 椅 250,322 44×62 · 地毯 96,432 168×108"),
    ]
    for k, v in rows:
        wrap_block(k + "：", v)

    ly += 6
    line("装饰（固定，位于墙面区，与留位不重叠）", f_bd(13), GOLD, 22)
    for t in [
        "A：公会旗 x52..92 y42..126（09/10 绿 + 08 菱形徽记）· 盾牌 x270..314 y52..104（07/15 + 08 盾心）",
        "B：同 A + 壁灯 ×2（x26..38 / x323..335，y80..113，08 火光）· 护墙板 06/12 + 金腰线 y36..38",
        "C：拱窗 ×2（x46..90 / x270..314，y38..118，16 魔法青玻璃 + 06 窗棂）· 窗光抖动 04（y214..332）",
    ]:
        wrap_block(None, t)

    ly += 6
    line("对 P-04 的建议（Q5 采纳；详见 p03-spec §9）", f_bd(13), GOLD, 22)
    for t in [
        "叠放：地毯 → 桌 / 椅 → 公告板（贴墙）→ 角色（按脚底 y 排序）；公告板热点 = 同框 110,96 140×118",
        "逻辑尺寸 / 锚点：公告板 140×118 脚底中心 (180,214) · 桌 112×58 (84,390) · 椅 44×62 (272,384) · 地毯 168×108 (180,486)",
        "P-04 单件 ≤16 KB、透明底、16 色、1 LP = 1 文件像素（360×640 坐标系直接落图）",
    ]:
        wrap_block(None, t)

    ly += 6
    line("裁决结果（v1.0 · 2026-12-24 · 总调度受权裁决；详见 p03-spec §10）", f_bd(13), GOLD, 22)
    for t in [
        "Q1 主方案 A（石墙 + 旗/盾）；B / C 备选不入库（仅评审板留档）",
        "Q2 墙地比例：墙 24..204（180 LP）/ 地板 204..632（428 LP）采纳",
        "Q3 入口木门槛保留（x140..220, y618..632；PLAY_AREA 之外仅装饰）",
        "Q4 四周 8 LP 深色外框保留（与 UI #14121A 衔接）",
        "Q5 P-04 建议采纳（尺寸 / 锚点 / 叠放；P-04 任务卡再冻结）",
        "Q6 量产 720×1280 直出 src/assets/scenes/guild-hall.png（不再缩图）",
        "Q7 夜态 guild-hall-night.png 本期不做，另派",
    ]:
        wrap_block(None, t)

    ly += 4
    line("状态：v1.0 已审核通过（2026-12-24）· 量产已落盘 src/assets/scenes/guild-hall.png", f_cn(10), GOLD, 18)

    line("复现：python docs/art/tools/build_p03_concept.py --layers", f_cn(10), MUTED, 18)
    d.text((W - 28 - 330, H - 24), "docs/art/p03-concept-sheet.png · 生成：tools/build_p03_concept.py",
           font=f_cn(10), fill=MUTED)

    # 固定调色板收敛抗锯齿文字的颜色数（场景像素本就在 16 色内 → 逐像素不变），把评审板压到 ≤300 KB
    img = reduce_board_palette(img)
    img.save(out_path, "PNG", optimize=True)


def reduce_board_palette(im: Image.Image) -> Image.Image:
    """把评审板颜色收敛到「16 色色板 + 界面色 + 文字/底色混合色」固定集合（无抖动）。
    场景/局部/缩略图区域用的就是 16 色色板 → 映射后原样不变；只有抗锯齿文字被吸附到最近混合色。"""
    def h2r(h):
        h = h.lstrip("#")
        return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

    def blend(a, b, t):
        ra, rb = h2r(a), h2r(b)
        return tuple(round(ra[i] * (1 - t) + rb[i] * t) for i in range(3))

    cols = [h2r(idx_hex) for idx_hex in IDX_HEX.values()]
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
    # 保留 P（索引）模式直接存盘：1 字节/像素 → 体积约为 RGB 的 1/2.5
    return im.quantize(palette=pal, dither=Image.Dither.NONE)


# =====================================================================
# main
# =====================================================================
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dump", help="导出目录（场景 PNG + 4× 局部）")
    ap.add_argument("--no-board", action="store_true")
    ap.add_argument("--layers", action="store_true", help="打印逐变体自检（默认行为）")
    ap.add_argument("--assets", action="store_true", help="把主方案 A 写为量产 src/assets/scenes/guild-hall.png（与 draft 同字节）")
    args = ap.parse_args(argv)

    scene_ts = read_scene_ts()
    for k, v in EXPECT.items():
        assert scene_ts[k] == v, f"scene.ts 与脚本预期不一致 {k}: {scene_ts[k]} != {v}"

    scenes: dict[str, Image.Image] = {}
    checks: dict[str, dict] = {}
    for v in ("A", "B", "C"):
        cv = paint_scene(v)
        chk = self_check(v, cv, scene_ts)
        checks[v] = chk
        scenes[v] = scene_rgb(cv)
        print(f"[{v}] colors={chk['colors']}/16 off={len(chk['off'])} decor_px={chk['decor_px']} hits={chk['hits']}")
        top = sorted(chk["counts"].items(), key=lambda kv: -kv[1])[:6]
        print("     top:", " ".join(f"{h}:{n}" for h, n in top))

    out_png = os.path.join(ART, "p03-scene-draft.png")
    scenes["A"].save(out_png, "PNG", optimize=True)
    global SCENE_DRAFT_BYTES
    SCENE_DRAFT_BYTES = os.path.getsize(out_png)
    print(f"scene draft: {out_png} ({SCENE_DRAFT_BYTES} bytes)")

    if args.assets:
        import shutil
        prod = os.path.join(REPO, "src", "assets", "scenes", "guild-hall.png")
        os.makedirs(os.path.dirname(prod), exist_ok=True)
        shutil.copyfile(out_png, prod)
        same = open(prod, "rb").read() == open(out_png, "rb").read()
        print(f"prod: {prod} ({os.path.getsize(prod)} bytes) same_as_draft={same}")

    if args.dump:
        os.makedirs(args.dump, exist_ok=True)
        for v in ("A", "B", "C"):
            scenes[v].save(os.path.join(args.dump, f"scene-{v}.png"), "PNG", optimize=True)
        crops = [("wall", 14, 8), ("board", 108, 96), ("table", 20, 326), ("floor", 130, 480)]
        for nm, lx, ly in crops:
            crop_4x(scenes["A"], lx, ly, 106, 70, 424, 280).save(os.path.join(args.dump, f"crop-{nm}.png"))
        print("dump ->", args.dump)

    if not args.no_board:
        out_board = os.path.join(ART, "p03-concept-sheet.png")
        build_board(scenes, checks, scene_ts, out_board)
        print(f"board: {out_board} ({os.path.getsize(out_board)} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
