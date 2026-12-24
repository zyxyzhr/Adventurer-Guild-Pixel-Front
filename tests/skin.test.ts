// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  SKIN_SLOTS,
  applyUiSkin,
  defaultUiAssetUrls,
  defaultUiManifest,
  defaultUiSkin,
  resolveSkin,
  type UiKitManifest,
} from "../src/render/skin";

const CSS = readFileSync(resolve(__dirname, "../src/style.css"), "utf8");

function fakeManifest(files: string[]): UiKitManifest {
  return { scale2xSuffix: "@2x", assets: files.map((file) => ({ file })) };
}

describe("P-10 UI 换肤接线（T-021 / D-031）", () => {
  it("manifest：ui-kit.json 有 13 槽位且与 SKIN_SLOTS 一致，@2x 贴图都在目录里", () => {
    const manifest = defaultUiManifest();
    expect(manifest).toBeTruthy();
    const files = (manifest?.assets || []).map((a) => a.file.replace(/\.png$/i, ""));
    expect(files.length).toBe(13);
    expect([...files].sort()).toEqual([...SKIN_SLOTS].sort());
    const urls = defaultUiAssetUrls();
    SKIN_SLOTS.forEach((slot) => {
      expect(urls["../assets/ui/v2/" + slot + "@2x.png"]).toBeTruthy();
    });
  });

  it("resolveSkin：13 槽位全部解析为 url(...)（优先 @2x）", () => {
    const manifest = defaultUiManifest();
    const urls: Record<string, string> = {};
    SKIN_SLOTS.forEach((slot) => {
      urls["../assets/ui/v2/" + slot + ".png"] = "/one/" + slot + ".png";
      urls["../assets/ui/v2/" + slot + "@2x.png"] = "/two/" + slot + "@2x.png";
    });
    const skin = resolveSkin(manifest, urls);
    expect(skin.applied.length).toBe(13);
    expect(skin.missing).toEqual([]);
    expect(Object.keys(skin.vars).length).toBe(13);
    SKIN_SLOTS.forEach((slot) => {
      expect(skin.vars["--skin-" + slot]).toBe('url("/two/' + slot + '@2x.png")');
    });
  });

  it("resolveSkin：@2x 缺图回落 1×；1× 也缺则记 missing 不写变量（CSS 兜底 none）", () => {
    const manifest = fakeManifest(["panel-frame.png", "btn-gold.png"]);
    const skin = resolveSkin(manifest, {
      "../assets/ui/v2/panel-frame.png": "/one/panel-frame.png",
    });
    expect(skin.vars["--skin-panel-frame"]).toBe('url("/one/panel-frame.png")');
    expect(skin.vars["--skin-btn-gold"]).toBeUndefined();
    expect(skin.missing).toEqual(["btn-gold"]);
    expect(skin.applied).toEqual(["panel-frame"]);
  });

  it("resolveSkin：manifest 缺失/空 URL 表 → 空 vars、全 missing，不抛错", () => {
    expect(resolveSkin(null, {}).vars).toEqual({});
    const skin = resolveSkin(defaultUiManifest(), {});
    expect(skin.applied).toEqual([]);
    expect(Object.keys(skin.vars)).toEqual([]);
    expect(skin.missing.length).toBe(13);
  });

  it("defaultUiSkin：真实 manifest + 真实 glob 表解析出 13 个非 none 变量", () => {
    const skin = defaultUiSkin();
    expect(skin.applied.length).toBe(13);
    expect(skin.missing).toEqual([]);
    SKIN_SLOTS.forEach((slot) => {
      const v = skin.vars["--skin-" + slot];
      expect(v).toBeTruthy();
      expect(v).toMatch(/^url\("/);
      expect(v).not.toBe("none");
    });
  });

  it("applyUiSkin：写入 13 个变量并加 has-ui-skin；空皮肤不加 class", () => {
    const el = document.createElement("div");
    applyUiSkin(defaultUiSkin(), el);
    SKIN_SLOTS.forEach((slot) => {
      expect(el.style.getPropertyValue("--skin-" + slot)).toContain("url(");
    });
    expect(el.classList.contains("has-ui-skin")).toBe(true);

    const bare = document.createElement("div");
    applyUiSkin({ vars: {}, applied: [], missing: SKIN_SLOTS.slice() }, bare);
    expect(bare.style.getPropertyValue("--skin-panel-frame")).toBe("");
    expect(bare.classList.contains("has-ui-skin")).toBe(false);
  });

  it("CSS：13 个槽位变量在 :root 默认 none 且各被样式规则引用；九宫格 slice/width 规则在", () => {
    SKIN_SLOTS.forEach((slot) => {
      const name = "--skin-" + slot;
      expect(CSS).toContain(name + ": none;");
      const uses = CSS.split("var(" + name + ")").length - 1;
      expect(uses).toBeGreaterThanOrEqual(1);
    });
    expect(CSS).toContain("border-image-source: var(--skin-panel-frame)");
    expect(CSS).toContain("border-image-slice: 32 fill");
    expect(CSS).toContain("border-image-width: 16px");
    expect(CSS).toContain("border-image-source: var(--skin-card-paper)");
    expect(CSS).toContain("border-image-slice: 24 fill");
    expect(CSS).toContain("border-image-source: var(--skin-btn-gold)");
    expect(CSS).toContain("border-image-source: var(--skin-btn-blue)");
    expect(CSS).toContain("border-image-source: var(--skin-tab-on)");
    expect(CSS).toContain("border-image-source: var(--skin-tab-off)");
    expect(CSS).toContain("border-image-source: var(--skin-chip-on)");
    expect(CSS).toContain("border-image-source: var(--skin-chip-off)");
    expect(CSS).toContain("image-rendering: pixelated");
    expect(CSS).toContain(".has-ui-skin .board__close");
    expect(CSS).toContain(".has-ui-skin .board__crest::before");
  });

  it("复审对比度：标题带浅象牙/浅金、发布表单浅纸面控件、页签 chips 选中深字未选浅字、空态话题段浅字", () => {
    const head = CSS.slice(CSS.indexOf("/* ---------- T-021 复审修正"), CSS.length);
    expect(head).toContain(".board__head-title");
    expect(head).toContain("color: hsl(32 66% 88%)");
    expect(head).toContain("color: hsl(32 34% 82%)");
    expect(head).toContain(".board__sheet .field__input");
    expect(head).toContain("background-color: hsl(36 58% 88%)");
    expect(head).toContain("color: hsl(260 20% 13%)");
    expect(head).toContain("rgba(46, 36, 32, 0.55)");
    expect(head).toContain("box-shadow: 0 0 0 2px hsl(38 62% 42%)");
    expect(head).toContain("min-height: 44px");
    expect(head).toContain(".board__sheet .chip.is-on");
    expect(head).toContain("background: hsl(44 62% 60%)");
    expect(head).toContain(".board__tab.is-on");
    expect(head).toContain(".topic-guide__hint");
  });
});
