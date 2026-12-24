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
  transforms: number[][];
} {
  const calls: DrawCall[] = [];
  const transforms: number[][] = [];
  const ctx = {
    fillStyle: "#000000",
    imageSmoothingEnabled: true,
    clearRect: () => undefined,
    setTransform: (...args: number[]) => {
      transforms.push(args);
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      calls.push({ kind: "fill", args: [x, y, w, h], value: String((ctx as { fillStyle: string }).fillStyle) });
    },
    drawImage: (...args: unknown[]) => {
      if (options.throwDrawImage) throw new Error("drawImage failed");
      calls.push({ kind: "draw", args: args.slice(1) as number[] });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, texts: [], transforms };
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
  it("素材缺失时用代码占位画完整一帧，所有像素都在 360×640 内；每帧设 2× 变换并关闭平滑", () => {
    const { ctx, calls, transforms } = fakeCtx();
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
    // T-014：backing store 2×，绘制仍写 LP
    expect(transforms).toEqual([[2, 0, 0, 2, 0, 0]]);
    expect((ctx as unknown as { imageSmoothingEnabled: boolean }).imageSmoothingEnabled).toBe(false);
  });

  it("图片已加载时按接口矩形 1:1 直贴：背景全屏 → 地毯 → 公告板 → 桌椅（出生点 y=520 在桌椅前）", () => {
    const { ctx, calls, transforms } = fakeCtx();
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
    expect(draws[2]).toEqual([PROP_RECTS.board.x, PROP_RECTS.board.y, PROP_RECTS.board.w, PROP_RECTS.board.h]);
    expect(draws[3]).toEqual([PROP_RECTS.chair.x, PROP_RECTS.chair.y, PROP_RECTS.chair.w, PROP_RECTS.chair.h]);
    expect(draws[4]).toEqual([PROP_RECTS.table.x, PROP_RECTS.table.y, PROP_RECTS.table.w, PROP_RECTS.table.h]);
    expect(transforms).toEqual([[2, 0, 0, 2, 0, 0]]);
    expect((ctx as unknown as { imageSmoothingEnabled: boolean }).imageSmoothingEnabled).toBe(false);
  });

  it("y-sort（D-020）：公告板固定在桌/椅/角色之前；桌椅与角色按脚底 y 升序，同 y 角色在上", () => {
    const { images, createImage } = fakeImages();
    const store = createAssetStore({ createImage });
    images.forEach((img) => {
      if (img.onload) img.onload(new Event("load"));
    });
    const layerName = (args: number[]): string => {
      if (args[0] === 0 && args[1] === 0 && args[2] === SCENE_W && args[3] === SCENE_H) return "hall";
      const keys: Array<[string, { x: number; y: number; w: number; h: number }]> = [
        ["rug", PROP_RECTS.rug],
        ["board", PROP_RECTS.board],
        ["chair", PROP_RECTS.chair],
        ["table", PROP_RECTS.table],
      ];
      for (const [name, r] of keys) {
        if (args[0] === r.x && args[1] === r.y && args[2] === r.w && args[3] === r.h) return name;
      }
      return "unknown";
    };
    const orderAt = (y: number): string[] => {
      const { ctx, calls } = fakeCtx();
      drawScene(ctx, profile, { x: 180, y }, store);
      const seq: string[] = [];
      calls.forEach((c) => {
        const name = c.kind === "draw" ? layerName(c.args) : "avatar";
        if (seq[seq.length - 1] !== name) seq.push(name);
      });
      return seq;
    };

    // 桌脚底 390、椅脚底 384；角色在所有道具之后（y 大于两者）→ 画在最上
    expect(orderAt(520)).toEqual(["hall", "rug", "board", "chair", "table", "avatar"]);
    // y=370：角色在椅/桌之后 → 先画角色，被椅、桌遮
    expect(orderAt(370)).toEqual(["hall", "rug", "board", "avatar", "chair", "table"]);
    // y=384 与椅同 foot：角色后画（在椅之上），仍在桌之下
    expect(orderAt(384)).toEqual(["hall", "rug", "board", "chair", "avatar", "table"]);
    // y=388：椅 < 角色 < 桌
    expect(orderAt(388)).toEqual(["hall", "rug", "board", "chair", "avatar", "table"]);
    // y=390 与桌同 foot：角色后画（在桌之上）
    expect(orderAt(390)).toEqual(["hall", "rug", "board", "chair", "table", "avatar"]);
    // 公告板（脚底 214）永远在角色之前，即使角色走到 PLAY_AREA 上沿 y=220
    expect(orderAt(220)).toEqual(["hall", "rug", "board", "avatar", "chair", "table"]);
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
