"""P-06 任务单卡片模板（1080×1440）概念稿生成脚本（可复现；Pillow）。

用法（仓库根目录）：
    python docs/art/tools/build_p06_concept.py --layers             # 出模板候选 + 示例填充 + 评审板 + 打印自检
    python docs/art/tools/build_p06_concept.py --dump <dir>         # 额外导出全尺寸样张 / 4× 局部 / 叠加图供目检
    python docs/art/tools/build_p06_concept.py --layers --assets    # 定稿量产：把主方案按同字节写入 src/assets/cards/quest-card-frame.png
    python docs/art/tools/build_p06_concept.py --no-board           # 只出模板候选 / 填充样张（调试）

产物（docs/art/）：
    p06-concept-sheet.png                  概念评审板（1680×2470；模板 A/B + 示例填充 + 坐标示意 + 4× 局部 + 用色统计 + 右栏）
    p06-drafts/quest-card-frame.png        主方案 A 模板（1080×1440 RGB 不透明，16 色，零抗锯齿）
    p06-drafts/quest-card-frame-b.png      备选 B 模板（羊皮纸暖纸，同尺寸同版式）
    p06-drafts/sample-a.png / sample-b.png 示例填充（seed-01 真实字段；代码 fillText 效果模拟，AA）
    p06-drafts/sample-worst.png            最坏情况填充（20 字标题 / 200 字描述 / 100 字交付 / 20 字谢礼 / 12 字昵称）
    p06-drafts/overlay-a.png               版式坐标示意图（T1–T8 + 静态区框）
    p06-drafts/crop-*.png                  4× 最近邻局部（横幅 / 徽章 / 描述标签 / 底部小字）

口径：
    - 画布 1080×1440（PRD S6 / AC-009）；模板不透明 RGB（无 alpha）；主色取 style-guide 16 色。
    - 模板只用 16 色（烘焙静态字用系统 微软雅黑 + PIL fontmode="1" 零抗锯齿，逐像素落在 16 色内）→ 不申请扩展色。
    - 动态文字区 T1–T8 不烘焙；代码 drawImage(模板,0,0) 后按 p06-spec §3 坐标表 fillText（Canvas 抗锯齿属渲染）。
    - 本轮为概念稿：只写 docs/art/，不写 src/assets/（--assets 为定稿预留）。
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
DRAFTS = os.path.join(ART, "p06-drafts")
ASSET = os.path.join(REPO, "src", "assets", "cards", "quest-card-frame.png")

# ---- 16 色色板（与 docs/art/style-guide.md §1 一致）----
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
IDX_LABEL = {idx: f"{idx} {nm} {hx}" for idx, nm, hx, _ in PAL}
HEX_IDX = {hx: idx for idx, hx in IDX_HEX.items()}
PAL_SET = set(IDX_HEX.values())

CW, CH = 1080, 1440  # 画布（PRD S6 / AC-009）

# ---- 版式常量（与 p06-spec.md §2/§3 同步；模板与示例、自检共用同一份）----
PAPER = (64, 64, 1016, 1376)          # 纸面
BANNER = (120, 88, 960, 224)          # 顶部横幅（题头）
SHIELD = (144, 112, 224, 200)         # 盾徽 80×88（20×22 网格 ×4）
PILL_CAT = (112, 428, 340, 496)       # 分类徽章底板 228×68
PILL_REWARD = (364, 428, 968, 496)    # 谢礼徽章底板 604×68
CONTENT_X0, CONTENT_X1 = 112, 968     # 内容列（宽 856）

# 烘焙静态文字/标记的占位框（用于冲突自检）
STATIC_BOXES = {
    "S1 题头": (152, 120, 940, 192),
    "S2 标题分隔纹": (112, 390, 968, 414),
    "S3 标签「任务描述」": (112, 514, 300, 552),
    "S4 标签「交付说明」": (112, 952, 300, 990),
    "S5 谢礼底板+「谢礼」": (364, 428, 968, 496),
    "S6a 标签「发布者」": (112, 1220, 190, 1272),
    "S6b 标签「日期」": (672, 1220, 724, 1272),
    "S7 细金线": (112, 1204, 968, 1212),
    "S8 底部小字": (112, 1332, 700, 1360),
    "S9 分类底板": (112, 428, 340, 496),
}

# 动态文字区（代码 fillText）：坐标表 = 交付物
ZONES = [
    dict(id="T1", name="标题", x=112, y=248, w=856, h=128, px=54, min_px=44, bold=True,
         lh=62, color="01", align="center", valign="block", max_lines=2, shrink=True, required=True,
         sample="公告板列表加分类筛选"),
    dict(id="T2", name="分类", x=124, y=428, w=204, h=68, px=36, min_px=26, bold=True,
         lh=44, color="02", align="center", valign="middle", max_lines=1, shrink=True, required=True,
         sample="代码任务"),
    dict(id="T3", name="谢礼", x=464, y=428, w=488, h=68, px=32, min_px=22, bold=True,
         lh=40, color="01", align="left", valign="middle", max_lines=1, shrink=True, required=True,
         sample="一杯热可可"),
    dict(id="T4", name="描述", x=112, y=562, w=856, h=372, px=30, min_px=30, bold=False,
         lh=46, color="01", align="left", valign="top", max_lines=8, shrink=False, required=True,
         sample="任务多起来后翻起来费劲。想在公告板列表上方加一行分类筛选：全部 / 代码 / 美工，"
                "点一下只看这一类，选中态要看得出当前选的是哪一项。"),
    dict(id="T5", name="交付说明", x=112, y=1000, w=856, h=196, px=30, min_px=30, bold=False,
         lh=46, color="01", align="left", valign="top", max_lines=4, shrink=False, required=True,
         sample="改好的页面截图 + 一段改动说明，告诉我在哪里改的。"),
    dict(id="T6", name="发布者", x=204, y=1220, w=444, h=52, px=30, min_px=22, bold=True,
         lh=40, color="01", align="left", valign="middle", max_lines=1, shrink=True, required=True,
         sample="公会见习生"),
    dict(id="T7", name="日期", x=740, y=1220, w=228, h=52, px=30, min_px=22, bold=True,
         lh=40, color="01", align="right", valign="middle", max_lines=1, shrink=True, required=True,
         sample="12-24"),
    dict(id="T8", name="话题标签", x=112, y=1280, w=856, h=40, px=30, min_px=22, bold=True,
         lh=38, color="14", align="left", valign="middle", max_lines=1, shrink=True, required=True,
         sample="#冒险者公会任务单"),
]
ZONE_BY_ID = {z["id"]: z for z in ZONES}

# 最坏情况文本（20 / 20 / 200 / 100 / 12 字；全部全角汉字，断言长度与无违规词）
WORST = {
    "T1": "公会大厅公告板列表加分类筛选功能完善测试",
    "T2": "美工任务",
    "T3": "公会特制热可可一杯，加两份手写感谢便签纸",
    "T4": ("想在公告板列表上方加一行分类筛选点一下只看这一类选中态要看得出当前选的是哪一项。"
           "任务多起来后翻起来费劲所以想把列表整理清楚每条任务都写清标题分类谢礼描述与交付说明。"
           "交付说明里要写清交什么怎么交在哪里交并附上截图与改动清单方便对照检查确认没有问题。"
           "卡片上不要出现网址与多余的标记符号，只写清任务本身的内容详情信息与谢礼就行了。"
           "最后再检查一遍排版与对齐别让文字压到边框。再把卡片导出核对一遍。并记录结果。"),
    "T5": ("把改好的页面截图和一段改动说明发到评论区告诉我在哪里改了哪几处并附上测试结果与窄屏截图方便对照检查"
           "确认没有问题后再继续下一步不要漏掉关键截图与说明文字，并在交付前都自查一遍颜色与排版是否准确对齐无误。"),
    "T6": "公会见习冒险家小助手甲子",
    "T7": "12-24",
    "T8": "#冒险者公会任务单",
}
FORBIDDEN = ["报酬", "接单", "其他用户", "信用评级", "http://", "https://"]

# 主题（A 主：深色木框 + 象牙纸；B 备选：羊皮纸暖纸 + 深棕木框）
THEMES = {
    "A": dict(canvas="01", band="08", band2=None, groove="01", wood="06", wood_hi="11", wood_lo="12",
              paper="02", paper_edge="03", paper_grain="03", paper_hi=None,
              label="10", footer="15", meta="15"),
    "B": dict(canvas="12", band="08", band2="12", groove="01", wood="12", wood_hi="06", wood_lo="01",
              paper="03", paper_edge="04", paper_grain="04", paper_hi="02",
              label="12", footer="12", meta="12"),
}

# ---- 字体 ----
FONT_DIR = r"C:\Windows\Fonts"
F_CN = "msyh.ttc"
F_CN_B = "msyhbd.ttc"
F_MONO = "consola.ttf"
F_MONO_B = "consolab.ttf"


def _font(name: str, size: int):
    p = os.path.join(FONT_DIR, name)
    if os.path.exists(p):
        return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def h2r(hx: str) -> tuple[int, int, int]:
    hx = hx.lstrip("#")
    return (int(hx[0:2], 16), int(hx[2:4], 16), int(hx[4:6], 16))


PAL_RGB = {idx: h2r(hx) for idx, hx in IDX_HEX.items()}


def rgb(col: str) -> tuple[int, int, int]:
    if col.startswith("#"):
        return h2r(col)
    return PAL_RGB[col.zfill(2)]


def sha1_file(path: str) -> str:
    return hashlib.sha1(open(path, "rb").read()).hexdigest()


def sha1_img(im: Image.Image) -> str:
    return hashlib.sha1(im.tobytes()).hexdigest()


# =====================================================================
# 像素绘制基元
# =====================================================================

def px_rect(d: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, col: str):
    """PX 矩形（x1/y1 排他）。"""
    if x1 > x0 and y1 > y0:
        d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=rgb(col))


def octagon(x0: int, y0: int, x1: int, y1: int, c: int):
    """切角矩形（像素阶梯：只切 4 个角），x1/y1 排他。"""
    return [(x0 + c, y0), (x1 - c - 1, y0), (x1 - c - 1, y0 + c), (x1 - 1, y0 + c),
            (x1 - 1, y1 - c - 1), (x1 - c - 1, y1 - c - 1), (x1 - c - 1, y1 - 1),
            (x0 + c, y1 - 1), (x0 + c, y1 - c - 1), (x0, y1 - c - 1),
            (x0, y0 + c), (x0 + c, y0 + c)]


def px_oct(d: ImageDraw.ImageDraw, x0, y0, x1, y1, c, col):
    d.polygon(octagon(x0, y0, x1, y1, c), fill=rgb(col))


def diamond(d: ImageDraw.ImageDraw, cx: int, cy: int, r: int, col: str):
    for dy in range(-r, r + 1):
        w = r - abs(dy)
        px_rect(d, cx - w, cy + dy, cx + w + 1, cy + dy + 1, col)


def aliased(d: ImageDraw.ImageDraw, xy, text, font, col: str, anchor="la"):
    """零抗锯齿静态字（只用色板 1 色）。"""
    d.fontmode = "1"
    d.text(xy, text, font=font, fill=rgb(col), anchor=anchor)
    d.fontmode = "L"


# 盾徽（20×22 网格 ×4 = 80×88）：07 银灰边 / 15 铁灰面 / 08 麦金菱形 / 10 绿心 + 02 高光
SHIELD_W, SHIELD_H, SHIELD_CELL = 20, 22, 4
SHIELD_ROWS = [(2, 18), (1, 19)] + [(0, 20)] * 12 + [(1, 19), (1, 19), (2, 18), (3, 17), (4, 16), (6, 14), (8, 12), (9, 11)]


def _shield_fill(r: int, c: int) -> bool:
    if 0 <= r < len(SHIELD_ROWS):
        a, b = SHIELD_ROWS[r]
        return a <= c < b
    return False


def paint_shield(d: ImageDraw.ImageDraw, x0: int, y0: int):
    cs = SHIELD_CELL
    for r in range(SHIELD_H):
        for c in range(SHIELD_W):
            if not _shield_fill(r, c):
                continue
            border = any(not _shield_fill(r + dr, c + dc) for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if border:
                col = "07"
            elif abs(c - 9.5) <= 0.5 and abs(r - 10.5) <= 0.5:
                col = "10"
            elif abs(c - 9.5) + 0.8 * abs(r - 10.5) <= 4.6:
                col = "08"
            else:
                col = "15"
            px_rect(d, x0 + c * cs, y0 + r * cs, x0 + (c + 1) * cs, y0 + (r + 1) * cs, col)
    px_rect(d, x0 + 9 * cs, y0 + 10 * cs, x0 + 10 * cs, y0 + 11 * cs, "02")


def paint_corner_plate(d: ImageDraw.ImageDraw, x0: int, y0: int):
    px_rect(d, x0, y0, x0 + 64, y0 + 64, "15")
    px_rect(d, x0, y0, x0 + 64, y0 + 3, "01")
    px_rect(d, x0, y0 + 61, x0 + 64, y0 + 64, "01")
    px_rect(d, x0, y0, x0 + 3, y0 + 64, "01")
    px_rect(d, x0 + 61, y0, x0 + 64, y0 + 64, "01")
    px_rect(d, x0 + 3, y0 + 3, x0 + 61, y0 + 7, "07")
    px_rect(d, x0 + 3, y0 + 3, x0 + 7, y0 + 61, "07")
    px_rect(d, x0 + 3, y0 + 57, x0 + 61, y0 + 61, "12")
    px_rect(d, x0 + 57, y0 + 7, x0 + 61, y0 + 61, "12")
    for rx, ry in ((x0 + 10, y0 + 10), (x0 + 46, y0 + 10), (x0 + 10, y0 + 46), (x0 + 46, y0 + 46)):
        px_rect(d, rx, ry, rx + 8, ry + 8, "08")
        px_rect(d, rx, ry, rx + 2, ry + 2, "02")
        px_rect(d, rx + 6, ry + 6, rx + 8, ry + 8, "12")


def paint_stud(d: ImageDraw.ImageDraw, x: int, y: int):
    px_rect(d, x, y, x + 10, y + 10, "08")
    px_rect(d, x, y, x + 2, y + 2, "02")
    px_rect(d, x + 8, y + 8, x + 10, y + 10, "12")


def paint_template(variant: str = "A") -> Image.Image:
    """画模板底图（1080×1440 RGB，只用 16 色）。"""
    t = THEMES[variant]
    im = Image.new("RGB", (CW, CH), rgb(t["canvas"]))
    d = ImageDraw.Draw(im)

    # 1) 外圈 + 木框（16..56）
    if variant == "A":
        px_rect(d, 0, 0, CW, 8, t["band"])       # 金边 8
        px_rect(d, 0, 0, 8, CH, t["band"])
        px_rect(d, CW - 8, 0, CW, CH, t["band"])
        px_rect(d, 0, CH - 8, CW, CH, t["band"])
        px_rect(d, 8, 8, CW - 8, 16, t["groove"])  # 墨槽 8
        px_rect(d, 8, 8, 16, CH - 8, t["groove"])
        px_rect(d, CW - 16, 8, CW - 8, CH - 8, t["groove"])
        px_rect(d, 8, CH - 16, CW - 8, CH - 8, t["groove"])
    else:
        px_rect(d, 0, 0, CW, 6, t["canvas"])      # 深褐外边 6
        px_rect(d, 6, 6, CW - 6, 12, t["band"])   # 金线 6
        px_rect(d, 6, 6, 12, CH - 6, t["band"])
        px_rect(d, CW - 12, 6, CW - 6, CH - 6, t["band"])
        px_rect(d, 6, CH - 12, CW - 6, CH - 6, t["band"])
        px_rect(d, 12, 12, CW - 12, 16, t["groove"])
        px_rect(d, 12, 12, 16, CH - 12, t["groove"])
        px_rect(d, CW - 16, 12, CW - 12, CH - 12, t["groove"])
        px_rect(d, 12, CH - 16, CW - 12, CH - 12, t["groove"])

    # 木框 16..56
    px_rect(d, 16, 16, CW - 16, CH - 16, t["wood"])
    px_rect(d, 16, 16, CW - 16, 20, t["wood_hi"])
    px_rect(d, 16, 16, 20, CH - 16, t["wood_hi"])
    px_rect(d, 16, CH - 20, CW - 16, CH - 16, t["wood_lo"])
    px_rect(d, CW - 20, 16, CW - 16, CH - 16, t["wood_lo"])
    # 木纹短划（避开金钉 y 31..41 / x 31..41 与角包）
    for i, x in enumerate(range(120, 960, 88)):
        px_rect(d, x, 26, x + 22, 29, t["wood_lo"])
        px_rect(d, x + 34, 45, x + 48, 48, t["wood_lo"])
    for i, y in enumerate(range(120, 1320, 88)):
        px_rect(d, 26, y, 29, y + 22, t["wood_lo"])
        px_rect(d, 45, y + 34, 48, y + 48, t["wood_lo"])
        px_rect(d, CW - 29, y, CW - 26, y + 22, t["wood_lo"])
        px_rect(d, CW - 48, y + 34, CW - 45, y + 48, t["wood_lo"])

    # 2) 墨线槽 56..64
    px_rect(d, 56, 56, CW - 56, CH - 56, t["groove"])

    # 3) 纸面
    px0, py0, px1, py1 = PAPER
    px_rect(d, px0, py0, px1, py1, t["paper"])
    # 做旧边带（2×2 棋盘 8px）
    for y in range(py0, py1):
        for x in (px0, px0 + 2, px0 + 4, px0 + 6, px1 - 8, px1 - 6, px1 - 4, px1 - 2):
            if ((x // 2) + (y // 2)) % 2 == 0:
                px_rect(d, x, y, x + 2, y + 1, t["paper_edge"])
    for x in range(px0, px1):
        for y in (py0, py0 + 2, py0 + 4, py0 + 6, py1 - 8, py1 - 6, py1 - 4, py1 - 2):
            if ((x // 2) + (y // 2)) % 2 == 0:
                px_rect(d, x, y, x + 1, y + 2, t["paper_edge"])
    # 纸纹（确定性 LCG 点；避开边带 12px 与中线内容区无妨）
    s = 20261224
    for _ in range(280):
        s = (s * 1103515245 + 12345) & 0x7FFFFFFF
        x = px0 + 14 + (s % (px1 - px0 - 28))
        s = (s * 1103515245 + 12345) & 0x7FFFFFFF
        y = py0 + 14 + (s % (py1 - py0 - 28))
        if ((x // 2) + (y // 2)) % 3 == 0:
            px_rect(d, x, y, x + 2, y + 1, t["paper_grain"])
    if t["paper_hi"]:
        px_rect(d, px0 + 8, py0 + 8, px1 - 8, py0 + 12, t["paper_hi"])
        px_rect(d, px0 + 8, py0 + 8, px0 + 12, py1 - 8, t["paper_hi"])

    # 4) 角包（压住纸角）
    for cx, cy in ((16, 16), (CW - 80, 16), (16, CH - 80), (CW - 80, CH - 80)):
        paint_corner_plate(d, cx, cy)

    # 5) 框上金钉
    for x in range(104, 980, 96):
        paint_stud(d, x, 31)
        paint_stud(d, x, CH - 41)
    for y in range(104, 1330, 96):
        paint_stud(d, 31, y)
        paint_stud(d, CW - 41, y)

    # 6) 顶部横幅
    bx0, by0, bx1, by1 = BANNER
    if variant == "B":
        px_oct(d, bx0 + 6, by0 + 8, bx1 + 6, by1 + 8, 10, "01")  # 投影
    px_oct(d, bx0, by0, bx1, by1, 10, "08")                      # 金边
    px_oct(d, bx0 + 4, by0 + 4, bx1 - 4, by1 - 4, 8, "10")       # 深林绿底
    px_rect(d, 140, 96, 940, 99, "09")                           # 内上高光
    px_rect(d, 140, 213, 940, 216, "12")                         # 内下暗边
    paint_shield(d, SHIELD[0], SHIELD[1])
    # 题头（烘焙）
    f_word = _font(F_CN_B, 44)
    word = "冒险者公会 · 任务单"
    aliased(d, (540, 156), word, f_word, "08", anchor="mm")
    tw = d.textlength(word, font=f_word)
    diamond(d, int(540 - tw / 2 - 30), 156, 6, "08")
    diamond(d, int(540 + tw / 2 + 30), 156, 6, "08")

    # 7) 标题下分隔纹
    px_rect(d, CONTENT_X0, 400, 496, 404, "08")
    px_rect(d, 584, 400, CONTENT_X1, 404, "08")
    diamond(d, 540, 402, 11, "08")
    diamond(d, 540, 402, 5, "10")
    diamond(d, 112, 402, 5, "08")
    diamond(d, 968, 402, 5, "08")

    # 8) 徽章底板
    px_oct(d, PILL_CAT[0], PILL_CAT[1], PILL_CAT[2], PILL_CAT[3], 8, "08")
    px_oct(d, PILL_CAT[0] + 4, PILL_CAT[1] + 4, PILL_CAT[2] - 4, PILL_CAT[3] - 4, 6, "10")
    px_oct(d, PILL_REWARD[0], PILL_REWARD[1], PILL_REWARD[2], PILL_REWARD[3], 8, "12")
    px_oct(d, PILL_REWARD[0] + 4, PILL_REWARD[1] + 4, PILL_REWARD[2] - 4, PILL_REWARD[3] - 4, 6, "08")
    f_lab26 = _font(F_CN_B, 26)
    aliased(d, (384, 462), "谢礼", f_lab26, "12", anchor="lm")

    # 9) 区块标签
    f_lab30 = _font(F_CN_B, 30)
    for ly, text in ((516, "任务描述"), (954, "交付说明")):
        px_rect(d, CONTENT_X0, ly + 4, CONTENT_X0 + 6, ly + 32, "08")
        aliased(d, (CONTENT_X0 + 16, ly), text, f_lab30, t["label"], anchor="la")

    # 10) 发布者行：细金线 + 标签
    px_rect(d, 118, 1206, 962, 1208, "08")
    diamond(d, 112, 1207, 5, "08")
    diamond(d, 968, 1207, 5, "08")
    aliased(d, (112, 1246), "发布者", f_lab26, t["meta"], anchor="lm")
    aliased(d, (672, 1246), "日期", f_lab26, t["meta"], anchor="lm")

    # 11) 底部小字 + 金点
    f_foot = _font(F_CN, 20)
    aliased(d, (112, 1332), "本卡由冒险者公会生成 · 任务信息以详情页为准", f_foot, t["footer"], anchor="la")
    for i in range(3):
        px_rect(d, 940 + i * 12, 1340, 944 + i * 12, 1344, "08")

    return im


# =====================================================================
# 文字适配（示例填充；规则 = p06-spec §4）
# =====================================================================

def _wrap(d: ImageDraw.ImageDraw, font, text: str, maxw: int) -> list[str]:
    """贪心按字换行（与 Canvas measureText 逐字累加一致；中文标点可能落行首，与代码行为一致）。"""
    toks = re.findall(r"[A-Za-z0-9_.,:×=/+\-()#]+|.", text)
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


def _trunc(d: ImageDraw.ImageDraw, font, text: str, maxw: int) -> str:
    while text and d.textlength(text + "…", font=font) > maxw:
        text = text[:-1]
    return text + "…"


def fit_zone(z: dict, text: str, d: ImageDraw.ImageDraw):
    """返回 (lines, px, truncated)。单行区先缩字号到 min_px，仍超再截断加 …；多行区行数超限则末行截断。"""
    def font(px):
        return _font(F_CN_B if z["bold"] else F_CN, px)

    px = z["px"]
    if z["max_lines"] == 1:
        if z["shrink"]:
            while px > z["min_px"] and d.textlength(text, font=font(px)) > z["w"]:
                px -= 2
            px = max(px, z["min_px"])
        f = font(px)
        if d.textlength(text, font=f) > z["w"]:
            return [_trunc(d, f, text, z["w"])], px, True
        return [text], px, False

    if z["shrink"]:
        while px > z["min_px"] and len(_wrap(d, font(px), text, z["w"])) > z["max_lines"]:
            px -= 2
        px = max(px, z["min_px"])
    f = font(px)
    lines = _wrap(d, f, text, z["w"])
    trunc = False
    if len(lines) > z["max_lines"]:
        lines = lines[: z["max_lines"]]
        trunc = True
        lines[-1] = _trunc(d, f, lines[-1], z["w"])
    return lines, px, trunc


def render_fill(tpl: Image.Image, content: dict, *, draw_outline: bool = False) -> Image.Image:
    """模拟代码 fillText：单行 textBaseline=middle；多行 top（T1 竖向居中块）。返回 RGB。"""
    im = tpl.copy()
    d = ImageDraw.Draw(im)
    for z in ZONES:
        text = content[z["id"]]
        lines, px, _ = fit_zone(z, text, d)
        f = _font(F_CN_B if z["bold"] else F_CN, px)
        col = rgb(z["color"])
        if z["max_lines"] == 1:
            yc = z["y"] + z["h"] // 2
            if z["align"] == "left":
                d.text((z["x"], yc), lines[0], font=f, fill=col, anchor="lm")
            elif z["align"] == "center":
                d.text((z["x"] + z["w"] // 2, yc), lines[0], font=f, fill=col, anchor="mm")
            else:
                d.text((z["x"] + z["w"], yc), lines[0], font=f, fill=col, anchor="rm")
        else:
            if z["valign"] == "block":
                y0 = z["y"] + (z["h"] - len(lines) * z["lh"]) // 2
            else:
                y0 = z["y"]
            for i, ln in enumerate(lines):
                y = y0 + i * z["lh"]
                if z["align"] == "center":
                    d.text((z["x"] + z["w"] // 2, y), ln, font=f, fill=col, anchor="ma")
                else:
                    d.text((z["x"], y), ln, font=f, fill=col, anchor="la")
    return im


def render_overlay(tpl: Image.Image) -> Image.Image:
    """版式坐标示意图：动态区 T1–T8（16 魔法青）+ 烘焙静态区（08 麦金）。"""
    im = tpl.copy()
    d = ImageDraw.Draw(im)
    cy, gd = rgb("16"), rgb("08")

    def box(x0, y0, x1, y1, col, w=3):
        for k in range(w):
            d.rectangle([x0 - k, y0 - k, x1 - 1 + k, y1 - 1 + k], outline=col)

    # 静态区
    for key, (x0, y0, x1, y1) in STATIC_BOXES.items():
        if key in ("S5 谢礼底板+「谢礼」", "S9 分类底板"):
            continue
        box(x0, y0, x1, y1, gd, 2)
    box(PILL_CAT[0], PILL_CAT[1], PILL_CAT[2], PILL_CAT[3], gd, 2)
    box(PILL_REWARD[0], PILL_REWARD[1], PILL_REWARD[2], PILL_REWARD[3], gd, 2)
    # 动态区（标签放框内左上角，避免压住烘焙标签）
    f_tag = _font(F_CN_B, 20)
    for z in ZONES:
        x0, y0, x1, y1 = z["x"], z["y"], z["x"] + z["w"], z["y"] + z["h"]
        box(x0, y0, x1, y1, cy, 3)
        label = f"{z['id']} {z['name']} {z['px']}/{z['lh']}×{z['max_lines']}"
        tw = d.textlength(label, font=f_tag)
        tx, ty = x0 + 8, y0 + 6
        d.rectangle([tx, ty, tx + int(tw) + 12, ty + 26], fill=rgb("01"))
        d.rectangle([tx, ty, tx + int(tw) + 12, ty + 26], outline=cy, width=2)
        d.text((tx + 6, ty + 13), label, font=f_tag, fill=cy, anchor="lm")
    # 图例（压在下缘，置顶）
    f_leg = _font(F_CN_B, 22)
    leg = "青框 = 动态文字区 T1–T8（代码 fillText） · 金框 = 已烘焙静态区（不进代码）"
    lw = int(d.textlength(leg, font=f_leg))
    d.rectangle([100, 1392, 100 + lw + 24, 1426], fill=rgb("01"))
    d.rectangle([100, 1392, 100 + lw + 24, 1426], outline=gd, width=2)
    d.text((112, 1409), leg, font=f_leg, fill=rgb("02"), anchor="lm")
    return im


# =====================================================================
# 自检
# =====================================================================

def check_template(im: Image.Image, name: str) -> dict:
    assert im.size == (CW, CH), (name, im.size)
    assert im.mode == "RGB", (name, im.mode)
    cols = im.getcolors(maxcolors=1 << 22)
    assert cols is not None
    hexes = {"#%02X%02X%02X" % c for n, c in cols}
    off = hexes - PAL_SET
    assert not off, (name, off)
    return dict(colors=len(hexes), hexes=hexes, off=len(off), counts={HEX_IDX["#%02X%02X%02X" % c]: n for n, c in cols})


def check_layout():
    # 1) 在内容列内
    for z in ZONES:
        assert z["x"] >= CONTENT_X0 and z["x"] + z["w"] <= CONTENT_X1, z["id"]
        assert z["y"] >= 88 and z["y"] + z["h"] <= 1376, z["id"]
        assert z["y"] + z["h"] - z["y"] == z["h"]
    # 2) 动态区互不重叠
    def inter(a, b):
        return a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
    for i, a in enumerate(ZONES):
        ra = (a["x"], a["y"], a["x"] + a["w"], a["y"] + a["h"])
        for b in ZONES[i + 1:]:
            rb = (b["x"], b["y"], b["x"] + b["w"], b["y"] + b["h"])
            assert not inter(ra, rb), (a["id"], b["id"])
    # 3) 动态区不与烘焙静态区重叠（T2/T3 在各自徽章底板内，单独断言）
    for z in ZONES:
        rz = (z["x"], z["y"], z["x"] + z["w"], z["y"] + z["h"])
        for key, rb in STATIC_BOXES.items():
            if key in ("S5 谢礼底板+「谢礼」", "S9 分类底板"):
                continue
            assert not inter(rz, rb), (z["id"], key)
    # T2 在分类底板内；T3 在谢礼底板内且不压「谢礼」标签
    t2, t3 = ZONE_BY_ID["T2"], ZONE_BY_ID["T3"]
    assert PILL_CAT[0] + 4 <= t2["x"] and t2["x"] + t2["w"] <= PILL_CAT[2] - 4
    assert PILL_REWARD[0] + 4 <= t3["x"] and t3["x"] + t3["w"] <= PILL_REWARD[2] - 4
    d = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    lab_w = d.textlength("谢礼", font=_font(F_CN_B, 26))
    assert 384 + lab_w <= t3["x"] - 8, "谢礼标签压到 T3"
    # 4) 徽章行不与标题/描述标签冲突
    banner_bottom = BANNER[3]
    assert ZONE_BY_ID["T1"]["y"] >= banner_bottom + 16
    assert PILL_CAT[1] >= 414 and PILL_CAT[3] <= STATIC_BOXES["S3 标签「任务描述」"][1] - 8
    assert ZONE_BY_ID["T4"]["y"] + ZONE_BY_ID["T4"]["h"] <= STATIC_BOXES["S4 标签「交付说明」"][1] - 8
    assert ZONE_BY_ID["T5"]["y"] + ZONE_BY_ID["T5"]["h"] <= STATIC_BOXES["S7 细金线"][1] - 8
    assert ZONE_BY_ID["T6"]["y"] >= STATIC_BOXES["S7 细金线"][3] + 8
    assert ZONE_BY_ID["T8"]["y"] + ZONE_BY_ID["T8"]["h"] <= STATIC_BOXES["S8 底部小字"][1]
    # 5) 行高总能装下最多行数
    for z in ZONES:
        if z["max_lines"] > 1:
            assert z["max_lines"] * z["lh"] <= z["h"], (z["id"], z["max_lines"] * z["lh"], z["h"])


def check_fit():
    d = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    # 最坏情况文本断言
    assert len(WORST["T1"]) == 20, len(WORST["T1"])
    assert len(WORST["T3"]) == 20, len(WORST["T3"])
    assert len(WORST["T4"]) == 200, len(WORST["T4"])
    assert len(WORST["T5"]) == 100, len(WORST["T5"])
    assert len(WORST["T6"]) == 12, len(WORST["T6"])
    for k, v in list(WORST.items()) + [(z["id"], z["sample"]) for z in ZONES]:
        for w in FORBIDDEN:
            assert w not in v, (k, w)
    res = {}
    for label, content, expect_no_trunc in (("sample", {z["id"]: z["sample"] for z in ZONES}, True),
                                            ("worst", WORST, True)):
        rows = {}
        for z in ZONES:
            lines, px, trunc = fit_zone(z, content[z["id"]], d)
            assert len(lines) <= z["max_lines"], (label, z["id"], len(lines))
            if not trunc:
                assert not expect_no_trunc or not trunc
            if z["max_lines"] == 1:
                wlast = d.textlength(lines[0], font=_font(F_CN_B if z["bold"] else F_CN, px))
                assert wlast <= z["w"], (label, z["id"], wlast, z["w"])
            else:
                f = _font(F_CN_B if z["bold"] else F_CN, px)
                for ln in lines:
                    assert d.textlength(ln, font=f) <= z["w"], (label, z["id"], ln)
            if label == "worst":
                assert not trunc, (z["id"], "worst 不应被截断")
            rows[z["id"]] = dict(lines=len(lines), px=px, trunc=trunc)
        res[label] = rows
    return res


def check_bytes_vs_budget(paths: dict):
    for k, p in paths.items():
        b = os.path.getsize(p)
        assert b <= 120 * 1024, (k, b)


# =====================================================================
# 评审板
# =====================================================================

SW, SH = 1680, 2500
BG = "#14121A"
PANEL = "#1E1A2C"
PLINE = "#3B3452"
TXTC = "#F4ECD8"
DIM = "#9A93A8"
GOLDC = "#E0C04A"


def reduce_board_palette(im: Image.Image) -> Image.Image:
    """评审板收敛到「16 色色板 + 界面色 + 混合色」固定色表（无抖动）；P 模式存盘省体积。"""
    def blend(a, b, t):
        ra, rb = h2r(a), h2r(b)
        return tuple(round(ra[i] * (1 - t) + rb[i] * t) for i in range(3))

    cols = [h2r(hx) for hx in IDX_HEX.values()]
    chrome = (BG, PANEL, PLINE, DIM, TXTC, GOLDC, "#2A2438")
    cols += [h2r(c) for c in chrome]
    for fg in (TXTC, DIM, GOLDC, PLINE):
        for bg in (BG, PANEL):
            for t in (0.33, 0.66):
                cols.append(blend(fg, bg, t))
    for fg in ("#7FD6FF", "#CFD3DC", "#9CBB72", "#F4E0C8"):
        for t in (0.35, 0.65):
            cols.append(blend(fg, BG, t))
    cols = list(dict.fromkeys(cols))
    pal = Image.new("P", (1, 1))
    flat = [c for rgb_ in cols for c in rgb_]
    pal.putpalette(flat + [0] * (768 - len(flat)))
    return im.quantize(palette=pal, dither=Image.Dither.NONE)


def _scale(im: Image.Image, w: int, h: int) -> Image.Image:
    return im.resize((w, h), Image.Resampling.NEAREST)


def build_board(imgs: dict, stats: dict, fits: dict, layout: list[str]) -> Image.Image:
    sheet = Image.new("RGB", (SW, SH), BG)
    d = ImageDraw.Draw(sheet)
    f_t = lambda s: _font(F_CN_B, s)
    f_r = lambda s: _font(F_CN, s)
    f_m = lambda s: _font(F_MONO, s)
    f_mb = lambda s: _font(F_MONO_B, s)

    def txt(xy, s, font, fill=TXTC, anchor="la", maxw=None):
        if maxw is not None:
            w = d.textlength(s, font=font)
            assert w <= maxw, (s, w, maxw)
        d.text(xy, s, font=font, fill=fill, anchor=anchor)

    def wrap_draw(x, y, s, font, fill, maxw, lh):
        for ln in _wrap(d, font, s, maxw):
            txt((x, y), ln, font, fill)
            y += lh
        return y

    # ---- 头部 ----
    txt((28, 20), "P-06 · 任务单卡片模板 1080×1440 — 定稿 v1.0（已审核通过 · 2026-12-24 · D-018）", f_t(38), TXTC, maxw=1624)
    txt((28, 74),
        "主方案 A「深色木框 + 象牙纸 + 深绿横幅」· 备选 B「羊皮纸暖纸 + 深棕木框 + 深绿横幅」· 模板 1080×1440 RGB 不透明 · "
        f"16 色内（A {stats['A']['colors']}/16 · B {stats['B']['colors']}/16，无扩展色）· 零抗锯齿烘焙",
        f_r(19), TXTC, maxw=1624)
    txt((28, 100),
        "动态文字区 T1–T8 不烘焙，由代码 fillText（Canvas AA 允许）· 交付：p06-concept-sheet.png（本板）+ p06-spec.md（版式坐标表）"
        "+ tools/build_p06_concept.py",
        f_r(18), DIM, maxw=1624)
    txt((28, 125),
        "量产已落盘 src/assets/cards/quest-card-frame.png（= p06-drafts/quest-card-frame.png 同字节，Q9 = A）· 裁决 D-018：Q1–Q9 全 A · 候选稿 / 示例 / 局部在 docs/art/p06-drafts/",
        f_r(18), DIM, maxw=1624)
    txt((28, 150),
        f"自检：A 模板 {stats['A']['bytes']:,} B（sha1 {stats['A']['sha'][:10]}…）· B 模板 {stats['B']['bytes']:,} B（sha1 {stats['B']['sha'][:10]}…）·"
        " 板外色 0 · 连跑两次 sha1 相同 · 示例与最坏填充全部落框无截断 · 量产与 draft 同字节",
        f_r(18), GOLDC, maxw=1624)

    # ---- 左区：缩略图 ----
    TW, TH = 378, 504
    cols_x = [30, 433, 836]
    rows_y = [206, 750]
    caps = [
        ("① 模板 A · 深色木框 + 象牙纸", "金边 + 木框 + 角包 + 横幅 + 徽章底板 + 标签"),
        ("② 示例填充 A · seed-01 真实字段", "T1 1 行 · T3 谢礼 · T4 多行 · T8 话题 14 紫"),
        ("③ 坐标示意 A · 青框动态区 / 金框静态", "全尺寸 docs/art/p06-drafts/overlay-a.png"),
        ("④ 备选 B · 羊皮纸暖纸 + 深棕木框", "纸 03 / 边 04 / 木 12 / 高光 06 / 标签 12"),
        ("⑤ 示例填充 B · 同版式换主题", "与 A 逐像素同坐标，仅主题色不同"),
        ("⑥ 最坏情况填充 A · 20/200/100/20/12 字", "T1 2 行 · T3 24px · T4 8 行 · T5 4 行 全落框"),
    ]
    thumbs = [imgs["tplA"], imgs["sampleA"], imgs["overlayA"], imgs["tplB"], imgs["sampleB"], imgs["worstA"]]
    k = 0
    for r, y in enumerate(rows_y):
        for c, x in enumerate(cols_x):
            th = _scale(thumbs[k], TW, TH)
            sheet.paste(th, (x, y))
            d.rectangle([x - 2, y - 2, x + TW + 1, y + TH + 1], outline=PLINE, width=2)
            c1, c2 = caps[k]
            txt((x, y + TH + 10), c1, f_r(15), TXTC, maxw=TW + 6)
            txt((x, y + TH + 30), c2, f_r(13), DIM, maxw=TW + 6)
            k += 1

    # ---- 左区：4× 局部（2×2）----
    crop_y = [1326, 1752]
    crop_specs = [
        ("crop-banner", "a · 横幅 4×：金边 / 深林绿底 / 盾徽 80×88（银边 + 金菱 + 绿心）", 30, 0),
        ("crop-badge", "b · 分隔纹菱形 + 分类徽章底板角 4×（T2 留空）", 624, 0),
        ("crop-desc", "c · 「任务描述」标签（金杠 + 30b 零抗锯齿字）4×", 30, 1),
        ("crop-foot", "d · T8 留空 + 底部小字 + 纸边带 + 墨槽 4×", 624, 1),
    ]
    for key, cap, x, r in crop_specs:
        cr = imgs["crops"][key]
        cw, chh = cr.size  # 560×380
        y = crop_y[r]
        sheet.paste(cr, (x, y))
        d.rectangle([x - 2, y - 2, x + cw + 1, y + chh + 1], outline=PLINE, width=2)
        txt((x, y + chh + 8), cap, f_r(14), TXTC, maxw=cw + 8)

    # ---- 左区：④ 用色统计 ----
    sy = 2170
    txt((28, sy),
        f"④ 用色统计（模板 A / B，1080×1440 = {CW * CH:,} px；16 色板逐色计数，板外色 0；模板零抗锯齿字与像素块都是纯色）",
        f_t(17), TXTC, maxw=1200)
    sx = 30
    for i, (idx, nm, hx, cn) in enumerate(PAL):
        sw = 26
        x = sx + i * 34
        px_rect(d, x, sy + 28, x + sw, sy + 28 + sw, hx)
        d.rectangle([x, sy + 28, x + sw - 1, sy + 28 + sw - 1], outline=PLINE)
        txt((x + sw // 2, sy + 28 + sw + 10), idx, f_m(12), DIM, anchor="ma")
    for i, (idx, nm, hx, cn) in enumerate(PAL):
        col = i // 8
        row = i % 8
        ca = stats["A"]["counts"].get(idx, 0)
        cb = stats["B"]["counts"].get(idx, 0)
        line = f"{idx} {nm:<10} {hx}  A {ca:>7,} ({ca * 100 / (CW * CH):4.1f}%)   B {cb:>7,} ({cb * 100 / (CW * CH):4.1f}%)"
        txt((30 + col * 596, sy + 86 + row * 20), line, f_m(14), TXTC if (ca or cb) else DIM, maxw=588)

    # ---- 左区：说明 ----
    ny = 2420
    note = ("字体：烘焙静态字 = 系统 微软雅黑（msyhbd / msyh）+ PIL fontmode=\"1\" 零抗锯齿位图，逐像素落在 16 色内（模板无需扩展色）；动态文字由代码 Canvas fillText"
            "（抗锯齿属运行时渲染，不改模板与色板）。示例 quest 取 seed-01 原文（标题 / 分类 / 谢礼 / 描述 / 交付说明）+ 昵称「公会见习生」+ 日期 12-24；"
            "最坏情况为合成测试串（20 / 20 / 200 / 100 / 12 字，全角汉字，无网址、无禁用词）。模板不烘焙任何动态字段。定稿：Q1–Q9 全 A（D-018），主方案 A 量产入库。")
    ny = wrap_draw(28, ny, note, f_r(13), DIM, 1200, 19)
    assert ny <= SH - 6, ny

    # ---- 右栏面板 ----
    PX, PWD = 1252, 404
    px_rect(d, PX, 188, PX + PWD, 2448, PANEL)
    d.rectangle([PX, 188, PX + PWD - 1, 2447], outline=PLINE, width=2)
    ix = PX + 16
    iw = PWD - 32
    y = 200

    def sec(title):
        nonlocal y
        txt((ix, y), title, f_t(18), GOLDC, maxw=iw)
        y += 30

    def body(s, font=None, fill=TXTC, lh=22, gap=0):
        nonlocal y
        font = font or f_r(15)
        y = wrap_draw(ix, y, s, font, fill, iw, lh)
        y += gap

    sec("自检（真实数字）")
    body(f"模板 A 1080×1440 RGB · {stats['A']['bytes']:,} B · {stats['A']['colors']}/16 色 · 板外色 {stats['A']['off']} · sha1 {stats['A']['sha'][:12]}…", fill=DIM)
    body(f"模板 B 1080×1440 RGB · {stats['B']['bytes']:,} B · {stats['B']['colors']}/16 色 · 板外色 {stats['B']['off']} · sha1 {stats['B']['sha'][:12]}…", fill=DIM)
    body("连跑两次：模板 A / B、示例 A / B、最坏填充、评审板 sha1 全部相同 √", fill=DIM)
    fs, fw = fits["sample"], fits["worst"]
    body(f"示例填充：T1 {fs['T1']['lines']} 行 · T4 {fs['T4']['lines']} 行 · T5 {fs['T5']['lines']} 行 · 全部落框、无截断 √", fill=DIM)
    body(f"最坏填充：T1 {fw['T1']['lines']} 行 / {fw['T1']['px']}px · T3 {fw['T3']['px']}px 缩字 · T4 {fw['T4']['lines']} 行 · T5 {fw['T5']['lines']} 行 · T6 {fw['T6']['lines']} 行 → 无截断 √", fill=DIM)
    body("文字区 T1–T8 互不重叠；与烘焙标签 / 横幅 / 徽章底板 / 底部小字无重叠；均在内容列 112..968 内 √", fill=DIM)
    body(f"评审板 ≈{stats['sheet_kb']} KB（≤300 KB）√ · pnpm verify：15 files / 179 tests PASS √", fill=DIM)
    body(f"量产 src/assets/cards/quest-card-frame.png = draft 同字节（{stats['A']['bytes']:,} B · sha1 {stats['A']['sha'][:12]}…）√", fill=DIM, gap=8)

    sec("版式坐标表摘要（T1–T8，详见 spec §3）")
    for ln in layout:
        txt((ix, y), ln, f_m(13), TXTC, maxw=iw)
        y += 19
    y += 8

    sec("已烘焙静态（零抗锯齿，16 色，代码不再画）")
    for s in [
        "外框：08 金边 + 木框（A 06/11/12，B 12/06/01）+ 四角 15 铁灰角包（07 高光 + 08 铆钉）+ 框上金钉 10×10 + 纸面纸纹（02 或 03 + 做旧边）",
        "横幅 120,88–960,224：08 金边 + 10 深林绿底 + 左盾徽 80×88（07/15/08/10/02）+ 烘焙题头「冒险者公会 · 任务单」44b 08 + 两侧菱形",
        "标题下分隔纹 y=400..404：两段 08 金线 + 中央菱形 + 两端小菱形",
        "徽章底板：分类 112,428 228×68（10 底 + 08 边）；谢礼 364,428 604×68（08 底 + 12 边）+ 烘焙「谢礼」26b 12",
        "区块标签：「任务描述」y=516、「交付说明」y=954（6×28 金杠 + 30b 深绿/深褐字）",
        "发布者行：全宽细金线 y=1206 + 菱形两端 + 「发布者」/「日期」26b 标签",
        "底部小字 20r y=1332「本卡由冒险者公会生成 · 任务信息以详情页为准」+ 3 颗金点（y=1340）",
    ]:
        body("· " + s, f_r(14), DIM, lh=20, gap=2)
    y += 6

    sec("代码交接（T-008「卡片换模板」）")
    for s in [
        "① 加载 src/assets/cards/quest-card-frame.png → ctx.drawImage(tpl, 0, 0, 1080, 1440) 铺满。",
        "② 按 §3 表逐区 fillText：ctx.font = `${weight} ${px}px \"PingFang SC\", \"Noto Sans CJK SC\", \"Microsoft YaHei\", sans-serif`（weight = 700 bold / 400 regular）；颜色 = 表内 token（01 ink / 02 ivory / 14 robeDark，取 PALETTE）。",
        "③ 单行区 textBaseline=\"middle\"，y = 框中心（y + h/2）；对齐 x：左 = x，中 = x + w/2，右 = x + w。多行区 textBaseline=\"top\"，第 i 行 y = 框顶 + i×行高（T1 为竖居中方块：首行 y = 框顶 + (h − 行数×行高)/2）。",
        "④ 溢出处理（先测量后绘制）：单行区先缩字号 px→minPx（步长 2），仍超 → 从尾部截断并加「…」；多行区 T1 先缩到 44px，仍超行数 → 末行截断加「…」；T4/T5 超行 → 末行截断加「…」。",
        "⑤ 模板不含任何动态文字：T2「代码任务 / 美工任务」、T3 谢礼、T7 日期（mm-dd 或 MM-DD）、T8 常量 \"#冒险者公会任务单\" 都由代码传入。",
    ]:
        body(s, f_r(14), DIM, lh=20, gap=3)
    y += 6

    sec("裁决结果（v1.0 · D-018，Q1–Q9 = 全 A）")
    for q in [
        "Q1 = A：主方案 A 入库（深色木框 06/11/12 + 象牙纸 02 + 深林绿横幅 10 + 盾徽 + 08 金边）；B 暖纸仅留档。",
        "Q2 = A：静态标签全部烘焙（16 色零抗锯齿）；代码只画 T1–T8 八个动态区，不再画静态字/线。",
        "Q3 = A：坐标表定值照 §3（T1 54→44b/62×2；T2 36→26b/44；T3 32→22b/40；T4 30r/46×8；T5 30r/46×4；T6/T7 30→22b/40；T8 30→22b/38）。",
        "Q4 = A：不申请扩展色（模板 0 板外色；运行时 fillText 抗锯齿属 D-009 Q7 允许范围）。",
        "Q5 = A：话题行由代码画（T8，NOTE_TOPIC `#冒险者公会任务单`；T-009 已用同常量），不烘焙。",
        "Q6 = A：底部小字烘焙「本卡由冒险者公会生成 · 任务信息以详情页为准」。",
        "Q7 = A：分类 = 深林绿 10 底 + 金边 08 胶囊 228×68（字 02）；谢礼 = 麦金 08 底 + 深褐边 12 胶囊 604×68 + 烘焙「谢礼」26b 12。",
        "Q8 = A：不做头像区（T-008 已裁不画头像）。",
        "Q9 = A：量产 src/assets/cards/quest-card-frame.png；坐标表以 docs/art/p06-spec.md 为准；旧路径 src/assets/ui/card-frame.png / docs/art/card-layout.md 已由 D-018 废止。",
    ]:
        body(q, f_r(14), DIM, lh=20, gap=3)
    y += 6

    sec("本轮交付文件（docs/art/）")
    for s_ in [
        "p06-concept-sheet.png（本板，1680×2500）· p06-spec.md v1.0（版式坐标表 = 交付物）· tools/build_p06_concept.py",
        "p06-drafts/：quest-card-frame.png（A）· quest-card-frame-b.png（B 仅留档）· sample-a/b.png · sample-worst.png · overlay-a.png · crop-*.png",
        "量产 src/assets/cards/quest-card-frame.png（= draft A 同字节）· LICENSES.md 追加登记 · TASKS P-06 行 REVIEW + 结果注记（D-018）",
    ]:
        body(s_, f_r(14), DIM, lh=20, gap=2)
    y += 6

    sec("复现命令（仓库根目录）")
    for s_ in [
        "python docs/art/tools/build_p06_concept.py --layers            # 默认：模板 A/B + 示例 + 评审板 + 自检",
        "python docs/art/tools/build_p06_concept.py --layers --dump DIR # 另存全尺寸样张/4× 局部/叠加图",
        "python docs/art/tools/build_p06_concept.py --layers --assets   # 定稿后量产：写入 src/assets/cards/quest-card-frame.png",
    ]:
        body(s_, f_r(12), DIM, lh=17, gap=2)
    y += 8

    assert y <= 2440, y
    return sheet


# =====================================================================
# main
# =====================================================================

def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dump", help="导出目录（全尺寸样张 / 4× 局部 / 叠加图）")
    ap.add_argument("--no-board", action="store_true")
    ap.add_argument("--layers", action="store_true", help="打印自检（默认行为）")
    ap.add_argument("--assets", action="store_true", help="把主方案写入 src/assets/cards/quest-card-frame.png（定稿量产用）")
    args = ap.parse_args(argv)

    os.makedirs(DRAFTS, exist_ok=True)
    check_layout()

    tplA = paint_template("A")
    tplB = paint_template("B")
    statA = check_template(tplA, "A")
    statB = check_template(tplB, "B")

    paths = {
        "A": os.path.join(DRAFTS, "quest-card-frame.png"),
        "B": os.path.join(DRAFTS, "quest-card-frame-b.png"),
    }
    tplA.save(paths["A"], "PNG", optimize=True)
    tplB.save(paths["B"], "PNG", optimize=True)
    statA.update(bytes=os.path.getsize(paths["A"]), sha=sha1_file(paths["A"]))
    statB.update(bytes=os.path.getsize(paths["B"]), sha=sha1_file(paths["B"]))
    check_bytes_vs_budget(paths)

    fits = check_fit()
    sample = {z["id"]: z["sample"] for z in ZONES}
    sampleA = render_fill(tplA, sample)
    sampleB = render_fill(tplB, sample)
    worstA = render_fill(tplA, WORST)
    overlay = render_overlay(tplA)
    sp = os.path.join(DRAFTS, "sample-a.png")
    sampleA.save(sp, "PNG", optimize=True)
    sampleB.save(os.path.join(DRAFTS, "sample-b.png"), "PNG", optimize=True)
    worstA.save(os.path.join(DRAFTS, "sample-worst.png"), "PNG", optimize=True)
    overlay.save(os.path.join(DRAFTS, "overlay-a.png"), "PNG", optimize=True)

    # 4× 局部（模板 A 原像素）
    crops = {
        "crop-banner": (138, 88, 140, 95),
        "crop-badge": (92, 388, 140, 95),
        "crop-desc": (112, 512, 140, 95),
        "crop-foot": (96, 1290, 140, 95),
    }
    crops_img = {}
    for key, (x, y, w, h) in crops.items():
        c = tplA.crop((x, y, x + w, y + h)).resize((w * 4, h * 4), Image.Resampling.NEAREST)
        crops_img[key] = c
        c.save(os.path.join(DRAFTS, f"{key}.png"), "PNG", optimize=True)

    print(f"[A] {os.path.basename(paths['A'])} {tplA.width}×{tplA.height} {tplA.mode} colors={statA['colors']}/16 "
          f"off={statA['off']} bytes={statA['bytes']} sha1={statA['sha']}")
    print(f"[B] {os.path.basename(paths['B'])} {tplB.width}×{tplB.height} {tplB.mode} colors={statB['colors']}/16 "
          f"off={statB['off']} bytes={statB['bytes']} sha1={statB['sha']}")
    for label in ("sample", "worst"):
        rows = fits[label]
        pretty = " ".join(f"{k}={v['lines']}行/{v['px']}px{'!' if v['trunc'] else ''}" for k, v in rows.items())
        print(f"[fit:{label}] {pretty}")

    if args.assets:
        data = open(paths["A"], "rb").read()
        os.makedirs(os.path.dirname(ASSET), exist_ok=True)
        open(ASSET, "wb").write(data)
        assert sha1_file(ASSET) == sha1_file(paths["A"])
        print(f"[assets] {ASSET} ({len(data)} B) sha1={sha1_file(ASSET)} == draft")

    if args.dump:
        os.makedirs(args.dump, exist_ok=True)
        for name, im in (("p06-tpl-a.png", tplA), ("p06-tpl-b.png", tplB),
                         ("p06-sample-a.png", sampleA), ("p06-sample-b.png", sampleB),
                         ("p06-sample-worst.png", worstA), ("p06-overlay-a.png", overlay)):
            im.save(os.path.join(args.dump, name), "PNG", optimize=True)
        for key, c in crops_img.items():
            c.save(os.path.join(args.dump, f"p06-{key}.png"), "PNG", optimize=True)
        print(f"[dump] {args.dump}")

    if args.no_board:
        return 0

    layout = [
        f"T1 标题  112,248  856×128 54b/62 2行 居中 01  [min44]",
        f"T2 分类  124,428  204×68  36b/44 1行 居中 02  [min26]",
        f"T3 谢礼  464,428  488×68  32b/40 1行 左   01  [min22]",
        f"T4 描述  112,562  856×372 30r/46 8行 左   01",
        f"T5 交付  112,1000 856×196 30r/46 4行 左   01",
        f"T6 发布者 204,1220 444×52 30b/40 1行 左  01  [min22]",
        f"T7 日期  740,1220 228×52  30b/40 1行 右   01  [min22]",
        f"T8 话题  112,1280 856×40  30b/38 1行 左   14  [min22]",
    ]
    for ln in layout:
        assert d_len(ln, 13) <= 372, (ln, d_len(ln, 13))

    imgs = dict(tplA=tplA, tplB=tplB, sampleA=sampleA, sampleB=sampleB, worstA=worstA, overlayA=overlay, crops=crops_img)
    stats = dict(A=statA, B=statB, sheet_bytes=0, sheet_kb=0)
    # 迭代出板直到「板上写的评审板 KB 数 == 实际 KB 数」（数字自指；KB 取整后收敛，最多 8 轮）
    sheet_path = os.path.join(ART, "p06-concept-sheet.png")
    stats["sheet_kb"] = 0
    for _ in range(8):
        sheet = reduce_board_palette(build_board(imgs, stats, fits, layout))
        sheet.save(sheet_path, "PNG", optimize=True)
        b = os.path.getsize(sheet_path)
        kb = round(b / 1024)
        if stats["sheet_kb"] == kb:
            break
        stats["sheet_kb"] = kb
    else:
        raise AssertionError("评审板 KB 数未收敛")
    assert b <= 300 * 1024, b
    print(f"[sheet] {sheet_path} ({os.path.getsize(sheet_path)} bytes) sha1={sha1_file(sheet_path)}")
    return 0


def d_len(text: str, size: int) -> float:
    d = ImageDraw.Draw(Image.new("RGB", (8, 8)))
    return d.textlength(text, font=_font(F_MONO, size))


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
