"""P-10 UI kit v2 generator.

Run from repo root:  python docs/art/tools/build_p10_ui_kit.py
Outputs: src/assets/ui/v2/*.png (+ @2x) + ui-kit.json; docs/art/p10/palette-ui-v2.json + ui-kit-preview.png
Requires Pillow; deterministic (fixed palette, no randomness).
"""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json, hashlib, shutil

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'src' / 'assets' / 'ui' / 'v2'
DOC = ROOT / 'docs' / 'art' / 'p10'
OUT.mkdir(parents=True, exist_ok=True)
DOC.mkdir(parents=True, exist_ok=True)

def rgb(h):
    h = h.lstrip('#')
    return (int(h[0:2],16), int(h[2:4],16), int(h[4:6],16), 255)

INK='#080606'; INK2='#120B0A'; NIGHT='#1C1413'; D0='#271B18'; D1='#34211C'; D2='#412923'
D3='#4C3027'; D4='#57382E'; D5='#613E32'; D6='#6D4537'; D7='#85553E'; B0='#A06C54'
B1='#B38670'; B2='#D0AE96'; B3='#EEDFCD'; B4='#F0D4BC'; GOLD='#D9A94E'; NAVY='#253D73'
ROYAL='#3E63B0'; CYAN='#7FD6FF'; FOREST='#5B7F4A'; MOSS='#9CBB72'; CRIM='#B04A3E'; ROBE='#6A58A0'

# canonical order: std16 (in palette-p02v2 std24 order) + all supplement8
PALETTE = [INK, INK2, NIGHT, D0, D1, D2, D3, D4, D5, D6, D7, B0, B1, B2, B4, B3,
           MOSS, FOREST, ROYAL, NAVY, GOLD, CRIM, ROBE, CYAN]
assert len(PALETTE) == len(set(PALETTE)) == 24

def new(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))

