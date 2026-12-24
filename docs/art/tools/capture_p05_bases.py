#!/usr/bin/env python3
"""P-05 概念稿：现状 CSS 截图 + DOM rect 采集（390×844 DPR1，另 320×568 列表一张）。

用法: python docs/art/tools/capture_p05_bases.py <dist_dir> docs/art/p05-drafts/mock-base
前置: pnpm build（dist 不入库）；Windows + Edge + websocket-client。输出 8 张 base-*.png + rects.json。
采集基准: main 68bfa1e（2026-12-24）。本脚本不参与 build_p05_concept.py，仅在需要重采 mock-base 时用。
"""
import base64
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

import websocket

EDGE_CANDIDATES = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
]

INIT_SCRIPT = r"""
window.__errs = [];
window.addEventListener('error', function (e) { window.__errs.push(String(e.message || e)); });
window.xhs = {
  launchOptions: { miniToolEnv: { buildVersion: 9492004 } },
  miniTool: {
    setStorage: function (o) { try { window.localStorage.setItem('xhs:' + o.key, o.data); return Promise.resolve({ errMsg: 'setStorage:ok' }); } catch (e) { return Promise.resolve({ errMsg: 'setStorage:fail' }); } },
    getStorage: function (o) { return Promise.resolve({ data: window.localStorage.getItem('xhs:' + o.key) }); },
    writeTempFile: function (o) { return Promise.resolve({ filePath: 'wxfile://tmp/card.png' }); },
    interactionOpenApi: function () { return Promise.resolve({ routed: true, savedToAlbum: false }); },
    postNote: function () { return Promise.resolve({ errMsg: 'postNote:ok' }); }
  }
};
try {
  if (!window.localStorage.getItem('p05:skip')) window.localStorage.setItem('xhs:guild:v1:profile', JSON.stringify({
    schemaVersion: 2, nickname: 'E2E冒险者', gender: 'female', race: 'elf',
    hair: 'ponytail', outfit: 'robe', job: 'mage', createdAt: 1
  }));
} catch (e) {}
"""

RECT_JS = r"""((sels) => {
  const out = {};
  for (const sel of sels) {
    out[sel] = Array.from(document.querySelectorAll(sel)).map((n) => {
      const r = n.getBoundingClientRect();
      return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
               text: (n.textContent || '').trim().slice(0, 40) };
    });
  }
  const de = document.documentElement;
  out.__doc = { w: de.scrollWidth, h: de.scrollHeight, iw: window.innerWidth, ih: window.innerHeight };
  return out;
})"""


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    p = s.getsockname()[1]
    s.close()
    return p


def find_edge():
    for p in EDGE_CANDIDATES:
        if os.path.exists(p):
            return p
    raise SystemExit("Edge not found")


class Cdp:
    def __init__(self, port):
        info = None
        for _ in range(80):
            try:
                info = json.loads(urllib.request.urlopen("http://127.0.0.1:%d/json" % port).read())
                break
            except Exception:
                time.sleep(0.25)
        if not info:
            raise SystemExit("devtools not ready")
        page = [t for t in info if t.get("type") == "page"][0]
        self.ws = websocket.create_connection(page["webSocketDebuggerUrl"], timeout=30)
        self.id = 0

    def send(self, method, params=None):
        self.id += 1
        self.ws.send(json.dumps({"id": self.id, "method": method, "params": params or {}}))
        while True:
            m = json.loads(self.ws.recv())
            if m.get("id") == self.id:
                if "error" in m:
                    raise RuntimeError(str(m["error"]))
                return m.get("result", {})

    def ev(self, expr):
        r = self.send("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": True})
        if "exceptionDetails" in r:
            raise RuntimeError(str(r["exceptionDetails"]))
        return r.get("result", {}).get("value")

    def shot(self, path, full=True):
        data = self.send("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": full})["data"]
        with open(path, "wb") as f:
            f.write(base64.b64decode(data))

    def tap(self, selector, settle=0.6):
        box = self.ev(
            "(() => { const n = document.querySelector(%s); if (!n) return null; n.scrollIntoView({block:'center'});"
            " const r = n.getBoundingClientRect(); return {x: Math.round(r.left + r.width/2), y: Math.round(r.top + r.height/2)}; })()"
            % json.dumps(selector)
        )
        if not box:
            raise RuntimeError("tap target missing: " + selector)
        self.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": box["x"], "y": box["y"], "id": 1}]})
        time.sleep(0.06)
        self.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        time.sleep(settle)
        self.ev("window.scrollTo(0, 0)")


def rects(c, sels):
    return c.ev(RECT_JS + "(" + json.dumps(sels) + ")")


