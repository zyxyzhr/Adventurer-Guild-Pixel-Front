#!/usr/bin/env python3
"""小红书小工具 zip 结构与合规审计（本地自检，不替代平台官方 audit_artifact.py）。

用法: python scripts/audit_zip.py <path-to.zip>

对照 minitool-zip-builder 的 zip-artifact-spec 自检清单：
- index.html 在 zip 根目录，且是唯一 html
- 只含允许的文件类型；无 node_modules / .git / *.map / 构建配置
- 大小：zip <= 2 MiB（目标）/ <= 10 MiB（硬上限）；解压 <= 30 MiB
- 文本文件：外链、禁用 API、内联脚本、行内事件、module 脚本扫描
- index.html：DOCTYPE / lang / charset / viewport / 相对路径 / 引用的资源都在包里
"""
from __future__ import annotations

import json
import re
import sys
import zipfile
from pathlib import PurePosixPath

ZIP_TARGET = 2 * 1024 * 1024
ZIP_HARD = 10 * 1024 * 1024
UNZIP_HARD = 30 * 1024 * 1024
TEXT_TOTAL_WARN = 5 * 1024 * 1024

ALLOWED_SUFFIXES = {
    ".html", ".css", ".js", ".png", ".jpg", ".jpeg",
    ".gif", ".webp", ".svg", ".woff", ".woff2", ".json",
}
TEXT_SUFFIXES = {".html", ".css", ".js", ".json"}
FORBIDDEN_PARTS = {"node_modules", ".git", "__MACOSX", ".DS_Store"}

BANNED_TEXT_RULES = [
    ("外部 http(s) 链接", r"https?://"),
    ("fetch 调用", r"\bfetch\s*\("),
    ("XMLHttpRequest", r"\bXMLHttpRequest\b"),
    ("WebSocket", r"\bWebSocket\b"),
    ("EventSource", r"\bEventSource\b"),
    ("eval 调用", r"(?<![.\w])eval\s*\("),
    ("new Function", r"\bnew\s+Function\s*\("),
    ("WebAssembly", r"\bWebAssembly\b"),
    ("iframe", r"<iframe\b"),
    ("window.open", r"\bwindow\.open\s*\("),
    ("localStorage", r"\blocalStorage\b"),
    ("indexedDB", r"\bindexedDB\b"),
    ("document.cookie", r"document\.cookie"),
    ("geolocation", r"\bgeolocation\b"),
    ("clipboard", r"\bclipboard\b"),
    ("new Worker", r"\bnew\s+Worker\b"),
    ("serviceWorker", r"\bserviceWorker\b"),
    ("type=module", r"""type\s*=\s*["']module["']"""),
    ("动态 import()", r"\bimport\s*\("),
    # T-010（PRD §9 补齐；不加 `new Image(`——本地图片解码合法，外链由 https 规则覆盖）
    ("prompt 弹窗", r"\bprompt\s*\("),
    ("a[download]", r"<a[^>]+download\b"),
    ("target=_blank", r"""target\s*=\s*["']_blank"""),
    ("location 跳转", r"location\s*\.\s*(href|assign|replace)"),
    ("传感器事件", r"DeviceMotionEvent|DeviceOrientationEvent|Accelerometer|Gyroscope"),
    ("document.write", r"document\.write\s*\("),
]

HTML_ONLY_RULES = [
    ("内联 <script>", r"<script(?![^>]*\bsrc\s*=)"),
    ("行内事件属性", r"""\son[a-z]+\s*=\s*["']"""),
    ("<base href>", r"<base\b"),
    ("自建 CSP meta", r"""http-equiv\s*=\s*["']content-security-policy["']"""),
]


