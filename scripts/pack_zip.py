#!/usr/bin/env python3
"""把 vite build 的 dist/ 打成小红书小工具上传 zip（index.html 在 zip 根目录），并跑本地审计。

用法: python scripts/pack_zip.py
"""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
RELEASE = ROOT / "release"
PREFIX = "adventurer-guild-pixel-front"


def main() -> int:
    if not (DIST / "index.html").is_file():
        print("ERROR: dist/index.html 不存在，先运行 pnpm build")
        return 2
    manifest = json.loads((DIST / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    RELEASE.mkdir(exist_ok=True)
    out = RELEASE / f"{PREFIX}-{version}.zip"
    files = sorted(p for p in DIST.rglob("*") if p.is_file())
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in files:
            zf.write(p, p.relative_to(DIST).as_posix())
    data = out.read_bytes()
    print(f"zip: {out}", flush=True)
    print(f"size: {len(data):,} B   sha256: {hashlib.sha256(data).hexdigest()}", flush=True)
    for p in files:
        print(f"  {p.relative_to(DIST).as_posix():<20} {p.stat().st_size:>8,} B")
    print()
    audit = ROOT / "scripts" / "audit_zip.py"
    return subprocess.call([sys.executable, str(audit), str(out)])


if __name__ == "__main__":
    raise SystemExit(main())
