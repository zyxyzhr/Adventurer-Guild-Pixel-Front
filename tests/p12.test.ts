// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import {
  applyP12Skin,
  defaultP12Kit,
  parseP12Kit,
  p12Asset,
  p12Url,
  resolveP12Asset,
  resolveP12Skin,
} from "../src/render/p12";

beforeEach(() => {
  document.body.innerHTML = "";
  document.documentElement.className = "";
  document.documentElement.removeAttribute("style");
});

describe("P-12 素材接线（T-028）", () => {
  it("默认 kit 解析 10 件素材；1×/ @2x 文件名与 slice 按 DPR 切换，loading-bg 无 @2x", () => {
    const kit = defaultP12Kit();
    expect(kit).toBeTruthy();
    expect(kit?.assets?.length).toBe(10);
    expect(p12Asset(kit, "loading-bg")?.file).toBe("waiting/loading-bg.png");
    expect(p12Asset(kit, "panel-frame")?.file).toBe("profile/panel-frame.png");

    const bar1 = resolveP12Asset(kit, "bar-frame", { hiDpi: false });
    expect(bar1).toEqual({
      id: "bar-frame",
      file: "waiting/bar-frame.png",
      url: "./assets/ui/waiting/bar-frame.png",
      slice: 8,
      hiDpi: false,
    });
    const bar2 = resolveP12Asset(kit, "bar-frame", { hiDpi: true });
    expect(bar2?.file).toBe("waiting/bar-frame@2x.png");
    expect(bar2?.url).toBe("./assets/ui/waiting/bar-frame@2x.png");
    expect(bar2?.slice).toBe(16);
    expect(bar2?.hiDpi).toBe(true);

    const panel2 = resolveP12Asset(kit, "panel-frame", { hiDpi: true });
    expect(panel2?.slice).toBe(64);
    expect(panel2?.url).toBe("./assets/ui/profile/panel-frame@2x.png");
    const avatar1 = resolveP12Asset(kit, "avatar-frame", { hiDpi: false });
    expect(avatar1?.slice).toBe(24);
    const avatar2 = resolveP12Asset(kit, "avatar-frame", { hiDpi: true });
    expect(avatar2?.slice).toBe(48);
    const btn2 = resolveP12Asset(kit, "btn-blue-gold", { hiDpi: true });
    expect(btn2?.slice).toBe(32);
    expect(btn2?.url).toBe("./assets/ui/waiting/btn-blue-gold@2x.png");

    const bg1 = resolveP12Asset(kit, "loading-bg", { hiDpi: false });
    const bg2 = resolveP12Asset(kit, "loading-bg", { hiDpi: true });
    expect(bg1?.file).toBe("waiting/loading-bg.png");
    expect(bg2?.file).toBe("waiting/loading-bg.png");
    expect(bg2?.hiDpi).toBe(false);

    expect(p12Url("guild-crest", { kit })).toBe("./assets/ui/waiting/guild-crest.png");
    expect(p12Url("guild-crest", { kit, hiDpi: true })).toBe("./assets/ui/waiting/guild-crest@2x.png");
  });

  it("缺 kit / 坏 JSON / 缺素材 → 返回 null 或 missing，不写变量走 CSS 兜底", () => {
    expect(parseP12Kit("")).toBeNull();
    expect(parseP12Kit("{bad")).toBeNull();
    expect(parseP12Kit('{"assets": 1}')).toBeNull();
    expect(parseP12Kit('{"assets": []}')?.assets?.length).toBe(0);

    expect(resolveP12Asset(null, "loading-bg")).toBeNull();
    expect(p12Url("nope", { kit: defaultP12Kit() })).toBeNull();

    const partial = parseP12Kit(
      JSON.stringify({ basePath: "src/assets/ui/", assets: [{ id: "bar-frame", file: "waiting/bar-frame.png", slice: 8 }] }),
    );
    const skin = resolveP12Skin(partial, { hiDpi: true });
    expect(skin.applied).toEqual(["bar-frame"]);
    expect(skin.vars["--p12-bar-frame"]).toBe('url("./assets/ui/waiting/bar-frame.png")');
    expect(skin.vars["--p12-slice-bar-frame"]).toBe("8");
    expect(skin.missing).toEqual([]);

    expect(resolveP12Skin(null, { hiDpi: false }).applied).toEqual([]);

    const unknown = parseP12Kit(
      JSON.stringify({ basePath: "src/assets/ui/", assets: [{ id: "bad", file: "" }] }),
    );
    expect(resolveP12Skin(unknown).missing).toEqual(["bad"]);
  });

  it("applyP12Skin 写 :root --p12-* 变量并加 has-p12；kit 无效时移除类", () => {
    const root = document.createElement("div");
    document.body.appendChild(root);
    const skin = applyP12Skin(root, { hiDpi: true });
    expect(skin.applied.length).toBe(10);
    expect(skin.vars["--p12-panel-frame"]).toContain("panel-frame@2x.png");
    expect(root.classList.contains("has-p12")).toBe(true);
    expect(root.style.getPropertyValue("--p12-slice-panel-frame")).toBe("64");
    expect(root.style.getPropertyValue("--p12-loading-bg")).toContain("loading-bg.png");

    const none = applyP12Skin(root, { kit: null });
    expect(none.applied).toEqual([]);
    expect(root.classList.contains("has-p12")).toBe(false);
  });
});
