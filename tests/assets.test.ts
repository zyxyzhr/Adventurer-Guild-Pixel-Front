import { describe, expect, it } from "vitest";
import { ASSET_PATHS, createAssetStore, type AssetKey, type AssetStore } from "../src/render/assets";
import type { RosterEntry, SpriteStore } from "../src/render/roster";
import { HALL_V2_READY, drawActor, drawRosterPortrait, drawScene } from "../src/render/scene";
import type { CharacterProfile } from "../src/domain/profile";
import { advanceAnim, idleAnim } from "../src/world/anim";
import { AVATAR_ANCHOR_X, AVATAR_ANCHOR_Y, AVATAR_H, AVATAR_W, PROP_RECTS, SCENE_H, SCENE_W } from "../src/world/scene";

const profile: CharacterProfile = {
  schemaVersion: 2,
  charId: "standard-r1c1",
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
  transforms: number[][];
  ops: string[];
  drawn: unknown[];
} {
  const calls: DrawCall[] = [];
  const transforms: number[][] = [];
  const ops: string[] = [];
  const drawn: unknown[] = [];
  const ctx = {
    fillStyle: "#000000",
    imageSmoothingEnabled: true,
    clearRect: () => undefined,
    save: () => ops.push("save"),
    restore: () => ops.push("restore"),
    translate: (x: number, y: number) => ops.push("translate:" + x + "," + y),
    scale: (x: number, y: number) => ops.push("scale:" + x + "," + y),
    setTransform: (...args: number[]) => {
      transforms.push(args);
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      calls.push({ kind: "fill", args: [x, y, w, h], value: String((ctx as { fillStyle: string }).fillStyle) });
    },
    drawImage: (...args: unknown[]) => {
      if (options.throwDrawImage) throw new Error("drawImage failed");
      drawn.push(args[0]);
      calls.push({ kind: "draw", args: args.slice(1) as number[] });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, calls, transforms, ops, drawn };
}

function loadedStore(): { store: AssetStore; images: FakeImage[] } {
  const { images, createImage } = fakeImages();
  const store = createAssetStore({ createImage });
  images.forEach((img) => {
    if (img.onload) img.onload(new Event("load"));
  });
  return { store, images };
}

describe("素材接口路径（S2）", () => {
  it("接口路径都是页面相对路径，场景素材文件名不变", () => {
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
    expect(store.loaded()).toEqual([]);
  });

  it("图片加载失败 / 未完成：get 返回 null；加载成功后返回图片并回调重绘", () => {
    const { images, createImage } = fakeImages();
    let ready = 0;
    const store = createAssetStore({ createImage, onReady: () => (ready += 1) });
    expect(images.length).toBe(Object.keys(ASSET_PATHS).length);
    images[0].onerror && images[0].onerror(new Event("error"));
    expect(store.get("hall")).toBeNull();
    expect(ready).toBe(0);
    images[1].onload && images[1].onload(new Event("load"));
    expect(store.get("board")).toBe(images[1]);
    expect(store.loaded()).toEqual(["board"]);
    expect(ready).toBe(1);
  });
});

describe("场景绘制 v2（T-017）", () => {
  it("素材缺失时用代码占位画完整一帧（墙/地板/木纹/地毯/公告板/桌椅/角色），都在 360×640 内", () => {
    const { ctx, calls, transforms } = fakeCtx();
    const store = createAssetStore();
    drawScene(ctx, profile, { x: 180, y: 470 }, store);
    expect(calls.length).toBeGreaterThan(20);
    calls.forEach((call) => {
      const [x, y, w, h] = call.args;
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(SCENE_W);
      expect(y + h).toBeLessThanOrEqual(SCENE_H);
    });
    expect(transforms).toEqual([[2, 0, 0, 2, 0, 0]]);
    expect((ctx as unknown as { imageSmoothingEnabled: boolean }).imageSmoothingEnabled).toBe(false);
    // 墙 y<176 / 地板 >=176 的占位色块：存在 y=0 的墙块与 y>=176 的地板块
    const fills = calls.filter((c) => c.kind === "fill").map((c) => c.args);
    expect(fills.some((a) => a[1] === 0 && a[3] === 176)).toBe(true);
    expect(fills.some((a) => a[1] === 184 && a[3] === SCENE_H - 184)).toBe(true);
  });

  it("图片已加载时按新 rect 1:1 直贴：真 hall（HALL_V2_READY）→ 地毯 → 公告板 → 椅/桌，无占位背景色块", () => {
    expect(HALL_V2_READY).toBe(true);
    const { ctx, calls, transforms } = fakeCtx();
    const { store } = loadedStore();
    drawScene(ctx, profile, { x: 180, y: 470 }, store);
    const draws = calls.filter((c) => c.kind === "draw").map((c) => c.args);
    expect(draws.length).toBe(5);
    expect(draws[0]).toEqual([0, 0, SCENE_W, SCENE_H]);
    expect(draws[1]).toEqual([PROP_RECTS.rug.x, PROP_RECTS.rug.y, PROP_RECTS.rug.w, PROP_RECTS.rug.h]);
    expect(draws[2]).toEqual([PROP_RECTS.board.x, PROP_RECTS.board.y, PROP_RECTS.board.w, PROP_RECTS.board.h]);
    expect(draws[3]).toEqual([PROP_RECTS.chair.x, PROP_RECTS.chair.y, PROP_RECTS.chair.w, PROP_RECTS.chair.h]);
    expect(draws[4]).toEqual([PROP_RECTS.table.x, PROP_RECTS.table.y, PROP_RECTS.table.w, PROP_RECTS.table.h]);
    expect(transforms).toEqual([[2, 0, 0, 2, 0, 0]]);
    const fills = calls.filter((c) => c.kind === "fill").map((c) => c.args);
    expect(fills.some((a) => a[1] === 0 && a[3] === 176)).toBe(false);
    expect(fills.some((a) => a[1] === 184 && a[3] === SCENE_H - 184)).toBe(false);
  });

  it("hall 尺寸守卫：尺寸不符的旧 hall 图（如 280×236）不贴，回退占位背景不抛错", () => {
    const { ctx, calls } = fakeCtx();
    const oldHall = { naturalWidth: 280, naturalHeight: 236 } as unknown as HTMLImageElement;
    const store: AssetStore = { get: (key) => (key === "hall" ? oldHall : null), loaded: () => ["hall"] };
    expect(() => drawScene(ctx, profile, { x: 180, y: 470 }, store)).not.toThrow();
    const draws = calls.filter((c) => c.kind === "draw").map((c) => c.args);
    expect(draws.length).toBe(0);
    const fills = calls.filter((c) => c.kind === "fill").map((c) => c.args);
    expect(fills.some((a) => a[1] === 0 && a[3] === 176)).toBe(true);
  });

  it("hall drawImage 抛错时回退占位背景，不抛错", () => {
    const { ctx, calls } = fakeCtx({ throwDrawImage: true });
    const { store } = loadedStore();
    expect(() => drawScene(ctx, profile, { x: 180, y: 470 }, store)).not.toThrow();
    const fills = calls.filter((c) => c.kind === "fill").map((c) => c.args);
    expect(fills.some((a) => a[1] === 0 && a[3] === 176)).toBe(true);
  });

  it("尺寸守卫：2× 接口尺寸不符的旧素材（如 280×236 旧公告板）被拒绝，回落新 rect 占位", () => {
    const { ctx, calls } = fakeCtx();
    const oldBoard = { naturalWidth: 280, naturalHeight: 236 } as unknown as HTMLImageElement;
    const store: AssetStore = { get: (key) => (key === "board" ? oldBoard : null), loaded: () => ["board"] };
    drawScene(ctx, profile, { x: 180, y: 470 }, store);
    expect(calls.some((c) => c.kind === "draw")).toBe(false);
    // 新 rect 公告板占位：银灰框尺寸
    expect(
      calls.some(
        (c) =>
          c.kind === "fill" &&
          c.args[0] === PROP_RECTS.board.x &&
          c.args[1] === PROP_RECTS.board.y &&
          c.args[2] === PROP_RECTS.board.w &&
          c.args[3] === PROP_RECTS.board.h,
      ),
    ).toBe(true);
  });

  it("y-sort：公告板永远在角色前；椅/桌脚底 396 与角色按 y 升序，同 y 角色后画在上", () => {
    const { ctx, calls } = fakeCtx();
    const { store } = loadedStore();
    const layerName = (args: number[]): string => {
      const keys: Array<[string, { x: number; y: number; w: number; h: number }]> = [
        ["hall", { x: 0, y: 0, w: SCENE_W, h: SCENE_H }],
        ["rug", PROP_RECTS.rug],
        ["board", PROP_RECTS.board],
        ["chair", PROP_RECTS.chair],
        ["table", PROP_RECTS.table],
      ];
      for (const [name, r] of keys) {
        if (args[0] === r.x && args[1] === r.y && args[2] === r.w && args[3] === r.h) return name;
      }
      return "avatar";
    };
    const rosterEntry: RosterEntry = {
      id: "standard-r1c1",
      name: "测试角色",
      meta: { id: "standard-r1c1", name: "测试角色" },
      frontUrl: null,
      sheetUrl: "./sheet.png",
      tags: [],
    };
    const sheetImg = {} as HTMLImageElement;
    const sprites: SpriteStore = { get: (url) => (url === "./sheet.png" ? sheetImg : null), preload: () => undefined };
    const orderAt = (y: number): string[] => {
      calls.length = 0;
      drawScene(ctx, profile, { x: 180, y }, store, { roster: rosterEntry, sprites, anim: idleAnim() });
      const seq: string[] = [];
      calls.forEach((c) => {
        if (c.kind !== "draw") return; // 占位背景/道具的 fill 不算层
        const name = layerName(c.args);
        if (seq[seq.length - 1] !== name) seq.push(name);
      });
      return seq;
    };
    // 角色在椅/桌之前（y 大）→ 最上
    expect(orderAt(470)).toEqual(["hall", "rug", "board", "chair", "table", "avatar"]);
    // 角色在椅/桌之后（y 小）→ 被遮
    expect(orderAt(300)).toEqual(["hall", "rug", "board", "avatar", "chair", "table"]);
    // 与椅/桌同脚底 y=396：角色后画（在家具之上）
    expect(orderAt(396)).toEqual(["hall", "rug", "board", "chair", "table", "avatar"]);
  });

  it("drawImage 抛错时回落代码占位，不抛到调用方", () => {
    const { ctx, calls } = fakeCtx({ throwDrawImage: true });
    const fake = { naturalWidth: 0, naturalHeight: 0 } as unknown as HTMLImageElement;
    const store: AssetStore = {
      get: () => fake,
      loaded: () => ["hall", "board"],
    };
    expect(() => drawScene(ctx, profile, { x: 180, y: 470 }, store)).not.toThrow();
    expect(calls.some((c) => c.kind === "fill")).toBe(true);
  });
});

describe("角色精灵绘制（T-017）", () => {
  const entry: RosterEntry = {
    id: "standard-r1c1",
    name: "测试角色",
    meta: { id: "standard-r1c1", name: "测试角色" },
    frontUrl: "./assets/characters/roster/standard-r1c1/front.png",
    sheetUrl: "./assets/characters/roster/standard-r1c1/sheet.png",
    tags: [],
  };

  function spriteStore(map: Record<string, HTMLImageElement>): SpriteStore {
    return { get: (url) => (url ? map[url] || null : null), preload: () => undefined };
  }

  it("脚底锚点：40×56 绘制左上 = (round(x)-20, round(y)-55)；源帧 80×112", () => {
    const { ctx, calls } = fakeCtx();
    const sheet = { tag: "sheet" } as unknown as HTMLImageElement;
    const sprites = spriteStore({ [entry.sheetUrl as string]: sheet });
    drawActor(ctx, profile, { x: 180, y: 470 }, { roster: entry, sprites, anim: idleAnim("down") });
    const draws = calls.filter((c) => c.kind === "draw");
    expect(draws.length).toBe(1);
    expect(draws[0].args).toEqual([0, 0, 80, 112, 180 - AVATAR_ANCHOR_X, 470 - AVATAR_ANCHOR_Y, AVATAR_W, AVATAR_H]);
  });

  it("朝向决定 sheet 行；移动帧由动画时钟决定；朝左用 translate+scale(-1,1) 镜像", () => {
    const { ctx, calls, ops } = fakeCtx();
    const sheet = {} as HTMLImageElement;
    const sprites = spriteStore({ [entry.sheetUrl as string]: sheet });
    let anim = idleAnim("up");
    drawActor(ctx, profile, { x: 100, y: 400 }, { roster: entry, sprites, anim });
    expect(calls.filter((c) => c.kind === "draw")[0].args.slice(0, 2)).toEqual([0, 112]); // up 行

    anim = advanceAnim(idleAnim(), 1, 0, 125);
    calls.length = 0;
    drawActor(ctx, profile, { x: 100, y: 400 }, { roster: entry, sprites, anim });
    expect(calls.filter((c) => c.kind === "draw")[0].args.slice(0, 2)).toEqual([0, 224]); // side 行

    anim = { facing: "side", flip: true, moving: false, clockMs: 0 };
    calls.length = 0;
    ops.length = 0;
    drawActor(ctx, profile, { x: 100, y: 400 }, { roster: entry, sprites, anim });
    expect(ops).toContain("scale:-1,1");
    expect(ops[0]).toBe("save");
    expect(ops[ops.length - 1]).toBe("restore");
    expect(calls.filter((c) => c.kind === "draw")[0].args).toEqual([0, 224, 80, 112, 0, 0, AVATAR_W, AVATAR_H]);
  });

  it("缺失容错：只有 front → 静止铺 40×56；都缺 / sprites 为 null → drawAvatarRect 占位", () => {
    const { ctx, calls } = fakeCtx();
    const front = {} as HTMLImageElement;
    const sprites = spriteStore({ [entry.frontUrl as string]: front });
    drawActor(ctx, profile, { x: 100, y: 400 }, { roster: entry, sprites });
    let draws = calls.filter((c) => c.kind === "draw");
    expect(draws.length).toBe(1);
    expect(draws[0].args).toEqual([80, 345, 40, 56]);

    calls.length = 0;
    drawActor(ctx, profile, { x: 100, y: 400 }, { roster: entry, sprites: null });
    expect(calls.some((c) => c.kind === "draw")).toBe(false);
    expect(calls.some((c) => c.kind === "fill")).toBe(true);
    // 旧占位锚点：19×31 → 左上 (x-9, y-30) 起
    expect(calls[0].args[0]).toBeGreaterThanOrEqual(100 - 9);
  });

  it("drawRosterPortrait：有 sheet 画帧 0；缺图回落五维占位；无 canvas 上下文静默", () => {
    const { ctx, calls } = fakeCtx();
    const canvas = {
      width: 80,
      height: 112,
      getContext: () => ctx,
    } as unknown as HTMLCanvasElement;
    const sheet = {} as HTMLImageElement;
    const sprites = spriteStore({ [entry.sheetUrl as string]: sheet });
    drawRosterPortrait(canvas, profile, entry, sprites);
    expect(calls.filter((c) => c.kind === "draw")[0].args).toEqual([0, 0, 80, 112, 0, 0, 80, 112]);

    calls.length = 0;
    drawRosterPortrait(canvas, profile, entry, spriteStore({}));
    expect(calls.some((c) => c.kind === "fill")).toBe(true);

    const blank = { width: 80, height: 112, getContext: () => null } as unknown as HTMLCanvasElement;
    expect(() => drawRosterPortrait(blank, profile, entry, sprites)).not.toThrow();
  });
});