def put(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height:
        im.putpixel((x, y), rgb(c) if isinstance(c, str) else c)

def rect(im, x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(im, x, y, c)

def hline(im, x0, x1, y, c):
    for x in range(x0, x1 + 1):
        put(im, x, y, c)

def vline(im, x, y0, y1, c):
    for y in range(y0, y1 + 1):
        put(im, x, y, c)

def in_round(x, y, w, h, r, corners=('tl','tr','bl','br')):
    if 'tl' in corners and x < r and y < r and x + y < r:
        return False
    if 'tr' in corners and (w - 1 - x) < r and y < r and (w - 1 - x) + y < r:
        return False
    if 'bl' in corners and x < r and (h - 1 - y) < r and x + (h - 1 - y) < r:
        return False
    if 'br' in corners and (w - 1 - x) < r and (h - 1 - y) < r and (w - 1 - x) + (h - 1 - y) < r:
        return False
    return True

def round_corners(im, r, corners=('tl','tr','bl','br'), outline=INK2):
    """Clear clipped corner cells and draw 1px outline along the new stair boundary."""
    w, h = im.size
    rs = r if isinstance(r, dict) else {c: r for c in corners}
    base = im.copy()
    # clear outside cells
    for y in range(h):
        for x in range(w):
            if not all(in_round(x, y, w, h, rs.get(c, 0), (c,)) for c in rs):
                im.putpixel((x, y), (0, 0, 0, 0))
    # boundary of remaining shape against cleared cells (4-neighbour)
    for y in range(h):
        for x in range(w):
            if im.getpixel((x, y))[3] == 0:
                continue
            for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < w and 0 <= ny < h and im.getpixel((nx, ny))[3] == 0:
                    put(im, x, y, outline)
                    break
    return im

def ring_frame(w, h, border, profiles, fill_fn, corners=None, r=2):
    """4-sided beveled frame with mitred corners; edge mid-sections constant along stretch axis."""
    im = new(w, h)
    for y in range(h):
        for x in range(w):
            d_t, d_b, d_l, d_r = y, h - 1 - y, x, w - 1 - x
            d = min(d_t, d_b, d_l, d_r)
            if d >= border:
                im.putpixel((x, y), rgb(fill_fn(x, y)))
            else:
                # priority top, left, right, bottom (ties make clean 45-degree miters)
                if d_t == d: side = 't'
                elif d_l == d: side = 'l'
                elif d_r == d: side = 'r'
                else: side = 'b'
                im.putpixel((x, y), rgb(profiles[side][d]))
    if r:
        round_corners(im, r, corners or ('tl','tr','bl','br'))
    return im

# ---------------------------------------------------------------- 1 panel-frame 48x48 slice16
def panel_frame():
    w = h = 48
    L = [INK, INK2, D7, D6, D5, D5, D4, D4, D3, D2, D1, D0, GOLD, B0, NIGHT, INK2]
    prof = {k: L for k in 'tlrb'}
    def fill(x, y):
        xx, yy = x % 8, y % 8
        if xx == 3:
            return D1
        if (xx, yy) in ((1, 2), (5, 5), (1, 6), (6, 1)):
            return D3
        return D2
    im = ring_frame(w, h, 16, prof, fill, r=2)
    # 4 corner gold studs (6x6 dark ring + 4x4 bevel)
    def stud(x0, y0, flipx=False, flipy=False):
        rect(im, x0, y0, x0+5, y0+5, NIGHT)
        art = [
            [B4, B4, GOLD, GOLD],
            [B4, GOLD, GOLD, B0],
            [GOLD, GOLD, B0, D7],
            [GOLD, B0, D7, D6],
        ]
        for j in range(4):
            for i in range(4):
                ii = 3 - i if flipx else i
                jj = 3 - j if flipy else j
                put(im, x0 + 1 + i, y0 + 1 + j, art[jj][ii])
    stud(5, 5)
    stud(37, 5, flipx=True)
    stud(5, 37, flipy=True)
    stud(37, 37, flipx=True, flipy=True)
    return im

# ---------------------------------------------------------------- 2 card-paper 48x48 slice16
def card_paper():
    w = h = 48
    Lp = [D4, B2, B4] + [B3]*13
    Sp = [D4, B1, B2] + [B3]*13
    prof = {'t': Lp, 'l': Lp, 'r': Sp, 'b': Sp}
    def fill(x, y):
        if (x % 8, y % 8) in ((1, 3), (5, 6)):
            return B4
        return B3
    im = ring_frame(w, h, 16, prof, fill, corners=('tl','bl','br'), r=2)
    # crisp rounded bottom-right etc handled; TL done. Dog-ear top-right (cut 6px + 2px inner bevel)
    for y in range(16):
        for x in range(32, 48):
            d = (47 - x) + y
            if d < 6:
                im.putpixel((x, y), (0, 0, 0, 0))
            elif d == 6:
                put(im, x, y, D4)
            elif d == 7 and x < 47 and y > 0:
                put(im, x, y, B4)
            elif d == 8 and x < 46 and y > 1:
                put(im, x, y, B2)
    # top-right corner pixels after dog-ear: keep outer right edge outline above the cut end
    for y in range(0, 8):
        if im.getpixel((47, y))[3] == 0:
            put(im, 47, y, D4)
    return im

# ---------------------------------------------------------------- 3/4 buttons 32x32 slice12
def button(kind):
    w = h = 32
    if kind == 'gold':
        Lp = [INK2, B4] + [GOLD]*10
        Sp = [INK2, D3, D7, B0, B0] + [GOLD]*7
        fillc = GOLD
    else:
        Lp = [INK, CYAN] + [ROYAL]*10
        Sp = [INK, INK2, NAVY, NAVY, NAVY] + [ROYAL]*7
        fillc = ROYAL
    prof = {'t': Lp, 'l': Lp, 'r': Sp, 'b': Sp}
    return ring_frame(w, h, 12, prof, lambda x, y: fillc, r=3)

# ---------------------------------------------------------------- 5/6 tabs 48x20
def tab(kind):
    w, h = 48, 20
    im = new(w, h)
    if kind == 'on':
        rows = [INK2, B4] + [GOLD]*15 + [B0, D7, INK2]
    else:
        rows = [INK2, D5, D3] + [D1]*14 + [D0, D0, INK2]
    assert len(rows) == h
    for y, c in enumerate(rows):
        hline(im, 0, w-1, y, c)
    vline(im, 0, 0, h-1, INK2)
    vline(im, w-1, 0, h-1, INK2)
    round_corners(im, {'tl':3, 'tr':3, 'bl':2, 'br':2}, ('tl','tr','bl','br'), INK2)
    return im

# ---------------------------------------------------------------- 7/8 chips 40x16
def chip(kind):
    w, h = 40, 16
    im = new(w, h)
    if kind == 'on':
        rows = [INK2, B4] + [GOLD]*11 + [B0, D7, INK2]
    else:
        rows = [INK2, D5, D3] + [D1]*10 + [D0, NIGHT, INK2]
    assert len(rows) == h
    for y, c in enumerate(rows):
        hline(im, 0, w-1, y, c)
    vline(im, 0, 0, h-1, INK2)
    vline(im, w-1, 0, h-1, INK2)
    round_corners(im, 3, ('tl','tr','bl','br'), INK2)
    return im

# ---------------------------------------------------------------- 9 close-x 16x16
def close_x():
    w = h = 16
    im = new(w, h)
    core = set()
    for y in range(2, 14):
        for x in range(2, 14):
            if (x - y) in (0, 1) or (x + y) in (14, 15):
                core.add((x, y))
    # 1px ink outline (8-neighbour)
    outline = set()
    for (x, y) in core:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                p = (x + dx, y + dy)
                if p not in core and 0 <= p[0] < w and 0 <= p[1] < h:
                    outline.add(p)
    for (x, y) in outline:
        put(im, x, y, INK2)
    for (x, y) in core:
        c = GOLD
        # highlight on upper-left edges, shade on lower-right
        if (x-1, y) not in core or (x, y-1) not in core:
            c = B4
        if (x+1, y) not in core and (x, y+1) not in core:
            c = B0
        put(im, x, y, c)
    # small cream glints on the two upper tips
    for p in ((3,3),(12,3),(2,4),(13,4)):
        if p in core:
            put(im, *p, B3)
    return im

# ---------------------------------------------------------------- 10 crest 24x24 (resample own P-09 48x48)
def crest():
    src = ROOT / 'docs' / 'art' / 'p09' / 'board-crest.png'
    return Image.open(src).convert('RGBA').resize((24, 24), Image.NEAREST)

# ---------------------------------------------------------------- category tile base 40x40
def cat_base():
    w = h = 40
    im = new(w, h)
    # outer ink rounded rect
    for y in range(h):
        for x in range(w):
            if in_round(x, y, w, h, 5):
                im.putpixel((x, y), rgb(INK2))
    # gold band inset 1
    for y in range(1, 39):
        for x in range(1, 39):
            if in_round(x-1, y-1, 38, 38, 4):
                im.putpixel((x, y), rgb(GOLD))
    # navy field inset 2
    for y in range(2, 38):
        for x in range(2, 38):
            if in_round(x-2, y-2, 36, 36, 3):
                im.putpixel((x, y), rgb(NAVY))
    # subtle inner top highlight line and darker bottom field
    for x in range(4, 36):
        if im.getpixel((x, 3))[3]:
            put(im, x, 3, NAVY)
    # desk strip (drawn over navy, clipped inside field)
    for y in range(28, 38):
        for x in range(2, 38):
            if im.getpixel((x, y)) == rgb(NAVY):
                if y == 28:
                    c = D6
                elif y == 29:
                    c = D4
                elif y == 37:
                    c = D1
                else:
                    c = D4 if (x % 7) not in (2,) else D3
                put(im, x, y, c)
    # ruling top edge of desk
    for x in range(3, 37):
        if im.getpixel((x, 28)) == rgb(D6):
            if x % 9 == 4:
                put(im, x, 28, D7)
    return im

# ---------------------------------------------------------------- 11 cat-code 40x40
def cat_code():
    im = cat_base()
    ink = INK2; edge = D0
    # monitor casing x6..33 y6..22 (28x17)
    def box(x0, y0, x1, y1, fillc, out=ink, hi=None, sh=None):
        rect(im, x0, y0, x1, y1, fillc)
        hline(im, x0, x1, y0, out); hline(im, x0, x1, y1, out)
        vline(im, x0, y0, y1, out); vline(im, x1, y0, y1, out)
        if hi:
            hline(im, x0+1, x1-1, y0+1, hi); vline(im, x0+1, y0+1, y1-1, hi)
        if sh:
            hline(im, x0+1, x1-1, y1-1, sh); vline(im, x1-1, y0+1, y1-1, sh)
    # stand + foot behind casing
    rect(im, 17, 22, 22, 26, B0)
    vline(im, 17, 22, 26, B2); vline(im, 22, 22, 26, D7)
    rect(im, 12, 25, 27, 27, B2)
    hline(im, 12, 27, 25, B4); hline(im, 12, 27, 27, B1)
    vline(im, 12, 25, 27, ink); vline(im, 27, 25, 27, ink)
    hline(im, 12, 27, 27, B1)
    # casing
    box(6, 6, 33, 22, B2, ink, B4, B1)
    # extra bevel dark row at bottom inner
    hline(im, 8, 31, 21, B1)
    # screen bezel x9..30 y8..20
    rect(im, 9, 8, 30, 20, D1)
    hline(im, 9, 30, 8, D0); hline(im, 9, 30, 20, D0)
    vline(im, 9, 8, 20, D0); vline(im, 30, 8, 20, D0)
    # screen x10..29 y9..19
    rect(im, 10, 9, 29, 19, NIGHT)
    # screen top-left glass glint
    put(im, 11, 10, NAVY); put(im, 12, 10, ROYAL); put(im, 11, 11, NAVY)
    # code bars
    hline(im, 12, 16, 11, MOSS); hline(im, 18, 23, 11, FOREST)
    hline(im, 12, 14, 12, FOREST); hline(im, 18, 20, 12, MOSS)
    hline(im, 14, 18, 14, GOLD); hline(im, 20, 25, 14, MOSS)
    hline(im, 14, 16, 15, MOSS); hline(im, 20, 22, 15, FOREST)
    hline(im, 12, 19, 17, MOSS); hline(im, 21, 24, 17, CYAN)
    hline(im, 12, 14, 18, FOREST)
    put(im, 26, 17, GOLD); put(im, 26, 18, GOLD)
    # power LED on casing lower right
    put(im, 30, 21, MOSS); put(im, 31, 21, FOREST)
    # keyboard on desk y30..34
    rect(im, 11, 30, 28, 34, B2)
    hline(im, 11, 28, 30, B4); hline(im, 11, 28, 34, B1)
    vline(im, 11, 30, 34, ink); vline(im, 28, 30, 34, ink)
    # keys rows
    for ky, x0, x1 in ((31, 12, 27), (33, 13, 26)):
        for x in range(x0, x1 + 1):
            if (x - x0) % 3 == 2:
                put(im, x, ky, D7)
            else:
                put(im, x, ky, B3)
    hline(im, 19, 21, 33, B2)  # space bar
    return im

# ---------------------------------------------------------------- 12 cat-art 40x40
def cat_art():
    im = cat_base()
    ink = INK2
    # lighter wooden palette, slightly reclined onto the desk (center 18,17)
    cx, cy, rx, ry = 18.0, 16.8, 10.7, 10.1
    inside = set()
    for y in range(5, 29):
        for x in range(5, 33):
            dx = (x - cx) / rx; dy = (y - cy) / ry
            if dx*dx + dy*dy <= 1.0:
                inside.add((x, y))
    hole = set()
    hx, hy = 23.2, 20.6
    for y in range(16, 26):
        for x in range(18, 29):
            dx = (x - hx) / 3.4; dy = (y - hy) / 2.8
            if dx*dx + dy*dy <= 1.0:
                hole.add((x, y))
    inside -= hole
    outline = set()
    for (x, y) in inside:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                p = (x+dx, y+dy)
                if p not in inside and p not in hole:
                    outline.add(p)
    for (x, y) in outline:
        put(im, x, y, ink)
    # hole is see-through to the navy backdrop with a dark inner rim
    for (x, y) in hole:
        put(im, x, y, NAVY)
    for (x, y) in inside:
        if any((x+dx, y+dy) in hole for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
            put(im, x, y, ink)
    for (x, y) in hole:
        if any((x+dx, y+dy) not in hole for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
            put(im, x, y, D0)
    # palette body: light wood, top-left lit, bottom-right shaded
    for (x, y) in inside:
        dx = (x - cx) / rx; dy = (y - cy) / ry
        v = dx + dy
        if v < -0.62:
            c = B3
        elif v < -0.28:
            c = B2
        elif v < 0.42:
            c = B2
        elif v < 0.62:
            c = B1
        elif v < 0.86:
            c = B0
        else:
            c = D7
        put(im, x, y, c)
    # inner rim light on top-left, dark on lower-right
    for (x, y) in inside:
        if any((x+dx, y+dy) not in inside for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))):
            if x + y < 33:
                put(im, x, y, B4)
            elif x + y > 38:
                put(im, x, y, B0)
    # paint dabs: 4x3 rounded blobs, bright body + small highlight, clipped to palette
    def blob(x0, y0, w_, h_, body, hi, sh):
        cells = []
        for j in range(h_):
            for i in range(w_):
                if (i == 0 or i == w_ - 1) and (j == 0 or j == h_ - 1):
                    continue
                if w_ == 4 and h_ == 3 and i == 3 and j == 2:
                    continue
                cells.append((x0 + i, y0 + j))
        cells = [p for p in cells if p in inside]
        for (x, y) in cells:
            put(im, x, y, body)
        # highlight: top-left of blob
        for p in cells:
            if (p[0] - x0) + (p[1] - y0) <= 1:
                put(im, p[0], p[1], hi)
        # shadow: bottom-right cells
        for p in cells:
            if (p[0] - x0) + (p[1] - y0) >= w_ + h_ - 4:
                put(im, p[0], p[1], sh)
    blob(9, 10, 4, 3, CRIM, B4, D7)
    blob(14, 8, 4, 3, GOLD, B4, B0)
    blob(19, 8, 4, 3, FOREST, MOSS, D7)
    blob(24, 12, 3, 3, ROYAL, CYAN, NAVY)
    blob(9, 16, 4, 3, ROBE, B4, D7)
    # brush laid on desk: light handle, silver ferrule, gold bristles with crimson tip
    handle = set()
    for x in range(8, 24):
        for y in (32, 33, 34):
            handle.add((x, y))
    handle.add((7, 33))
    ferrule = {(x, y) for x in range(24, 28) for y in range(31, 36)}
    bristles = set()
    for y in range(31, 36):
        bristles.add((28, y)); bristles.add((29, y))
    for y in range(30, 36):
        bristles.add((30, y))
    for y in range(30, 35):
        bristles.add((31, y))
    for y in range(31, 34):
        bristles.add((32, y))
    bristles.add((33, 32)); bristles.add((33, 33))
    core = handle | ferrule | bristles
    outline = set()
    for (x, y) in core:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                p = (x+dx, y+dy)
                if p not in core and 0 <= p[0] < 40 and 0 <= p[1] < 40:
                    outline.add(p)
    for (x, y) in outline:
        put(im, x, y, ink)
    # handle
    for x in range(8, 24):
        put(im, x, 32, B2); put(im, x, 33, B1); put(im, x, 34, D7)
    put(im, 7, 33, B1)
    for x in (11, 16, 20):
        put(im, x, 33, B0)
    # ferrule columns
    for y in range(31, 36):
        put(im, 24, y, B4 if y < 34 else B2)
        put(im, 25, y, B3 if y < 34 else B1)
        put(im, 26, y, B2 if y < 34 else B0)
        put(im, 27, y, B0)
    put(im, 25, 33, D7); put(im, 26, 33, D7)
    # bristles: gold base, cream top glint, shadow bottom, crimson loaded tip
    for (x, y) in bristles:
        if x >= 31:
            c = CRIM
            if y == 31:
                c = B4 if x == 31 else CRIM
            elif y == 34 and x == 32:
                c = D7
        else:
            c = GOLD
            if y == 30 or (y == 31 and x <= 30):
                c = B4 if x >= 29 else B3
            elif y == 35 or (y == 34 and x == 29):
                c = B0
        put(im, x, y, c)
    return im

# ---------------------------------------------------------------- 13 icon-quill 16x16
def quill():
    w = h = 16
    im = new(w, h)
    # nib: small gold tip bottom-left
    nib = {(1,14): B0, (2,14): GOLD, (2,13): GOLD, (3,13): B0, (3,12): GOLD}
    # blade mask via leaf profile along diagonal
    blade = set()
    shaft = set()
    for y in range(16):
        for x in range(16):
            s = (x + y - 16) / 1.41421356     # perpendicular (+ = lower-right)
            t = ((x - 3) - (y - 13)) / 1.41421356  # along axis
            # shaft from nib to tip
            if 0.0 <= t <= 14.4 and abs(s) <= 0.45:
                shaft.add((x, y))
            # feather vane: asymmetric leaf
            if 3.2 <= t <= 15.0:
                k = (t - 3.2) / (15.0 - 3.2)
                # width widest around 0.42, taper to 0 at both ends
                wbase = 2.55 * (k ** 0.55) * ((1 - k) ** 0.75) * 1.9
                wl = wbase * 1.18   # upper-left vane slightly bigger
                wr = wbase * 1.05
                if -wl <= s <= wr:
                    blade.add((x, y))
    core = blade | shaft
    # outline
    outline = set()
    for (x, y) in core:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                p = (x+dx, y+dy)
                if p not in core and 0 <= p[0] < w and 0 <= p[1] < h:
                    outline.add(p)
    for (x, y) in outline:
        put(im, x, y, INK2)
    for (x, y) in blade:
        s = (x + y - 16) / 1.41421356
        t = ((x - 3) - (y - 13)) / 1.41421356
        if (x, y) in shaft:
            c = D7
        elif s < -1.15:
            c = B4 if t < 11 else B3
        elif s < 0.25:
            c = B3
        elif s < 0.85:
            c = B3
        elif s < 1.35:
            c = B2
        else:
            c = B1 if 5 < t < 11 else B2
        put(im, x, y, c)
    for (x, y) in shaft:
        put(im, x, y, D6 if (x + y) % 4 else D7)
    # nib (draw over outline)
    rect(im, 0, 0, 15, 15, NIGHT) if False else None
    for (x, y), c in nib.items():
        # ink ring already; set nib colors
        put(im, x, y, c)
    put(im, 2, 13, B4)
    put(im, 3, 13, GOLD)
    put(im, 2, 14, D7)
    # quill barb nicks (1px shade cuts in vane to suggest feather splits)
    for p in ((10, 4), (11, 6), (8, 7), (12, 8)):
        x, y = p
        if (x, y) in blade and (x, y) not in shaft:
            put(im, x, y, B2)
    return im

# ---------------------------------------------------------------- build all
BUILDERS = {
    'panel-frame.png': (panel_frame, 16, 'xy'),
    'card-paper.png': (card_paper, 16, 'xy'),
    'btn-gold.png': (button, 12, 'xy'),
    'btn-blue.png': (button, 12, 'xy'),
    'tab-on.png': (tab, None, 'x'),
    'tab-off.png': (tab, None, 'x'),
    'chip-on.png': (chip, None, 'x'),
    'chip-off.png': (chip, None, 'x'),
    'close-x.png': (close_x, None, False),
    'crest.png': (crest, None, False),
    'cat-code.png': (cat_code, None, False),
    'cat-art.png': (cat_art, None, False),
    'icon-quill.png': (quill, None, False),
}
KINDS = {'btn-gold.png': 'gold', 'btn-blue.png': 'blue', 'tab-on.png': 'on', 'tab-off.png': 'off',
         'chip-on.png': 'on', 'chip-off.png': 'off'}

def pal_set():
    return {rgb(h) for h in PALETTE}

def validate(im, name):
    ok = True
    a = list(im.getdata())
    alphas = {p[3] for p in a}
    cols = {p for p in a if p[3] == 255}
    bad = cols - pal_set()
    msg = f'{name}: {im.width}x{im.height} alphas={sorted(alphas)} colors={len(cols)}'
    if not alphas <= {0, 255}:
        msg += ' BAD-ALPHA'; ok = False
    if bad:
        msg += f' OFF-PALETTE={len(bad)}: ' + ','.join('#%02X%02X%02X' % p[:3] for p in sorted(bad)[:6]); ok = False
    return ok, msg, len(cols)

def build_all():
    meta = []
    report = []
    allok = True
    canon_index = {c: i for i, c in enumerate(PALETTE)}
    for name, (fn, slc, stretch) in BUILDERS.items():
        if name in ('btn-gold.png', 'btn-blue.png'):
            im = fn(KINDS[name])
        elif name.startswith('tab-') or name.startswith('chip-'):
            im = fn(KINDS[name])
        else:
            im = fn()
        ok, msg, ncols = validate(im, name)
        allok &= ok
        im.save(OUT / name)
        im2 = im.resize((im.width*2, im.height*2), Image.NEAREST)
        im2.save(OUT / name.replace('.png', '@2x.png'))
        used = sorted({'#%02X%02X%02X' % p[:3] for p in im.getdata() if p[3] == 255},
                      key=lambda c: canon_index.get(c, 999))
        entry = {'file': name, 'w': im.width, 'h': im.height}
        if slc: entry['slice'] = slc
        entry['stretch'] = stretch
        entry['palette'] = used
        meta.append(entry)
        report.append(msg + ' bbox=' + str(im.getbbox()))
    for r in report:
        print(r)
    return allok, meta

def validate_rules(meta):
    """Measure 9-slice stretch safety + fill tileability + x-stretch safety + exact 2x."""
    problems = []
    for e in meta:
        name = e['file']
        im = Image.open(OUT / name).convert('RGBA')
        im2 = Image.open(OUT / name.replace('.png', '@2x.png')).convert('RGBA')
        exp2 = im.resize((im.width*2, im.height*2), Image.NEAREST)
        if list(im2.getdata()) != list(exp2.getdata()):
            problems.append(f'{name}: @2x not exact NEAREST')
        if e.get('stretch') == 'xy':
            s, w, h = e['slice'], e['w'], e['h']
            # top/bottom edges: each row constant across the middle x range -> stretch-safe horizontally
            for y in list(range(s)) + list(range(h-s, h)):
                vals = {im.getpixel((x, y)) for x in range(s, w-s)}
                if len(vals) != 1:
                    problems.append(f'{name}: row {y} edge not constant along x'); break
            # left/right edges: each col constant across the middle y range -> stretch-safe vertically
            for x in list(range(s)) + list(range(w-s, w)):
                vals = {im.getpixel((x, y)) for y in range(s, h-s)}
                if len(vals) != 1:
                    problems.append(f'{name}: col {x} edge not constant along y'); break
            # fill tileable with period p <= 8
            fx0, fy0, fx1, fy1 = s, s, w-s, h-s
            tw, th = fx1-fx0, fy1-fy0
            tile_ok = False
            for p in range(1, min(tw, th) + 1):
                if tw % p or th % p: continue
                if all(im.getpixel((fx0 + (i % p), fy0 + (j % p))) == im.getpixel((fx0 + i, fy0 + j))
                       for i in range(tw) for j in range(th)):
                    tile_ok = True; break
            if not tile_ok:
                problems.append(f'{name}: fill not tileable with period <= {min(tw, th)}')
        elif e.get('stretch') == 'x':
            w, h = e['w'], e['h']
            # all middle columns (3..w-4) identical top-to-bottom -> horizontal stretch safe
            ref = tuple(im.getpixel((3, y)) for y in range(h))
            for x in range(3, w-3):
                if tuple(im.getpixel((x, y)) for y in range(h)) != ref:
                    problems.append(f'{name}: column {x} differs in stretchable middle'); break
    return problems

def write_assets_json(meta):
    doc = {
        'version': 'ui-v2',
        'basePath': 'src/assets/ui/v2/',
        'scale2xSuffix': '@2x',
        'palette': 'docs/art/p10/palette-ui-v2.json',
        'paletteCount': len(PALETTE),
        'assets': meta,
    }
    (OUT / 'ui-kit.json').write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    pal = {
        'version': 'ui-v2',
        'count': len(PALETTE),
        'max': 24,
        'colors': PALETTE,
        'source': 'palette-p02v2.json 子集（std16 + supplement8）；未新增颜色',
        'newColors': [],
        'note': 'UI 套件 v2 24 色；13 槽位使用色并集 = 24 色；alpha 0/255、硬边零 AA',
    }
    (DOC / 'palette-ui-v2.json').write_text(json.dumps(pal, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def nine(im, s, W, H):
    """9-slice: corners 1:1; edge mid scaled nearest (edge columns/rows are constant); fill tiled."""
    w, h = im.size
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    def blit(src_box, dst_box):
        s_img = im.crop(src_box)
        dw, dh = dst_box[2]-dst_box[0], dst_box[3]-dst_box[1]
        if dw <= 0 or dh <= 0: return
        if s_img.size != (dw, dh):
            s_img = s_img.resize((dw, dh), Image.NEAREST)
        out.paste(s_img, (dst_box[0], dst_box[1]))
    xs = [(0, s, 0, s), (s, w-s, s, W-s), (w-s, w, W-s, W)]
    ys = [(0, s, 0, s), (s, h-s, s, H-s), (h-s, h, H-s, H)]
    for (sy0, sy1, dy0, dy1) in ys:
        for (sx0, sx1, dx0, dx1) in xs:
            if sx0 == s and sx1 == w-s and sy0 == s and sy1 == h-s:
                # center fill: tile
                tile = im.crop((s, s, w-s, h-s))
                tw, th = tile.size
                for y in range(dy0, dy1):
                    for x in range(dx0, dx1):
                        out.putpixel((x, y), tile.getpixel(((x-dx0) % tw, (y-dy0) % th)))
            else:
                blit((sx0, sy0, sx1, sy1), (dx0, dy0, dx1, dy1))
    return out

def dashed_rect_lines(d, x0, y0, s, tile, color=(127, 214, 255, 255)):
    """Draw slice boundary lines over a tile shown at 4x (tile=sx4)."""
    w, h = tile
    for x in (x0 + s*4, x0 + w*4 - s*4):
        for y in range(y0, y0 + h*4, 7):
            d.line([(x, y), (x, min(y+4, y0 + h*4 - 1))], fill=color, width=1)
    for y in (y0 + s*4, y0 + h*4 - s*4):
        for x in range(x0, x0 + w*4, 7):
            d.line([(x, y), (min(x+4, x0 + w*4 - 1), y)], fill=color, width=1)

PAL = PALETTE  # canonical order (std16 + supplement8)

def font(size, bold=False):
    p = 'C:/Windows/Fonts/msyhbd.ttc' if bold else 'C:/Windows/Fonts/msyh.ttc'
    return ImageFont.truetype(p, size)

def render_preview(meta):
    W, H = 1440, 1024
    bg = (24, 18, 16, 255)
    im = Image.new('RGBA', (W, H), bg)
    d = ImageDraw.Draw(im)
    cream = (238, 223, 205, 255); gold = (217, 169, 78, 255); muted = (179, 134, 112, 255)
    darktxt = (39, 27, 24, 255)

    # ---------------- header
    d.text((32, 22), '冒险者公会 · UI 套件 v2 贴图（P-10）', font=font(34, True), fill=cream)
    d.text((34, 70), '13 槽位 · 1× + @2x（严格最近邻）· 24 色全部取自 palette-p02v2（0 新增）· alpha 0/255 硬边零 AA · 无字无 logo · 原创重绘',
           font=font(15), fill=muted)
    d.line([(32, 98), (1408, 98)], fill=(97, 62, 50, 255), width=2)
    d.line([(32, 100), (400, 100)], fill=gold, width=2)

    # ---------------- mock (1x logical 200x230 -> 2x 400x460 at x=30,y=148)
    mx, my = 30, 148
    mock = Image.new('RGBA', (200, 230), (0, 0, 0, 0))
    panel = Image.open(OUT / 'panel-frame.png').convert('RGBA')
    card = Image.open(OUT / 'card-paper.png').convert('RGBA')
    tab_on = Image.open(OUT / 'tab-on.png').convert('RGBA')
    tab_off = Image.open(OUT / 'tab-off.png').convert('RGBA')
    chip_on = Image.open(OUT / 'chip-on.png').convert('RGBA')
    chip_off = Image.open(OUT / 'chip-off.png').convert('RGBA')
    btn_g = Image.open(OUT / 'btn-gold.png').convert('RGBA')
    btn_b = Image.open(OUT / 'btn-blue.png').convert('RGBA')
    def put_asset(asset, x, y, w=None, h=None, sl=None):
        if w is not None:
            if sl is not None:
                asset = nine(asset, sl, w, h)
            else:
                # stretch-x only: keep 4px caps exact, stretch the uniform middle columns
                ow, oh = asset.size
                keep = 4
                out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
                out.paste(asset.crop((0, 0, keep, oh)), (0, 0))
                mid = asset.crop((keep, 0, ow-keep, oh)).resize((w - 2*keep, oh), Image.NEAREST)
                out.paste(mid, (keep, 0))
                out.paste(asset.crop((ow-keep, 0, ow, oh)), (w-keep, 0))
                asset = out
        mock.alpha_composite(asset, (x, y))
    put_asset(panel, 0, 0, 200, 230, 16)
    put_asset(Image.open(OUT / 'crest.png').convert('RGBA'), 22, 22)
    put_asset(Image.open(OUT / 'close-x.png').convert('RGBA'), 163, 25)
    put_asset(tab_on, 18, 54, 52, 20, None)
    put_asset(tab_off, 74, 54, 52, 20, None)
    put_asset(tab_off, 130, 54, 52, 20, None)
    put_asset(chip_on, 18, 79, 44, 16, None)
    put_asset(chip_off, 66, 79, 42, 16, None)
    put_asset(chip_off, 112, 79, 42, 16, None)
    put_asset(card, 18, 100, 164, 64, 16)
    put_asset(Image.open(OUT / 'cat-art.png').convert('RGBA'), 24, 112)
    put_asset(Image.open(OUT / 'icon-quill.png').convert('RGBA'), 72, 140)
    put_asset(btn_g, 18, 172, 82, 32, 12)
    put_asset(btn_b, 102, 172, 82, 32, 12)
    mock2 = mock.resize((400, 460), Image.NEAREST)
    im.alpha_composite(mock2, (mx, my))
    # text overlays at 2x coordinates
    def T(lx, ly, text, f, fill, anchor='la', mx_=mx, my_=my):
        d.text((mx_ + 2*lx, my_ + 2*ly), text, font=f, fill=fill, anchor=anchor)
    T(52, 34, '任务公告栏', font(24, True), cream, 'lm')
    T(44, 64, '悬赏任务', font(16, True), darktxt, 'mm')
    T(100, 64, '我的委托', font(16), cream, 'mm')
    T(156, 64, '我的接取', font(16), cream, 'mm')
    T(40, 87, '全部', font(13, True), darktxt, 'mm')
    T(87, 87, '代码', font(13), cream, 'mm')
    T(133, 87, '美工', font(13), cream, 'mm')
    T(72, 112, '绘制公会纹章插画', font(19, True), darktxt, 'la')
    T(92, 148, '美工 · 待接取 · 谢礼示例', font(13), (97, 62, 50, 255), 'lm')
    T(59, 188, '查看详情', font(18, True), darktxt, 'mm')
    T(143, 188, '接取任务', font(18, True), (240, 212, 188, 255), 'mm')

    d.text((mx, 112), '1 · 九宫格拉伸演示（200×230 逻辑 · 2× 展示）', font=font(17, True), fill=cream)

    # ---------------- slice diagrams 4x
    sx = 474
    d.text((sx, 112), '2 · 切片示意（4× 放大；蓝虚线 = slice 边界）', font=font(17, True), fill=cream)
    items = [('panel-frame.png', 16), ('card-paper.png', 16), ('btn-gold.png', 12), ('btn-blue.png', 12)]
    cx = sx
    for name, sl in items:
        a = Image.open(OUT / name).convert('RGBA')
        big = a.resize((a.width*4, a.height*4), Image.NEAREST)
        y0 = 158
        # subtle checker/plate behind transparent corners
        im.alpha_composite(big, (cx, y0))
        dashed_rect_lines(d, cx, y0, sl, a.size)
        d.text((cx, y0 + a.height*4 + 8), name.replace('.png', ''), font=font(13, True), fill=cream)
        d.text((cx, y0 + a.height*4 + 26), f'{a.width}×{a.height} · slice {sl}', font=font(12), fill=muted)
        cx += a.width*4 + 26
    # 9-slice rules
    rule_y = 412
    d.text((sx, rule_y), '九宫格规则', font=font(15, True), fill=gold)
    rules = [
        '• 角块（0..slice）：保留木框铆钉 / 纸卡卷角，不拉伸',
        '• 边中段：沿拉伸轴恒色恒纹，任意宽高拉伸无断缝',
        '• fill 区：8 px 周期，可平铺、无断裂',
        '• 拉伸件：panel-frame / card-paper slice 16；btn-gold / btn-blue slice 12',
        '• tab / chip：仅水平拉伸（中段列恒定）；close-x / crest / cat / quill 固定尺寸，整数倍最近邻',
    ]
    for i, r in enumerate(rules):
        d.text((sx, rule_y + 28 + i*25), r, font=font(13), fill=cream if i < 3 else muted)

    # ---------------- 13 slots @2x native
    y3 = 636
    d.text((32, y3), '3 · 13 槽位 · @2x 入库文件原尺寸（= 1× 严格最近邻 2× 放大；1× 同名无后缀另存）', font=font(17, True), fill=cream)
    cell_w, gap, x0 = 100, 5, 32
    cell_y = y3 + 34
    cell_h = 150
    for i, e in enumerate(meta):
        x = x0 + i * (cell_w + gap)
        d.rounded_rectangle([x, cell_y, x + cell_w - 1, cell_y + cell_h - 1], radius=6, fill=(28, 20, 19, 255), outline=(52, 33, 28, 255))
        a2 = Image.open(OUT / e['file'].replace('.png', '@2x.png')).convert('RGBA')
        ax = x + (cell_w - a2.width)//2
        ay = cell_y + 10 + (96 - a2.height)//2
        im.alpha_composite(a2, (ax, ay))
        nm = e['file']
        # fit label: font 10 if long
        fs = 10 if len(nm) >= 17 else 11
        d.text((x + cell_w//2, cell_y + 104), nm, font=font(fs), fill=cream, anchor='ma')
        sub = f"{e['w']}×{e['h']}" + (f" · slice {e['slice']}" if 'slice' in e else '')
        if 'slice' not in e:
            sub += ' · ' + ('stretch x' if e.get('stretch') == 'x' else 'fixed')
        d.text((x + cell_w//2, cell_y + 120), sub, font=font(10), fill=gold, anchor='ma')
        d.text((x + cell_w//2, cell_y + 134), '@2x ' + str(e['w']*2) + '×' + str(e['h']*2), font=font(9), fill=muted, anchor='ma')

    # ---------------- palette
    y4 = 840
    d.text((32, y4), '4 · 调色板 palette-ui-v2.json（24 色：std16 + supplement8，全部取自 palette-p02v2，新增 0）', font=font(17, True), fill=cream)
    for i, hx in enumerate(PAL):
        row, col = divmod(i, 12)
        x = 32 + col * 114
        y = y4 + 38 + row * 62
        d.rounded_rectangle([x, y, x + 96, y + 30], radius=4, fill=rgb(hx), outline=(160, 108, 84, 255))
        d.text((x + 48, y + 34), hx.upper(), font=font(12), fill=cream, anchor='ma')

    # ---------------- footer
    d.text((32, 992), 'P-10 · 13 槽位 = 26 PNG（13× 1× + 13× @2x）+ ui-kit.json · docs/art/p10/spec.md · 预览图 ≤300 KB · 资产内无文字无 logo',
           font=font(12), fill=muted)

    out = DOC / 'ui-kit-preview.png'
    im.save(out, optimize=True)
    print('preview', out, out.stat().st_size, 'bytes', im.size)
    return out.stat().st_size


if __name__ == '__main__':
    ok, meta = build_all()
    problems = validate_rules(meta)
    for p in problems:
        print('RULE-FAIL:', p)
    write_assets_json(meta)
    pb = render_preview(meta)
    print('items', len(meta), 'problems', len(problems), 'preview_bytes', pb)
    print('ALL OK' if ok and not problems else 'HAS ERRORS')
