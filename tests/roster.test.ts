import { describe, expect, it } from "vitest";
import {
  DEFAULT_CHAR_ID,
  createSpriteStore,
  dimsFromMeta,
  discoverRoster,
  findRosterEntry,
  type RosterMeta,
} from "../src/render/roster";

const G = "../assets/characters/roster";

function meta(id: string, name: string, extra: Partial<RosterMeta> = {}) {
  return { default: { id, name, ...extra } };
}

describe("角色名册自动发现（T-017 / D-027）", () => {
  it("从 meta/front/sheet 目录结构组装条目并按 row/col/id 稳定排序", () => {
    const list = discoverRoster(
      {
        [G + "/zeta/meta.json"]: meta("zeta", "Z 角色", { row: 2, col: 1 }),
        [G + "/alpha/meta.json"]: meta("alpha", "A 角色", { row: 1, col: 2 }),
        [G + "/beta/meta.json"]: meta("beta", "B 角色", { row: 1, col: 1 }),
        [G + "/plain/meta.json"]: meta("plain", "无名次"),
      },
      {
        [G + "/alpha/front.png"]: "./assets/a-front.png",
        [G + "/beta/front.png"]: "./assets/b-front.png",
      },
      {
        [G + "/alpha/sheet.png"]: "./assets/a-sheet.png",
        [G + "/zeta/sheet.png"]: "./assets/z-sheet.png",
      },
    );
    expect(list.map((e) => e.id)).toEqual(["beta", "alpha", "zeta", "plain"]);
    const alpha = list.filter((e) => e.id === "alpha")[0];
    expect(alpha.frontUrl).toBe("./assets/a-front.png");
    expect(alpha.sheetUrl).toBe("./assets/a-sheet.png");
    const beta = list.filter((e) => e.id === "beta")[0];
    expect(beta.sheetUrl).toBeNull();
    const zeta = list.filter((e) => e.id === "zeta")[0];
    expect(zeta.frontUrl).toBeNull();
    expect(list.filter((e) => e.id === "plain")[0].frontUrl).toBeNull();
  });

  it("P-02 v3 真素材 meta（displayName/walk、无 name/tags）自动发现：名字取 displayName，标签由 race/outfit/hair 派生", () => {
    const list = discoverRoster(
      {
        [G + "/standard-r1c1/meta.json"]: {
          default: {
            id: "standard-r1c1",
            displayName: "人类冒险者（标准人物）",
            row: 1,
            col: 1,
            race: "human",
            outfit: "tunic",
            hair: "short_brown",
            job: "none",
            walk: { sheet: "sheet.png", frameCount: 9 },
          } as unknown as RosterMeta,
        },
        [G + "/r2a-r1c2/meta.json"]: {
          default: {
            id: "r2a-r1c2-human-ponytail-adventurer",
            displayName: "棕发马尾人类冒险者",
            row: 1,
            col: 2,
            race: "human",
            outfit: "tunic",
            hair: "ponytail_brown",
            job: "none",
          } as unknown as RosterMeta,
        },
      },
      { [G + "/standard-r1c1/front.png"]: "./f1.png", [G + "/r2a-r1c2/front.png"]: "./f2.png" },
      { [G + "/standard-r1c1/sheet.png"]: "./s1.png" },
    );
    expect(list.map((e) => e.id)).toEqual(["standard-r1c1", "r2a-r1c2-human-ponytail-adventurer"]);
    expect(list[0].name).toBe("人类冒险者（标准人物）");
    expect(list[0].sheetUrl).toBe("./s1.png");
    expect(list[0].tags).toEqual(["人类", "布衣"]);
    expect(list[1].name).toBe("棕发马尾人类冒险者");
    expect(list[1].sheetUrl).toBeNull();
    expect(list[1].tags).toEqual(["人类", "布衣"]);
  });

  it("脏 meta 被忽略；空输入返回空名册（不抛错）", () => {
    const list = discoverRoster(
      {
        [G + "/bad1/meta.json"]: { default: { id: "", name: "x" } as RosterMeta },
        [G + "/bad2/meta.json"]: { default: { id: "ok", name: "" } as RosterMeta },
        [G + "/bad3/meta.json"]: "not-a-meta" as unknown as { default: RosterMeta },
      },
      {},
      {},
    );
    expect(list).toEqual([]);
    expect(discoverRoster({}, {}, {})).toEqual([]);
  });

  it("默认选中 standard-r1c1；找不到回落第一个；空名册返回 null", () => {
    const list = discoverRoster(
      {
        [G + "/other/meta.json"]: meta("other", "其他"),
        [G + "/standard-r1c1/meta.json"]: meta(DEFAULT_CHAR_ID, "默认角色", { row: 1, col: 1 }),
      },
      {},
      {},
    );
    expect(findRosterEntry(list, "other")?.id).toBe("other");
    expect(findRosterEntry(list, "missing")?.id).toBe(DEFAULT_CHAR_ID);
    expect(findRosterEntry(list, undefined)?.id).toBe(DEFAULT_CHAR_ID);
    const other = list.filter((e) => e.id === "other");
    expect(findRosterEntry(other, "missing")?.id).toBe("other");
    expect(findRosterEntry([], "x")).toBeNull();
  });

  it("dimsFromMeta 派生五维标签；缺失 / 非法回落默认值", () => {
    expect(dimsFromMeta({ id: "x", name: "x" })).toEqual({
      gender: "male",
      race: "human",
      hair: "short",
      outfit: "tunic",
      job: "swordsman",
    });
    expect(dimsFromMeta({ id: "x", name: "x", gender: "nope", race: "elf", job: "mage", hair: "buzz", outfit: "plate" })).toEqual({
      gender: "male",
      race: "elf",
      hair: "buzz",
      outfit: "plate",
      job: "mage",
    });
  });

  it("精灵加载器：失败/未完成返回 null；成功后可取并回调 onReady；重复 preload 只加载一次", () => {
    interface FakeImage {
      onload: (() => void) | null;
      onerror: (() => void) | null;
      src: string;
    }
    const images: FakeImage[] = [];
    let ready = 0;
    const store = createSpriteStore({
      onReady: () => (ready += 1),
      createImage: () => {
        const img: FakeImage = { onload: null, onerror: null, src: "" };
        images.push(img);
        return img as unknown as HTMLImageElement;
      },
    });
    store.preload(["a.png", null, undefined, "a.png", "b.png"]);
    expect(images.length).toBe(2);
    expect(store.get("a.png")).toBeNull();
    images[0].onerror && images[0].onerror();
    expect(store.get("a.png")).toBeNull();
    images[1].onload && images[1].onload();
    expect(store.get("b.png")).toBe(images[1]);
    expect(store.get("a.png")).toBeNull();
    expect(ready).toBe(1);
    store.preload(["a.png", "b.png"]);
    expect(images.length).toBe(2);
  });

  it("精灵加载器：无 Image 环境 / 构造抛错静默跳过", () => {
    const store = createSpriteStore({
      createImage: () => {
        throw new Error("no image support");
      },
    });
    expect(() => store.preload(["a.png"])).not.toThrow();
    expect(store.get("a.png")).toBeNull();
  });
});
