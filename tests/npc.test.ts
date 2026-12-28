import { describe, expect, it } from "vitest";
import { createProfile } from "../src/domain/profile";
import {
  NPC_ASSET_PATHS,
  NPC_FALLBACK_NAME,
  NPC_FRAME_MS,
  NPC_IDLE_CYCLE_MS,
  NPC_NAME,
  createNpcStore,
  discoverNpcMeta,
  drawNpc,
  npcNameOf,
  parseNpcMeta,
  type NpcStore,
} from "../src/render/npc";
import { drawScene } from "../src/render/scene";
import { AVATAR_ANCHOR_X, AVATAR_ANCHOR_Y, AVATAR_H, AVATAR_W, NPC_FOOT } from "../src/world/scene";

interface FakeImage {
  src: string;
  naturalWidth: number;
  naturalHeight: number;
  onload: (() => void) | null;
  onerror: (() => void) | null;
}

function fakeImageList(): { images: FakeImage[]; createImage: () => HTMLImageElement } {
  const images: FakeImage[] = [];
  return {
    images,
    createImage: () => {
      const img: FakeImage = {
        src: "",
        naturalWidth: 0,
        naturalHeight: 0,
        onload: null,
        onerror: null,
      };
      images.push(img);
      return img as unknown as HTMLImageElement;
    },
  };
}