def main():
    dist_dir, outdir = sys.argv[1], sys.argv[2]
    os.makedirs(outdir, exist_ok=True)
    http_port = free_port()
    srv = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(http_port), "--bind", "127.0.0.1", "--directory", dist_dir],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = "http://127.0.0.1:%d/index.html" % http_port
    dp_port = free_port()
    profile = os.path.join(tempfile.gettempdir(), "edge_cdp_p05_%d" % dp_port)
    proc = subprocess.Popen(
        [find_edge(), "--headless=new", "--disable-gpu", "--hide-scrollbars",
         "--remote-debugging-port=%d" % dp_port, "--user-data-dir=" + profile, "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    meta = {}
    try:
        for _ in range(80):
            try:
                urllib.request.urlopen(url).read(64)
                break
            except Exception:
                time.sleep(0.2)
        c = Cdp(dp_port)
        c.send("Page.enable")
        c.send("Emulation.setTouchEmulationEnabled", {"enabled": True, "maxTouchPoints": 1})
        c.send("Page.addScriptToEvaluateOnNewDocument", {"source": INIT_SCRIPT})
        c.send("Emulation.setDeviceMetricsOverride", {"width": 390, "height": 844, "deviceScaleFactor": 1, "mobile": True})
        c.send("Page.navigate", {"url": url})
        time.sleep(1.6)

        c.shot(os.path.join(outdir, "base-hall-390.png"))
        meta["hall"] = rects(c, [".scene__hudrow", ".eyebrow", ".scene__profile", ".scene__title", ".scene__sub",
                                 ".scene__frame", ".scene__hotspot", ".dpad__btn"])

        c.tap('[data-hotspot="board"]', 0.9)
        c.shot(os.path.join(outdir, "base-list-390.png"))
        meta["list"] = rects(c, [".screen__head", ".eyebrow", ".board__chip", ".board__publish", ".quest-card",
                                 ".quest-card .quest-badge", ".quest-card__title", ".topic-guide", ".secondary", ".board__list"])

        c.tap('[data-quest-id="seed-01"]', 0.8)
        c.shot(os.path.join(outdir, "base-detail-390.png"))
        meta["detail"] = rects(c, [".board__back", ".screen__head", ".publish__notice", ".quest-detail", ".quest-detail__row",
                                   ".quest-actions .primary", ".quest-actions__hint", ".quest-actions .secondary",
                                   ".comment-draft", ".topic-guide__topic"])

        c.tap('[data-action="back-list"]', 0.6)
        c.tap('[data-action="publish"]', 0.8)
        c.shot(os.path.join(outdir, "base-publish-390.png"))
        meta["publish"] = rects(c, [".board__back", ".screen__head", ".field", ".field__input", ".field__area", ".chip",
                                    ".publish__form .primary"])

        c.tap('[data-action="back-list"]', 0.6)
        c.tap('[data-action="back"]', 0.7)
        c.tap('[data-action="open-profile"]', 0.9)
        c.shot(os.path.join(outdir, "base-profile-390.png"))
        meta["profile"] = rects(c, [".screen__head", ".profile-card", ".profile-rank", ".profile-section",
                                    ".profile-row", ".profile-row__title", ".profile__disclosure", ".secondary",
                                    ".profile .avatar__canvas"])

        # 创建页：清掉 profile 重载
        c.ev("localStorage.setItem('p05:skip','1'); localStorage.removeItem('xhs:guild:v1:profile')")
        c.send("Page.navigate", {"url": url})
        time.sleep(1.4)
        c.shot(os.path.join(outdir, "base-create-390.png"))
        meta["create"] = rects(c, [".screen__head", ".avatar__canvas", ".field__label", ".chip", ".chip__label",
                                   ".primary", ".field__input"])

        # 320 列表（可辨性参照，只截首屏）
        c.ev("localStorage.removeItem('p05:skip'); localStorage.setItem('xhs:guild:v1:profile', JSON.stringify({schemaVersion:2,nickname:'E2E冒险者',gender:'female',race:'elf',hair:'ponytail',outfit:'robe',job:'mage',createdAt:1}))")
        c.send("Emulation.setDeviceMetricsOverride", {"width": 320, "height": 568, "deviceScaleFactor": 1, "mobile": True})
        c.send("Page.navigate", {"url": url})
        time.sleep(1.4)
        c.tap('[data-hotspot="board"]', 0.9)
        c.shot(os.path.join(outdir, "base-list-320.png"), full=False)
        meta["list320"] = rects(c, [".board__chip", ".board__publish", ".quest-card", ".quest-card .quest-badge"])

        meta["errs"] = c.ev("window.__errs")
        with open(os.path.join(outdir, "rects.json"), "w", encoding="utf-8") as f:
            json.dump(meta, f, ensure_ascii=False, indent=1)
        print("ok", {k: (v.get("__doc") if isinstance(v, dict) else v) for k, v in meta.items()})
    finally:
        try:
            proc.terminate()
        except Exception:
            pass
        try:
            srv.terminate()
        except Exception:
            pass


if __name__ == "__main__":
    main()
