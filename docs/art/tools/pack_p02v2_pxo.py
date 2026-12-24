"""Pack 40x56 layered PNGs into a Pixelorama v1.2.5 .pxo (pxo_version 8) container."""
import io, json, os, sys, zipfile
from PIL import Image
import numpy as np


def build_pxo(layer_pngs, out_path, name="sprite"):
    """layer_pngs: list of (layer_name, PIL RGBA image), bottom -> top."""
    w, h = layer_pngs[0][1].size
    layers = []
    for lname, _ in layer_pngs:
        layers.append({
            "name": lname, "visible": True, "locked": False, "blend_mode": 0,
            "clipping_mask": False, "opacity": 1.0, "ui_color": "(0, 0, 0, 0)",
            "use_cel_image_for_effects": True, "parent": -1, "effects": [],
            "animated_params": "{}", "metadata": {}, "type": 0, "new_cels_linked": False,
        })
    cels = [{"opacity": 1, "z_index": 0, "ui_color": "(0, 0, 0, 0)", "offset": "(0, 0)", "metadata": {}}
            for _ in layer_pngs]
    data = {
        "pixelorama_version": "1.2.5", "pxo_version": 8,
        "size_x": w, "size_y": h, "color_mode": 5,
        "tile_mode_x_basis_x": w, "tile_mode_x_basis_y": 0,
        "tile_mode_y_basis_x": 0, "tile_mode_y_basis_y": h,
        "layers": layers, "next_keyframe_id": 0,
        "tags": [], "guides": [],
        "symmetry_points": [w // 2, h // 2, "(0, 0)", "(0, 0)"],
        "frames": [{"cels": cels, "duration": 1.0, "metadata": {}}],
        "current_frame": 0, "current_layer": len(layers) - 1,
        "brushes": [], "palettes": [], "project_current_palette_name": "",
        "reference_images": [], "tilesets": [], "vanishing_points": [],
        "fps": 12.0, "include_blended_images": False,
        "license": "Original redraw for Adventurer-Guild-Pixel-Front (P-02 v2)",
        "user_data": "", "author_display_name": "", "author_real_name": "",
        "author_contact": "", "author_company": "", "metadata": {},
    }
    # composite for preview
    comp = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    for _, im in layer_pngs:
        comp.alpha_composite(im.convert("RGBA"))
    scale = 256 / max(w, h)
    prev = comp.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.NEAREST)
    buf = io.BytesIO(); prev.save(buf, "PNG")

    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("data.json", json.dumps(data, ensure_ascii=False, separators=(",", ":")))
        z.writestr("mimetype", "application/x-pixelorama")
        z.writestr("preview.png", buf.getvalue())
        for i, (_, im) in enumerate(layer_pngs, start=1):
            arr = np.asarray(im.convert("RGBA"), dtype=np.uint8)
            assert arr.shape == (h, w, 4)
            z.writestr(f"image_data/frames/1/layer_{i}", arr.tobytes())
            z.writestr(f"image_data/frames/1/indices_layer_{i}", bytes(w * h))
    return out_path


if __name__ == "__main__":
    base = sys.argv[1]
    out = sys.argv[2]
    names = ["line", "base", "shade", "hi", "prop"]
    lnames = ["线稿", "底色", "阴影", "高光", "道具"]
    for stem in ["p02v2_sample-a_human-adventurer", "p02v2_sample-b_blue-knight"]:
        lp = []
        for n, ln in zip(names, lnames):
            im = Image.open(os.path.join(base, f"{stem}_{n}.png")).convert("RGBA")
            lp.append((ln, im))
        build_pxo(lp, os.path.join(out, stem + ".pxo"), stem)
        print("wrote", os.path.join(out, stem + ".pxo"))
