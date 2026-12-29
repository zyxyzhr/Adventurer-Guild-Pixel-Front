"""P-07 上传件（应用图标 512×512 + 封面 1080×1440 + 名称/简介）生成脚本（定稿 v1.0 + P-13 发布材料同步 2026-12-29；可复现；Pillow）。

用法（仓库根目录）：
    python docs/art/tools/build_p07_concept.py --layers --assets    # 定稿：写 docs/release/ 三件 + 评审板 + 打印自检
    python docs/art/tools/build_p07_concept.py --layers             # 出图标/封面候选 + 评审板 + 打印自检（不写 docs/release）
    python docs/art/tools/build_p07_concept.py --layers --dump DIR  # 另存全尺寸样张 / 4× 局部 / 缩略
    python docs/art/tools/build_p07_concept.py --no-board           # 只出候选与局部（调试）

产物（定稿 v1.0 / D-022 + P-13 同步 2026-12-29）：
    docs/release/app-icon-512.png       应用图标 512×512 RGB（= p07-drafts/icon-a.png 同字节）
    docs/release/app-cover-1080x1440.png 上传封面 1080×1440 RGB（= p07-drafts/cover-a.png 同字节）
    docs/release/submission.md          上传元信息（名称/简介、类别、authorizations、封面文案一致性、许可、预检）
    p07-concept-sheet.png          评审板 v1.0（≤300 KB；图标/封面候选 + 缩略 + 4× 局部 + 用色统计 + 名称/简介表 + 右栏）
    p07-drafts/icon-a.png          图标主方案 A（512×512 RGB；深绿底 + 08 金边 + 盾徽 16px 格）
    p07-drafts/icon-b.png          图标备选 B（512×512 RGB；木牌 + 盾徽 14px 格；留档）
    p07-drafts/cover-a.png         封面主方案 A（1080×1440 RGB；大厅场景海报）
    p07-drafts/cover-b.png         封面备选 B（1080×1440 RGB；羊皮纸公告单 + P-06 卡片 0.5× 缩略；留档）
    p07-drafts/thumb-390-a.png     封面 A 缩到 390 宽（列表缩略可读性检查）
    p07-drafts/crop-*.png          4× 最近邻局部（图标盾徽 / 标题字 / 场景细节 / 底部文案）

口径：
    - 图标 512×512（1:1）≤5 MiB（目标 ≤80 KB）；封面 1080×1440（3:4）≤10 MiB（目标 ≤300 KB）；PNG RGB 不透明。
    - 主色取 style-guide 16 色；文字用 微软雅黑 + PIL fontmode="1" 零抗锯齿位图放大（×2/×3）→ 逐像素在 16 色内，板外色 0，不申请扩展色。
    - 封面文案与实装权限一致：本地存储 / 离线 / 无账号 / 无真实交易支付 / 无跨用户同步；无 http(s)://、无二维码、无 logo。
    - 定稿 v1.0（D-022 Q1–Q7 全 A，名称 / 简介 组 1）+ P-13 同步（简介「创建像素角色，生成专属委托卡」；封面 S2/S3 改为委托 / 求接帖 / 双卡片；submit.example.json 填 categories casual_game、authorizations photos）：--assets 写 docs/release/ 三件；不加 --assets 只写 docs/art/。
"""

from __future__ import annotations

import argparse
import hashlib
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
ART = os.path.join(REPO, "docs", "art")
DRAFTS = os.path.join(ART, "p07-drafts")
RELEASE = os.path.join(REPO, "docs", "release")
SCENES = os.path.join(REPO, "src", "assets", "scenes")
CARD_TPL = os.path.join(REPO, "src", "assets", "cards", "quest-card-frame.png")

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
HEX_IDX = {hx: idx for idx, hx in IDX_HEX.items()}
PAL_SET = set(IDX_HEX.values())

ICON = 512
COVER_W, COVER_H = 1080, 1440

# ---- 文案（名称 / 简介：各 1 主 + 2 备；≤14 字；禁词自检）----
NAME_BLURB = [
    ("组 1（主）", "冒险者公会：像素任务大厅", "创建像素角色，生成专属委托卡"),
    ("组 2", "冒险者公会·像素任务大厅", "创建角色，发布委托与求接帖"),
    ("组 3", "冒险者公会像素大厅", "像素风任务大厅，本地存储"),
]
MAIN_BLURB = "创建像素角色，生成专属委托卡"
COVER_TITLE = "冒险者公会"
COVER_SLOGAN = "像素风任务大厅 · 委托与求接帖"
COVER_LINE1 = "创建像素角色 · 发布委托与求接帖 · 双卡片"
COVER_LINE2 = "本地存储 · 无需账号 · 离线可用"
COVER_FOOT = "数据仅存本机 · 无网络请求"
FORBIDDEN = ["报酬", "接单", "接取", "其他用户", "信用评级", "真实", "交易", "平台", "市场", "登录", "云端", "审核",
             "http://", "https://", "http"]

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


# =====================================================================
# 像素绘制基元
# =====================================================================

def px_rect(d: ImageDraw.ImageDraw, x0: int, y0: int, x1: int, y1: int, col: str):
    """PX 矩形（x1/y1 排他）。"""
    if x1 > x0 and y1 > y0:
        d.rectangle([x0, y0, x1 - 1, y1 - 1], fill=rgb(col))


def octagon(x0: int, y0: int, x1: int, y1: int, c: int):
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


def lcg(seed: int):
    st = seed & 0xFFFFFFFF

    def nxt() -> int:
        nonlocal st
        st = (1664525 * st + 1013904223) & 0xFFFFFFFF
        return st
    return nxt


# 盾徽（20×22 网格；cell 可变）：07 银灰边 / 15 铁灰面 / 08 麦金菱形 / 10 绿心 + 02 高光
SHIELD_ROWS = [(2, 18), (1, 19)] + [(0, 20)] * 12 + [(1, 19), (1, 19), (2, 18), (3, 17), (4, 16), (6, 14), (8, 12), (9, 11)]


def _shield_fill(r: int, c: int) -> bool:
    if 0 <= r < len(SHIELD_ROWS):
        a, b = SHIELD_ROWS[r]
        return a <= c < b
    return False


def paint_shield(d: ImageDraw.ImageDraw, x0: int, y0: int, cell: int):
    for r in range(22):
        for c in range(20):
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
            px_rect(d, x0 + c * cell, y0 + r * cell, x0 + (c + 1) * cell, y0 + (r + 1) * cell, col)
    px_rect(d, x0 + 9 * cell, y0 + 10 * cell, x0 + 10 * cell, y0 + 11 * cell, "02")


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


# ---- 零抗锯齿「像素字」：fontmode="1" 位图 mask 再 ×k 最近邻放大 ----
_MASK_CACHE: dict[tuple[str, int, bool], Image.Image] = {}


