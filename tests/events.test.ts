import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../src/platform/storage";
import { EVENT_KEY, EVENT_MAX, EVENT_NAMES, appendEvent, loadEvents } from "../src/platform/events";

interface Recorder extends KeyValueStore {
  writes: string[];
}

function fakeStore(data: Record<string, string> = {}): Recorder {
  const writes: string[] = [];
  return {
    kind: "xhs",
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

describe("本地事件（T-007 Q12–Q14）", () => {
  it("事件名固定 9 个 snake_case（T-023 末尾追加 npc_talked）", () => {
    expect(EVENT_NAMES.slice()).toEqual([
      "character_created",
      "board_opened",
      "quest_published",
      "quest_accepted",
      "profile_opened",
      "quest_posted_to_note",
      "comment_guide_opened",
      "quest_accept_intent_posted",
      "npc_talked",
    ]);
    expect(EVENT_MAX).toBe(100);
  });

  it("追加只写 guild:v1:events，每次一条、只含 { t, name }", async () => {
    const data: Record<string, string> = {};
    const store = fakeStore(data);
    expect(await appendEvent(store, "character_created", 1000)).toBe(true);
    expect(await appendEvent(store, "board_opened", 2000)).toBe(true);
    expect(store.writes).toEqual([EVENT_KEY, EVENT_KEY]);
    const raw = JSON.parse(data[EVENT_KEY]) as { t: number; name: string }[];
    expect(raw).toEqual([
      { t: 1000, name: "character_created" },
      { t: 2000, name: "board_opened" },
    ]);
    expect(Object.keys(raw[0]).sort()).toEqual(["name", "t"]);
  });

  it("上限 100：保留最新 100 条，最旧的被丢弃", async () => {
    const list: { t: number; name: string }[] = [];
    for (let i = 0; i < EVENT_MAX + 5; i += 1) list.push({ t: i, name: "board_opened" });
    const data = { [EVENT_KEY]: JSON.stringify(list) };
    const store = fakeStore(data);
    await appendEvent(store, "quest_accepted", 9999);
    const raw = JSON.parse(data[EVENT_KEY]) as { t: number; name: string }[];
    expect(raw.length).toBe(EVENT_MAX);
    expect(raw[0].t).toBe(6);
    expect(raw[raw.length - 1]).toEqual({ t: 9999, name: "quest_accepted" });
  });

  it("坏 JSON / 非数组 / 非法项：坏数据自愈，loadEvents 只留合法项", async () => {
    const data: Record<string, string> = { [EVENT_KEY]: "{nope" };
    await appendEvent(fakeStore(data), "board_opened", 7);
    expect(JSON.parse(data[EVENT_KEY])).toEqual([{ t: 7, name: "board_opened" }]);

    const store = fakeStore({
      [EVENT_KEY]: JSON.stringify([{ t: 1, name: "a" }, { t: "x", name: "b" }, { t: 2, name: "" }, null]),
    });
    expect(await loadEvents(store)).toEqual([{ t: 1, name: "a" }]);
    expect(await loadEvents(fakeStore())).toEqual([]);
  });

  it("写失败静默：set 返回 false / 抛错不抛异常，返回 false", async () => {
    const failing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => false,
    };
    expect(await appendEvent(failing, "board_opened", 1)).toBe(false);
    const throwing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => {
        throw new Error("boom");
      },
    };
    expect(await appendEvent(throwing, "board_opened", 1)).toBe(false);
    const getBoom: KeyValueStore = {
      kind: "memory",
      get: async () => {
        throw new Error("get boom");
      },
      set: async () => true,
    };
    expect(await appendEvent(getBoom, "profile_opened", 2)).toBe(true);
  });

  it("顺序：连续追加保持调用顺序（内部串行队列）", async () => {
    const data: Record<string, string> = {};
    const store = fakeStore(data);
    await Promise.all([
      appendEvent(store, "character_created", 1),
      appendEvent(store, "board_opened", 2),
      appendEvent(store, "profile_opened", 3),
    ]);
    const raw = JSON.parse(data[EVENT_KEY]) as { name: string }[];
    expect(raw.map((e) => e.name)).toEqual(["character_created", "board_opened", "profile_opened"]);
  });
});