describe("看板娘素材加载（T-023）", () => {
  it("路径为运行时相对路径，常量与帧节奏符合口径", () => {
    expect(NPC_NAME).toBe("看板娘·艾琳");
    expect(NPC_FALLBACK_NAME).toBe("看板娘");
    expect(NPC_ASSET_PATHS.idle).toBe("./assets/npc/receptionist/idle.png");
    expect(NPC_ASSET_PATHS.front).toBe("./assets/npc/receptionist/front.png");
    expect(NPC_ASSET_PATHS.portrait).toBe("./assets/npc/receptionist/portrait.png");
    expect(NPC_FRAME_MS).toBe(300);
    expect(NPC_IDLE_CYCLE_MS).toBe(600);
    expect(NPC_FOOT).toEqual({ x: 56, y: 389 });
  });

  it("meta 解析：displayName 优先，坏 JSON / 空名 / 非对象返回 null", () => {
    expect(parseNpcMeta('{"displayName":"看板娘·艾琳","name":"艾琳"}')).toEqual({
      displayName: "看板娘·艾琳",
      name: "艾琳",
    });
    expect(parseNpcMeta({ name: " 艾琳 " })).toEqual({ name: "艾琳" });
    expect(parseNpcMeta({ default: { displayName: "小艾" } })).toEqual({ displayName: "小艾" });
    expect(parseNpcMeta("{oops")).toBeNull();
    expect(parseNpcMeta("")).toBeNull();
    expect(parseNpcMeta("[]")).toBeNull();
    expect(parseNpcMeta({ displayName: "", name: "  " })).toBeNull();
    expect(parseNpcMeta(null)).toBeNull();
    expect(discoverNpcMeta({})).toBeNull();
    expect(discoverNpcMeta({ "meta.json": '{"displayName":"看板娘·测试"}' })).toEqual({
      displayName: "看板娘·测试",
    });
    expect(npcNameOf(null)).toBe("看板娘·艾琳");
    expect(npcNameOf({ displayName: "看板娘·艾琳" })).toBe("看板娘·艾琳");
    expect(npcNameOf({ name: "艾琳" })).toBe("艾琳");
  });

  it("createNpcStore 用运行时路径加载三图；缺图/抛错保持 null，不抛异常；onReady 触发", () => {
    const list = fakeImageList();
    let ready = 0;
    const store = createNpcStore({
      createImage: list.createImage,
      onReady: () => {
        ready += 1;
      },
      meta: { displayName: "看板娘·测试" },
    });
    expect(store.name()).toBe("看板娘·测试");
    expect(list.images.map((i) => i.src)).toEqual([
      NPC_ASSET_PATHS.idle,
      NPC_ASSET_PATHS.front,
      NPC_ASSET_PATHS.portrait,
    ]);
    expect(store.get("idle")).toBeNull();
    expect(store.get("portrait")).toBeNull();

    const [idle, front, portrait] = list.images;
    idle.naturalWidth = 160;
    idle.naturalHeight = 112;
    idle.onload?.();
    expect(store.get("idle")).toBe(idle);
    expect(ready).toBe(1);
    front.onerror?.();
    expect(store.get("front")).toBeNull();
    expect(ready).toBe(2);
    portrait.naturalWidth = 320;
    portrait.naturalHeight = 360;
    portrait.onload?.();
    expect(store.get("portrait")).toBe(portrait);
    expect(ready).toBe(3);

    const throwing = createNpcStore({
      createImage: () => {
        throw new Error("no image");
      },
    });
    expect(throwing.get("idle")).toBeNull();
    expect(throwing.name()).toBe("看板娘·艾琳");
    expect(throwing.meta()).toBeDefined();
  });

  it("drawNpc：idle 2 帧按 frame 取左右帧，缺 idle 回落 front，缺图/坏尺寸/抛错返回 false", () => {
    const image = (w: number, h: number): HTMLImageElement =>
      ({ naturalWidth: w, naturalHeight: h } as unknown as HTMLImageElement);
    const calls: unknown[][] = [];
    const ctx = {
      drawImage: (...args: unknown[]) => {
        calls.push(args);
      },
    } as unknown as CanvasRenderingContext2D;
    const idle = image(160, 112);
    const front = image(80, 112);
    const storeWithIdle: NpcStore = {
      get: (kind) => (kind === "idle" ? idle : kind === "front" ? front : null),
      name: () => NPC_NAME,
      meta: () => null,
    };
    expect(drawNpc(ctx, storeWithIdle, 0)).toBe(true);
    expect(drawNpc(ctx, storeWithIdle, 1)).toBe(true);
    const dx = NPC_FOOT.x - AVATAR_ANCHOR_X;
    const dy = NPC_FOOT.y - AVATAR_ANCHOR_Y;
    expect(calls[0]).toEqual([idle, 0, 0, 80, 112, dx, dy, AVATAR_W, AVATAR_H]);
    expect(calls[1]).toEqual([idle, 80, 0, 80, 112, dx, dy, AVATAR_W, AVATAR_H]);

    const onlyFront: NpcStore = {
      get: (kind) => (kind === "front" ? front : null),
      name: () => NPC_NAME,
      meta: () => null,
    };
    calls.length = 0;
    expect(drawNpc(ctx, onlyFront, 1)).toBe(true);
    expect(calls[0]).toEqual([front, 0, 0, 80, 112, dx, dy, AVATAR_W, AVATAR_H]);

    expect(drawNpc(ctx, null, 0)).toBe(false);
    const empty: NpcStore = { get: () => null, name: () => NPC_NAME, meta: () => null };
    expect(drawNpc(ctx, empty, 0)).toBe(false);
    const zero: NpcStore = {
      get: () => image(0, 0),
      name: () => NPC_NAME,
      meta: () => null,
    };
    expect(drawNpc(ctx, zero, 0)).toBe(false);
    const throwing = {
      drawImage: () => {
        throw new Error("boom");
      },
    } as unknown as CanvasRenderingContext2D;
    expect(drawNpc(throwing, onlyFront, 0)).toBe(false);
  });

  it("drawScene y-sort：看板娘脚底 389 在桌脚底 396 之前绘制（桌子后画遮下半身）", () => {
    const profile = createProfile({
      nickname: "小冒险家",
      charId: "standard-r1c1",
      gender: "male",
      race: "human",
      hair: "short",
      outfit: "tunic",
      job: "swordsman",
    })!;
    const events: string[] = [];
    const ctx = {
      setTransform: () => undefined,
      clearRect: () => undefined,
      fillRect: () => undefined,
      drawImage: (img: { label?: string }) => {
        if (img && img.label) events.push(img.label);
      },
    } as unknown as CanvasRenderingContext2D;
    const table = { label: "table", naturalWidth: 128, naturalHeight: 56 } as unknown as HTMLImageElement;
    const npcArt = {
      label: "npc",
      naturalWidth: 80,
      naturalHeight: 112,
    } as unknown as HTMLImageElement;
    const assets = {
      get: (key: string) => (key === "table" ? table : null),
      loaded: () => [],
    };
    const npcStore: NpcStore = {
      get: (kind) => (kind === "idle" ? npcArt : null),
      name: () => NPC_NAME,
      meta: () => null,
    };
    drawScene(
      ctx,
      profile,
      { x: 180, y: 470 },
      assets,
      { npc: npcStore, npcFrame: 0 },
    );
    expect(events).toEqual(["npc", "table"]);
  });
});