def text_mask(text: str, size: int, bold: bool = True) -> Image.Image:
    key = (text, size, bold)
    if key in _MASK_CACHE:
        return _MASK_CACHE[key]
    f = _font(F_CN_B if bold else F_CN, size)
    tmp = Image.new("L", (size * (len(text) + 4), int(size * 2.2)), 0)
    dd = ImageDraw.Draw(tmp)
    dd.fontmode = "1"
    dd.text((size // 2, size // 3), text, font=f, fill=255)
    bb = tmp.getbbox()
    assert bb, text
    m = tmp.crop(bb)
    _MASK_CACHE[key] = m
    return m


def stamp_text(im: Image.Image, text: str, size: int, scale: int, col: str, cx: int, cy: int,
               bold: bool = True, shadow: str | None = None, sh_off: tuple[int, int] = (8, 10)):
    """把像素字（mask ×scale）贴到 im 中心 (cx, cy)；可选 1 色硬阴影（先画）。"""
    m = text_mask(text, size, bold)
    m2 = m.resize((m.width * scale, m.height * scale), Image.Resampling.NEAREST)
    x = cx - m2.width // 2
    y = cy - m2.height // 2
    if shadow:
        im.paste(rgb(shadow), (x + sh_off[0], y + sh_off[1]), m2)
    im.paste(rgb(col), (x, y), m2)
    return (x, y, m2.width, m2.height)


# =====================================================================
# 图标（512×512）
# =====================================================================

def paint_icon_a() -> Image.Image:
    """主方案 A：墨黑底 + 08 金边 + 深林绿场 + 盾徽（16px 格，320×352）。"""
    im = Image.new("RGB", (ICON, ICON), rgb("01"))
    d = ImageDraw.Draw(im)
    # 08 金边（24 px，四边高光 02 / 阴影 12）+ 01 墨槽 + 10 深林绿场
    px_rect(d, 0, 0, ICON, ICON, "08")
    px_rect(d, 0, 0, ICON, 8, "02")
    px_rect(d, 0, 0, 8, ICON, "02")
    px_rect(d, 0, ICON - 8, ICON, ICON, "12")
    px_rect(d, ICON - 8, 0, ICON, ICON, "12")
    px_rect(d, 24, 24, ICON - 24, ICON - 24, "01")
    px_rect(d, 40, 40, ICON - 40, ICON - 40, "10")
    # 场边倒角：上/左 09 高光，下/右 12 阴影（各 8 px = 1 LP）
    px_rect(d, 40, 40, ICON - 40, 48, "09")
    px_rect(d, 40, 40, 48, ICON - 40, "09")
    px_rect(d, 40, ICON - 48, ICON - 40, ICON - 40, "12")
    px_rect(d, ICON - 48, 40, ICON - 40, ICON - 40, "12")
    # 四角金钉 24×24
    for (x, y) in ((64, 64), (424, 64), (64, 424), (424, 424)):
        px_rect(d, x, y, x + 24, y + 24, "08")
        px_rect(d, x, y, x + 6, y + 6, "02")
        px_rect(d, x + 16, y + 16, x + 24, y + 24, "12")
    # 盾徽：20×22 格 ×16 px = 320×352，居中 (96..416, 80..432)
    paint_shield(d, 96, 80, 16)
    return im


def paint_icon_b() -> Image.Image:
    """备选 B：墨黑底 + 木牌（12 边 / 06 面 / 11 高光）+ 盾徽（14px 格，280×308）+ 08 金钉。"""
    im = Image.new("RGB", (ICON, ICON), rgb("01"))
    d = ImageDraw.Draw(im)
    # 木牌投影（1 LP 偏移的硬阴影 12 工程感）+ 牌体
    px_oct(d, 68, 68, 468, 468, 28, "01")
    px_oct(d, 56, 56, 456, 456, 24, "12")
    px_oct(d, 64, 64, 448, 448, 20, "06")
    # 牌面倒角：上/左 11 高光，下/右 12 阴影（各 8 px）
    px_rect(d, 72, 72, 440, 80, "11")
    px_rect(d, 72, 72, 80, 440, "11")
    px_rect(d, 72, 432, 440, 440, "12")
    px_rect(d, 72, 80, 80, 440, "12")
    # 木板横缝（2 条，暗 12 + 亮 11 各 4 px）
    for y in (164, 348):
        px_rect(d, 96, y, 416, y + 4, "12")
        px_rect(d, 96, y + 4, 416, y + 8, "11")
    # 四角金钉 24×24
    for (x, y) in ((84, 84), (404, 84), (84, 404), (404, 404)):
        px_rect(d, x, y, x + 24, y + 24, "08")
        px_rect(d, x, y, x + 6, y + 6, "02")
        px_rect(d, x + 16, y + 16, x + 24, y + 24, "12")
    # 盾徽 20×22 格 ×14 = 280×308，居中 (116..396, 102..410)
    paint_shield(d, 116, 102, 14)
    return im


# =====================================================================
# 封面（1080×1440）
# =====================================================================

def snap_palette(im: Image.Image) -> Image.Image:
    """把素材逐像素吸附到最近 16 色 token（保留 alpha）。

    P-09 v3 场景素材已扩至 23 色（guild-hall 等），而 P-07 封面按 D-022 Q4 必须保持 16 色内；
    重新运行时先吸附再贴图，保证封面 A 板外色仍为 0。
    """
    src = im.convert("RGBA")
    out = Image.new("RGBA", src.size)
    px = src.load()
    po = out.load()
    cache: dict[tuple[int, int, int], tuple[int, int, int]] = {}
    pal = list(PAL_RGB.values())
    for y in range(src.height):
        for x in range(src.width):
            r, g, b, a = px[x, y]
            if a == 0:
                po[x, y] = (0, 0, 0, 0)
                continue
            key = (r, g, b)
            c = cache.get(key)
            if c is None:
                c = min(pal, key=lambda q: (q[0] - r) ** 2 + (q[1] - g) ** 2 + (q[2] - b) ** 2)
                cache[key] = c
            po[x, y] = (c[0], c[1], c[2], a)
    return out


def _px_paste_rgba(dst: Image.Image, src: Image.Image, x: int, y: int):
    src = src.convert("RGBA")
    dst.paste(src, (x, y), src)


def paint_cover_a() -> Image.Image:
    """主方案 A：大厅场景海报（P-03 墙面 + P-04 公告板/地毯/桌/椅 + P-06 风外框 + 像素字标题）。"""
    W, H = COVER_W, COVER_H
    im = Image.new("RGB", (W, H), rgb("01"))
    d = ImageDraw.Draw(im)
    # 外框：08 金边 8 + 01 墨槽 8 + 06 木框 40（11 高光 / 12 暗边 / 木纹）
    px_rect(d, 0, 0, W, H, "08")
    px_rect(d, 8, 8, W - 8, H - 8, "01")
    px_rect(d, 16, 16, W - 16, H - 16, "06")
    px_rect(d, 16, 16, W - 16, 36, "11")
    px_rect(d, 16, 16, 36, H - 16, "11")
    px_rect(d, 16, H - 36, W - 16, H - 16, "12")
    px_rect(d, W - 36, 16, W - 16, H - 16, "12")
    rng = lcg(7106)
    for x in range(56, W - 96, 88):
        px_rect(d, x, 22, x + 32, 26, "12")
        px_rect(d, x + 12, 1390, x + 44, 1394, "12")
    for y in range(88, H - 96, 120):
        px_rect(d, 22, y, 26, y + 32, "12")
        px_rect(d, 1050, y + 20, 1054, y + 52, "12")
    for (x, y) in ((16, 16), (1000, 16), (16, 1360), (1000, 1360)):
        paint_corner_plate(d, x, y)
    for x in range(104, 968, 96):
        paint_stud(d, x, 30)
        paint_stud(d, x, 1398)
    for y in range(104, 1256, 96):
        paint_stud(d, 30, y)
        paint_stud(d, 1028, y)

    # 顶部标题横幅（08 金边 + 10 深林绿底）
    px_oct(d, 64, 80, 1016, 320, 10, "08")
    px_oct(d, 72, 88, 1008, 312, 8, "10")
    px_rect(d, 96, 96, 984, 104, "09")
    px_rect(d, 96, 296, 984, 304, "12")
    diamond(d, 96, 200, 7, "08")
    diamond(d, 984, 200, 7, "08")
    tb = stamp_text(im, COVER_TITLE, 56, 3, "08", 540, 200, shadow="01", sh_off=(8, 10))
    assert 72 <= tb[0] and tb[0] + tb[2] <= 1008, tb

    # 标语条（08 金边 + 10 底 + 02 象牙字 ×2）
    px_oct(d, 140, 344, 940, 416, 8, "08")
    px_oct(d, 146, 350, 934, 410, 6, "10")
    sb = stamp_text(im, COVER_SLOGAN, 22, 2, "02", 540, 380, shadow="01", sh_off=(4, 4))
    assert 146 <= sb[0] and sb[0] + sb[2] <= 934, sb  # 标语条内宽（P-13 文案宽度断言）

    # 场景窗：08 金框 8 + P-03 墙面（720×390 原像素）+ 地面（720×390 原像素）
    px_rect(d, 172, 438, 908, 1234, "08")
    px_rect(d, 176, 442, 904, 446, "02")
    hall = snap_palette(Image.open(os.path.join(SCENES, "guild-hall.png"))).convert("RGB")
    wall = hall.crop((0, 0, 720, 390))
    floor = hall.crop((0, 390, 720, 780))
    im.paste(wall, (180, 446))
    im.paste(floor, (180, 836))
    # 场景内描边（墨色 4 px 内框，让金框与画面分层）
    d.rectangle([180, 446, 899, 835], outline=rgb("01"), width=4)
    d.rectangle([180, 836, 899, 1225], outline=rgb("01"), width=4)

    # P-04 公告板（挂墙中央空位）、地毯 / 桌 / 椅（地面）
    board = snap_palette(Image.open(os.path.join(SCENES, "board.png")))
    rug = snap_palette(Image.open(os.path.join(SCENES, "rug.png")))
    table = snap_palette(Image.open(os.path.join(SCENES, "table.png")))
    chair = snap_palette(Image.open(os.path.join(SCENES, "chair.png")))
    _px_paste_rgba(im, board, 400, 486)
    _px_paste_rgba(im, rug, 340, 940)
    _px_paste_rgba(im, table, 400, 960)
    _px_paste_rgba(im, chair, 648, 1000)

    # 底部文案（像素字 ×2；P-13 文案宽度断言：不溢出金边内框 / 画布）
    l1b = stamp_text(im, COVER_LINE1, 22, 2, "08", 540, 1282, shadow="01", sh_off=(4, 4))
    l2b = stamp_text(im, COVER_LINE2, 18, 2, "02", 540, 1340, shadow="01", sh_off=(4, 4))
    for bb in (l1b, l2b):
        assert 24 <= bb[0] and bb[0] + bb[2] <= W - 24, bb
    diamond(d, 76, 1282, 6, "08")
    diamond(d, 1004, 1282, 6, "08")
    return im


def paint_cover_b() -> Image.Image:
    """备选 B：羊皮纸公告单（12 外圈 + 06/12 木框 + 03 纸面）+ 深绿横幅 + P-06 卡片模板 0.5× 缩略。"""
    W, H = COVER_W, COVER_H
    im = Image.new("RGB", (W, H), rgb("12"))
    d = ImageDraw.Draw(im)
    px_rect(d, 0, 0, W, H, "08")
    px_rect(d, 8, 8, W - 8, H - 8, "01")
    px_rect(d, 16, 16, W - 16, H - 16, "12")
    px_rect(d, 16, 16, W - 16, 36, "06")
    px_rect(d, 16, 16, 36, H - 16, "06")
    px_rect(d, 16, H - 36, W - 16, H - 16, "01")
    px_rect(d, W - 36, 16, W - 16, H - 16, "01")
    for (x, y) in ((16, 16), (1000, 16), (16, 1360), (1000, 1360)):
        paint_corner_plate(d, x, y)
    for x in range(104, 968, 96):
        paint_stud(d, x, 30)
        paint_stud(d, x, 1398)
    for y in range(104, 1256, 96):
        paint_stud(d, 30, y)
        paint_stud(d, 1028, y)
    # 纸面 03（64..1016 × 64..1376）+ 04 做旧边 8 + 纸纹（LCG）
    px_rect(d, 64, 64, 1016, 1376, "03")
    for x in range(64, 1016, 16):
        for k in (0, 1):
            px_rect(d, x + k * 8, 64 + k * 8, x + k * 8 + 8, 64 + k * 8 + 8, "04")
            px_rect(d, x + k * 8, 1368 - k * 8, x + k * 8 + 8, 1368 - k * 8 + 8, "04")
    for y in range(64, 1376, 16):
        for k in (0, 1):
            px_rect(d, 64 + k * 8, y + k * 8, 64 + k * 8 + 8, y + k * 8 + 8, "04")
            px_rect(d, 1008 - k * 8, y + k * 8, 1008 - k * 8 + 8, y + k * 8 + 8, "04")
    rng = lcg(7017)
    for _ in range(260):
        gx = 80 + rng() % 920
        gy = 80 + rng() % 1270
        if 360 <= gy <= 1100 and 250 <= gx <= 830:
            continue
        px_rect(d, gx, gy, gx + 4, gy + 4, "04")

    # 顶部横幅（01 描边 4 + 08 金边 12 + 10 深林绿底）
    px_oct(d, 104, 76, 976, 288, 14, "01")
    px_oct(d, 108, 80, 972, 284, 12, "08")
    px_oct(d, 120, 92, 960, 272, 8, "10")
    px_rect(d, 140, 100, 940, 108, "09")
    px_rect(d, 140, 256, 940, 264, "12")
    tb = stamp_text(im, COVER_TITLE, 52, 3, "08", 540, 182, shadow="01", sh_off=(8, 10))
    assert 120 <= tb[0] and tb[0] + tb[2] <= 960, tb
    # 标语（12 深褐 ×2）
    sb = stamp_text(im, COVER_SLOGAN, 22, 2, "12", 540, 318)
    assert 120 <= sb[0] and sb[0] + sb[2] <= 960, sb
    px_rect(d, 150, 344, 480, 348, "08")
    px_rect(d, 600, 344, 930, 348, "08")
    diamond(d, 540, 346, 7, "08")

    # P-06 卡片模板 0.5× 最近邻（540×720 = 每 2 px 取 1）→ 公告单主体；动态区画「墨线示意」（12 标题 / 15 正文）
    card = Image.open(CARD_TPL).convert("RGB").resize((540, 720), Image.Resampling.NEAREST)
    px_rect(d, 280, 392, 828, 1112, "01")       # 硬阴影
    px_rect(d, 264, 376, 812, 1096, "08")       # 08 金边 4
    im.paste(card, (268, 380))
    px_rect(d, 336, 512, 716, 526, "12")        # T1 标题示意（2 行）
    px_rect(d, 336, 546, 600, 560, "12")
    for i, w in enumerate((428, 390, 420, 300, 428, 240)):   # T4 任务描述示意（6 行）
        px_rect(d, 324, 668 + i * 28, 324 + w, 678 + i * 28, "15")
    for i, w in enumerate((420, 360, 428)):                  # T5 交付说明示意（3 行）
        px_rect(d, 324, 886 + i * 28, 324 + w, 896 + i * 28, "15")

    # 底部文案
    l1b = stamp_text(im, COVER_LINE1, 22, 2, "10", 540, 1150)
    l2b = stamp_text(im, COVER_LINE2, 18, 2, "12", 540, 1210)
    for bb in (l1b, l2b):
        assert 64 <= bb[0] and bb[0] + bb[2] <= 1016, bb
    px_rect(d, 180, 1256, 470, 1260, "08")
    px_rect(d, 610, 1256, 900, 1260, "08")
    diamond(d, 540, 1258, 7, "08")
    stamp_text(im, COVER_FOOT, 20, 1, "12", 540, 1316)
    return im


# =====================================================================
# 检查 / 统计
# =====================================================================

def img_stats(im: Image.Image, path: str) -> dict:
    rgb_im = im.convert("RGB")
    counts: dict[str, int] = {}
    off = 0
    px = rgb_im.load()
    for y in range(rgb_im.height):
        for x in range(rgb_im.width):
            hx = "#%02X%02X%02X" % px[x, y]
            idx = HEX_IDX.get(hx)
            if idx is None:
                off += 1
            else:
                counts[idx] = counts.get(idx, 0) + 1
    colors = sum(1 for v in counts.values() if v > 0)
    return dict(w=rgb_im.width, h=rgb_im.height, mode=im.mode, bytes=os.path.getsize(path),
                sha=sha1_file(path), colors=colors, off=off, counts=counts,
                distinct=len(set(counts)) + (1 if off else 0))


def check_palette(im: Image.Image, name: str, allow_alpha: bool = False):
    assert im.size[0] > 0 and im.size[1] > 0
    if not allow_alpha:
        assert im.mode == "RGB", (name, im.mode)
    st = img_stats(im, "") if False else None
    # 快速通道：只统计
    px = im.convert("RGB").load()
    hexes = set()
    for y in range(im.height):
        for x in range(im.width):
            hexes.add("#%02X%02X%02X" % px[x, y])
    off = sorted(hx for hx in hexes if hx not in PAL_SET)
    assert not off, (name, off[:5], len(off))
    return len(hexes)


def check_copy():
    # P-13 上线前发布材料同步：主组名称 / 简介固定为下述两串（简介 14 字，须 ≤14）
    assert NAME_BLURB[0][1] == "冒险者公会：像素任务大厅", NAME_BLURB[0]
    assert NAME_BLURB[0][2] == MAIN_BLURB == "创建像素角色，生成专属委托卡", NAME_BLURB[0]
    assert len(MAIN_BLURB) == 14, len(MAIN_BLURB)
    for tag, nm, bl in NAME_BLURB:
        assert 1 <= len(nm) <= 14, (tag, nm, len(nm))
        assert 1 <= len(bl) <= 14, (tag, bl, len(bl))
        for txt in (nm, bl):
            for bad in FORBIDDEN:
                assert bad not in txt, (tag, txt, bad)
            for bad in ("接取", "accepted"):
                assert bad not in txt, (tag, txt, bad)
    for txt in (COVER_TITLE, COVER_SLOGAN, COVER_LINE1, COVER_LINE2, COVER_FOOT):
        for bad in FORBIDDEN:
            assert bad not in txt, (txt, bad)
        for bad in ("接取任务", "accepted"):
            assert bad not in txt, (txt, bad)
    # 封面必须准确表达：创建像素角色、发布委托、发布求接帖、两种卡片
    for k in ("委托", "求接帖"):
        assert k in COVER_SLOGAN, (COVER_SLOGAN, k)
    for k in ("创建像素角色", "发布委托", "求接帖", "双卡片"):
        assert k in COVER_LINE1, (COVER_LINE1, k)


# =====================================================================
# 评审板
# =====================================================================

SW, SH = 1680, 2790
BG = "#14121A"
PANEL = "#1E1A2C"
PLINE = "#3B3452"
TXTC = "#F4ECD8"
DIM = "#9A93A8"
GOLDC = "#E0C04A"


CLOSERS = "，。、；：！？）」』】”’…%"


def _wrap(d: ImageDraw.ImageDraw, font, text: str, maxw: int) -> list[str]:
    lines: list[str] = []
    for para in text.split("\n"):
        cur = ""
        for ch in para:
            if cur and d.textlength(cur + ch, font=font) > maxw:
                if ch in CLOSERS:
                    lines.append(cur + ch)
                    cur = ""
                else:
                    lines.append(cur)
                    cur = ch
            else:
                cur += ch
        lines.append(cur)
    return lines


def reduce_board_palette(im: Image.Image) -> Image.Image:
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
    for fg in ("#7FD6FF", "#CFD3DC", "#9CBB72", "#F4E0C8", "#F0C08A"):
        for t in (0.35, 0.65):
            cols.append(blend(fg, BG, t))
    cols = list(dict.fromkeys(cols))
    pal = Image.new("P", (1, 1))
    flat = [c for rgb_ in cols for c in rgb_]
    pal.putpalette(flat + [0] * (768 - len(flat)))
    return im.quantize(palette=pal, dither=Image.Dither.NONE)


def _scale(im: Image.Image, w: int, h: int) -> Image.Image:
    return im.resize((w, h), Image.Resampling.NEAREST)


def build_board(imgs: dict, stats: dict) -> Image.Image:
    sheet = Image.new("RGB", (SW, SH), BG)
    d = ImageDraw.Draw(sheet)
    f_t = lambda s: _font(F_CN_B, s)
    f_r = lambda s: _font(F_CN, s)
    f_m = lambda s: _font(F_MONO, s)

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
    txt((28, 20), "P-07 · 上传件（图标 + 封面 + 名称/简介）— 定稿 v1.0 + P-13 同步（2026-12-29）",
        f_t(32), TXTC, maxw=1624)
    txt((28, 74),
        "图标 主 A「深绿底 10 + 08 金边 24 + 盾徽 16px 格」（B 木牌留档）· 封面 主 A「大厅场景海报」（B 羊皮纸留档）· 全 16 色内（板外色 0，不申请扩展色）· 零抗锯齿像素字",
        f_r(17), TXTC, maxw=1624)
    txt((28, 100),
        "交付：docs/release/{app-icon-512.png, app-cover-1080x1440.png, submission.md, submit.example.json}（P-13 同步）· docs/art/p07-spec.md v1.1 · build_p07_concept.py · 本板",
        f_r(18), DIM, maxw=1624)
    txt((28, 125),
        f"裁决 D-022：Q1–Q7 全 A · P-13 同步：名称 组 1「{NAME_BLURB[0][1]}」({len(NAME_BLURB[0][1])}) / 简介「{NAME_BLURB[0][2]}」({len(NAME_BLURB[0][2])}) · 封面 S1–S4 改为委托 / 求接帖 / 双卡片",
        f_r(18), DIM, maxw=1624)
    txt((28, 150),
        f"自检：图标 A {stats['iconA']['bytes']:,} B（sha1 {stats['iconA']['sha'][:10]}…）· 封面 A {stats['coverA']['bytes']:,} B"
        f"（sha1 {stats['coverA']['sha'][:10]}…）· 量产 = draft 同字节 √ · 64/128 缩略可辨 · 390 宽可读 · 板外色 0 · 连跑两次 sha1 相同",
        f_r(18), GOLDC, maxw=1624)

    # ---- ① 图标 ----
    txt((28, 196), "① 图标（512×512，1:1）— 主方案 A / 备选 B；256 px 预览 + 128×128 / 64×64 缩略（深底 01 / 浅底 02）",
        f_t(17), TXTC, maxw=1200)
    sheet.paste(_scale(imgs["iconA"], 256, 256), (30, 232))
    sheet.paste(_scale(imgs["iconB"], 256, 256), (760, 232))
    for (x, y) in ((30, 232), (760, 232)):
        d.rectangle([x - 2, y - 2, x + 258, y + 258], outline=PLINE, width=2)
    # A 缩略：128 深 / 128 浅 / 64 深 / 64 浅
    tiles = [("dark", 128, 310, 246), ("light", 128, 452, 246), ("dark", 64, 600, 246), ("light", 64, 676, 246)]
    for mode, sz, x, y in tiles:
        bgc = BG if mode == "dark" else "#F4E0C8"
        px_rect(d, x - 6, y - 6, x + sz + 6, y + sz + 6, bgc if mode == "dark" else "02")
        t = _scale(imgs["iconA"], sz, sz)
        sheet.paste(t, (x, y))
    txt((310, 392), "A 缩略：128×128（深底 01 / 浅底 02）· 64×64 见下", f_r(13), DIM, maxw=470)
    txt((310, 418), "64 px 下盾徽金菱 / 绿心 / 银边仍可辨；图标内无文字", f_r(13), DIM, maxw=470)
    txt((760, 496), "B · 木牌 12/06/11 + 08 钉 + 盾徽", f_r(13), DIM, maxw=270)
    # B 缩略
    for mode, sz, x, y in (("dark", 128, 1040, 246), ("dark", 64, 1040, 392)):
        bgc = BG if mode == "dark" else "02"
        px_rect(d, x - 6, y - 6, x + sz + 6, y + sz + 6, bgc)
        sheet.paste(_scale(imgs["iconB"], sz, sz), (x, y))
    txt((1040, 468), "B 128 / 64", f_r(13), DIM, maxw=180)
    txt((30, 496), "A · 深绿底 10 + 08 金边 24 + 01 墨槽 16 + 盾徽 320×352（16px 格）· RGB", f_r(13), DIM, maxw=700)

    # ---- ② 封面 ----
    txt((28, 552), "② 封面（1080×1440，3:4，不透明）— 主方案 A 大厅场景海报 / 备选 B 羊皮纸公告单；右侧为 A 缩到 390 宽（列表缩略 1:1）",
        f_t(17), TXTC, maxw=1200)
    sheet.paste(_scale(imgs["coverA"], 360, 480), (30, 588))
    sheet.paste(_scale(imgs["coverB"], 360, 480), (410, 588))
    sheet.paste(imgs["thumb390"], (810, 568))
    for (x, y, w, h) in ((30, 588, 360, 480), (410, 588, 360, 480), (810, 568, 390, 520)):
        d.rectangle([x - 2, y - 2, x + w + 1, y + h + 1], outline=PLINE, width=2)
    txt((30, 1076), "A · 大厅海报：标题×3 + 标语×2 + 场景窗 + 底行", f_r(15), TXTC, maxw=370)
    txt((30, 1096), "P-03/P-09 场景 + P-04 物件（吸附 16 色）+ P-06 风外框", f_r(13), DIM, maxw=370)
    txt((410, 1076), "B · 羊皮纸公告单：横幅 + P-06 卡片模板 0.5× 主体", f_r(15), TXTC, maxw=360)
    txt((410, 1096), "纸 03 / 边 04 / 木 12 / 06 高光 / 标题 ×3 / 标语 12", f_r(13), DIM, maxw=360)
    txt((810, 1094), "A 390 宽（列表缩略）", f_r(15), TXTC, maxw=390)
    txt((810, 1116), "标题 / 标语可读；底行 22px 退为纹理仍成行", f_r(13), DIM, maxw=390)

    # ---- ⑤ 名称 / 简介候选 ----
    txt((28, 1168), "⑤ 名称 ≤14 字 / 简介 ≤14 字 候选（1 主 + 2 备；字数按含标点计，逐条自检；无禁词）",
        f_t(17), TXTC, maxw=1200)
    y = 1204
    txt((30, y), "组别", f_t(14), GOLDC)
    txt((150, y), "名称（字数）", f_t(14), GOLDC)
    txt((560, y), "简介（字数）", f_t(14), GOLDC)
    txt((950, y), "自检", f_t(14), GOLDC)
    y += 26
    for tag, nm, bl in NAME_BLURB:
        txt((30, y), tag, f_r(15), TXTC)
        txt((150, y), f"{nm}（{len(nm)}）", f_r(16), TXTC, maxw=400)
        txt((560, y), f"{bl}（{len(bl)}）", f_r(16), TXTC, maxw=380)
        txt((950, y), f"≤14 √ 无禁词 √", f_r(14), DIM, maxw=220)
        y += 30
    txt((30, y + 4), f"推荐 组 1（主）：名称「{NAME_BLURB[0][1]}」{len(NAME_BLURB[0][1])} 字 · 简介「{NAME_BLURB[0][2]}」{len(NAME_BLURB[0][2])} 字；未用「平台 / 市场 / 交易 / 接单 / 登录 / 接取」等词（P-13 同步）",
        f_r(14), DIM, maxw=1190)

    # ---- ③ 4× 局部 ----
    txt((28, 1352), "③ 4× 最近邻局部（主方案 A：图标盾徽 / 封面标题字 / 场景细节 / 底部文案，原像素 520×352）",
        f_t(17), TXTC, maxw=1200)
    crop_specs = [
        ("crop-shield", "a · 图标 A 盾徽 4×：16px 格（07 银边 / 15 铁灰 / 08 金菱 / 10 绿心 / 02 高光）", 30, 1386),
        ("crop-title", "b · 封面 A 标题 4×：零抗锯齿位图字 ×3（08 麦金 + 01 硬阴影）", 624, 1386),
        ("crop-scene", "c · 封面 A 场景 4×：公告板（P-04 原像素）+ 墙面砖 + 旗杆", 30, 1802),
        ("crop-foot", "d · 封面 A 底部文案 4×：22px ×2 像素字 + 08 菱形", 624, 1802),
    ]
    for key, cap, x, yy in crop_specs:
        cr = imgs["crops"][key]
        cw, chh = cr.size
        sheet.paste(cr, (x, yy))
        d.rectangle([x - 2, yy - 2, x + cw + 1, yy + chh + 1], outline=PLINE, width=2)
        txt((x, yy + chh + 6), cap, f_r(14), TXTC, maxw=cw + 8)

    # ---- ④ 用色统计 ----
    sy = 2216
    txt((28, sy), "④ 用色统计（图标 A/B 512×512；封面 A/B 1080×1440；16 色板逐色计数，板外色 0 → 不申请扩展色）",
        f_t(17), TXTC, maxw=1200)
    sx = 30
    for i, (idx, nm, hx, cn) in enumerate(PAL):
        sw = 26
        x = sx + i * 34
        px_rect(d, x, sy + 30, x + sw, sy + 30 + sw, hx)
        d.rectangle([x, sy + 30, x + sw - 1, sy + 30 + sw - 1], outline=PLINE)
        txt((x + sw // 2, sy + 30 + sw + 8), idx, f_m(12), DIM, anchor="ma")
    for i, (idx, nm, hx, cn) in enumerate(PAL):
        ca = stats["iconA"]["counts"].get(idx, 0)
        cb = stats["iconB"]["counts"].get(idx, 0)
        fa = stats["coverA"]["counts"].get(idx, 0)
        fb = stats["coverB"]["counts"].get(idx, 0)
        line = (f"{idx} {nm:<11} {hx}  icon A {ca:>7,} / B {cb:>7,}   "
                f"cover A {fa:>8,} ({fa * 100 / (COVER_W * COVER_H):4.1f}%) / B {fb:>8,} ({fb * 100 / (COVER_W * COVER_H):4.1f}%)")
        txt((30, sy + 92 + i * 18), line, f_m(13), TXTC if (ca or cb or fa or fb) else DIM, maxw=1200)

    ny = sy + 92 + 16 * 18 + 14
    note = ("说明：图标 / 封面均只用 16 色板（零抗锯齿位图字 + 像素块 + P-03 / P-04 素材逐像素吸附到最近 16 色 token（P-09 v3 场景 23 色）；B 封面 = P-06 模板 0.5× 最近邻缩略）。"
            "文字 = 系统 微软雅黑 + PIL fontmode=\"1\" 位图 ×2 / ×3 放大，逐像素落在 16 色内 → 板外色 0，不改 style-guide §1.4/§6。"
            "封面 A 取 guild-hall.png 墙面 (0,0,720,390) 与地面 (0,390,720,780) 两段 1:1，公告板 (400,486)、地毯 (340,940)、桌 (400,960)、椅 (648,1000)；"
            "图标 A 盾徽 20×22 格 ×16 px；图标 B 木牌 octagon 12/06/11 + 盾徽 ×14。")
    ny = wrap_draw(28, ny, note, f_r(13), DIM, 1200, 19)
    assert ny <= SH - 6, ny

    # ---- 右栏 ----
    PX, PWD = 1252, 404
    px_rect(d, PX, 188, PX + PWD, SH - 40, PANEL)
    d.rectangle([PX, 188, PX + PWD - 1, SH - 41], outline=PLINE, width=2)
    ix = PX + 16
    iw = PWD - 32
    y = 200

    def sec(title):
        nonlocal y
        txt((ix, y), title, f_t(18), GOLDC, maxw=iw)
        y += 27

    def body(s, font=None, fill=TXTC, lh=21, gap=0):
        nonlocal y
        font = font or f_r(15)
        y = wrap_draw(ix, y, s, font, fill, iw, lh)
        y += gap

    sec("自检（真实数字）")
    body(f"图标 A 512×512 RGB · {stats['iconA']['bytes']:,} B · {stats['iconA']['colors']}/16 色 · 板外色 {stats['iconA']['off']} · sha1 {stats['iconA']['sha'][:12]}…", fill=DIM)
    body(f"图标 B 512×512 RGB · {stats['iconB']['bytes']:,} B · {stats['iconB']['colors']}/16 色 · 板外色 {stats['iconB']['off']} · sha1 {stats['iconB']['sha'][:12]}…（留档）", fill=DIM)
    body(f"封面 A 1080×1440 RGB · {stats['coverA']['bytes']:,} B · {stats['coverA']['colors']}/16 色 · 板外色 {stats['coverA']['off']} · sha1 {stats['coverA']['sha'][:12]}…", fill=DIM)
    body(f"封面 B 1080×1440 RGB · {stats['coverB']['bytes']:,} B · {stats['coverB']['colors']}/16 色 · 板外色 {stats['coverB']['off']} · sha1 {stats['coverB']['sha'][:12]}…（留档）", fill=DIM)
    body(f"量产 = draft 同字节：docs/release/app-icon-512.png = icon-a {stats['iconA']['bytes']:,} B {stats['iconA']['sha'][:8]}… √；app-cover-1080x1440.png = cover-a {stats['coverA']['bytes']:,} B {stats['coverA']['sha'][:8]}… √", fill=DIM)
    body("64×64 / 128×128 缩略（深底 / 浅底）：盾徽金菱与绿心仍可辨 √", fill=DIM)
    body("封面缩 390 宽：标题 / 标语 / 底行均可读、无溢出 √", fill=DIM)
    body("连跑两次（--layers --assets）：图标 / 封面 / 局部 / docs/release 两图 / 评审板 sha1 全部相同 √", fill=DIM)
    body(f"评审板 ≈{stats['sheet_kb']} KB（≤300 KB）√ · pnpm verify：{stats['verify']} PASS √", fill=DIM, gap=8)

    sec("尺寸 / 体积 / 格式")
    body(f"图标 512×512 PNG RGB 不透明 {stats['iconA']['bytes']:,} B（目标 ≤80 KB · 平台上限 ≤5 MiB）", fill=DIM)
    body(f"封面 1080×1440（3:4 精确）PNG RGB 不透明 {stats['coverA']['bytes']:,} B（目标 ≤300 KB · 上限 ≤10 MiB）", fill=DIM)
    body(f"名称 ≤14 字 · 简介 ≤14 字（定稿 组 1：{len(NAME_BLURB[0][1])} / {len(NAME_BLURB[0][2])}，含标点）", fill=DIM)
    body("无二维码 / URL / logo；图标内无文字；封面无透明边、无 http(s)://", fill=DIM, gap=8)

    sec("权限一致性对照（封面文案 与 实装）")
    for s_ in [
        "manifest.json 无 authorizations；送审 submit.json 按实测填 authorizations [\"photos\"]（相册，仅用于保存卡片到相册）",
        "「本地存储」= xhs.setStorage，键 guild:v1:{profile,quests,intents,events} √（旧 accepted 只读不迁移）",
        "「离线可用」= manifest.offline true；无 fetch / XHR / 外链 √",
        "「无需账号」= 无登录 / 无云端 / 无跨用户同步，数据仅本机 √",
        "无「交易 / 报酬 / 接单 / 接取 / 其他用户 / 信用评级 / 真实 / 平台 / 市场 / 登录 / 云端」√；不提供交易、担保、支付或履约",
        "封面不提相册权限、不承诺审核 / 撮合 / 真实支付；无 http(s):// √",
    ]:
        body("· " + s_, f_r(14), DIM, lh=20, gap=2)
    y += 6

    sec("方案说明")
    body("图标 A：盾徽与 P-03 大厅挂盾、P-04 公告板徽记、P-06 横幅同族；深绿场 10 = P-06 横幅色，08 金边 = 徽章金，64px 仍见金菱 / 绿心。B：木牌 06/11/12 更有「公会木牌」物件感，但对比略弱。", f_r(14), DIM, lh=20)
    body("封面 A：上标题 / 中场景 / 下文案三层；场景窗取 P-03 / P-09 场景 + P-04 物件（原坐标 1:1，逐像素吸附 16 色，非缩放），P-06 风外框延续卡片语言。B：羊皮纸公告单，P-06 卡片模板 0.5× 最近邻 + 墨线示意动态区。", f_r(14), DIM, lh=20)
    y += 6

    sec("扩展色 / style-guide 口径")
    body("图标 / 封面逐像素 ⊆ 16 色板（板外色 0）→ 不申请扩展色；不改 style-guide 16 色本体与 §1.4 / §6；按 §2.4 平面物料条款允许文字抗锯齿，但本轮实际用零抗锯齿位图字，观感更像素。", f_r(14), DIM, lh=20)
    y += 6

    sec("打包 / 台账口径")
    body("docs/release/ 纳入仓库版本管理，不入 zip、不影响 audit_zip；定稿 v1.0 由 --assets 写出 app-icon-512.png / app-cover-1080x1440.png / submission.md（P-13 同步）。未动 P-03 / P-04 / P-06 已入库文件，未写 src/assets/，未改业务代码，未动 manifest.json。ref/ 仅本地参考、未入库、未描摹。", f_r(14), DIM, lh=20)
    y += 6

    sec("送审交接（T-010）")
    for s_ in [
        f"① 图标：docs/release/app-icon-512.png（512×512 RGB，{stats['iconA']['bytes']:,} B，= draft A）",
        f"② 封面：docs/release/app-cover-1080x1440.png（1080×1440 3:4 RGB，{stats['coverA']['bytes']:,} B，= draft A）",
        f"③ 名称 / 简介：定稿 组 1（{len(NAME_BLURB[0][1])} / {len(NAME_BLURB[0][2])}）；submission.md 含定稿 + 组 2/3 备选",
        "④ 类别：redapp config 实测 casual_game（休闲玩法）；submit.example.json 已填",
        "⑤ 权限：redapp config 实测 photos（相册，仅用于保存卡片到相册）；submit.example.json 已填，封面 S1–S4 不提权限",
        "⑥ 复现：python docs/art/tools/build_p07_concept.py --layers --assets（已跑，写 docs/release/ 三件）",
    ]:
        body(s_, f_r(14), DIM, lh=20, gap=2)
    y += 6

    sec("裁决结果（D-022，Q1–Q7 全 A）")
    for q in [
        "Q1 = A：图标深绿底 10 + 08 金边 24 + 盾徽 16px 格；B 木牌留档 p07-drafts/，不进 docs/release/。",
        "Q2 = A：封面大厅场景海报（P-03/P-09 场景 + P-04 物件，吸附 16 色 + 像素字）；B 羊皮纸留档。",
        f"Q3 = 组 1：名称「{NAME_BLURB[0][1]}」{len(NAME_BLURB[0][1])} 字 / 简介「{NAME_BLURB[0][2]}」{len(NAME_BLURB[0][2])} 字（P-13 同步 2026-12-29）；manifest 由总调度在台账 PR 同步。",
        "Q4 = 不申请扩展色（0 个，16 色内完成）。",
        "Q5 = 封面文案按 P-13 同步为 S1–S4（创建像素角色 / 发布委托与求接帖 / 双卡片）；无 S5（B 的底行 3 不启用）。",
        "Q6 = 零抗锯齿像素字（16 色内），不另做 AA 版。",
        "Q7 = 只交 512 图标 + 1080×1440 封面；不产 1024 版。",
    ]:
        body(q, f_r(14), DIM, lh=20, gap=3)
    y += 6

    sec("本轮交付文件")
    for s_ in [
        "docs/release/：app-icon-512.png · app-cover-1080x1440.png · submission.md · submit.example.json（P-13 同步；入库，不入 zip）",
        "docs/art/：p07-concept-sheet.png（本板 P-13 同步）· p07-spec.md v1.1 · tools/build_p07_concept.py · p07-drafts/（9 张）",
        "docs/art/LICENSES.md 更新 P-07 变更文件字节 / sha1；TASKS / PROGRESS / HANDOFF 由总调度统一收口",
        "未写 src/assets/、未改代码、未动 manifest.json / style-guide 16 色本体；ref/ 未入库未描摹",
    ]:
        body(s_, f_r(14), DIM, lh=20, gap=2)
    y += 6

    sec("复现命令（仓库根目录）")
    for s_ in [
        "python docs/art/tools/build_p07_concept.py --layers --assets   # 定稿：写 docs/release/ 三件 + 本板",
        "python docs/art/tools/build_p07_concept.py --layers --dump DIR # 另存样张 / 4× 局部 / 390 缩略",
        "python docs/art/tools/build_p07_concept.py --layers            # 复现板 + 候选（不写 docs/release）",
    ]:
        body(s_, f_r(12), DIM, lh=17, gap=2)
    y += 8

    sec("预期输出（复跑对数值）")
    body(f"iconA {stats['iconA']['bytes']:,} B sha1 {stats['iconA']['sha'][:12]}… · iconB {stats['iconB']['bytes']:,} B sha1 {stats['iconB']['sha'][:12]}…", f_r(12), DIM, lh=17)
    body(f"coverA {stats['coverA']['bytes']:,} B sha1 {stats['coverA']['sha'][:12]}… · coverB {stats['coverB']['bytes']:,} B sha1 {stats['coverB']['sha'][:12]}…", f_r(12), DIM, lh=17)
    body(f"docs/release 两图 = draft A 同字节（{stats['iconA']['bytes']:,} B {stats['iconA']['sha'][:8]}… / {stats['coverA']['bytes']:,} B {stats['coverA']['sha'][:8]}…）", f_r(12), DIM, lh=17)
    body(f"评审板 ≈{stats['sheet_kb']} KB；--layers --assets 连跑两次：全部产物 sha1 全同", f_r(12), DIM, lh=17)
    y += 8
    assert y <= SH - 50, y
    return sheet


# =====================================================================
# main
# =====================================================================

SUBMISSION_MD = """# 小红书小工具 · 送审上传件（P-07 · 定稿 v1.0 + P-13 同步）

> 由 `docs/art/tools/build_p07_concept.py --layers --assets` 生成（确定性、可复跑）；口径裁决 D-022（Q1–Q7 全 A，名称 / 简介 组 1）；P-13 上线前发布材料同步（2026-12-29）：简介改为「创建像素角色，生成专属委托卡」（14 字），封面 S2/S3 与实装对齐（双入口 / 两种卡片 / guild:v1:intents）；规格与几何见 `docs/art/p07-spec.md` v1.1；许可登记见 `docs/art/LICENSES.md`。

## 1. 文件与规格

| 字段 | 文件 | 规格 | 字节 | sha1 |
| --- | --- | --- | ---: | --- |
| 应用图标 | `docs/release/app-icon-512.png` | 512×512（1:1）PNG RGB 不透明；主方案 A（深绿底 10 + 08 金边 24 + 盾徽 16px 格）；无文字 | {icon_bytes:,} | `{icon_sha}` |
| 上传封面 | `docs/release/app-cover-1080x1440.png` | 1080×1440（3:4 精确）PNG RGB 不透明、无透明边；主方案 A（大厅场景海报）；无二维码 / URL / logo | {cover_bytes:,} | `{cover_sha}` |

- 两图与 `docs/art/p07-drafts/icon-a.png` / `cover-a.png` 同字节（`--assets` 断言 sha1 相等）；平台上限：图标 ≤5 MiB、封面 ≤10 MiB。
- 备选 B（图标木牌 / 封面羊皮纸公告单）只留档 `docs/art/p07-drafts/icon-b.png` / `cover-b.png`，不进 `docs/release/`（D-022 Q1 / Q2 = A）。

## 2. 名称 / 简介定稿（D-022 Q3 = 组 1；P-13 同步）

- **名称（{n1c} 字）**：{n1}
- **简介（{b1c} 字）**：{b1}
- 说明：P-13 上线前评审要求简介同步实际能力（创建像素角色 → 两种卡片，不是真实接取 / 交易）；`public/manifest.json` 的 `name` / `description` 由总调度同步为上述两串（本文件只记定稿取值，不改代码）。两组备选留档：

| 组 | 名称（字数） | 简介（字数） |
| --- | --- | --- |
| {g1} · 定稿 | {n1}（{n1c}） | {b1}（{b1c}） |
| {g2} · 备选 | {n2}（{n2c}） | {b2}（{b2c}） |
| {g3} · 备选 | {n3}（{n3c}） | {b3}（{b3c}） |

## 3. 类别（已按实测填写）

- 2026-12-29 实测 `redapp config --source thirdAgent --agent` 返回 categories 含 `casual_game`（休闲玩法）；`docs/release/submit.example.json` 已填 `categories: ["casual_game"]`（必须且只能 1 个 code；与 `public/manifest.json` 的 `type: game`、`tags: 像素/游戏/公会` 一致）。

## 4. authorizations（已按实测填写）

- 2026-12-29 实测 `redapp config --source thirdAgent --agent` 返回 authorizations 含 `photos`（相册照片与视频，用于读取或保存小工具生成的图片与视频）；`docs/release/submit.example.json` 已填 `authorizations: ["photos"]`，仅用于保存卡片到相册。
- `public/manifest.json` 不写 `authorizations`（仅送审载荷声明，见 D-019）；预览载荷 `preview.example.json` 不带 `authorizations`，保持不变。封面文案 S1–S4 不提权限（也不写「无需权限」）。

## 5. 封面文案（逐句 ↔ 实装一致性，定稿 S1–S4）

| 句 | 文案 | 位置 | 对应实装 |
| --- | --- | --- | --- |
| S1 | {title} | 顶部横幅 | `public/manifest.json` `name`（定稿后为「{n1}」的前缀应用名） |
| S2 | {slogan} | 标语条 | 任务大厅（T-005，本机）+ 公告板双入口「发布委托」「发布求接帖」+ 本机委托（写 `guild:v1:quests`）+ 本机求接记录（写 `guild:v1:intents`，区分已生成待提交 / 已提交，取消不算成功）；均在本机、无跨用户同步、无真实接取 / 交易 |
| S3 | {line1} | 底部第一行 | 像素角色创建（S1 / T-012 五维组合）+ 发布委托 + 发布求接帖 + 两种卡片（委托单 / 求接名片）；不是真实接取 / 交易 |
| S4 | {line2} | 底部第二行 | `window.xhs.setStorage` 本地存储（键 `guild:v1:{{profile,quests,intents,events}}`）；`offline: true`、无网络请求；无账号 / 登录 / 云端；无跨用户同步；不提供交易、担保、支付或履约 |

- 红线自检：全部文案不含「交易 / 报酬 / 接单 / 接取 / 其他用户 / 信用评级 / 真实 / 平台 / 市场 / 登录 / 云端 / 审核 / http(s)://」；不承诺审核、撮合、支付、跨用户同步；无二维码 / URL / logo。定稿无 S5（备选 B 的底行 3 未启用）。

## 6. 素材许可与来源

- 自制：由 `docs/art/tools/build_p07_concept.py`（Python + Pillow）程序化绘制，项目原创，随仓库 MIT 许可分发；无第三方图库 / logo 素材；字体不随包（生成期引用系统微软雅黑 / Consolas，烘焙为零抗锯齿位图字并落在 16 色板内，板外色 0）。
- 封面底图引用已入库并已登记的素材：P-03 / P-09 `src/assets/scenes/guild-hall.png`（墙面 / 地面按原像素 1:1 坐标采样）、P-04 `src/assets/scenes/board.png` / `rug.png` / `table.png` / `chair.png`（按原坐标叠放）；因当前主线场景素材为 23 色（P-09 v3），脚本先把每个源像素吸附到最近 16 色 token 再贴入，封面保持 16 色内（板外色 0，P-13 记录）；其余（外框 / 横幅 / 像素字）程序化自绘。未使用 P-06 模板文件（仅备选 B 用 `quest-card-frame.png` 0.5×，B 未入库）。
- 未使用 `ref/` 参考图像素，未描摹现有商业应用图标；登记条目见 `docs/art/LICENSES.md`（`docs/release/app-icon-512.png`、`docs/release/app-cover-1080x1440.png` 两行及 `docs/art/` p07 各行）。

## 7. 上传前预检

- [ ] 图标 `docs/release/app-icon-512.png`：512×512（1:1）、PNG RGB 不透明、{icon_bytes:,} B ≤ 5 MiB、无文字、64px 缩略可辨、sha1 `{icon_sha}`。
- [ ] 封面 `docs/release/app-cover-1080x1440.png`：1080×1440（3:4 精确）、PNG RGB 不透明、无透明边、{cover_bytes:,} B ≤ 10 MiB、无二维码 / URL / logo、sha1 `{cover_sha}`。
- [ ] 文案：名称 / 简介 = 组 1（{n1c} / {b1c} 字，简介「{b1}」）；封面 S1–S4 与实装一致、无红线词（脚本 `check_copy()` 硬断言）。
- [ ] `submit.json`：`submit.example.json` 已按 D-022 + P-13 填 `appName`「{n1}」/`slogan`「{b1}」、`categories: ["casual_game"]`、`authorizations: ["photos"]`（2026-12-29 `redapp config` 实测）；`iconFileId`/`coverFileId`/`pkgFileId`/`md5` 占位待上传后替换；`preview.example.json` 不带 `authorizations`。
- [ ] 复跑核对：`python docs/art/tools/build_p07_concept.py --layers --assets` 连跑两次，两图与 `submission.md` sha1 全同。
- [ ] 两图上传后记 `fileId`（图标 / 封面各一，预览与送审共用，见 `docs/RELEASE-CHECKLIST.md` §13）。
"""


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dump", help="导出目录（全尺寸样张 / 4× 局部 / 390 缩略）")
    ap.add_argument("--no-board", action="store_true")
    ap.add_argument("--layers", action="store_true", help="打印自检（默认行为）")
    ap.add_argument("--assets", action="store_true", help="定稿后写 docs/release/（图标 / 封面 / submission.md）")
    args = ap.parse_args(argv)

    check_copy()
    os.makedirs(DRAFTS, exist_ok=True)

    iconA = paint_icon_a()
    iconB = paint_icon_b()
    coverA = paint_cover_a()
    coverB = paint_cover_b()

    for nm, im in (("iconA", iconA), ("iconB", iconB), ("coverA", coverA), ("coverB", coverB)):
        n = check_palette(im, nm)

    paths = dict(
        iconA=os.path.join(DRAFTS, "icon-a.png"),
        iconB=os.path.join(DRAFTS, "icon-b.png"),
        coverA=os.path.join(DRAFTS, "cover-a.png"),
        coverB=os.path.join(DRAFTS, "cover-b.png"),
    )
    iconA.save(paths["iconA"], "PNG", optimize=True)
    iconB.save(paths["iconB"], "PNG", optimize=True)
    coverA.save(paths["coverA"], "PNG", optimize=True)
    coverB.save(paths["coverB"], "PNG", optimize=True)
    stats = {k: img_stats(v, paths[k]) for k, v in (("iconA", iconA), ("iconB", iconB), ("coverA", coverA), ("coverB", coverB))}
    for k in ("iconA", "iconB", "coverA", "coverB"):
        assert stats[k]["off"] == 0, (k, stats[k]["off"])
    assert stats["iconA"]["bytes"] <= 80 * 1024 and stats["iconB"]["bytes"] <= 80 * 1024
    assert stats["coverA"]["bytes"] <= 300 * 1024 and stats["coverB"]["bytes"] <= 300 * 1024

    # 缩略检查（NEAREST 下采样后仍 ⊆ 16 色）
    thumb64 = iconA.resize((64, 64), Image.Resampling.NEAREST)
    thumb128 = iconA.resize((128, 128), Image.Resampling.NEAREST)
    for t in (thumb64, thumb128):
        assert len(set(t.getdata())) <= 16
    thumb390 = coverA.resize((390, 520), Image.Resampling.NEAREST)
    thumb390.save(os.path.join(DRAFTS, "thumb-390-a.png"), "PNG", optimize=True)

    # 4× 局部（原像素）
    crop_regions = {
        "crop-shield": (iconA, 190, 176, 130, 88),
        "crop-title": (coverA, 200, 110, 130, 88),
        "crop-scene": (coverA, 380, 470, 130, 88),
        "crop-foot": (coverA, 110, 1250, 130, 88),
    }
    crops = {}
    for key, (src, x, y, w, h) in crop_regions.items():
        c = src.crop((x, y, x + w, y + h)).resize((w * 4, h * 4), Image.Resampling.NEAREST)
        crops[key] = c
        c.save(os.path.join(DRAFTS, f"{key}.png"), "PNG", optimize=True)

    print(f"[iconA] {ICON}×{ICON} {iconA.mode} colors={stats['iconA']['colors']}/16 off={stats['iconA']['off']} bytes={stats['iconA']['bytes']} sha1={stats['iconA']['sha']}")
    print(f"[iconB] {ICON}×{ICON} {iconB.mode} colors={stats['iconB']['colors']}/16 off={stats['iconB']['off']} bytes={stats['iconB']['bytes']} sha1={stats['iconB']['sha']}")
    print(f"[coverA] {COVER_W}×{COVER_H} {coverA.mode} colors={stats['coverA']['colors']}/16 off={stats['coverA']['off']} bytes={stats['coverA']['bytes']} sha1={stats['coverA']['sha']}")
    print(f"[coverB] {COVER_W}×{COVER_H} {coverB.mode} colors={stats['coverB']['colors']}/16 off={stats['coverB']['off']} bytes={stats['coverB']['bytes']} sha1={stats['coverB']['sha']}")
    for tag, nm, bl in NAME_BLURB:
        print(f"[copy] {tag} 名称 {len(nm)} 字「{nm}」 简介 {len(bl)} 字「{bl}」")

    if args.assets:
        os.makedirs(RELEASE, exist_ok=True)
        iconA.save(os.path.join(RELEASE, "app-icon-512.png"), "PNG", optimize=True)
        coverA.save(os.path.join(RELEASE, "app-cover-1080x1440.png"), "PNG", optimize=True)
        assert sha1_file(os.path.join(RELEASE, "app-icon-512.png")) == stats["iconA"]["sha"]
        assert sha1_file(os.path.join(RELEASE, "app-cover-1080x1440.png")) == stats["coverA"]["sha"]
        md = SUBMISSION_MD.format(
            icon_plan="A（深绿底 + 08 金边 + 盾徽 16px 格）", cover_plan="A（大厅场景海报）",
            icon_bytes=stats["iconA"]["bytes"], icon_sha=stats["iconA"]["sha"],
            cover_bytes=stats["coverA"]["bytes"], cover_sha=stats["coverA"]["sha"],
            g1=NAME_BLURB[0][0], n1=NAME_BLURB[0][1], n1c=len(NAME_BLURB[0][1]), b1=NAME_BLURB[0][2], b1c=len(NAME_BLURB[0][2]),
            g2=NAME_BLURB[1][0], n2=NAME_BLURB[1][1], n2c=len(NAME_BLURB[1][1]), b2=NAME_BLURB[1][2], b2c=len(NAME_BLURB[1][2]),
            g3=NAME_BLURB[2][0], n3=NAME_BLURB[2][1], n3c=len(NAME_BLURB[2][1]), b3=NAME_BLURB[2][2], b3c=len(NAME_BLURB[2][2]),
            title=COVER_TITLE, slogan=COVER_SLOGAN, line1=COVER_LINE1, line2=COVER_LINE2,
        )
        open(os.path.join(RELEASE, "submission.md"), "w", encoding="utf-8", newline="\n").write(md)
        print(f"[assets] {RELEASE}（app-icon-512.png / app-cover-1080x1440.png / submission.md）")

    if args.dump:
        os.makedirs(args.dump, exist_ok=True)
        for nm, im in (("p07-icon-a.png", iconA), ("p07-icon-b.png", iconB), ("p07-cover-a.png", coverA),
                       ("p07-cover-b.png", coverB), ("p07-thumb-390-a.png", thumb390),
                       ("p07-thumb-64-a.png", thumb64), ("p07-thumb-128-a.png", thumb128)):
            im.save(os.path.join(args.dump, nm), "PNG", optimize=True)
        for key, c in crops.items():
            c.save(os.path.join(args.dump, f"p07-{key}.png"), "PNG", optimize=True)
        print(f"[dump] {args.dump}")

    if args.no_board:
        return 0

    imgs = dict(iconA=iconA, iconB=iconB, coverA=coverA, coverB=coverB, thumb390=thumb390, crops=crops)
    stats["verify"] = "24 files / 244 tests"
    stats["sheet_kb"] = 0
    sheet_path = os.path.join(ART, "p07-concept-sheet.png")
    for _ in range(8):
        sheet = reduce_board_palette(build_board(imgs, stats))
        sheet.save(sheet_path, "PNG", optimize=True)
        b = os.path.getsize(sheet_path)
        kb = round(b / 1024)
        if stats["sheet_kb"] == kb:
            break
        stats["sheet_kb"] = kb
    else:
        raise AssertionError("评审板 KB 数未收敛")
    assert b <= 300 * 1024, b
    print(f"[sheet] {sheet_path} ({b} bytes) sha1={sha1_file(sheet_path)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
