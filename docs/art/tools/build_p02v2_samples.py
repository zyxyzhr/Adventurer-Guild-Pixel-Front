"""Generate P-02 v2 sample sprites as true layered pixel grids (40x56)."""
import numpy as np
from PIL import Image, ImageDraw

W, H = 40, 56
PAL = {
    "ink": (0x1F, 0x1A, 0x24), "ivory": (0xF4, 0xE0, 0xC8), "sand": (0xF0, 0xC0, 0x8A),
    "tan": (0xE2, 0xA6, 0x75), "moss": (0x9C, 0xBB, 0x72), "chestnut": (0x7A, 0x4A, 0x24),
    "silver": (0xCF, 0xD3, 0xDC), "gold": (0xE0, 0xC0, 0x4A), "tunic": (0x5B, 0x7F, 0x4A),
    "tunicDark": (0x3F, 0x5C, 0x34), "leather": (0x96, 0x60, 0x3A), "leatherDark": (0x6D, 0x44, 0x26),
    "robe": (0x6A, 0x58, 0xA0), "robeDark": (0x46, 0x3A, 0x70), "plateDark": (0x69, 0x72, 0x7E),
    "spark": (0x7F, 0xD6, 0xFF),
    # P-02 v2 extension slots 17-32 (proposed character palette)
    "skinShade": (0xC9, 0x85, 0x5A), "skinLight": (0xF8, 0xD2, 0xA6), "hairShade": (0x3A, 0x2A, 0x22),
    "hairLight": (0x8B, 0x5A, 0x35), "hairBlond": (0xD9, 0xA9, 0x4E), "steelLight": (0xED, 0xF0, 0xF4),
    "steelMid": (0xA7, 0xB0, 0xBC), "steelDark": (0x4B, 0x55, 0x63), "blueRoyal": (0x3E, 0x63, 0xB0),
    "blueDeep": (0x25, 0x3D, 0x73), "crimson": (0xB0, 0x4A, 0x3E), "crimsonDark": (0x72, 0x2C, 0x28),
    "greenForest": (0x4F, 0x7A, 0x44), "purpleLight": (0x90, 0x7C, 0xC8), "teal": (0x3E, 0x8B, 0x86),
    "clothShade": (0xC9, 0xB8, 0xA0),
}
LAYERS = ["line", "base", "shade", "hi", "prop"]  # bottom -> top


class Sprite:
    def __init__(self):
        self.tok = np.full((H, W), None, dtype=object)
        self.lay = np.full((H, W), None, dtype=object)

    def _mask(self, shape, **kw):
        im = Image.new("L", (W, H), 0)
        d = ImageDraw.Draw(im)
        fn = getattr(d, shape)
        if shape in ("rectangle", "ellipse"):
            x0, y0, x1, y1 = kw["xy"]
            fn([(x0, y0), (x1, y1)], fill=255)
        else:
            fn(**kw, fill=255)
        return np.asarray(im) > 0

    def rect(self, x0, y0, x1, y1, tok, layer):
        self._paint(self._mask("rectangle", xy=[x0, y0, x1, y1]), tok, layer)

    def poly(self, pts, tok, layer):
        self._paint(self._mask("polygon", xy=pts), tok, layer)

    def ell(self, x0, y0, x1, y1, tok, layer):
        self._paint(self._mask("ellipse", xy=[x0, y0, x1, y1]), tok, layer)

    def px(self, pts, tok, layer):
        m = np.zeros((H, W), bool)
        for (x, y) in pts:
            if 0 <= x < W and 0 <= y < H:
                m[y, x] = True
        self._paint(m, tok, layer)

    def _paint(self, mask, tok, layer):
        self.tok[mask] = tok
        self.lay[mask] = layer

    def outline(self):
        occ = self.tok != None
        m = np.zeros((H, W), bool)
        m[1:, :] |= occ[:-1, :]; m[:-1, :] |= occ[1:, :]
        m[:, 1:] |= occ[:, :-1]; m[:, :-1] |= occ[:, 1:]
        edge = m & ~occ
        self.tok[edge] = "ink"
        self.lay[edge] = "line"
        # any ink already drawn belongs to line layer
        ink = (self.tok == "ink")
        self.lay[ink] = "line"

    def layer_img(self, layer):
        a = np.zeros((H, W, 4), dtype=np.uint8)
        m = (self.lay == layer) & (self.tok != None)
        for y, x in zip(*np.where(m)):
            a[y, x, :3] = PAL[self.tok[y, x]]
            a[y, x, 3] = 255
        return Image.fromarray(a, "RGBA")

    def comp_img(self):
        a = np.zeros((H, W, 4), dtype=np.uint8)
        m = self.tok != None
        for y, x in zip(*np.where(m)):
            a[y, x, :3] = PAL[self.tok[y, x]]
            a[y, x, 3] = 255
        return Image.fromarray(a, "RGBA")


