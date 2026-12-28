#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""P-12 asset assertions (reproducible, no network):
- kit.json <-> PNG sizes / @2x strict nearest neighbour
- RGBA alpha only 0/255; vector UI colors subset of docs/art/p12/palette-p12.json
- 9-slice: stretch-direction edge strips & centre are constant along stretch axis
- divider: x=0 / x=191 seam columns identical (seamless repeat-x)
- loading-bg: 540x980, alpha 255, cleaned floor band contains only repaint-palette colors,
  no reference baked-UI colors remain below y=712
- .pxo: reopen zip, layers composite back to the PNG pixel-exactly
Run from repo root: python docs/art/p12/verify_assets.py
"""
import json, sys, zipfile
from pathlib import Path

import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[3]
UI = REPO / "src/assets/ui"
P12 = REPO / "docs/art/p12"
KIT = json.loads((UI / "waiting/kit.json").read_text(encoding="utf-8"))
PAL = json.loads((P12 / "palette-p12.json").read_text(encoding="utf-8"))

# repaint palette used by loading-bg floor (wood0..6 + gold1 accent)
WOOD = {"#211412", "#3A211D", "#4A2B22", "#5A3428", "#6C3F2E", "#7C4A36", "#8C563E", "#8A5126"}
# reference baked UI colors that must not survive in the cleaned bottom band
BANNED = {"#2654A1", "#2C5AB2", "#F8D965", "#F9C987", "#E5A647"}
# colors surviving in bottom band must stay inside repaint/gold-frame palette
BOTTOM_OK = WOOD | {"#070B18", "#0E1428", "#141C34", "#3A2114", "#B8742C", "#D99A3A", "#E3A947", "#F7C55C", "#FFE08A", "#FFF3C4"}

errors = []
def check(cond, msg):
    if not cond:
        errors.append(msg)

def load(rel):
    return np.asarray(Image.open(UI / rel).convert("RGBA"))

def hexset(arr):
    return {"#%02X%02X%02X" % tuple(c) for c in arr[:, :3].tolist()}

assets = KIT["assets"]
ids = {a["id"] for a in assets}
expected = {"loading-bg", "bar-frame", "bar-fill", "btn-blue-gold", "guild-crest",
            "panel-frame", "avatar-frame", "divider", "icon-scroll", "icon-shield"}
check(ids == expected, f"kit ids mismatch: {sorted(ids ^ expected)}")
check(KIT.get("scale2xSuffix") == "@2x", "scale2xSuffix must be @2x")

# every png in waiting/profile is declared in kit (and vice versa)
declared = set()
for a in assets:
    declared.add(a["file"])
    if a.get("at2x"):
        declared.add(a["at2x"]["file"])
for d in ("waiting", "profile"):
    for p in (UI / d).glob("*.png"):
        rel = f"{d}/{p.name}"
        check(rel in declared, f"undeclared PNG: {rel}")

vec_colors = set(PAL["vectorAssetColors"])
vec_files = 0
slices_checked = 0
for a in assets:
    rel = a["file"]
    a1 = load(rel)
    h, w = a1.shape[:2]
    check((w, h) == (a["w"], a["h"]), f"{rel}: size {w}x{h} != kit {a['w']}x{a['h']}")
    check(set(np.unique(a1[..., 3]).tolist()) <= {0, 255}, f"{rel}: alpha not 0/255")
    # @2x strict 2x nearest
    if a.get("at2x"):
        info = a["at2x"]
        p2 = UI / info["file"]
        check(p2.exists(), f"missing {info['file']}")
        if p2.exists():
            a2 = load(info["file"])
            check(a2.shape[:2] == (h * 2, w * 2), f"{info['file']}: not 2x size")
            check(np.array_equal(a2, np.repeat(np.repeat(a1, 2, 0), 2, 1)), f"{info['file']}: not strict nearest 2x")
            check((info["w"], info["h"]) == (w * 2, h * 2), f"{info['file']}: kit dims")
            sl = a.get("slice")
            if sl is not None:
                check(info["slice"] == sl * 2, f"{info['file']}: slice2x should be {sl * 2}")
    else:
        check(a["id"] == "loading-bg", f"{a['id']}: missing at2x")
    # vector color subset
    if a["id"] != "loading-bg":
        vec_files += 1
        used = hexset(a1[a1[..., 3] > 0])
        extra = used - vec_colors
        check(not extra, f"{rel}: colors outside palette: {sorted(extra)}")
    # 9-slice checks (1x and @2x)
    sl = a.get("slice")
    if sl is not None:
        check(isinstance(sl, int), f"{rel}: slice not int")
        for f, arr, s in ((rel, a1, sl), (a["at2x"]["file"], load(a["at2x"]["file"]), sl * 2)):
            H, W = arr.shape[:2]
            top, bot = arr[:s, s:W - s], arr[H - s:, s:W - s]
            left, right = arr[s:H - s, :s], arr[s:H - s, W - s:]
            center = arr[s:H - s, s:W - s]
            def const_cols(x):
                return all(np.array_equal(x[:, i], x[:, 0]) for i in range(x.shape[1]))
            def const_rows(x):
                return all(np.array_equal(x[i, :], x[0, :]) for i in range(x.shape[0]))
            # stretch along x for bars (horizontal only), both axes for panel/btn/avatar
            check(const_cols(top) and const_cols(bot) and const_cols(center), f"{f}: x-slice strips not constant")
            if a["id"] in ("panel-frame", "btn-blue-gold", "avatar-frame"):
                check(const_rows(left) and const_rows(right) and const_rows(center), f"{f}: y-slice strips not constant")
            slices_checked += 1
            # corner caps non-empty
            check(arr[:s, :s, 3].max() > 0 and arr[:s, W - s:, 3].max() > 0, f"{f}: empty corner cap")

# divider seam
d1 = load("profile/divider.png")
check(np.array_equal(d1[:, 0], d1[:, -1]), "divider: x=0 vs x=191 seam mismatch")
d2 = load("profile/divider@2x.png")
check(np.array_equal(d2[:, 0], d2[:, -1]), "divider@2x: seam mismatch")

# loading-bg
lb = load("waiting/loading-bg.png")
check(lb.shape[:2] == (980, 540), "loading-bg: must be 540x980")
check((lb[..., 3] == 255).all(), "loading-bg: alpha must be all 255")
clean = lb[730:950, 40:500]
used_clean = hexset(clean.reshape(-1, 4))
check(used_clean <= WOOD, f"loading-bg: repaint floor has non-wood colors {sorted(used_clean - WOOD)}")
bottom = lb[712:, :, :3].reshape(-1, 3)
used_bottom = {"#%02X%02X%02X" % tuple(c) for c in bottom.tolist()}
check(not (used_bottom & BANNED), f"loading-bg: banned reference UI colors survive {sorted(used_bottom & BANNED)}")
check(used_bottom <= BOTTOM_OK, f"loading-bg: unexpected colors below y=712 {sorted(used_bottom - BOTTOM_OK)}")

# pxo round-trip (zip structure + layer composite == PNG)
pxo_checked = 0
for a in assets:
    pxo = P12 / f"{a['id']}.pxo"
    check(pxo.exists(), f"missing pxo {pxo.name}")
    if not pxo.exists():
        continue
    with zipfile.ZipFile(pxo) as z:
        data = json.loads(z.read("data.json"))
        check((data["size_x"], data["size_y"]) == (a["w"], a["h"]), f"{pxo.name}: data.json size mismatch")
        check(z.read("mimetype") == b"application/x-pixelorama", f"{pxo.name}: mimetype")
        check("preview.png" in z.namelist(), f"{pxo.name}: preview missing")
        n = len(data["layers"])
        check(n >= 1, f"{pxo.name}: no layers")
        comp = np.zeros((a["h"], a["w"], 4), np.uint8)
        for li in range(1, n + 1):
            raw = z.read(f"image_data/frames/1/layer_{li}")
            check(len(raw) == a["w"] * a["h"] * 4, f"{pxo.name}: layer_{li} size")
            lay = np.frombuffer(raw, np.uint8).reshape(a["h"], a["w"], 4)
            m = lay[..., 3] > 0
            comp[m] = lay[m]
            check(z.read(f"image_data/frames/1/indices_layer_{li}") == bytes(a["w"] * a["h"]), f"{pxo.name}: indices_{li}")
        check(np.array_equal(comp, load(a["file"])), f"{pxo.name}: layers do not composite back to PNG")
        pxo_checked += 1

if errors:
    print("P-12 verify_assets: FAIL")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"P-12 verify_assets: PASS — {len(assets)} assets (9 with @2x, loading-bg 1x-only), {vec_files} vector assets colors subset ({len(vec_colors)} palette), "
      f"{slices_checked} slice renders checked, divider seam OK, loading-bg clean band OK, {pxo_checked} .pxo round-trip OK")
