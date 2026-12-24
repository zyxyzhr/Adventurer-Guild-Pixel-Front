import { describe, expect, it } from "vitest";
import { ASSET_PATHS, createAssetStore, type AssetKey, type AssetStore } from "../src/render/assets";
import { drawScene } from "../src/render/scene";
import type { CharacterProfile } from "../src/domain/profile";
import { PROP_RECTS, SCENE_H, SCENE_W } from "../src/world/scene";

const profile: CharacterProfile = {
  schemaVersion: 2,
  nickname: "测试员",
  gender: "male",
  race: "human",
  hair: "short",
  outfit: "tunic",
  job: "swordsman",
  createdAt: 0,
};

interface FakeImage {
  onload: ((this: unknown, ev: Event) => unknown) | null;
  onerror: ((this: unknown, ev: Event) => unknown) | null;
  src: string;
}

function fakeImages(): { images: FakeImage[]; createImage: () => HTMLImageElement } {
  const images: FakeImage[] = [];
  return {
    images,
    createImage: () => {
      const img: FakeImage = { onload: null, onerror: null, src: "" };
      images.push(img);
      return img as unknown as HTMLImageElement;
    },
  };
}

interface DrawCall {
  kind: "draw" | "fill";
  args: number[];
  value?: string;
}

function fakeCtx(options: { throwDrawImage?: boolean } = {}): {
  ctx: CanvasRenderingContext2D;
  calls: DrawCall[];
  texts: string[];
} {
  const calls: DrawCall[] = [];
  const ctx = {
    fillStyle: "#000000",
    clearRect: () => undefined,
    fillRect: (x: number, y: number, w: number, h: number) => {
      calls.push({ kind: "fill", args: [x, y, w, h], value: String((ctx as { fillStyle: string }).fillStyle) });
    },
    drawImage: (...args: unknown[]) => {
      if (options.throwDrawImage) throw new Error("drawImage failed");
      calls.push({ kind: "draw", args: args.slice(1) as number[] });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, texts: [] };
}

describe("素材加载与缺失回落（S2）", () => {
  it("接口路径都是页面相对路径，且不对应角色分层素材（未冻结）", () => {
    (Object.keys(ASSET_PATHS) as AssetKey[]).forEach((key) => {
      expect(ASSET_PATHS[key].startsWith("./assets/")).toBe(true);
      expect(ASSET_PATHS[key]).not.toContain("://");
      expect(ASSET_PATHS[key]).not.toContain("characters/");
    });
    expect(ASSET_PATHS.hall).toBe("./assets/scenes/guild-hall.png");
    expect(ASSET_PATHS.board).toBe("./assets/scenes/board.png");
  });

  it("素材全部缺失（无 Image 环境）：get 一律 null，不抛错", () => {
    const store = createAssetStore({ createImage: undefined });
    expect(store.get("hall")).toBeNull();
    expect(store.get("board")).toBeNull();
    expect(store.loaded()).toEqual([]);
  });

  it("图片加载失败 / 未完成：get 返回 null；加载成功后返回图片并回调重绘", () => {
    const { images, createImage } = fakeImages();
    let ready = 0;
    const store = createAssetStore({ createImage, onReady: () => (ready += 1) });

    expect(images.length).toBe(Object.keys(ASSET_PATHS).length);
    expect(store.get("hall")).toBeNull();

    // 第一张（hall）失败：仍是占位
    images[0].onerror && images[0].onerror(new Event("error"));
    expect(store.get("hall")).toBeNull();
    expect(ready).toBe(0);

    // 第二张（board）成功：可用且触发 onReady
    images[1].onload && images[1].onload(new Event("load"));
    expect(store.get("hall")).toBeNull();
    expect(store.get("board")).toBe(images[1]);
    expect(store.loaded()).toEqual(["board"]);
    expect(ready).toBe(1);
  });

  it("构造 Image 抛错时静默跳过", () => {
    const store = createAssetStore({
      createImage: () => {
        throw new Error("no image support");
      },
    });
    expect(store.get("hall")).toBeNull();
    expect(store.loaded()).toEqual([]);
  });
});

describe("场景绘制（S2）", () => {
  it("素材缺失时用代码占位画完整一帧，所有像素都在 360×640 内", () => {
    const { ctx, calls } = fakeCtx();
    const store = createAssetStore();
    drawScene(ctx, profile, { x: 180, y: 520 }, store);

    expect(calls.length).toBeGreaterThan(10);
    expect(calls.some((c) => c.kind === "draw")).toBe(false);
    calls.forEach((call) => {
      const [x, y, w, h] = call.args;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(SCENE_W);
      expect(y + h).toBeLessThanOrEqual(SCENE_H);
    });
  });

  it("图片已加载时按接口矩形画图（背景全屏 + 物件矩形）", () => {
    const { ctx, calls } = fakeCtx();
    const { images, createImage } = fakeImages();
    const store = createAssetStore({ createImage });
    images.forEach((img) => {
      if (img.onload) img.onload(new Event("load"));
    });
    drawScene(ctx, profile, { x: 180, y: 520 }, store);

    const draws = calls.filter((c) => c.kind === "draw").map((c) => c.args);
    expect(draws.length).toBe(5);
    expect(draws[0]).toEqual([0, 0, SCENE_W, SCENE_H]);
    expect(draws[1]).toEqual([PROP_RECTS.rug.x, PROP_RECTS.rug.y, PROP_RECTS.rug.w, PROP_RECTS.rug.h]);
    expect(draws[4]).toEqual([PROP_RECTS.board.x, PROP_RECTS.board.y, PROP_RECTS.board.w, PROP_RECTS.board.h]);
  });

  it("drawImage 抛错时回落代码占位，不抛到调用方", () => {
    const { ctx, calls } = fakeCtx({ throwDrawImage: true });
    const fake = {} as HTMLImageElement;
    const store: AssetStore = {
      get: () => fake,
      loaded: () => ["hall", "board"],
    };
    expect(() => drawScene(ctx, profile, { x: 180, y: 520 }, store)).not.toThrow();
    expect(calls.some((c) => c.kind === "fill")).toBe(true);
  });
});
