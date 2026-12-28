// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CharacterProfile } from "../src/domain/profile";
import type { RosterEntry } from "../src/render/roster";
import { renderHallScene } from "../src/views/hall";

const ROSTER: RosterEntry[] = [
  {
    id: "standard-r1c1",
    name: "见习剑士",
    meta: { id: "standard-r1c1", name: "见习剑士", row: 1, col: 1, gender: "male", race: "human", hair: "short", outfit: "tunic", job: "swordsman" },
    frontUrl: "./assets/characters/roster/standard-r1c1/front.png",
    sheetUrl: "./assets/characters/roster/standard-r1c1/sheet.png",
    tags: ["人类", "剑士"],
  },
  {
    id: "standard-r1c2",
    name: "森林法师",
    meta: { id: "standard-r1c2", name: "森林法师", row: 1, col: 2, gender: "female", race: "elf", hair: "ponytail", outfit: "robe", job: "mage" },
    frontUrl: "./assets/characters/roster/standard-r1c2/front.png",
    sheetUrl: null,
    tags: ["精灵", "法师"],
  },
];

function profileOf(charId: string): CharacterProfile {
  return {
    schemaVersion: 2,
    charId,
    nickname: "小冒险家",
    gender: "male",
    race: "human",
    hair: "short",
    outfit: "tunic",
    job: "swordsman",
    createdAt: 1,
  };
}

class FakeImage {
  onload: ((this: unknown, ev: Event) => unknown) | null = null;
  onerror: ((this: unknown, ev: Event) => unknown) | null = null;
  src = "";
  static all: FakeImage[] = [];
  constructor() {
    FakeImage.all.push(this);
  }
  fireLoad(): void {
    if (this.onload) this.onload.call(this, new Event("load"));
  }
}

describe("T-027 大厅 HUD 缩略图跟随所选角色", () => {
  let drawn: unknown[];
  let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let root: HTMLElement;

  beforeEach(() => {
    FakeImage.all = [];
    drawn = [];
    vi.stubGlobal("Image", FakeImage as unknown as typeof Image);
    originalGetContext = HTMLCanvasElement.prototype.getContext;
    const chipCtx = {
      fillStyle: "#000000",
      clearRect: () => undefined,
      fillRect: () => undefined,
      drawImage: (...args: unknown[]) => {
        drawn.push(args[0]);
      },
    };
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
      if (this.className === "scene__chipavatar") {
        return chipCtx as unknown as CanvasRenderingContext2D;
      }
      return null;
    } as typeof HTMLCanvasElement.prototype.getContext;
    root = document.createElement("div");
    document.body.appendChild(root);
  });

  afterEach(() => {
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  function mount(charId: string): () => void {
    return renderHallScene({
      root,
      profile: profileOf(charId),
      rosterList: ROSTER,
      onOpenBoard: () => undefined,
      onOpenProfile: () => undefined,
    });
  }

  function imageWithSrc(url: string): FakeImage {
    const hit = FakeImage.all.filter((img) => img.src === url)[0];
    if (!hit) throw new Error("image not preloaded: " + url);
    return hit;
  }

  it("sprite store onReady 后重绘 chip，并绘制 profile.charId 对应的 entry（不是旧五维 fallback）", () => {
    const leave = mount("standard-r1c1");
    const chip = root.querySelector(".scene__chipavatar") as HTMLCanvasElement;
    expect(chip.width).toBe(80);
    expect(chip.height).toBe(112);
    // 初始化时图片尚未加载：chip 走旧五维占位，没有 drawImage。
    expect(drawn.length).toBe(0);

    const sheet = imageWithSrc("./assets/characters/roster/standard-r1c1/sheet.png");
    sheet.fireLoad();
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn[drawn.length - 1]).toBe(sheet);

    // front 后加载也不覆盖 sheet 第一帧。
    imageWithSrc("./assets/characters/roster/standard-r1c1/front.png").fireLoad();
    expect(drawn[drawn.length - 1]).toBe(sheet);
    leave();
  });

  it("切换角色重新进入大厅后，HUD 画的是新角色（只有 front 时用 front）", () => {
    let leave = mount("standard-r1c1");
    const sheet1 = imageWithSrc("./assets/characters/roster/standard-r1c1/sheet.png");
    sheet1.fireLoad();
    expect(drawn[drawn.length - 1]).toBe(sheet1);
    leave();

    root.textContent = "";
    drawn = [];
    FakeImage.all = [];
    leave = mount("standard-r1c2");
    const front2 = imageWithSrc("./assets/characters/roster/standard-r1c2/front.png");
    front2.fireLoad();
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn[drawn.length - 1]).toBe(front2);
    expect(drawn).not.toContain(sheet1);
    leave();
  });
});
