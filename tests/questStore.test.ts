import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../src/platform/storage";
import { loadStoredQuests } from "../src/state/questStore";

interface Recorder extends KeyValueStore {
  writes: string[];
}

function fakeStore(data: Record<string, string> = {}): Recorder {
  const writes: string[] = [];
  return {
    kind: "memory",
    writes,
    async get(key: string): Promise<string | null> {
      return Object.prototype.hasOwnProperty.call(data, key) ? (data[key] as string) : null;
    },
    async set(key: string, value: string): Promise<boolean> {
      writes.push(key);
      data[key] = value;
      return true;
    },
  };
}

describe("loadStoredQuests（T-005 Q2 / Q3：只读）", () => {
  it("缺失 / 空串 → 空数组", async () => {
    expect(await loadStoredQuests(fakeStore())).toEqual([]);
    expect(await loadStoredQuests(fakeStore({ "guild:v1:quests": "" }))).toEqual([]);
  });

  it("坏 JSON / 非数组 → 空数组（不抛错）", async () => {
    expect(await loadStoredQuests(fakeStore({ "guild:v1:quests": "{not-json" }))).toEqual([]);
    expect(await loadStoredQuests(fakeStore({ "guild:v1:quests": "{\"a\":1}" }))).toEqual([]);
    expect(await loadStoredQuests(fakeStore({ "guild:v1:quests": "\"text\"" }))).toEqual([]);
    expect(await loadStoredQuests(fakeStore({ "guild:v1:quests": "null" }))).toEqual([]);
  });

  it("合法数组原样返回（逐项校验交给 mergeQuests）", async () => {
    const list = [{ id: "me-1" }, { id: "me-2" }, "bad"];
    const store = fakeStore({ "guild:v1:quests": JSON.stringify(list) });
    expect(await loadStoredQuests(store)).toEqual(list);
  });

  it("不改 key 名，且全程不写入任何 key", async () => {
    const store = fakeStore({ "guild:v1:quests": JSON.stringify([{ id: "me-1" }]) });
    await loadStoredQuests(store);
    await loadStoredQuests(fakeStore());
    expect(store.writes).toEqual([]);
  });

  it("get 抛错时返回空数组（不向上抛）", async () => {
    const store: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("boom");
      },
      async set(): Promise<boolean> {
        return true;
      },
    };
    await expect(loadStoredQuests(store)).resolves.toEqual([]);
  });
});