def face_and_hair(s, hair_tok="chestnut", hair_shade="hairShade", hair_hi="hairLight", spiky=True):
    # back hair
    s.ell(8, 8, 31, 24, hair_tok, "base")
    s.rect(9, 6, 30, 12, hair_tok, "base")
    if spiky:
        s.poly([(11, 8), (12, 6), (15, 7)], hair_tok, "base")
        s.poly([(16, 6), (18, 6), (20, 7)], hair_tok, "base")
        s.poly([(21, 6), (24, 6), (25, 8)], hair_tok, "base")
        s.poly([(26, 8), (29, 6), (29, 10)], hair_tok, "base")
        s.poly([(6, 10), (9, 9), (9, 14), (7, 15)], hair_tok, "base")
        s.poly([(30, 11), (33, 10), (32, 15), (30, 16)], hair_tok, "base")
    # ears + face
    s.rect(9, 17, 11, 20, "sand", "base")
    s.rect(28, 17, 30, 20, "sand", "base")
    s.ell(11, 11, 28, 25, "sand", "base")
    s.ell(12, 16, 27, 26, "sand", "base")
    # jaw shade
    s.rect(25, 19, 28, 23, "tan", "shade")
    s.rect(13, 23, 25, 24, "tan", "shade")
    # fringe over forehead
    s.poly([(9, 11), (15, 11), (14, 16), (12, 18), (10, 15)], hair_tok, "base")
    s.poly([(13, 10), (20, 10), (18, 15), (15, 17), (14, 13)], hair_tok, "base")
    s.poly([(18, 10), (24, 10), (23, 15), (20, 16), (19, 12)], hair_tok, "base")
    s.poly([(22, 10), (30, 11), (30, 15), (27, 18), (26, 14), (24, 15)], hair_tok, "base")
    # hair shade & highlight streaks
    s.rect(10, 10, 12, 14, hair_shade, "shade")
    s.rect(16, 12, 19, 15, hair_shade, "shade")
    s.rect(25, 12, 28, 16, hair_shade, "shade")
    s.px([(13, 9), (14, 9), (15, 9), (21, 9), (22, 9), (16, 11), (17, 11), (26, 10), (27, 10)], hair_hi, "hi")
    # side locks
    s.poly([(8, 13), (10, 12), (11, 19), (9, 18)], hair_tok, "base")
    s.poly([(29, 12), (31, 13), (31, 18), (29, 19)], hair_tok, "base")
    s.px([(9, 14), (9, 15), (30, 14), (30, 16)], hair_shade, "shade")
    # eyes (big dark blocks), mouth
    s.rect(14, 17, 15, 21, "ink", "line")
    s.rect(24, 17, 25, 21, "ink", "line")
    s.px([(16, 17), (23, 17)], "tan", "shade")
    s.rect(19, 23, 20, 23, "ink", "line")
    # cheek lights
    s.px([(21, 20), (22, 20), (20, 21), (21, 21), (14, 22), (15, 22)], "skinLight", "hi")


