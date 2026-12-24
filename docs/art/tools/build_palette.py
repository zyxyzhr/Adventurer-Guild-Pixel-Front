"""生成 docs/art/palette.png —— P-01 视觉规范 16 色色板预览图。

用法（仓库根目录）：
    python docs/art/tools/build_palette.py

依赖：Pillow（pip install pillow）。字体使用 Windows 自带微软雅黑 / Consolas
（字体本身不随仓库分发，仅栅格化进预览图）。脚本自检每个色块中心像素是否
等于登记的 hex，结果打印到 stdout。
"""

from __future__ import annotations

import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, "..", "palette.png"))

# 唯一数据源：编号、中文名、英文 token、hex、用途（与 style-guide.md 一致）
PALETTE = [
    ("01", "墨黑", "Ink", "#1F1A24", "描边 · 眼睛 · 黑发"),
    ("02", "象牙", "Ivory", "#F4E0C8", "精灵肤色 · 獠牙\n象牙白 · 衬衣 · 弓弦"),
    ("03", "暖沙", "Sand", "#F0C08A", "人类肤色"),
    ("04", "赭褐", "Tan", "#E2A675", "矮人肤色 · 皮肤暗部"),
    ("05", "苔绿", "Moss", "#9CBB72", "兽人肤色"),
    ("06", "栗棕", "Chestnut", "#7A4A24", "棕发(短发) · 木杆"),
    ("07", "银灰", "Silver", "#CFD3DC", "银发(马尾) · 剑刃\n轻铠主色 · 高光"),
    ("08", "麦金", "Gold", "#E0C04A", "金发(圆寸) · 金属饰件"),
    ("09", "苔藓绿", "Tunic", "#5B7F4A", "布衣主色"),
    ("10", "深林绿", "TunicDark", "#3F5C34", "布衣暗色"),
    ("11", "赤褐", "Leather", "#96603A", "皮甲主色"),
    ("12", "深褐", "LeatherDark", "#6D4426", "皮甲暗色 · 木杆暗部"),
    ("13", "暮紫", "Robe", "#6A58A0", "法袍主色"),
    ("14", "暗紫", "RobeDark", "#463A70", "法袍暗色"),
    ("15", "铁灰", "PlateDark", "#69727E", "轻铠暗色 · 金属阴影"),
    ("16", "魔法青", "Spark", "#7FD6FF", "法珠 · 魔法高光"),
]

# 用户手绘设计稿（19×31，用户原稿提取的 16 色量化版）按语义归并到本 16 色后
# 的索引网格；'0'..'f' 为 PALETTE 下标（十六进制），'.' 为透明。
# 归并规则见 docs/art/style-guide.md「与用户设计稿的衔接」。
DESIGN_DRAFT_REMAP = [
    "......00..000......",
    ".....0bb0b5a5000...",
    "..000b5a5baa5baa0..",
    "...0b55aa5bb5a5bb0.",
    ".00bbb555a5b55aaa0.",
    ".0b55bb5a55bb555550",
    ".0b55bb5ab5bb555bb0",
    "00bb5b555baabb55b0.",
    ".00bbb5b5b5a5bb5bb.",
    "..0bbbbbbb0b20b550.",
    ".0bbbb0b02102b0b00.",
    "..00b020021022000..",
    "...0b022221e220....",
    ".....0002222220....",
    "....000e022220.....",
    "...00e11e000000....",
    "...0ee1ee11b51e0...",
    "...0e11011bab110...",
    "...000001b5b1000...",
    "....3200b5b110200..",
    "...02220bb11e0220..",
    "...02220e0b5b0220..",
    "...b33300eeee0330..",
    "....0000eee0e000...",
    "......0eee00e00....",
    ".....0eee000e00....",
    ".....00bb0.0b000...",
    "....0aa350.0a300...",
    "....0aa5b000a5b00..",
    "....05533a00533a0..",
    "....0000000000000..",
]


