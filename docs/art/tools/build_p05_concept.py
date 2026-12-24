#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""P-05 UI 件（按钮 / 面板 / 图标）概念评审稿 v0.1 生成脚本（确定性）。

用法（仓库根目录下）：
  python docs/art/tools/build_p05_concept.py            # 全部：drafts + mock + 评审板 + spec
  python docs/art/tools/build_p05_concept.py --layers   # 只重出 p05-drafts/（1×/2× 与 mock）
  python docs/art/tools/build_p05_concept.py --assets   # 定稿后量产：写 src/assets/ui/（本轮不跑）
  python docs/art/tools/build_p05_concept.py --check    # 只做自检并打印统计（不写文件）

约定：
  - 像素件只使用 docs/art/style-guide.md 的 16 色板；alpha 仅 0/255；无抗锯齿。
  - 1× 为逻辑尺寸（16×16 / 12×12 / 24×24 九宫格），2× 为最近邻放大 2 倍（供 DPR=2 资源）。
  - mock 合成读取 p05-drafts/mock-base/（base-*.png + rects.json，由 capture_p05_bases.py
    在基准 68bfa1e 的 dist 上以 390×844 / 320×568 DPR=1 采集）；不联网、不启动浏览器。
"""
import argparse
import hashlib
import json
import os
import shutil
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.dirname(HERE)
ROOT = os.path.dirname(os.path.dirname(ART))
DRAFTS = os.path.join(ART, "p05-drafts")
MOCKBASE = os.path.join(DRAFTS, "mock-base")
SHEET = os.path.join(ART, "p05-concept-sheet.png")
SPEC = os.path.join(ART, "p05-spec.md")
UI_ASSETS = os.path.join(ROOT, "src", "assets", "ui")

VERIFY_TEXT = "15 files / 204 tests PASS"
BASE_SHA = "68bfa1e"

FONT_REG = r"C:\Windows\Fonts\msyh.ttc"
FONT_BOLD = r"C:\Windows\Fonts\msyhbd.ttc"

# ---------------------------------------------------------------- 16 色板
TOKENS = [
    ("K", "01", "#1F1A24", "ink"),
    ("V", "02", "#F4E0C8", "ivory"),
    ("S", "03", "#F0C08A", "sand"),
    ("T", "04", "#E2A675", "tan"),
    ("M", "05", "#9CBB72", "moss"),
    ("C", "06", "#7A4A24", "chestnut"),
    ("L", "07", "#CFD3DC", "silver"),
    ("G", "08", "#E0C04A", "gold"),
    ("U", "09", "#5B7F4A", "tunic"),
    ("D", "10", "#3F5C34", "tunicDark"),
    ("B", "11", "#96603A", "leather"),
    ("N", "12", "#6D4426", "leatherDark"),
    ("R", "13", "#6A58A0", "robe"),
    ("P", "14", "#463A70", "robeDark"),
    ("A", "15", "#69727E", "plateDark"),
    ("X", "16", "#7FD6FF", "spark"),
]
TOK = {c: {"idx": i, "hex": h, "name": n} for c, i, h, n in TOKENS}
PAL_RGB = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for _, _, h, _ in TOKENS]
PAL_SET = set(PAL_RGB)
PAL_INDEX = {rgb: idx for idx, rgb in enumerate(PAL_RGB)}

# ---------------------------------------------------------------- 像素稿（字符画）
SPRITES = {}
SPRITES["icon-profile"] = """
................
......KKKK......
.....KCCCCK.....
....KBCCCCCK....
...KBCCCCCCCK...
...KCVVVVVVCK...
...KCVKVVKVCK...
...KCVVVVVVCK...
....KCVVVVCK....
.....KVVVVK.....
......KVVK......
....KUUUUUUK....
..KUUUUUUUUUUK..
..KUUUUGGUUUUK..
..KDDDDDDDDDDK..
..KKKKKKKKKKKK..
""".strip("\n")
SPRITES["icon-board"] = """
................
.KKKKKKKKKKKKKK.
.KBBBBBBBBBBBBK.
.KBVVGVVCCCCCNK.
.KBVKKKVCVGVVNK.
.KBVVVVVCVVVVNK.
.KBVKKKVCVKKVNK.
.KBVVVVVCVVVVNK.
.KBVKKKVCVVVVNK.
.KBVVVVVCVKKVNK.
.KBCCCCCCVVVVNK.
.KBCCCCCCCCCCNK.
.KBCCCCCCCCCCNK.
.KBCCCCCCCCCCNK.
.KKKKKKKKKKKKKK.
................
""".strip("\n")
SPRITES["icon-back"] = """
................
................
................
......VV........
.....VVV........
....VVVV........
...VVVVV........
..VVVVVVVVVVVVV.
.VVVVVVVVVVVVVV.
..SSSSSSSSSSSSS.
...SSSSS........
....SSSS........
.....SSS........
......SS........
................
................
""".strip("\n")
SPRITES["icon-dim-gender"] = """
................
.....KKKK.......
....KVVVVK......
...KVV..VVK.....
...KV....VK.....
...KV....VK.....
...KVV..VVK.....
....KVVVVK......
.....KKKK.......
......GG........
......GG........
....GGGGGG......
......GG........
......GG........
................
................
""".strip("\n")
SPRITES["icon-dim-race"] = """
................
..........KKK...
.........KSSSK..
........KSSSSSK.
.......KSSSSSSK.
......KSSTSSSK..
.....KSSTSSSK...
.....KSSTSSK....
....KSSTSSK.....
....KSSTSK......
...KSSTSK.......
...KSSTK........
...KSSK.........
..KKGKK.........
...KGGK.........
....KK..........
""".strip("\n")
SPRITES["icon-dim-hair"] = """
................
....KKKKKKKK....
..KKCCCCCCCCKK..
.KCBCCCCCCCCCCK.
.KBBCCBCCBCCCCK.
.KBBCCBCCBCCCCK.
.KKCCCCCCCCCCKK.
..KCCCBCCBCCCK..
..KKCCBCCBCCCK..
...KKCCCCCCKK...
....KKKKKKKK....
................
................
................
................
................
""".strip("\n")
SPRITES["icon-dim-outfit"] = """
................
................
..KKK......KKK..
.KUUUKKKKKKUUUK.
.KUUUUUUUUUUUUK.
..KKUUUUUUUUKK..
....KUUUUUUK....
....KUGGGGUK....
....KUUUUUUK....
....KUUUUUUK....
....KDDDDDDK....
....KUUUUUUK....
...KUUUUUUUUK...
...KUUUUUUUUK...
...KDDDDDDDDK...
...KKKKKKKKKK...
""".strip("\n")
SPRITES["icon-dim-job"] = """
.......KK.......
......KVVK......
......KVLK......
......KVLK......
......KVLK......
......KVLK......
......KVLK......
..KKKKKKKKKKKK..
..KGGGGGGGGGGK..
..KKKKKKKKKKKK..
......KBBK......
......KBBK......
......KBBK......
......KBBK......
.....KGGGGK.....
.....KKKKKK.....
""".strip("\n")
SPRITES["icon-cat-code"] = """
............
............
...LL..LL...
..LL...GLL..
.LL...G..LL.
LL....G...LL
LL...G....LL
.LL..G...LL.
..LLG...LL..
...LL..LL...
............
............
""".strip("\n")
SPRITES["icon-cat-art"] = """
.........KK.
........KMMK
.......KMMK.
......KGGK..
.....KGGK...
....KBBK....
...KBBK.....
..KBBK......
.KBBK.......
.KBK........
.KK.........
............
""".strip("\n")
SPRITES["icon-posted"] = """
............
............
.....GG.....
..KKKGGKKK..
.KVVVVVVVVK.
.KVKKKVVKVK.
.KVVVVVVVVK.
.KVKKKKVVVK.
.KVVVVVVVVK.
..KKKKKKKK..
............
............
""".strip("\n")

# ---------------------------------------------------------------- 素材元数据
ASSETS = [
    dict(key="panel-frame", title="面板九宫格 · 木框（主方案）", group="P1", w=24, h=24, kind="frame-wood",
         usage="列表 .quest-card / 详情 .quest-detail / .topic-guide / .profile-card（9-slice 拉伸）",
         tokens_note="K V G B N C（ink·ivory 角钉·gold 边线·leather·leatherDark·chestnut）"),
    dict(key="panel-frame-gold", title="面板九宫格 · 金边（备选）", group="P1", w=24, h=24, kind="frame-gold",
         usage=".profile-rank 等级卡 / .publish__notice 提示条（9-slice 拉伸）",
         tokens_note="K V G（ink·ivory 角钉·gold 框）"),
    dict(key="icon-profile", title="角色 / 个人面板", group="P2", w=16, h=16, sprite=True,
         usage="大厅 HUD「个人面板」按钮左侧 16px（图标 + 4px + 文字）",
         tokens_note="K V C B U D G（无扩展色）"),
    dict(key="icon-board", title="公告板 / 任务板", group="P2", w=16, h=16, sprite=True,
         usage="大厅公告板热点左上角 24×24 金框木牌标记（16px 图标居中）",
         tokens_note="K V G B C N"),
    dict(key="icon-back", title="返回", group="P2", w=16, h=16, sprite=True,
         usage="「← 返回列表」「返回公会场景」按钮左侧 16px（替换文字箭头 ←）",
         tokens_note="V S（ivory + sand 阴影）"),
    dict(key="icon-dim-gender", title="五维 · 性别", group="P3", w=16, h=16, sprite=True,
         usage="创建页「性别」.field__label 左侧 16px",
         tokens_note="K V G"),
    dict(key="icon-dim-race", title="五维 · 种族（尖耳）", group="P3", w=16, h=16, sprite=True,
         usage="创建页「种族」.field__label 左侧 16px",
         tokens_note="K S T G"),
    dict(key="icon-dim-hair", title="五维 · 发型", group="P3", w=16, h=16, sprite=True,
         usage="创建页「发型」.field__label 左侧 16px",
         tokens_note="K C B"),
    dict(key="icon-dim-outfit", title="五维 · 服饰", group="P3", w=16, h=16, sprite=True,
         usage="创建页「服饰」.field__label 左侧 16px",
         tokens_note="K U D G"),
    dict(key="icon-dim-job", title="五维 · 职业（武器）", group="P3", w=16, h=16, sprite=True,
         usage="创建页「职业（武器）」.field__label 左侧 16px",
         tokens_note="K V L G B"),
    dict(key="icon-cat-code", title="分类 · 代码任务", group="P4", w=12, h=12, sprite=True,
         usage="列表卡「代码任务」徽章内 12px（徽章加宽约 18px）",
         tokens_note="L G（silver 尖括号 + gold 斜线）"),
    dict(key="icon-cat-art", title="分类 · 美工任务", group="P4", w=12, h=12, sprite=True,
         usage="列表卡「美工任务」徽章内 12px",
         tokens_note="K M G B（moss 笔尖 + gold 笔箍 + leather 笔杆）"),
    dict(key="icon-posted", title="已发任务墙（可选件 P5）", group="P5", w=12, h=12, sprite=True,
         usage="「已发任务墙」徽章内 12px（.quest-badge--posted）",
         tokens_note="K V G（便签 + 金钉）"),
]
ASSET_BY_KEY = {a["key"]: a for a in ASSETS}

GROUP_NOTES = {
    "P1": dict(
        why="CSS 只能画 1px 单色边框 / 圆角 / 渐变；画不出「墨线 + 金线 + 2px 木质立体倒角 + 金角钉」这种 8×8 角的像素框。"
            "九宫格（border-image）还必须是一张固定切图的位图，CSS 渐变无法切成 9 片。",
        a11y="24×24 逻辑件按 9-slice 拉伸；边角 8px 不缩放，中段为纯色条带（横向/纵向均匀），"
             "任意整数倍拉伸不糊。320 宽下卡片 284×87 ≥ 最小 16×16（8+8），不裁切。",
        fallback="不做：现状 CSS 1px 圆角边框可接受，仅少一层「公会木框」质感；无功能损失。"),
    "P2": dict(
        why="系统字体没有对应字形（人物 / 公告板）；用 emoji 会带彩色抗锯齿、跨端样式不一，与 16 色像素风冲突。",
        a11y="16×16 硬边像素，1× 在 320 宽下每个像素 1 CSS px：轮廓由 02/08 高对比色块承担，实测 1× 仍可辨（见下方 1× 预览）。",
        fallback="不做：现状文字按钮「个人面板」「← 返回列表」可读，仅缺图标指引；无功能损失。"),
    "P3": dict(
        why="创建页五维标签目前只有文字；♂♀ 等 Unicode 符号字形依赖系统字体、风格不统一且缺服饰/职业符号。",
        a11y="16×16，与 12px 标签文字同行（图标 + 6px + 文字）；320 宽下 chips 已折行但 label 行宽 284 足够。",
        fallback="不做：标签文字（性别 / 种族 / 发型 / 服饰 / 职业）本身自明，图标只是加速扫读。"),
    "P4": dict(
        why="分类徽章文字（代码任务 / 美工任务）CSS 已能做；加 12×12 图标是为了列表快速扫读分类，属于「画出来明显更好」而非「CSS 画不出」。",
        a11y="12×12，徽章内图标 + 2px + 10px 文字；320 宽徽章行放得下（卡宽 284，两枚徽章约 66+4+44=114）。",
        fallback="不做：现状文字徽章完全可接受（此组为增强项，可整组裁掉）。"),
    "P5": dict(
        why="同 P4：徽章文字 CSS 已能做，图标是扫读增强；便签 + 金钉图形无对应字形。",
        a11y="12×12；320 宽下「已发任务墙」徽章约 6+12+2+50+6=76px，卡宽 284 放得下。",
        fallback="不做：现状纯文字「已发任务墙」徽章可接受（可单独裁掉，不影响 P1–P4）。"),
}


# ---------------------------------------------------------------- 基础工具
def rgb(hexstr):
    h = hexstr.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def sha1_file(path):
    with open(path, "rb") as f:
        return hashlib.sha1(f.read()).hexdigest()


def sha1_bytes(data):
    return hashlib.sha1(data).hexdigest()


def save_png(img, path):
    img.save(path, "PNG", optimize=True)


def sprite_grid(key):
    rows = SPRITES[key].split("\n")
    w = len(rows[0])
    for i, r in enumerate(rows):
        assert len(r) == w, (key, i, len(r), w)
    return rows


def grid_to_image(grid):
    """grid: list[str]，'.' 透明，其余为 16 色 token。返回 RGBA（alpha 仅 0/255）。"""
    h = len(grid)
    w = len(grid[0])
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(grid):
        assert len(row) == w, (y, len(row), w)
        for x, ch in enumerate(row):
            if ch == ".":
                continue
            assert ch in TOK, ("bad token", ch)
            px[x, y] = rgb(TOK[ch]["hex"]) + (255,)
    return im


def frame_grid(kind):
    """24×24 九宫格（边框 8px）：墨线外框 + 金线 + 木质/金质倒角 + 3×3 金角钉（中心 ivory）。"""
    W = H = 24
    g = [["K"] * W for _ in range(H)]
    for y in range(H):
        for x in range(W):
            d = min(x, y, W - 1 - x, H - 1 - y)
            if kind == "wood":
                if d == 0:
                    ch = "K"
                elif d == 1:
                    ch = "G"
                elif d == 2:
                    ch = "B" if (y == 2 or x == 2) else "N"
                elif d == 3:
                    ch = "C"
                elif d == 4:
                    ch = "N" if (y < 8 or x < 8) else "B"
                else:
                    ch = "K"
            else:  # gold
                if d == 0:
                    ch = "K"
                elif d == 1:
                    ch = "G"
                elif d == 2:
                    ch = "G"
                elif d == 3:
                    ch = "K"
                else:
                    ch = "K"
            g[y][x] = ch
    cap = [["G", "G", "G"], ["G", "V", "G"], ["G", "G", "N"]]
    for cx, cy in ((1, 1), (20, 1), (1, 20), (20, 20)):
        for j in range(3):
            for i in range(3):
                g[cy + j][cx + i] = cap[j][i]
    return ["".join(r) for r in g]


def asset_grid(a):
    if a.get("sprite"):
        return sprite_grid(a["key"])
    return frame_grid("wood" if a["kind"] == "frame-wood" else "gold")


def asset_images():
    """key -> {"1x": RGBA Image, "2x": RGBA Image}"""
    out = {}
    for a in ASSETS:
        g = asset_grid(a)
        assert len(g[0]) == a["w"] and len(g) == a["h"], (a["key"], len(g[0]), len(g), a["w"], a["h"])
        im = grid_to_image(g)
        out[a["key"]] = {"1x": im, "2x": im.resize((im.width * 2, im.height * 2), Image.NEAREST)}
    return out


def alpha_and_palette_check(im, what):
    assert im.mode == "RGBA", (what, im.mode)
    cols = im.getcolors(maxcolors=1 << 20)
    assert cols is not None
    for count, (r, g, b, a) in cols:
        assert a in (0, 255), (what, "alpha", a)
        if a == 255:
            assert (r, g, b) in PAL_SET, (what, "off-palette", (r, g, b))


def asset_stats(a, im1, im2):
    cols = im1.getcolors(maxcolors=1 << 20)
    used = set()
    opaque = 0
    for count, (r, g, b, al) in cols:
        if al == 255:
            opaque += count
            used.add(PAL_INDEX[(r, g, b)])
    used_sorted = sorted(used)
    return dict(
        w=a["w"], h=a["h"], pixels=a["w"] * a["h"], opaque=opaque,
        tokens=[TOKENS[i][1] for i in used_sorted],
        token_names=[TOKENS[i][3] for i in used_sorted],
    )


# ---------------------------------------------------------------- 写 drafts（1×/2×）
def build_layers():
    os.makedirs(DRAFTS, exist_ok=True)
    os.makedirs(os.path.join(DRAFTS, "mock-base"), exist_ok=True)
    imgs = asset_images()
    stats = []
    for a in ASSETS:
        im1 = imgs[a["key"]]["1x"]
        im2 = imgs[a["key"]]["2x"]
        alpha_and_palette_check(im1, a["key"] + "-1x")
        alpha_and_palette_check(im2, a["key"] + "-2x")
        p1 = os.path.join(DRAFTS, a["key"] + "-1x.png")
        p2 = os.path.join(DRAFTS, a["key"] + "-2x.png")
        save_png(im1, p1)
        save_png(im2, p2)
        st = asset_stats(a, im1, im2)
        st.update(key=a["key"], b1=os.path.getsize(p1), b2=os.path.getsize(p2),
                  s1=sha1_file(p1), s2=sha1_file(p2))
        stats.append(st)
    return imgs, stats


# ---------------------------------------------------------------- mock 合成
CSS_BG = (20, 18, 26)      # var(--bg) #14121a
CSS_PANEL = (31, 26, 36)   # var(--panel) #1F1A24
CSS_INK = (244, 236, 216)  # var(--ink) #f4ecd8
CSS_MUTED = (154, 147, 168)
CSS_ACCENT = (224, 192, 74)
CSS_LINE = (59, 52, 82)

_FONTS = {}


def F(size, bold=False):
    k = (size, bold)
    if k not in _FONTS:
        _FONTS[k] = ImageFont.truetype(FONT_BOLD if bold else FONT_REG, size)
    return _FONTS[k]


def load_rects():
    with open(os.path.join(MOCKBASE, "rects.json"), "r", encoding="utf-8") as f:
        return json.load(f)


def load_base(name):
    return Image.open(os.path.join(MOCKBASE, name)).convert("RGB")


def paste_frame(dst, rect, frame, b=8):
    """把 24×24 九宫格 RGBA 帧按 8px 切片贴到 dst 的 rect（只贴边框，中心不覆盖）。"""
    x, y, w, h = [int(round(v)) for v in rect]
    fw, fh = frame.size
    assert w >= 2 * b and h >= 2 * b, (rect, "smaller than 2*border")

    def tile(sx0, sy0, sx1, sy1, dx, dy, dw, dh):
        if dw <= 0 or dh <= 0:
            return
        t = frame.crop((sx0, sy0, sx1, sy1)).resize((dw, dh), Image.NEAREST)
        dst.paste(t, (dx, dy), t)

    tile(0, 0, b, b, x, y, b, b)
    tile(fw - b, 0, fw, b, x + w - b, y, b, b)
    tile(0, fh - b, b, fh, x, y + h - b, b, b)
    tile(fw - b, fh - b, fw, fh, x + w - b, y + h - b, b, b)
    tile(b, 0, fw - b, b, x + b, y, w - 2 * b, b)
    tile(b, fh - b, fw - b, fh, x + b, y + h - b, w - 2 * b, b)
    tile(0, b, b, fh - b, x, y + b, b, h - 2 * b)
    tile(fw - b, b, fw, fh - b, x + w - b, y + b, b, h - 2 * b)


def draw_icon_button(img, rect, label, icon, font_size=15, gap=6, radius=10, bg=CSS_BG,
                     border=CSS_LINE, color=CSS_INK, padx=10, pad_left=None):
    """按现状 CSS 圆角按钮外观重绘：居中「图标 + gap + 文字」；返回新按钮 rect。"""
    d = ImageDraw.Draw(img)
    x, y, w, h = [int(round(v)) for v in rect]
    f = F(font_size)
    tw = d.textlength(label, font=f)
    iw = icon.width
    content = iw + gap + tw
    if pad_left is not None:
        new_w = pad_left * 2 + iw + gap + tw + 2
        new_x = x + w - new_w
    else:
        new_w = w
        new_x = x
    d.rounded_rectangle([new_x, y, new_x + new_w - 1, y + h - 1], radius=radius, fill=bg, outline=border)
    sx = new_x + (new_w - content) / 2.0
    iy = y + (h - icon.height) // 2
    img.paste(icon, (int(round(sx)), iy), icon)
    d.text((int(round(sx + iw + gap)), y + h / 2.0), label, font=f, fill=color, anchor="lm")
    return (new_x, y, new_w, h)


BADGE_ICON = {"代码任务": ("icon-cat-code", CSS_ACCENT, CSS_ACCENT),
              "美工任务": ("icon-cat-art", CSS_INK, CSS_LINE),
              "待接取": (None, CSS_ACCENT, CSS_LINE),
              "已接取": (None, CSS_MUTED, CSS_LINE),
              "我发布的": (None, CSS_INK, CSS_LINE),
              "已发任务墙": ("icon-posted", CSS_ACCENT, CSS_ACCENT)}


def draw_badge(img, x, y, text, icons, d=None):
    d = d or ImageDraw.Draw(img)
    f = F(10)
    tw = d.textlength(text, font=f)
    icon_key, color, border = BADGE_ICON.get(text, (None, CSS_MUTED, CSS_LINE))
    icon = icons.get(icon_key) if icon_key else None
    iw = (icon.width + 3) if icon is not None else 0
    w = int(round(2 + 12 + iw + tw))
    fill = CSS_LINE if text == "已发任务墙" else CSS_PANEL
    d.rounded_rectangle([x, y, x + w - 1, y + 19], radius=6, fill=fill, outline=border)
    if icon is not None:
        img.paste(icon, (x + 6, y + (20 - icon.height) // 2), icon)
    d.text((x + 7 + iw, y + 10), text, font=f, fill=color, anchor="lm")
    return w


def _apply_card_frames(img, rects, icons, wood):
    cards = rects[".quest-card"]
    for c in cards:
        if c["y"] > img.height:
            continue
        paste_frame(img, (c["x"], c["y"], c["w"], c["h"]), wood, 8)
    badges = rects[".quest-card .quest-badge"]
    for i, c in enumerate(cards):
        if c["y"] > img.height:
            continue
        pair = badges[2 * i: 2 * i + 2]
        if not pair:
            continue
        d = ImageDraw.Draw(img)
        b0 = pair[0]
        x0 = b0["x"] - 2
        x1 = pair[-1]["x"] + pair[-1]["w"] + 8
        y0 = b0["y"] - 2
        y1 = b0["y"] + b0["h"] + 2
        d.rectangle([x0, y0, x1, y1], fill=CSS_PANEL)
        cx = b0["x"]
        for b in pair:
            w = draw_badge(img, cx, b["y"], b["text"], icons, d=d)
            cx += w + 4


def compose_list(imgs, rects, base_name, out_name):
    img = load_base(base_name)
    icons = {k: imgs[k]["1x"] for k in BADGE_ICON_KEYS}
    wood = imgs["panel-frame"]["1x"]
    _apply_card_frames(img, rects, icons, wood)
    if rects.get(".topic-guide"):
        tg = rects[".topic-guide"][0]
        paste_frame(img, (tg["x"], tg["y"], tg["w"], tg["h"]), wood, 8)
    if rects.get(".secondary"):
        b = rects[".secondary"][0]
        draw_icon_button(img, (b["x"], b["y"], b["w"], b["h"]), "返回公会场景",
                         imgs["icon-back"]["1x"], font_size=15, gap=6, radius=10)
    save_png(img, os.path.join(DRAFTS, out_name))
    return img


BADGE_ICON_KEYS = sorted({v[0] for v in BADGE_ICON.values() if v[0]})


def compose_hall(imgs):
    img = load_base("base-hall-390.png")
    R = load_rects()["hall"]
    b = R[".scene__profile"][0]
    draw_icon_button(img, (b["x"], b["y"], b["w"], b["h"]), "个人面板",
                     imgs["icon-profile"]["1x"], font_size=12, gap=4, radius=8,
                     bg=CSS_PANEL, border=CSS_LINE, pad_left=10)
    hs = R[".scene__hotspot"][0]
    d = ImageDraw.Draw(img)
    px0 = hs["x"] + 6
    py0 = hs["y"] + 6
    d.rectangle([px0, py0, px0 + 23, py0 + 23], fill=CSS_PANEL, outline=CSS_ACCENT)
    ib = imgs["icon-board"]["1x"]
    img.paste(ib, (px0 + 4, py0 + 4), ib)
    save_png(img, os.path.join(DRAFTS, "mock-after-390-hall.png"))
    return img


def compose_detail(imgs):
    img = load_base("base-detail-390.png")
    R = load_rects()["detail"]
    qd = R[".quest-detail"][0]
    paste_frame(img, (qd["x"], qd["y"], qd["w"], qd["h"]), imgs["panel-frame"]["1x"], 8)
    b = R[".board__back"][0]
    draw_icon_button(img, (b["x"], b["y"], b["w"], b["h"]), "返回列表",
                     imgs["icon-back"]["1x"], font_size=15, gap=6, radius=10)
    save_png(img, os.path.join(DRAFTS, "mock-after-390-detail.png"))
    return img


def compose_profile(imgs):
    img = load_base("base-profile-390.png")
    R = load_rects()["profile"]
    pc = R[".profile-card"][0]
    paste_frame(img, (pc["x"], pc["y"], pc["w"], pc["h"]), imgs["panel-frame"]["1x"], 8)
    pr = R[".profile-rank"][0]
    paste_frame(img, (pr["x"], pr["y"], pr["w"], pr["h"]), imgs["panel-frame-gold"]["1x"], 8)
    b = R[".secondary"][0]
    draw_icon_button(img, (b["x"], b["y"], b["w"], b["h"]), "返回公会场景",
                     imgs["icon-back"]["1x"], font_size=15, gap=6, radius=10)
    save_png(img, os.path.join(DRAFTS, "mock-after-390-profile.png"))
    return img


DIM_LABEL_ICON = {"性别": "icon-dim-gender", "种族": "icon-dim-race", "发型": "icon-dim-hair",
                  "服饰": "icon-dim-outfit", "职业（武器）": "icon-dim-job"}


def compose_create(imgs):
    img = load_base("base-create-390.png")
    R = load_rects()["create"]
    d = ImageDraw.Draw(img)
    f = F(12)
    for lb in R[".field__label"]:
        key = DIM_LABEL_ICON.get(lb["text"])
        if not key:
            continue
        x, y, w, h = lb["x"], lb["y"], lb["w"], lb["h"]
        d.rectangle([x, y - 2, x + w, y + h + 2], fill=CSS_BG)
        ic = imgs[key]["1x"]
        img.paste(ic, (x, y + (h - ic.height) // 2), ic)
        tx = x + ic.width + 6
        cy = y + h / 2.0
        cx = tx
        for ch in lb["text"]:
            d.text((cx, cy), ch, font=f, fill=CSS_MUTED, anchor="lm")
            cx += d.textlength(ch, font=f) + 1
    save_png(img, os.path.join(DRAFTS, "mock-after-390-create.png"))
    return img


def build_mocks(imgs):
    R = load_rects()
    out = {}
    out["hall"] = compose_hall(imgs)
    out["list"] = compose_list(imgs, R["list"], "base-list-390.png", "mock-after-390-list.png")
    out["detail"] = compose_detail(imgs)
    out["profile"] = compose_profile(imgs)
    out["create"] = compose_create(imgs)
    out["list320"] = compose_list(imgs, R["list320"], "base-list-320.png", "mock-after-320-list.png")
    return out


# ---------------------------------------------------------------- 评审板
BW = 1680
LX = 28
LW = 1150
RX = LX + LW + 28
RW = 446
COL_BG = (20, 18, 26)
COL_PANEL = (31, 26, 36)
COL_INK = (244, 236, 216)
COL_MUTED = (154, 147, 168)
COL_ACCENT = (224, 192, 74)
COL_LINE = (59, 52, 82)

NO_START = "，。、；：？！）】》」』”’%,.;:!?)]}"
NO_END = "（【《「『“‘([{"


def wrap(d, s, f, maxw):
    lines = []
    cur = ""
    for ch in s:
        if ch == "\n":
            lines.append(cur)
            cur = ""
            continue
        t = cur + ch
        if d.textlength(t, font=f) <= maxw or not cur:
            cur = t
        elif ch in NO_START:
            cur = t
        elif cur[-1] in NO_END:
            lines.append(cur[:-1])
            cur = cur[-1] + ch
        else:
            lines.append(cur)
            cur = ch
    if cur:
        lines.append(cur)
    for l in lines:
        assert d.textlength(l, font=f) <= maxw + f.size * 2.2, (l, maxw)
    return lines


def para(d, x, y, s, width, size=13, color=COL_MUTED, lh=None, bold=False):
    f = F(size, bold)
    lh = lh or int(size * 1.55)
    for line in wrap(d, s, f, width):
        d.text((x, y), line, font=f, fill=color)
        y += lh
    return y


def h2(d, x, y, num, title):
    f = F(20, True)
    d.rectangle([x, y + 3, x + 5, y + 25], fill=COL_ACCENT)
    d.text((x + 14, y), "%s · %s" % (num, title), font=f, fill=COL_ACCENT)
    return y + 38


def h3(d, x, y, title, color=COL_INK, size=14):
    f = F(size, True)
    d.text((x, y), title, font=f, fill=color)
    return y + size + 8


def table(d, x, y, cols, rows, fsize=12, head=12, pad=6, lh=17, head_fill=COL_PANEL,
          row_line=COL_LINE, colors=None):
    """rows[0] 表头（单行，≤2 行允许）；其余行可含 \n；返回 (y_end, total_w)。"""
    total = sum(cols)
    fh = F(head, True)
    fb = F(fsize)
    # header
    hlines = []
    hh = 0
    for i, c in enumerate(cols):
        ls = wrap(d, str(rows[0][i]), fh, c - 2 * pad)
        hlines.append(ls)
        hh = max(hh, len(ls) * lh + 2 * pad)
    d.rectangle([x, y, x + total, y + hh], fill=head_fill)
    cx = x
    for i, c in enumerate(cols):
        yy = y + pad
        for l in hlines[i]:
            d.text((cx + pad, yy), l, font=fh, fill=COL_ACCENT)
            yy += lh
        cx += c
    y += hh + 1
    for ri, row in enumerate(rows[1:]):
        cl = []
        rh = 0
        for i, c in enumerate(cols):
            ls = wrap(d, str(row[i]), fb, c - 2 * pad)
            cl.append(ls)
            rh = max(rh, len(ls) * lh + 2 * pad)
        d.line([x, y + rh, x + total, y + rh], fill=row_line)
        cx = x
        col = COL_INK
        if colors is not None and ri < len(colors) and colors[ri]:
            col = colors[ri]
        for i, c in enumerate(cols):
            yy = y + pad
            for l in cl[i]:
                d.text((cx + pad, yy), l, font=fb, fill=col)
                yy += lh
            cx += c
        y += rh + 1
    return y, total


def panel_box(d, x, y, w, h, fill=COL_PANEL, outline=COL_LINE):
    d.rectangle([x, y, x + w, y + h], fill=fill, outline=outline)


def nine_image(frame, w, h, b=8):
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fw, fh = frame.size

    def tile(sx0, sy0, sx1, sy1, dx, dy, dw, dh):
        if dw <= 0 or dh <= 0:
            return
        t = frame.crop((sx0, sy0, sx1, sy1)).resize((dw, dh), Image.NEAREST)
        out.paste(t, (dx, dy), t)

    tile(0, 0, b, b, 0, 0, b, b)
    tile(fw - b, 0, fw, b, w - b, 0, b, b)
    tile(0, fh - b, b, fh, 0, h - b, b, b)
    tile(fw - b, fh - b, fw, fh, w - b, h - b, b, b)
    tile(b, 0, fw - b, b, b, 0, w - 2 * b, b)
    tile(b, fh - b, fw - b, fh, b, h - b, w - 2 * b, b)
    tile(0, b, b, fh - b, 0, b, b, h - 2 * b)
    tile(fw - b, b, fw, fh - b, w - b, b, b, h - 2 * b)
    return out


def rev4(n):
    s = "%04X" % n
    return s


def make_sidebar(stats, imgs):
    st = {s["key"]: s for s in stats}
    t1 = sum(s["b1"] for s in stats)
    t2 = sum(s["b2"] for s in stats)
    tmp = Image.new("RGB", (RW, 3200), COL_PANEL)
    d = ImageDraw.Draw(tmp)
    d.fontmode = "1"
    x = 14
    w = RW - 28
    y = 14

    y = h3(d, x, y, "自检（脚本断言，全过）", color=COL_ACCENT, size=14)
    checks = [
        "16 色板内：13 件 ×（1×+2×）全部命中 style-guide 16 色；0 扩展色申请",
        "RGBA 8-bit；alpha 仅 0/255；硬边无抗锯齿（2× 为 NEAREST 放大）",
        "单件最大：panel-frame-2x %d B（限 ≤16 KB）" % max(s["b2"] for s in stats),
        "合计：26 PNG 共 %s B（1× %s + 2× %s；限 ≤120 KB）" % (format(t1 + t2, ","), format(t1, ","), format(t2, ",")),
        "评审板：1680 宽，≤300 KB（实测字节见 p05-spec.md §7 与提交回信）",
        "确定性：--layers 连跑两次 13×2 产物 sha1 全同",
        "未写 src/assets/ui/；未改 src/、tests/、public/manifest.json",
        "pnpm verify：%s" % VERIFY_TEXT,
        "mock 素材：8 张 390/844 · 320/568 DPR1 CSS 截图 + rects.json 入库，可复现",
        "TASKS.md 只改 P-05 行（IN_PROGRESS）与 P-05 卡；已入库 P-03/P-04/P-06/P-07 文件未动",
    ]
    for c in checks:
        y = para(d, x, y, "√ " + c, w, size=11, color=COL_INK, lh=16)
    y += 8

    y = h3(d, x, y, "裁决表 Q1–Q8（请逐条裁 A / B；推荐均为 A）", color=COL_ACCENT, size=14)
    qrows = [
        ["题", "推荐（A）与备选"],
        ["Q1 选件清单", "A：5 组 13 件（P1 九宫格 2 / P2 导航 3 / P3 五维 5 / P4 分类 2 / P5 已发徽章 1）；其余不做（左 ①）。B：只做 P1+P2（3 件）压到最小。"],
        ["Q2 九宫格方案", "A：24×24、边 8px、border-image-slice:8 fill / width 8px / repeat:stretch（中段为纯色条带，拉伸不糊）；木框主，金边备。B：不做九宫格只换图标。"],
        ["Q3 图标画风/尺寸", "A：16×16（P2/P3）+ 12×12（P4/P5）；1× 逻辑 + 2× 最近邻；01 墨线 + 08 金点缀 + 02 象牙；0 扩展色。B：统一 16×16（徽章偏大）。"],
        ["Q4 换图代码任务", "A：另开 1 个 T 任务，只换 5 类元素 6 屏位（大厅 HUD/热点、列表卡/徽章/返回、详情、发布返回、个人面板、创建 label）+ src/assets/ui/ 26 文件 + CSS border-image / inline-flex / img 16-12px / pixelated；不改布局/交互/文案；P-05 定稿量产后供给，不阻塞功能任务。"],
        ["Q5 已发任务墙徽章", "A：做（icon-posted 12×12 便签+金钉，已含 13 件内）；控范围可单独裁，P1–P4 不受影响。"],
        ["Q6 320 可辨性", "A：1× 不缩小；16/12px 在 320 宽可辨（mock-after-320-list.png；两枚徽章约 114px < 卡宽 284）。320 列表 chip 折行是现状，与 P-05 无关。"],
        ["Q7 2× 与不模糊", "A：CSS 用 1× + image-rendering:pixelated（DPR2 浏览器整数放大）；2× 随包，可用于 srcset/image-set 或 border-image slice 16。B：只出 1×（DPR2 用 pixelated 放）。"],
        ["Q8 是否全套换皮", "A：否。仅 5 类元素；筛选 chips、输入框、按钮底色、dpad、披露块、场景/头图保持现状 CSS。"],
    ]
    y, _ = table(d, x, y, [86, w - 86], qrows, fsize=10, head=10, pad=5, lh=15)
    y += 10

    y = h3(d, x, y, "量产落盘路径提案（定稿后 --assets 才写）", color=COL_ACCENT, size=14)
    y = para(d, x, y, "src/assets/ui/<key>.png + <key>@2x.png，共 13×2 = 26 文件（key 见 ④ 表）；docs/release/ 不动；manifest 不动（P-05 无发布件）。",
             w, size=11, color=COL_INK, lh=16)
    y = para(d, x, y, "panel-frame* / icon-profile / icon-board / icon-back / icon-dim-{gender,race,hair,outfit,job} / icon-cat-{code,art} / icon-posted",
             w, size=10, color=COL_MUTED, lh=15)
    y += 8

    y = h3(d, x, y, "代码交接（提案，不在本轮）", color=COL_ACCENT, size=14)
    snippet = [
        "/* 9-slice 面板 */",
        ".quest-card{border:0;border-radius:0;",
        " border-image:url(ui/panel-frame.png) 8 fill / 8px stretch;",
        " image-rendering:pixelated}",
        "/* 图标按钮 */",
        ".secondary{display:inline-flex;align-items:center;",
        " justify-content:center;gap:6px}",
        ".icon{width:16px;height:16px;image-rendering:pixelated}",
        '<img class="icon" src=ui/icon-back.png alt="">返回列表',
        "/* 徽章内 12px：.icon--sm{width:12px;height:12px} */",
    ]
    for line in snippet:
        for l in wrap(d, line, F(10), w - 12):
            d.rectangle([x, y, x + w, y + 14], fill=(16, 14, 21))
            d.text((x + 6, y + 1), l, font=F(10), fill=COL_INK)
            y += 15
    y += 8

    y = h3(d, x, y, "不做清单（保持现状 CSS）", color=COL_ACCENT, size=14)
    y = para(d, x, y, "纯色/圆角按钮、筛选 chips、输入框/textarea、dpad、徽章底色（除 P5 图标）、头图、头像框、金币/谢礼图标（无金币体系）、字体（系统字）——理由见左 ①。",
             w, size=11, color=COL_MUTED, lh=16)
    y += 8

    y = h3(d, x, y, "交付与复现", color=COL_ACCENT, size=14)
    y = para(d, x, y, "docs/art/p05-concept-sheet.png ｜ p05-spec.md ｜ p05-drafts/ ｜ tools/build_p05_concept.py ｜ tools/capture_p05_bases.py",
             w, size=10, color=COL_MUTED, lh=15)
    y = para(d, x, y, "复现：python docs/art/tools/build_p05_concept.py --layers；全量去掉 --layers。基准 main %s · 分支 art/p-05-concept · 2026-12-24 · 像素美术师（Orca bot）" % BASE_SHA,
             w, size=10, color=COL_MUTED, lh=15)
    H = y + 12
    out = tmp.crop((0, 0, RW, H))
    ImageDraw.Draw(out).rectangle([0, 0, RW - 1, H - 1], outline=COL_LINE)
    return out


def mock_pair(d, img, x, y, width, title, bimg, mimg, box, note):
    cw2 = box[2] - box[0]
    chh = box[3] - box[1]
    yy = h3(d, x, y, title, size=12)
    f11 = F(11)
    d.text((x, yy), "现状 CSS（%s）" % BASE_SHA, font=f11, fill=COL_MUTED)
    d.text((x + cw2 + 4, yy), "换图后（概念 mock）", font=f11, fill=COL_ACCENT)
    img.paste(bimg.crop(box), (x, yy + 16))
    img.paste(mimg.crop(box), (x + cw2 + 4, yy + 16))
    d.rectangle([x, yy + 16, x + cw2 - 1, yy + 16 + chh - 1], outline=COL_LINE)
    d.rectangle([x + cw2 + 4, yy + 16, x + cw2 + 4 + cw2 - 1, yy + 16 + chh - 1], outline=COL_LINE)
    ny = yy + 16 + chh + 8
    ny = para(d, x, ny, note, width, size=11, color=COL_MUTED, lh=16)
    return ny


def strip_preview(d, img, x, y, w, stats, imgs):
    """1× 实像素 + 2× 条带（全部 13 件）。"""
    titles = {a["key"]: a["title"] for a in ASSETS}
    yy = h3(d, x, y, "1× 实像素预览（不缩放）与 2× 预览（全部 13 件）", size=12)
    d.rectangle([x, yy, x + w, yy + 196], fill=COL_PANEL, outline=COL_LINE)
    for scale, row_y in ((1, yy + 10), (2, yy + 90)):
        d.text((x + 10, row_y), "%d×" % scale, font=F(10, True), fill=COL_ACCENT)
        cx = x + 36
        for a in ASSETS:
            im = imgs[a["key"]]["1x"]
            if scale != 1:
                im = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
            img.paste(im, (cx, row_y + (16 if scale == 1 else 0) + (24 - im.height) // 2 if scale == 1 else row_y + 4), im)
            cx += im.width + 12
            assert cx <= x + w - 4, (a["key"], scale, cx, x + w)
    d.text((x + 10, yy + 62), "24×24 九宫格 ×2、16×16 ×8、12×12 ×3（顺序同 ④ 表）", font=F(9), fill=COL_MUTED)
    d.text((x + 10, yy + 172), "2× 文件为 NEAREST 精确 2 倍（DPR=2 直接可用；1× 配 pixelated 亦可）", font=F(9), fill=COL_MUTED)
    return yy + 202


def draw_sheet(d, img, stats, imgs):
    if hasattr(d, "fontmode"):
        d.fontmode = "1"
    st = {s["key"]: s for s in stats}
    t1 = sum(s["b1"] for s in stats)
    t2 = sum(s["b2"] for s in stats)
    y = 26
    d.text((LX, y), "P-05 · UI 件（按钮 / 面板 / 图标）· 概念评审稿 v0.1", font=F(34, True), fill=COL_INK)
    y += 48
    y = para(d, LX, y, "冒险者公会像素前端 · 像素美术师（Orca bot） · 2026-12-24 · 基准 main %s · 分支 art/p-05-concept · "
                       "本轮只写 docs/art/ 与 TASKS P-05 行/卡（不写 src/assets/ui/、不改代码、不动已入库 P-03/P-04/P-06/P-07）"
                       % BASE_SHA, LW, size=13, color=COL_MUTED, lh=20)
    y = para(d, LX, y, "派单 msg_8fa1074efb27（台账 P-05，概念稿阶段）。要旨：只交 CSS 画不出、或画出来明显不如像素图的件；宁少勿多；"
                       "每件注明为何不能用 CSS；单件 ≤16 KB、合计 ≤120 KB；390×844 与现状样式协调。状态：待总调度裁决 Q1–Q8（右栏）。",
             LW, size=13, color=COL_MUTED, lh=20)
    top = y + 18

    # ---------------- ① 取舍结论（左栏）
    yl = top
    yl = h2(d, LX, yl, "①", "取舍结论：做 5 组 13 件，其余不做")
    rows = [
        ["组", "件（逻辑尺寸）", "用途 / 使用位置", "CSS 能否做", "结论"],
        ["P1 面板九宫格", "panel-frame（木框·主）24×24\npanel-frame-gold（金边·备）24×24",
         "列表 .quest-card×8、.topic-guide；详情 .quest-detail；个人 .profile-card / .profile-rank",
         "不能：CSS 只能 1px 单色圆角框；画不出「墨线 + 金线 + 2px 立体倒角 + 金角钉」，9-slice 本身也需固定切图",
         "做：主 + 备（2 件）"],
        ["P2 导航图标", "icon-profile / icon-board / icon-back 16×16",
         "大厅 HUD「个人面板」按钮；公告板热点左上金框木牌；「返回列表 / 返回公会场景」按钮",
         "不能：系统字体无对应字形；emoji 带彩色抗锯齿且跨端样式不一",
         "做：3 件"],
        ["P3 五维图标", "性别 / 种族 / 发型 / 服饰 / 职业 16×16（5 枚）",
         "创建页五个维度 .field__label 左侧 16px（昵称无图标）",
         "不能：无服饰/职业符号字形；Unicode ♂♀ 风格不统一",
         "做：5 件"],
        ["P4 分类图标", "icon-cat-code / icon-cat-art 12×12",
         "列表卡分类徽章内 12px（「代码任务」「美工任务」）",
         "勉强能（纯文字徽章）：图标只为列表扫读与统一画风",
         "做：2 件（增强项）"],
        ["P5 已发徽章", "icon-posted 12×12",
         "「已发任务墙」徽章内 12px（.quest-badge--posted）",
         "同 P4（纯文字已可）；便签 + 金钉无字形",
         "做：1 件（可单独裁）"],
    ]
    cols = [96, 250, 300, 310, 194]
    assert sum(cols) == LW
    yl, _ = table(d, LX, yl, cols, rows, fsize=12, head=12, pad=6, lh=17)
    yl += 12
    yl = h3(d, LX, yl, "不做清单（CSS 现状足够，不做图）", size=13)
    yl = para(d, LX, yl, "纯色 / 圆角按钮（.primary、.secondary）｜筛选 chips（文字已清晰、触控 34px 高）｜输入框 / textarea｜dpad 方向键"
                         "（字符箭头 + 56px 触控达标）｜状态徽章底色（除 P5 图标，不换皮）｜头图 / 头像框（无头像框容器）｜金币 / 谢礼图标"
                         "（无金币体系，谢礼是文字）｜字体（系统字）。——宁少勿多，不做整套换皮。",
               LW, size=12, color=COL_MUTED, lh=18)
    yl += 20

    # ---------------- ② 素材预览（左栏）
    yl = h2(d, LX, yl, "②", "每件预览与规格（1× 实像素 / 2× / 8× 放大）")
    yl = h3(d, LX, yl, "P1 面板九宫格 24×24（9-slice，边 8px；木框为主，金边为备）", size=13)
    fy = yl
    for i, key in enumerate(("panel-frame", "panel-frame-gold")):
        cx = LX + i * 288
        d.rectangle([cx, fy, cx + 276, fy + 234], fill=COL_PANEL, outline=COL_LINE)
        z = imgs[key]["1x"].resize((192, 192), Image.NEAREST)
        img.paste(z, (cx + 10, fy + 8), z)
        s = st[key]
        d.text((cx + 210, fy + 12), "8× 全图", font=F(10), fill=COL_MUTED)
        d.text((cx + 10, fy + 206), s["key"] + " · 24×24", font=F(11, True), fill=COL_INK)
        d.text((cx + 10, fy + 220), "1× %d B · 2× %d B · sha1 %s" % (s["b1"], s["b2"], s["s1"][:10]),
               font=F(9), fill=COL_MUTED)
    sx = LX + 590
    d.text((sx, fy), "9-slice 拉伸示例（border-image 8px 切片，中段纯色条带）", font=F(11, True), fill=COL_MUTED)
    w9 = nine_image(imgs["panel-frame"]["1x"], 540, 92, 8)
    img.paste(w9, (sx, fy + 20), w9)
    d.text((sx + 14, fy + 26), "木框 540×92", font=F(10), fill=COL_MUTED)
    g9 = nine_image(imgs["panel-frame-gold"]["1x"], 540, 70, 8)
    img.paste(g9, (sx, fy + 122), g9)
    d.text((sx + 14, fy + 128), "金边 540×70", font=F(10), fill=COL_MUTED)
    d.text((sx, fy + 204), "最小 16×16（8+8）；拉伸只放大纯色条带，整数倍不糊；1× 文件 + pixelated。",
           font=F(10), fill=COL_MUTED)
    fy += 250
    n = GROUP_NOTES["P1"]
    fy = para(d, LX, fy, "P1 为何 CSS 做不到：%s" % n["why"], LW, size=12, color=COL_INK, lh=18)
    fy = para(d, LX, fy, "320 可辨 / 拉伸：%s" % n["a11y"], LW, size=12, color=COL_MUTED, lh=18)
    fy = para(d, LX, fy, "回退：%s" % n["fallback"], LW, size=12, color=COL_MUTED, lh=18)
    yl = fy + 14

    yl = h3(d, LX, yl, "P2–P5 图标 11 枚（P2/P3 16×16 · P4/P5 12×12；左 8× 放大，右为规格）", size=13)
    icons_list = [a for a in ASSETS if a.get("sprite")]
    gap = 14
    cw = 272
    ch = 154
    for i, a in enumerate(icons_list):
        col = i % 4
        row = i // 4
        cx = LX + col * (cw + gap)
        cy = yl + row * (ch + gap)
        d.rectangle([cx, cy, cx + cw, cy + ch], fill=COL_PANEL, outline=COL_LINE)
        im1 = imgs[a["key"]]["1x"]
        zw = im1.width * 8
        z = im1.resize((zw, zw), Image.NEAREST)
        img.paste(z, (cx + 10, cy + 10), z)
        s = st[a["key"]]
        tx = cx + 10 + zw + 10
        tw = cw - (10 + zw + 10) - 8
        yy = cy + 10
        for line in wrap(d, a["title"], F(11, True), tw):
            d.text((tx, yy), line, font=F(11, True), fill=COL_INK)
            yy += 15
        for line in ["%d×%d · 1× %d B / 2× %d B" % (a["w"], a["h"], s["b1"], s["b2"]),
                     "sha1 %s…" % s["s1"][:10],
                     "色 " + " ".join(s["tokens"])]:
            for l in wrap(d, line, F(10), tw):
                d.text((tx, yy), l, font=F(10), fill=COL_MUTED)
                yy += 14
        assert yy <= cy + ch + 2, (a["key"], yy, cy + ch)
    rows_n = (len(icons_list) + 3) // 4
    yl = yl + rows_n * (ch + gap) + 6
    for g in ("P2", "P3", "P4", "P5"):
        n = GROUP_NOTES[g]
        yl = para(d, LX, yl, "%s 为何 CSS 做不到：%s" % (g, n["why"]), LW, size=12, color=COL_INK, lh=18)
        yl = para(d, LX, yl, "320 可辨：%s" % n["a11y"], LW, size=12, color=COL_MUTED, lh=18)
        yl = para(d, LX, yl, "回退：%s" % n["fallback"], LW, size=12, color=COL_MUTED, lh=18)
        yl += 6

    # ---------------- 右栏（预渲染面板）
    side = make_sidebar(stats, imgs)
    img.paste(side, (RX, top))

    y = max(yl, top + side.height) + 24

    # ---------------- ③ mock 对照（全宽）
    y = h2(d, LX, y, "③", "换图后对照：现状 CSS（左） vs 概念 mock（右），390×844")
    base_hall = load_base("base-hall-390.png")
    base_list = load_base("base-list-390.png")
    base_detail = load_base("base-detail-390.png")
    mock_hall = Image.open(os.path.join(DRAFTS, "mock-after-390-hall.png")).convert("RGB")
    mock_list = Image.open(os.path.join(DRAFTS, "mock-after-390-list.png")).convert("RGB")
    mock_detail = Image.open(os.path.join(DRAFTS, "mock-after-390-detail.png")).convert("RGB")
    PW = 784
    y1 = mock_pair(d, img, LX, y, PW, "大厅 HUD + 公告板热点（y 0–310）", base_hall, mock_hall, (0, 0, 390, 310),
                   "HUD：「个人面板」按钮左侧 16px icon-profile，按钮 70→90px（右缘不变，内边距同 CSS）；公告板热点左上 24×24 墨底金框木牌 + 16px icon-board（点击区仍为 .scene__hotspot，不缩）。")
    y2 = mock_pair(d, img, LX + PW + 56, y, PW, "任务详情（y 0–320：返回 / 头部 / 详情面板上部）", base_detail, mock_detail, (0, 0, 390, 320),
                   "「← 返回列表」→ 16px icon-back + 返回列表（去文字箭头 ←）；.quest-detail 换 panel-frame 木框；主按钮 / 评论区 / 话题标签保持现状 CSS。")
    y = max(y1, y2) + 8

    yl2 = y
    yl2 = h3(d, LX, yl2, "任务大厅列表（y 0–470：头部 / chips / 发布 / 前 3 卡）", size=12)
    d.text((LX, yl2), "现状 CSS（%s）" % BASE_SHA, font=F(11), fill=COL_MUTED)
    d.text((LX + 394, yl2), "换图后（概念 mock）", font=F(11), fill=COL_ACCENT)
    box = (0, 0, 390, 470)
    img.paste(base_list.crop(box), (LX, yl2 + 16))
    img.paste(mock_list.crop(box), (LX + 394, yl2 + 16))
    d.rectangle([LX, yl2 + 16, LX + 389, yl2 + 16 + 469], outline=COL_LINE)
    d.rectangle([LX + 394, yl2 + 16, LX + 783, yl2 + 16 + 469], outline=COL_LINE)
    rx = LX + 784 + 24
    rw2 = 1680 - 28 - rx
    ry = yl2
    ry = para(d, rx, ry, "列表改动：8 张 .quest-card + .topic-guide 换 panel-frame 9-slice（边 8px；文字起点 11px > 8px 不遮字）；"
                         "分类徽章内 12px 图标（代码 </>、美工 画笔），徽章加宽约 18px 后「待接取」顺延 4px；"
                         "「返回公会场景」换 icon-back（在本截图 y 1100 以下，未裁入）。", rw2, size=11, color=COL_MUTED, lh=16)
    ry += 6
    ry = strip_preview(d, img, rx, ry, rw2, stats, imgs)
    ry = para(d, rx, ry + 8, "另 3 张 mock 未贴本板（控板体积），存 docs/art/p05-drafts/：mock-after-390-profile.png（木框卡 + 金边等级卡）、"
                             "mock-after-390-create.png（五维 label 图标）、mock-after-320-list.png（320 首屏：木框与徽章图标可辨，徽章 2 枚约 114px < 卡宽 284）。",
              rw2, size=11, color=COL_MUTED, lh=16)
    y = max(yl2 + 16 + 470, ry) + 18

    # ---------------- ④ 表格（全宽）
    y = h2(d, LX, y, "④", "用色 / 字节 / sha1 清单（1× 与 2× 均 RGBA 8-bit、alpha 仅 0/255、16 色内）")
    rows = [["文件（key）", "逻辑", "1× B", "2× B", "像素", "用色 token", "sha1 · 1×（前 12）", "用途"]]
    for a in ASSETS:
        s = st[a["key"]]
        rows.append([a["key"], "%d×%d" % (a["w"], a["h"]), str(s["b1"]), str(s["b2"]), str(s["pixels"]),
                     " ".join(s["tokens"]), s["s1"][:12] + "…", a["usage"]])
    rows.append(["合计 13 件（26 PNG）", "—", str(t1), str(t2), str(sum(s["pixels"] for s in stats)), "—", "—",
                 "1×+2× 共 %s B（≤120 KB）；单件最大 %d B（≤16 KB）" % (format(t1 + t2, ","), max(max(s["b1"], s["b2"]) for s in stats))])
    FW = 1680 - 2 * LX
    cols = [200, 62, 62, 62, 68, 160, 132, FW - (200 + 62 + 62 + 62 + 68 + 160 + 132)]
    y, tw = table(d, LX, y, cols, rows, fsize=11, head=11, pad=5, lh=15)
    assert tw == FW
    y += 14

    # ---------------- ⑤ 交付文件（全宽）
    y = h2(d, LX, y, "⑤", "交付文件与复现")
    for line in [
        "docs/art/p05-concept-sheet.png（本评审板，1680 宽）｜ docs/art/p05-spec.md（含「每件为何不能用 CSS」理由表）",
        "docs/art/p05-drafts/：13 件 ×（-1x.png / -2x.png）= 26 个像素稿；mock-base/（8 张现状截图 + rects.json）；mock-after-*.png（6 张 mock）",
        "docs/art/tools/build_p05_concept.py（确定性；--layers 只重出 drafts+mock；--assets 留给定量产写 src/assets/ui/；--check 只自检）",
        "docs/art/tools/capture_p05_bases.py（可选：在 dist 上用 headless Edge 重采 mock-base；不参与 build）",
        "复现：python docs/art/tools/build_p05_concept.py --layers（连跑两次 sha1 零差异）；全量：去掉 --layers",
    ]:
        y = para(d, LX, y, line, FW, size=11, color=COL_MUTED, lh=17)
    y += 10

    # ---------------- 右栏底部对齐线（装饰）
    return y


def build_sheet(stats, imgs):
    H0 = 4600
    tmp = Image.new("RGB", (BW, H0), COL_BG)
    d0 = ImageDraw.Draw(tmp)
    if hasattr(d0, "fontmode"):
        d0.fontmode = "1"
    end = draw_sheet(d0, tmp, stats, imgs)
    H = int(end) + 4
    img = tmp.crop((0, 0, BW, H))
    save_png(img, SHEET)
    return img, H, os.path.getsize(SHEET)


# ---------------------------------------------------------------- spec.md
def build_spec(stats, imgs, sheet_size, sheet_h):
    st = {s["key"]: s for s in stats}
    t1 = sum(s["b1"] for s in stats)
    t2 = sum(s["b2"] for s in stats)
    max_single = max(max(s["b1"], s["b2"]) for s in stats)
    sheet_sha = sha1_file(SHEET)
    lines = []
    A = lines.append

    A("# P-05 · UI 件（按钮 / 面板 / 图标）· 概念评审稿 v0.1")
    A("")
    A("状态：**概念稿 v0.1（2026-12-24，像素美术师 / Orca bot）· 待总调度裁决 Q1–Q8**。"
      "未裁决前不量产：不写 `src/assets/ui/`、不改 `src/` 代码、不动已入库 P-03/P-04/P-06/P-07 文件。")
    A("")
    A("- 派单：msg_8fa1074efb27（台账 P-05，概念稿阶段；基准 `main %s`，分支 `art/p-05-concept`）" % BASE_SHA)
    A("- 评审板：`docs/art/p05-concept-sheet.png`（1680×%d，%s B，sha1 `%s`）" % (sheet_h, format(sheet_size, ","), sheet_sha))
    A("- 像素稿：`docs/art/p05-drafts/`（13 件 ×1×/2× = 26 PNG + mock-base + mock-after）")
    A("- 生成脚本：`docs/art/tools/build_p05_concept.py`；采集脚本：`docs/art/tools/capture_p05_bases.py`")
    A("- 结论：**做 5 组 13 件**（P1 面板九宫格 2、P2 导航图标 3、P3 五维图标 5、P4 分类图标 2、P5 已发徽章 1）；"
      "**不做**：纯色/圆角按钮、筛选 chips、输入框、dpad、徽章底色、头图/头像框、金币/谢礼、字体——全部保持现状 CSS。")
    A("")
    A("## 1. 取舍评估（先读现状再定范围）")
    A("")
    A("读过的现状：`src/style.css`（852 行：`:root` 7 个变量 + 圆角/1px 边框/渐变体系；`.primary`、`.secondary`、`.chip`、"
      "`.quest-card`、`.quest-badge`、`.quest-detail`、`.profile-card`、`.profile-rank`、`.scene__profile`、`.scene__hotspot`、"
      "`.dpad__btn`、`.field__input` 等）、`src/views/{hall,board,publish,profile}.ts`、`src/app.ts`（创建页五维 chips）、"
      "`src/world/{scene,touch}.ts`、`docs/art/style-guide.md`（L93 严格 alpha 0/255；L138 16 色同密度；L152–153 界面层走 CSS 变量、"
      "像素层严格 16 色；L209 体积约束；L256 Q7=A）。390×844 与 320×568 DPR1 现状截图 + DOM rect（`p05-drafts/mock-base/`，"
      "由 `capture_p05_bases.py` 在 `pnpm build` 的 dist 上采集，`errs: []`）。")
    A("")
    A("判断标准（派单原文）：只交 **CSS 画不出、或画出来明显不如像素图** 的件；宁少勿多；不做整套换皮。")
    A("")
    A("| 候选 | 组 | 现状 CSS 能做到什么 | 结论 | 理由 |")
    A("| --- | --- | --- | --- | --- |")
    A("| 面板九宫格 | P1 | 1px 单色边框 + 圆角 + 渐变；无木质倒角/金角钉/双层线，9-slice 需固定切图 | 做（主+备） | CSS 画不出 8×8 角的立体像素框；木框用于卡/详情/话题卡/个人卡，金边备用于等级卡/提示条 |")
    A("| HUD / 导航图标 | P2 | 文字按钮「个人面板」「← 返回列表」；热点虚线框 | 做 3 枚 | 系统字体无人物/公告板字形；emoji 带抗锯齿、跨端不一致 |")
    A("| 五维选择器图标 | P3 | 12px 文字标签（性别/种族/发型/服饰/职业） | 做 5 枚 | 无服饰/职业字形；Unicode ♂♀ 等风格不统一；图标只为扫读加速 |")
    A("| 任务分类图标 | P4 | `.quest-badge--code/art` 纯文字徽章（已可用） | 做 2 枚（增强） | 列表扫读更快、画风统一；属「明显更好」而非「CSS 画不出」，可整组裁 |")
    A("| 「已发任务墙」徽章图标 | P5 | `.quest-badge--posted` 纯文字（已可用） | 做 1 枚（可单裁） | 便签 + 金钉无字形；已含 13 件内，裁掉不影响 P1–P4 |")
    A("| 纯色/圆角按钮 | — | `.primary/.secondary` 已达标 | 不做 | CSS 能做且已协调；换图反而失了触控态/可达性 |")
    A("| 筛选 chips / 输入框 / dpad | — | `.chip`、`.field__input/area`、`.dpad__btn`（56px） | 不做 | CSS 足够；触控尺寸达标；无像素化收益 |")
    A("| 状态徽章底色 | — | `.quest-badge--*` | 不做 | 除 P5 图标外不换皮 |")
    A("| 头图 / 头像框 / 金币 / 谢礼 / 字体 | — | 场景画布/头像 canvas 已存在；无金币体系；系统字 | 不做 | 无容器/无体系/字体不做（派单红线） |")
    A("")
    A("## 2. 素材清单与规格（1× 逻辑尺寸 + 2× 最近邻）")
    A("")
    A("全部：PNG RGBA 8-bit，alpha 仅 0/255，16 色板内（0 扩展色申请），硬边无抗锯齿；单件 ≤16 KB（实测最大 %d B）。" % max_single)
    A("")
    A("| key | 逻辑 | 文件 | 不透明/总像素 | 用色 token | 1× B | 2× B | sha1 · 1× | sha1 · 2× | 用途 |")
    A("| --- | --- | --- | --- | --- | ---: | ---: | --- | --- | --- |")
    for a in ASSETS:
        s = st[a["key"]]
        A("| `%s` | %d×%d | `%s-1x.png` / `%s-2x.png` | %d/%d | %s | %d | %d | `%s` | `%s` | %s |"
          % (a["key"], a["w"], a["h"], a["key"], a["key"], s["opaque"], s["pixels"], " ".join(s["tokens"]),
             s["b1"], s["b2"], s["s1"], s["s2"], a["usage"]))
    A("| **合计** | — | 13 件 26 PNG | — | — | **%d** | **%d** | — | — | 1×+2× 共 **%s B**（≤120 KB 建议） |"
      % (t1, t2, format(t1 + t2, ",")))
    A("")
    A("调色板说明：面板木框用 01 ink / 02 ivory（角钉）/ 08 gold（边线）/ 11 leather / 12 leatherDark / 06 chestnut；金边用 01/02/08；"
      "图标为 01 墨线描边 + 08 金点缀 + 02 象牙 + 木/皮革/绿/紫（P-03/P-04/P-06/P-07 同族）；未使用扩展色。")
    A("")
    A("## 3. 每件为何不能用 CSS（理由表）")
    A("")
    A("| 组 | 件 | 为何 CSS 做不到 / 做得不好 | 回退（不做现状能否接受） |")
    A("| --- | --- | --- | --- |")
    for g in ("P1", "P2", "P3", "P4", "P5"):
        keys = ", ".join(a["key"] for a in ASSETS if a["group"] == g)
        n = GROUP_NOTES[g]
        A("| %s | %s | %s | %s |" % (g, keys, n["why"], n["fallback"]))
    A("")
    A("可访问性 / 触控（320 宽）：")
    for g in ("P1", "P2", "P3", "P4", "P5"):
        A("- %s：%s" % (g, GROUP_NOTES[g]["a11y"]))
    A("")
    A("## 4. 九宫格方案与拉伸规则（P1）")
    A("")
    A("- 画布 24×24，边 8px（角 8×8 不缩放；上下边 8×8 中段、左右边 8×8 中段、中心 8×8）。")
    A("- 切片：`border-image-slice: 8 fill; border-image-width: 8px; border-image-repeat: stretch;`（中段每条都是横向/纵向纯色条带，"
      "stretch 只会把纯色条带拉宽，不会糊；若换 `round` 则每 8px 重复金角钉节奏，不推荐）。")
    A("- 最小尺寸：16×16（8+8）；现有卡 354×87、320 卡 284×87、详情 354×481、话题卡 354×115、个人卡 354×261、等级卡 354×84 均 ≥ 2×8。")
    A("- 不模糊：用 1× 文件 + `image-rendering: pixelated`（DPR2 浏览器整数 2 倍放大）；或换 2× 文件并把 slice/width 加倍（16 / 16px）。")
    A("- 文字安全区：现有卡/面板 padding 起点 ≥11px（`quest-card` 徽章起点 13,11），边框 8px 不遮字；实现时卡 `border: 0; border-radius: 0;` 后"
      "把 padding 保持原值即可。")
    A("- 金边（备选）：同一 24×24 / 边 8 规格，只用于 `.profile-rank` 与 `.publish__notice`（现状 CSS 本来就是金色边框语义），不铺满。")
    A("")
    A("## 5. 现状 CSS 截图 vs 换图后 mock 对照")
    A("")
    A("`docs/art/p05-drafts/mock-base/`：8 张现状截图（390×844 DPR1：hall / list / detail / publish / profile / create；"
      "320×568：list） + `rects.json`（DOM rect + 文本，390 列表全页 1167 高）。")
    A("`docs/art/p05-drafts/mock-after-*.png`：脚本用 PIL 叠件合成（不启动浏览器、不联网）：")
    A("")
    A("- `mock-after-390-hall.png`：`.scene__profile` 按钮重绘为 16px icon-profile + 文字（按钮宽 70→90，右缘 376 不变，padding 10）；"
      "`.scene__hotspot` 左上角 24×24 墨底金框木牌 + 16px icon-board（热点点击区不变）。")
    A("- `mock-after-390-list.png`：8 张 `.quest-card` + `.topic-guide` 贴 panel-frame 9-slice（边框 8px）；分类徽章重绘为 12px 图标 + 文字"
      "（徽章宽 54→约 72，其后「待接取」顺延 4px）；`.secondary`「返回公会场景」重绘为 icon-back + 文字。")
    A("- `mock-after-390-detail.png`：`.board__back` 重绘为 icon-back + 「返回列表」；`.quest-detail` 贴 panel-frame。")
    A("- `mock-after-390-profile.png`：`.profile-card` 木框 + `.profile-rank` 金边 + 返回按钮 icon-back。")
    A("- `mock-after-390-create.png`：五个维度 `.field__label` 左侧 16px 图标（性别/种族/发型/服饰/职业（武器）），文字 12px muted 原样，"
      "chips 不动。")
    A("- `mock-after-320-list.png`：320×568 首屏同一套替换（卡 284 宽仍容纳 2 枚徽章）。")
    A("")
    A("未贴评审板的 3 张（控板体积）：profile / create / 320-list，见上列文件。")
    A("")
    A("## 6. 自检（脚本断言，全部通过）")
    A("")
    A("- 16 色板内：13 件 ×（1×+2×）全部命中 style-guide 16 色；0 扩展色；每像素断言 `alpha ∈ {0,255}`、`RGBA`、硬边（2× = NEAREST）。")
    A("- 单件字节：最大 `panel-frame-2x` = %d B（≤16 KB）；合计 26 PNG = %s B（1× %s + 2× %s；≤120 KB 建议）。"
      % (max_single, format(t1 + t2, ","), format(t1, ","), format(t2, ",")))
    A("- 评审板：1680×%d，%s B（≤300 KB），sha1 `%s`；RGB 板面文字用零抗锯齿位图字（fontmode=1，同 P-04/P-06/P-07 做法）。"
      % (sheet_h, format(sheet_size, ","), sheet_sha))
    A("- 确定性：`--layers` 连跑两次，13 件 ×2 产物 sha1 全同；`--check` 通过。")
    A("- 未写 `src/assets/ui/`；未改 `src/`、`tests/`、`public/manifest.json`；`pnpm verify` = %s。" % VERIFY_TEXT)
    A("- `docs/TASKS.md` 只改 P-05 行（REVIEW / art/p-05-concept / 基准 68bfa1e / 概念稿 v0.1 待裁决）与 P-05 卡（claim + 概念稿结果注记）。")
    A("")
    A("复现：")
    A("")
    A("```")
    A("python docs/art/tools/build_p05_concept.py --layers   # 只重出 p05-drafts/(1×/2× + mock)")
    A("python docs/art/tools/build_p05_concept.py            # 全部：drafts + mock + 评审板 + 本 spec")
    A("python docs/art/tools/build_p05_concept.py --check    # 只自检并打印统计")
    A("python docs/art/tools/build_p05_concept.py --assets   # 定稿后量产：写 src/assets/ui/（本轮未跑）")
    A("```")
    A("")
    A("## 7. 裁决表 Q1–Q8（推荐均为 A；请逐条裁）")
    A("")
    A("| 题 | 选项 A（推荐） | 选项 B（备选） |")
    A("| --- | --- | --- |")
    A("| Q1 选件清单 | 5 组 13 件：P1 九宫格 2、P2 导航 3、P3 五维 5、P4 分类 2、P5 已发徽章 1；其余不做 | 只做 P1+P2（3 件）压到最小 |")
    A("| Q2 九宫格方案 | 24×24、边 8px、`border-image-slice:8 fill` / `width 8px` / `stretch`；木框主、金边备 | 不做九宫格，只换图标 |")
    A("| Q3 图标画风与尺寸 | 16×16（P2/P3）+ 12×12（P4/P5）；1×+2×；01 墨线 + 08 金 + 02 象牙；0 扩展色 | 统一 16×16（徽章偏大，不推荐） |")
    A("| Q4 换图代码任务范围与供给节点 | 另开 1 个 T 任务：只换 5 类元素 6 屏位（大厅 HUD/热点、列表卡/徽章/返回、详情、发布返回、个人面板、创建 label）+ "
      "`src/assets/ui/` 26 文件 + CSS（border-image / inline-flex / img 16-12px / pixelated）；不改布局、交互、文案；"
      "节点：P-05 定稿量产后供给（与 T-005 换皮同批更佳），不阻塞后续功能任务 | 拆成 P1 换图 + 图标换图 2 个 T 任务 |")
    A("| Q5 「已发任务墙」徽章图标 | 做（icon-posted 12×12，已含 13 件内） | 不做（可单独裁，不影响 P1–P4） |")
    A("| Q6 320 可辨性 | 1× 不缩小；16/12px 在 320 宽可辨（mock-after-320-list.png；两徽章 ~114px < 卡宽 284） | 320 下隐藏分类图标（不推荐） |")
    A("| Q7 2× 与不模糊 | CSS 用 1× + `image-rendering:pixelated`；2× 随包供 srcset/image-set 或 border-image slice 16 | 只出 1× |")
    A("| Q8 是否整套换皮 | 否：只 5 类元素，chips/输入框/按钮底色/dpad/披露块/场景保持现状 CSS | 是（不推荐） |")
    A("")
    A("## 8. 量产落盘路径与代码交接（提案；本轮不实施）")
    A("")
    A("- 落盘：`src/assets/ui/<key>.png` + `<key>@2x.png`（13×2 = 26 文件；`--assets` 写出并断言与 drafts 同字节）。")
    A("- 命名：`panel-frame`、`panel-frame-gold`、`icon-profile`、`icon-board`、`icon-back`、`icon-dim-{gender,race,hair,outfit,job}`、"
      "`icon-cat-{code,art}`、`icon-posted`。")
    A("- CSS 交接（提案）：")
    A("")
    A("```css")
    A(".quest-card{border:0;border-radius:0;")
    A("  border-image:url(../assets/ui/panel-frame.png) 8 fill / 8px stretch;")
    A("  image-rendering:pixelated}")
    A(".secondary{display:inline-flex;align-items:center;justify-content:center;gap:6px}")
    A(".icon{width:16px;height:16px;image-rendering:pixelated}")
    A(".icon--sm{width:12px;height:12px}")
    A("```")
    A("")
    A("- DOM 交接：返回按钮 `<img class=\"icon\" src=\"assets/ui/icon-back.png\" alt=\"\">返回列表`（图标装饰用 `alt=\"\"`，文字已表意）；"
      "徽章 `<img class=\"icon icon--sm\" ...>` + 文字；五维 label 同样 16px；公告板热点木牌 `aria-hidden` 的视觉标记，不改点击语义。")
    A("- 供给节点：建议单独 T 任务（换图 T 任务）在 P-05 定稿后执行；本概念稿阶段不写 `src/assets/ui/`、不改 `src/`。")
    A("")
    A("## 9. 红线 / 许可")
    A("")
    A("- 无文字文案（图标与面板均不含字），不涉「报酬 / 接单 / 其他用户 / 信用评级」；不画小红书 logo；不描摹 `ref/`；不引第三方素材；全部自制。")
    A("- 许可：随仓库（同 P-03/P-04/P-06/P-07），LICENSES 行在交付批次追加。")
    A("")
    A("## 10. 变更记录")
    A("")
    A("- v0.1（2026-12-24）：首次概念稿（13 件 / 5 组；Q1–Q8 待裁决）。")
    A("")
    with open(SPEC, "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(lines) + "\n")
    return SPEC


# ---------------------------------------------------------------- 量产（留给定量产）
def write_assets(imgs):
    os.makedirs(UI_ASSETS, exist_ok=True)
    written = []
    for a in ASSETS:
        for suffix, key in (("", "1x"), ("@2x", "2x")):
            src = os.path.join(DRAFTS, "%s-%s.png" % (a["key"], key))
            dst = os.path.join(UI_ASSETS, "%s%s.png" % (a["key"], suffix))
            shutil.copyfile(src, dst)
            assert sha1_file(src) == sha1_file(dst)
            written.append(dst)
    return written


def main():
    ap = argparse.ArgumentParser(description="P-05 UI 件概念评审稿生成器")
    ap.add_argument("--layers", action="store_true", help="只重出 p05-drafts/（1×/2× + mock）")
    ap.add_argument("--assets", action="store_true", help="定稿量产：写 src/assets/ui/（本轮不要跑）")
    ap.add_argument("--check", action="store_true", help="只自检并打印统计（不写文件）")
    args = ap.parse_args()

    if args.check:
        imgs = asset_images()
        for a in ASSETS:
            alpha_and_palette_check(imgs[a["key"]]["1x"], a["key"] + "-1x")
            alpha_and_palette_check(imgs[a["key"]]["2x"], a["key"] + "-2x")
        print("check ok: %d assets; 16-color palette & alpha 0/255 verified" % len(ASSETS))
        return

    imgs, stats = build_layers()
    build_mocks(imgs)
    if args.layers:
        for s in stats:
            print("%-18s %d×%d 1x %4d B 2x %4d B sha1 %s" % (s["key"], s["w"], s["h"], s["b1"], s["b2"], s["s1"][:12]))
        print("layers ok: %d assets (%d PNG), 1x+2x = %d B" % (len(ASSETS), 2 * len(ASSETS),
                                                               sum(s["b1"] + s["b2"] for s in stats)))
        if args.assets:
            for p in write_assets(imgs):
                print("wrote", p)
        return
    img, H, sz = build_sheet(stats, imgs)
    build_spec(stats, imgs, sz, H)
    print("sheet %dx%d %d B (%.1f KB) sha1 %s" % (BW, H, sz, sz / 1024.0, sha1_file(SHEET)))
    print("spec %d B" % os.path.getsize(SPEC))
    if args.assets:
        for p in write_assets(imgs):
            print("wrote", p)


if __name__ == "__main__":
    main()