def sprite_a():
    s = Sprite()
    face_and_hair(s)
    # neck
    s.rect(18, 25, 21, 27, "sand", "base")
    s.rect(20, 25, 21, 27, "tan", "shade")
    # shirt torso
    s.poly([(12, 26), (27, 26), (30, 29), (30, 38), (10, 38), (10, 29)], "ivory", "base")
    # v-neck
    s.poly([(18, 26), (21, 26), (20, 30)], "sand", "base")
    s.px([(20, 29), (21, 29)], "tan", "shade")
    # shirt side shading
    s.rect(10, 30, 11, 37, "clothShade", "shade")
    s.rect(28, 30, 29, 37, "clothShade", "shade")
    s.rect(15, 28, 16, 33, "clothShade", "shade")
    # short sleeves
    s.poly([(5, 29), (10, 27), (12, 32), (11, 35), (6, 34)], "ivory", "base")
    s.poly([(29, 27), (34, 29), (33, 34), (28, 35), (28, 32)], "ivory", "base")
    s.rect(6, 33, 11, 34, "clothShade", "shade")
    s.rect(28, 33, 33, 34, "clothShade", "shade")
    # forearms
    s.rect(6, 35, 10, 42, "sand", "base")
    s.rect(29, 35, 33, 42, "sand", "base")
    s.rect(9, 35, 10, 42, "tan", "shade")
    s.rect(29, 35, 30, 42, "tan", "shade")
    # fists
    s.ell(5, 41, 11, 46, "sand", "base")
    s.ell(28, 41, 34, 46, "sand", "base")
    s.px([(10, 42), (10, 43), (33, 42), (33, 43)], "tan", "shade")
    s.px([(7, 43), (8, 43), (30, 43), (31, 43)], "skinLight", "hi")
    # shirt tails (side flaps) over hips
    s.poly([(10, 37), (15, 37), (15, 44), (12, 45), (10, 43)], "ivory", "base")
    s.poly([(24, 37), (29, 37), (29, 43), (27, 45), (24, 44)], "ivory", "base")
    s.px([(13, 39), (14, 40), (15, 41), (12, 41), (25, 39), (26, 40), (27, 41), (28, 42)], "clothShade", "shade")
    # pants hips + legs
    s.rect(12, 39, 27, 45, "leather", "base")
    s.rect(12, 45, 18, 50, "leather", "base")
    s.rect(22, 45, 28, 50, "leather", "base")
    # pants shade / highlight
    s.rect(16, 43, 18, 50, "leatherDark", "shade")
    s.rect(22, 43, 24, 50, "leatherDark", "shade")
    s.rect(13, 45, 28, 45, "leatherDark", "shade")
    s.px([(12, 41), (13, 42), (13, 43), (12, 46), (13, 47), (23, 40), (24, 41), (25, 42)], "steelMid", "hi")
    # boots
    s.rect(10, 49, 19, 53, "leather", "base")
    s.rect(21, 49, 30, 53, "leather", "base")
    s.rect(10, 51, 19, 53, "leather", "base")
    s.rect(21, 51, 30, 53, "leather", "base")
    # cuffs
    s.rect(11, 48, 19, 50, "leatherDark", "shade")
    s.rect(21, 48, 29, 50, "leatherDark", "shade")
    # boot shade / sole / highlight
    s.rect(10, 53, 19, 53, "hairShade", "shade")
    s.rect(21, 53, 30, 53, "hairShade", "shade")
    s.rect(16, 50, 19, 53, "leatherDark", "shade")
    s.rect(21, 50, 24, 53, "leatherDark", "shade")
    s.px([(11, 50), (12, 50), (13, 50), (25, 50), (26, 50), (27, 50)], "hairLight", "hi")
    # propeller: braces (suspenders), bracers, belt, buckle
    s.poly([(13, 27), (15, 27), (16, 36), (14, 36)], "leatherDark", "prop")
    s.poly([(24, 27), (26, 27), (25, 36), (23, 36)], "leatherDark", "prop")
    s.px([(14, 28), (14, 29), (14, 30), (15, 31), (15, 32), (24, 28), (24, 29), (24, 30), (23, 31), (23, 32)], "leather", "prop")
    # shoulders strap studs
    s.px([(14, 27), (25, 27)], "gold", "prop")
    # belt
    s.rect(10, 36, 29, 38, "leatherDark", "prop")
    s.px([(11, 36), (12, 36), (13, 36), (27, 36), (28, 36)], "leather", "prop")
    # buckle 5x4
    s.rect(17, 35, 21, 38, "gold", "prop")
    s.rect(18, 36, 20, 37, "leatherDark", "prop")
    s.px([(17, 35), (18, 35)], "skinLight", "prop")  # buckle glint
    # bracers
    s.rect(6, 37, 10, 40, "leatherDark", "prop")
    s.rect(29, 37, 33, 40, "leatherDark", "prop")
    s.px([(7, 38), (8, 38), (9, 38), (30, 38), (31, 38), (32, 38)], "leather", "prop")
    s.px([(6, 37), (29, 37)], "leather", "prop")
    s.outline()
    return s