def _font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def main() -> int:
    fonts = "C:/Windows/Fonts/"
    f_cn = lambda s: _font(fonts + "msyh.ttc", s)
    f_bd = lambda s: _font(fonts + "msyhbd.ttc", s)
    f_mono = lambda s: _font(fonts + "consola.ttf", s)
    f_monob = lambda s: _font(fonts + "consolab.ttf", s)

    BG = "#14121A"
    PANEL = "#1E1A2C"
    LINE = "#3B3452"
    INK = "#F4ECD8"
    MUTED = "#9A93A8"
    GOLD = "#E0C04A"

    W, H = 1280, 860
    M = 36
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    def wrap(text: str, font, maxw: int) -> list[str]:
        lines: list[str] = []
        for seg in text.split("\n"):
            cur = ""
            for ch in seg:
                if d.textlength(cur + ch, font=font) <= maxw:
                    cur += ch
                else:
                    lines.append(cur)
                    cur = ch
            lines.append(cur)
        return lines

    # ---- header ----
    d.text((M, 26), "ADVENTURER GUILD · PIXEL FRONT", font=f_monob(12), fill=GOLD)
    d.text((M, 44), "P-01 视觉规范 · 16 色色板（v1.0 审核通过）", font=f_bd(30), fill=INK)
    d.text(
        (M, 90),
        "1 逻辑像素 = 3 屏幕 px   ｜   角色画布 32×32（有效轮廓 19×31，含 1px 描边）"
        "   ｜   场景逻辑 360×640   ｜   2026-12-24",
        font=f_cn(14),
        fill=MUTED,
    )
    d.line([(M, 118), (W - M, 118)], fill=LINE, width=1)

    # ---- swatch grid 8×2 ----
    cols, gap = 8, 10
    cw = (W - 2 * M - gap * (cols - 1)) // cols
    ch = 198
    top = 136
    swatch_rects: list[tuple[str, str, tuple[int, int, int, int]]] = []
    for i, (idx, cn, tok, hx, role) in enumerate(PALETTE):
        cx = M + (i % cols) * (cw + gap)
        cy = top + (i // cols) * (ch + gap)
        d.rounded_rectangle([cx, cy, cx + cw, cy + ch], radius=10, fill=PANEL, outline=LINE)
        sx, sy, sw, sh = cx + 8, cy + 8, cw - 16, 88
        d.rounded_rectangle([sx, sy, sx + sw, sy + sh], radius=8, fill=hx, outline=LINE)
        swatch_rects.append((idx, hx, (sx, sy, sx + sw, sy + sh)))
        d.text((cx + 10, cy + 104), idx, font=f_monob(15), fill=GOLD)
        d.text((cx + 32, cy + 104), cn, font=f_bd(15), fill=INK)
        d.text((cx + 10, cy + 126), hx.upper(), font=f_mono(14), fill=INK)
        d.text((cx + 10, cy + 146), tok, font=f_mono(11), fill=MUTED)
        y = cy + 162
        for ln in wrap(role, f_cn(11), cw - 20)[:2]:
            d.text((cx + 10, y), ln, font=f_cn(11), fill=MUTED)
            y += 14

    # ---- coverage panel (left) ----
    py = 136 + 2 * ch + gap + 18  # ≈ 546
    d.text((M, py), "类别覆盖自检", font=f_bd(18), fill=INK)
    d.text(
        (M + 122, py + 6),
        "4 肤色 · 4 发色 · 4 套服饰主/暗 · 共用描边与点缀，合计恰好 16 色",
        font=f_cn(12),
        fill=MUTED,
    )

    def chip(x: int, y: int, hexes: list[str], label: str, note: str = "") -> int:
        bw = 20
        n = len(hexes)
        w = 8 + n * (bw + 2) + 8 + int(d.textlength(label, font=f_cn(12))) + 8
        if note:
            w += int(d.textlength(note, font=f_cn(11))) + 6
        d.rounded_rectangle([x, y, x + w, y + 30], radius=6, fill=PANEL, outline=LINE)
        for j, hx in enumerate(hexes):
            bx = x + 8 + j * (bw + 2)
            d.rectangle([bx, y + 5, bx + bw - 1, y + 24], fill=hx, outline=LINE)
        tx = x + 8 + n * (bw + 2) + 5
        d.text((tx, y + 6), label, font=f_cn(12), fill=INK)
        if note:
            nx = tx + int(d.textlength(label, font=f_cn(12))) + 6
            d.text((nx, y + 8), note, font=f_cn(11), fill=MUTED)
        return w

    rows = [
        ("肤色 · 种族", [(["#F0C08A"], "人类", "#03"), (["#F4E0C8"], "精灵", "#02"),
                        (["#E2A675"], "矮人", "#04"), (["#9CBB72"], "兽人", "#05")]),
        ("发色 · 发型", [(["#7A4A24"], "短发·栗棕", "#06"), (["#1F1A24"], "长发·墨黑", "#01"),
                        (["#CFD3DC"], "马尾·银灰", "#07"), (["#E0C04A"], "圆寸·麦金", "#08")]),
        ("服饰 主 / 暗", [(["#5B7F4A", "#3F5C34"], "布衣", "#09/#10"), (["#96603A", "#6D4426"], "皮甲", "#11/#12"),
                          (["#6A58A0", "#463A70"], "法袍", "#13/#14"), (["#CFD3DC", "#69727E"], "轻铠", "#07/#15")]),
        ("共用色角色", [(["#1F1A24"], "描边 · 眼", "#01"), (["#CFD3DC"], "剑刃 · 金属", "#07"),
                        (["#E0C04A"], "金饰", "#08"), (["#F4E0C8"], "獠牙 · 弓弦", "#02"),
                        (["#7FD6FF"], "法珠 · 魔法", "#16")]),
    ]
    ry = py + 36
    for label, items in rows:
        d.text((M, ry + 6), label, font=f_bd(13), fill=GOLD)
        x = M + 104
        for hexes, text, note in items:
            x += chip(x, ry, hexes, text, note) + 8
        ry += 40

    # ---- design draft remap preview (right panel) ----
    rx = 900
    rw = W - M - rx
    d.rounded_rectangle([rx, py - 4, rx + rw, H - 46], radius=10, fill=PANEL, outline=LINE)
    d.text((rx + 14, py + 6), "用户设计稿 19×31 → 16 色归并", font=f_bd(13), fill=INK)
    d.text((rx + 14, py + 26), "×5 像素预览（最近色/语义归并）", font=f_cn(11), fill=MUTED)

    rows_d = DESIGN_DRAFT_REMAP
    assert len(rows_d) == 31 and all(len(r) == 19 for r in rows_d), "DESIGN_DRAFT_REMAP 必须是 31×19"
    scale = 5
    px_im = Image.new("RGBA", (19, 31), (0, 0, 0, 0))
    for y, row in enumerate(rows_d):
        for x, chh in enumerate(row):
            if chh == ".":
                continue
            hx = PALETTE[int(chh, 16)][3]
            px_im.putpixel((x, y), tuple(int(hx[i : i + 2], 16) for i in (1, 3, 5)) + (255,))
    big = px_im.resize((19 * scale, 31 * scale), Image.NEAREST)
    bx = rx + (rw - big.width) // 2
    by = py + 52
    d.rectangle([bx - 6, by - 6, bx + big.width + 5, by + big.height + 5], fill="#14121A", outline=LINE)
    img.paste(big, (bx, by), big)
    d.text((rx + 14, by + big.height + 14), "归并仅用本 16 色；原稿暖灰/暖棕为最接近匹配，", font=f_cn(11), fill=MUTED)
    d.text((rx + 14, by + big.height + 30), "Q1 已裁决：接受该保真度，保持 16 色。", font=f_cn(11), fill=MUTED)

    # ---- footer ----
    d.line([(M, H - 36), (W - M, H - 36)], fill=LINE, width=1)
    d.text(
        (M, H - 28),
        "生成：docs/art/tools/build_palette.py（数据源 = docs/art/style-guide.md 色板表）"
        "    ｜    许可：项目自制原创    ｜    状态：v1.0 已审核通过（2026-12-24）",
        font=f_cn(11),
        fill=MUTED,
    )

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    img.save(OUT, "PNG", optimize=True)

    # ---- self check: 每个色块中心像素必须等于登记 hex ----
    chk = Image.open(OUT).convert("RGB")
    ok = 0
    for idx, hx, (x0, y0, x1, y1) in swatch_rects:
        got = chk.getpixel(((x0 + x1) // 2, (y0 + y1) // 2))
        want = tuple(int(hx[i : i + 2], 16) for i in (1, 3, 5))
        if got != want:
            print(f"FAIL swatch {idx}: got #{got[0]:02X}{got[1]:02X}{got[2]:02X} want {hx}")
            return 1
        ok += 1
    print(f"palette.png written: {OUT} ({os.path.getsize(OUT)} bytes), {W}x{H}, swatch self-check {ok}/16 OK")
    return 0


if __name__ == "__main__":
    sys.exit(main())