def main() -> int:
    if len(sys.argv) != 2:
        print("Usage: python scripts/audit_zip.py <path-to.zip>")
        return 2
    path = sys.argv[1]
    errors: list[str] = []
    warnings: list[str] = []

    try:
        zf = zipfile.ZipFile(path)
    except (OSError, zipfile.BadZipFile) as exc:
        print(f"ERROR: cannot open zip: {exc}")
        return 2

    with zf:
        infos = [i for i in zf.infolist() if not i.is_dir()]
        names = [i.filename for i in infos]
        sizes = {i.filename: i.file_size for i in infos}
        total_unzipped = sum(sizes.values())

        size = os.path.getsize(path)
        if size > ZIP_HARD:
            errors.append(f"zip 超过硬上限 10 MiB: {size:,} B")
        elif size > ZIP_TARGET:
            errors.append(f"zip 超过目标上限 2 MiB: {size:,} B")
        if total_unzipped > UNZIP_HARD:
            errors.append(f"解压合计超过 30 MiB: {total_unzipped:,} B")

        # ---- 结构 ----
        if "index.html" not in names:
            errors.append("index.html 不在 zip 根目录")
        html_names = [n for n in names if n.lower().endswith(".html")]
        if len(html_names) != 1:
            errors.append(f"zip 内 html 文件应只有 1 个（实际 {len(html_names)}）: {html_names}")
        if "manifest.json" not in names:
            errors.append("manifest.json 不在 zip 根目录")

        text_total = 0
        text: dict[str, str] = {}
        for info in infos:
            n = info.filename
            p = PurePosixPath(n)
            if n.startswith("/") or ".." in p.parts:
                errors.append(f"非法路径: {n}")
            parts = set(p.parts)
            bad = parts & FORBIDDEN_PARTS
            if bad:
                errors.append(f"包含禁止文件: {n} ({sorted(bad)})")
            if p.suffix.lower() not in ALLOWED_SUFFIXES:
                errors.append(f"不支持的文件类型: {n}")
            if n.endswith(".map") or "vite.config" in n or "webpack.config" in n:
                errors.append(f"构建垃圾文件入包: {n}")
            if p.suffix.lower() in TEXT_SUFFIXES:
                text_total += info.file_size
                text[n] = zf.read(n).decode("utf-8", "replace")

        if text_total > TEXT_TOTAL_WARN:
            warnings.append(f"文本合计 {text_total:,} B 超过 5 MiB 提醒线")

        # ---- 内容扫描 ----
        for n, t in text.items():
            for label, pat in BANNED_TEXT_RULES:
                hit = re.search(pat, t, re.I)
                if hit:
                    errors.append(f"{n}: 命中「{label}」→ {hit.group(0)[:40]!r}")
        for n, t in text.items():
            if n.lower().endswith(".html"):
                for label, pat in HTML_ONLY_RULES:
                    hit = re.search(pat, t, re.I)
                    if hit:
                        errors.append(f"{n}: 命中「{label}」→ {hit.group(0)[:40]!r}")

        # ---- index.html 结构 ----
        html = text.get("index.html", "")
        if html:
            if not html.lstrip().lower().startswith("<!doctype html>"):
                errors.append("index.html: 缺少 <!DOCTYPE html>")
            if not re.search(r"""<html[^>]+lang\s*=\s*["']zh-CN["']""", html, re.I):
                errors.append('index.html: <html> 缺少 lang="zh-CN"')
            if not re.search(r"""charset\s*=\s*["']?utf-8["']?""", html, re.I):
                errors.append("index.html: 缺少 charset=UTF-8")
            if "width=device-width" not in html or "viewport-fit=cover" not in html:
                errors.append("index.html: viewport 缺少 width=device-width / viewport-fit=cover")
            if not re.search(r"""<script[^>]+src\s*=\s*["']\./app\.js["']""", html):
                errors.append('index.html: 缺少 <script src="./app.js">')
            refs = re.findall(r"""(?:src|href)\s*=\s*["']([^"']+)["']""", html)
            for ref in refs:
                if ref.startswith(("data:", "#")):
                    continue
                if ref.startswith("./"):
                    if ref[2:] not in names:
                        errors.append(f"index.html 引用的资源不在 zip 内: {ref}")
                else:
                    errors.append(f"index.html 引用不是相对路径: {ref}")

        # ---- manifest ----
        if "manifest.json" in text:
            try:
                manifest = json.loads(text["manifest.json"])
                for key in ("name", "title", "version", "entry", "type"):
                    if not manifest.get(key):
                        errors.append(f"manifest.json 缺少 {key}")
                if manifest.get("entry") != "index.html":
                    errors.append("manifest.json entry 应为 index.html")
            except json.JSONDecodeError as exc:
                errors.append(f"manifest.json 不是合法 JSON: {exc}")

    for e in errors:
        print("FAIL:", e)
    for w in warnings:
        print("WARN:", w)
    if errors:
        print(f"FAILED: {len(errors)} error(s), {len(warnings)} warning(s)")
        return 1
    print(f"PASS: {len(names)} file(s), {len(warnings)} warning(s), "
          f"zip {size:,} B, unzipped {total_unzipped:,} B")
    return 0


if __name__ == "__main__":
    import os

    raise SystemExit(main())