def sprite_b():
    s = Sprite()
    face_and_hair(s)
    # neck / blue scarf wrapped around chin
    s.rect(17, 24, 22, 28, "blueRoyal", "base")
    s.poly([(13, 24), (27, 24), (29, 28), (27, 32), (19, 34), (12, 32), (11, 28)], "blueRoyal", "base")
    s.poly([(13, 24), (18, 24), (17, 29), (12, 29)], "blueRoyal", "base")
    s.poly([(24, 24), (27, 24), (28, 28), (24, 31)], "blueRoyal", "base")
    # scarf shade
    s.poly([(13, 30), (19, 32), (26, 31), (27, 32), (19, 34), (12, 32)], "blueDeep", "shade")
    s.rect(23, 25, 26, 29, "blueDeep", "shade")
    s.rect(12, 28, 14, 30, "blueDeep", "shade")
    s.px([(16, 26), (17, 27), (20, 26), (21, 27), (24, 26)], "robe", "hi")
    # scarf clasp (gold)
    s.rect(19, 29, 21, 31, "gold", "prop")
    s.px([(20, 30)], "skinLight", "prop")
    # torso breastplate
    s.poly([(11, 28), (29, 28), (30, 34), (28, 39), (12, 39), (10, 34)], "blueRoyal", "base")
    # chest plate seam + shade
    s.rect(12, 33, 28, 34, "blueDeep", "shade")
    s.poly([(13, 31), (17, 33), (16, 38), (13, 38)], "blueDeep", "shade")
    s.px([(14, 39), (15, 39), (26, 39), (27, 39)], "blueDeep", "shade")
    # blue rim light
    s.px([(12, 29), (13, 29), (14, 29), (26, 29), (27, 29), (24, 30), (25, 30)], "robe", "hi")
    # white tabard / breeches
    s.poly([(13, 39), (27, 39), (27, 44), (22, 44), (21, 41), (19, 41), (18, 44), (13, 44)], "ivory", "base")
    s.rect(14, 44, 18, 49, "ivory", "base")
    s.rect(22, 44, 26, 49, "ivory", "base")
    s.rect(15, 43, 17, 49, "clothShade", "shade")
    s.rect(23, 43, 25, 49, "clothShade", "shade")
    s.rect(13, 43, 26, 44, "clothShade", "shade")
    s.px([(19, 39), (20, 39), (21, 40), (19, 40)], "clothShade", "shade")
    # blue skirt panels (tassets)
    s.poly([(9, 38), (13, 39), (14, 48), (10, 47)], "blueRoyal", "base")
    s.poly([(27, 39), (31, 38), (30, 47), (26, 48)], "blueRoyal", "base")
    s.poly([(10, 42), (12, 43), (12, 47), (10, 46)], "blueDeep", "shade")
    s.poly([(28, 43), (30, 42), (29, 46), (27, 47)], "blueDeep", "shade")
    s.px([(10, 39), (11, 39), (11, 40), (29, 39), (30, 39)], "robe", "hi")
    # boots
    s.rect(12, 49, 19, 53, "plateDark", "base")
    s.rect(21, 49, 28, 53, "plateDark", "base")
    s.rect(12, 51, 20, 53, "plateDark", "base")
    s.rect(20, 51, 28, 53, "plateDark", "base")
    s.rect(12, 53, 20, 53, "steelDark", "shade")
    s.rect(20, 53, 28, 53, "steelDark", "shade")
    s.rect(17, 50, 19, 53, "steelDark", "shade")
    s.rect(21, 50, 23, 53, "steelDark", "shade")
    s.px([(13, 50), (14, 50), (24, 50), (25, 50)], "steelMid", "hi")
    s.rect(12, 49, 19, 49, "steelDark", "shade")
    s.rect(21, 49, 28, 49, "steelDark", "shade")
    # left shoulder cap (viewer left)
    s.poly([(7, 28), (11, 27), (12, 33), (8, 34)], "blueRoyal", "base")
    s.poly([(8, 31), (12, 31), (12, 33), (8, 34)], "blueDeep", "shade")
    s.px([(8, 28), (9, 28), (10, 28)], "robe", "hi")
    # left arm (viewer left): blue sleeve + leather bracer + gloved hand
    s.rect(6, 32, 10, 37, "blueRoyal", "base")
    s.px([(7, 32), (8, 32), (9, 33)], "robe", "hi")
    s.rect(6, 36, 11, 42, "leather", "base")
    s.rect(9, 36, 11, 42, "leatherDark", "shade")
    s.px([(7, 37), (8, 37)], "hairLight", "hi")
    s.ell(6, 40, 12, 45, "leather", "base")
    s.px([(11, 41), (11, 42), (10, 44), (11, 44)], "leatherDark", "shade")
    s.px([(8, 42), (9, 42)], "hairLight", "hi")
    # right arm (viewer right): blue sleeve + leather vambrace + fist
    s.poly([(29, 33), (33, 33), (34, 39), (29, 39)], "blueRoyal", "base")
    s.rect(29, 38, 34, 42, "leather", "base")
    s.rect(29, 38, 31, 42, "leatherDark", "shade")
    s.px([(32, 39), (33, 39)], "hairLight", "hi")
    s.ell(28, 41, 34, 46, "sand", "base")
    s.px([(33, 42), (33, 43), (29, 44), (30, 44)], "tan", "shade")
    s.px([(30, 43), (31, 43)], "skinLight", "hi")
    # pauldron (layered steel plates) over right shoulder
    s.poly([(26, 26), (31, 25), (34, 28), (34, 33), (29, 34), (26, 31)], "steelMid", "base")
    s.poly([(27, 30), (34, 30), (34, 33), (29, 34), (27, 32)], "steelDark", "shade")
    s.poly([(28, 26), (31, 26), (33, 28), (32, 29), (29, 28)], "steelLight", "hi")
    s.poly([(27, 27), (26, 31), (27, 32), (28, 30), (28, 28)], "steelLight", "hi")
    s.px([(30, 30), (31, 30), (32, 31), (30, 31)], "steelLight", "hi")
    s.px([(29, 32), (30, 32), (31, 32)], "steelMid", "base")
    # belt (prop) + big gold buckle
    s.rect(11, 36, 29, 38, "leatherDark", "prop")
    s.px([(12, 36), (13, 36), (14, 36), (27, 36), (28, 36)], "leather", "prop")
    s.rect(18, 35, 22, 38, "gold", "prop")
    s.rect(19, 36, 21, 37, "leatherDark", "prop")
    s.px([(18, 35), (19, 35)], "skinLight", "prop")
    # diagonal chest strap (prop)
    s.poly([(12, 27), (15, 27), (27, 35), (24, 36)], "leather", "prop")
    s.poly([(12, 27), (13, 27), (25, 35), (24, 36)], "leatherDark", "prop")
    s.px([(16, 29), (17, 30), (18, 31), (19, 32), (27, 29), (27, 30)], "hairLight", "prop")
    s.px([(20, 31), (21, 32)], "gold", "prop")
    # sword (prop): pivot near gloved hand (9,41), blade down-left to tip (1,51)
    # grip up-right
    s.poly([(10, 40), (12, 37), (14, 38), (12, 42)], "leather", "prop")
    s.px([(11, 40), (12, 39), (13, 38)], "leatherDark", "prop")
    # crossguard: thin gold bar perpendicular to blade
    s.poly([(5, 38), (7, 36), (14, 43), (12, 45)], "gold", "prop")
    s.px([(6, 37), (7, 37), (8, 38), (9, 39), (10, 40)], "skinLight", "prop")
    s.px([(10, 42), (11, 43)], "leatherDark", "prop")
    # blade: wider, longer, down-left
    s.poly([(7, 41), (12, 43), (2, 52), (0, 50)], "steelMid", "prop")
    s.poly([(7, 41), (9, 42), (1, 50), (0, 49)], "steelLight", "prop")
    s.px([(3, 49), (2, 50), (4, 47), (5, 46)], "skinLight", "prop")
    s.px([(2, 51), (1, 51), (0, 50)], "steelDark", "prop")
    s.outline()
    return s


if __name__ == "__main__":
    import sys, os
    out = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(out, exist_ok=True)
    for name, fn in [("p02v2_sample-a_human-adventurer", sprite_a), ("p02v2_sample-b_blue-knight", sprite_b)]:
        s = fn()
        comp = s.comp_img()
        cols = {s.tok[y, x] for y, x in zip(*np.where(s.tok != None))}
        print(name, "colors", len(cols), sorted(cols))
        comp.save(os.path.join(out, name + ".png"))
        for lay in LAYERS:
            s.layer_img(lay).save(os.path.join(out, name + "_" + lay + ".png"))
        # preview 8x on dark
        bg = Image.new("RGBA", (W, H), (40, 42, 50, 255))
        bg.alpha_composite(comp)
        bg = bg.convert("RGB").resize((W * 8, H * 8), Image.NEAREST)
        bg.save(os.path.join(out, name + "_preview8x.png"))
