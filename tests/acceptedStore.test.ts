import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../src/platform/storage";
import {
  ACCEPTED_KEY,
  appendAccepted,
  loadAccepted,
  type AcceptResult,
} from "../src/state/acceptedStore";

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

describe("loadAccepted（T-007 Q1）", () => {
  it("缺失 / 空串 / 坏 JSON / 非数组 / get 抛错 → 空数组", async () => {
    expect(await loadAccepted(fakeStore())).toEqual([]);
    expect(await loadAccepted(fakeStore({ [ACCEPTED_KEY]: "" }))).toEqual([]);
    expect(await loadAccepted(fakeStore({ [ACCEPTED_KEY]: "{nope" }))).toEqual([]);
    expect(await loadAccepted(fakeStore({ [ACCEPTED_KEY]: JSON.stringify({ a: 1 }) }))).toEqual([]);
    const boom: KeyValueStore = {
      kind: "memory",
      get: async () => {
        throw new Error("get boom");
      },
      set: async () => true,
    };
    expect(await loadAccepted(boom)).toEqual([]);
  });

  it("只留合法项（id 非空 ≤64、at 有限数），非法项丢弃", async () => {
    const data = {
      [ACCEPTED_KEY]: JSON.stringify([
        { id: "seed-01", at: 5 },
        { id: "", at: 1 },
        { id: "x".repeat(65), at: 1 },
        { id: "seed-02", at: "5" },
        { id: "seed-03", at: null },
        { id: "  seed-05  ", at: 3 },
        null,
        42,
      ]),
    };
    const list = await loadAccepted(fakeStore(data));
    expect(list).toEqual([
      { id: "seed-01", at: 5 },
      { id: "seed-05", at: 3 },
    ]);
  });

  it("同 id 重复记录去重并保留最早一条（at 最小）", async () => {
    const data = {
      [ACCEPTED_KEY]: JSON.stringify([
        { id: "seed-01", at: 9 },
        { id: "seed-02", at: 4 },
        { id: "seed-01", at: 2 },
      ]),
    };
    expect(await loadAccepted(fakeStore(data))).toEqual([
      { id: "seed-01", at: 2 },
      { id: "seed-02", at: 4 },
    ]);
  });
});

describe("appendAccepted（T-007 Q1 / Q6 / Q17）", () => {
  it("空存储：写一次 guild:v1:accepted，写回裸数组", async () => {
    const data: Record<string, string> = {};
    const store = fakeStore(data);
    const res: AcceptResult = await appendAccepted(store, { id: "seed-01", at: 100 });
    expect(res).toEqual({
      ok: true,
      record: { id: "seed-01", at: 100 },
      accepted: [{ id: "seed-01", at: 100 }],
      already: false,
      reset: false,
    });
    expect(store.writes).toEqual([ACCEPTED_KEY]);
    expect(JSON.parse(data[ACCEPTED_KEY])).toEqual([{ id: "seed-01", at: 100 }]);
    expect(Object.keys(data)).toEqual([ACCEPTED_KEY]);
  });

  it("保留已有合法项、清理非法项与重复项后追加", async () => {
    const data = {
      [ACCEPTED_KEY]: JSON.stringify([
        { id: "seed-02", at: 7 },
        { id: "bad", at: "x" },
        { id: "seed-02", at: 1 },
      ]),
    };
    const res = await appendAccepted(fakeStore(data), { id: "seed-03", at: 8 });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.accepted).toEqual([
        { id: "seed-02", at: 1 },
        { id: "seed-03", at: 8 },
      ]);
    }
    expect(JSON.parse(data[ACCEPTED_KEY])).toEqual([
      { id: "seed-02", at: 1 },
      { id: "seed-03", at: 8 },
    ]);
  });

  it("同 id 幂等：already:true 且不写", async () => {
    const data = { [ACCEPTED_KEY]: JSON.stringify([{ id: "seed-01", at: 3 }]) };
    const store = fakeStore(data);
    const res = await appendAccepted(store, { id: "seed-01", at: 99 });
    expect(res).toEqual({
      ok: true,
      record: { id: "seed-01", at: 3 },
      accepted: [{ id: "seed-01", at: 3 }],
      already: true,
      reset: false,
    });
    expect(store.writes).toEqual([]);
  });

  it("坏数据（坏 JSON / 非数组）：覆盖为 [新记录] 并带 reset", async () => {
    for (const bad of ["{nope", JSON.stringify({ items: [] })]) {
      const data = { [ACCEPTED_KEY]: bad };
      const res = await appendAccepted(fakeStore(data), { id: "seed-01", at: 5 });
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.reset).toBe(true);
        expect(res.already).toBe(false);
        expect(res.accepted).toEqual([{ id: "seed-01", at: 5 }]);
      }
      expect(JSON.parse(data[ACCEPTED_KEY])).toEqual([{ id: "seed-01", at: 5 }]);
    }
  });

  it("满配额：{ok:false, reason:\"full\"} 不写", async () => {
    const data = { [ACCEPTED_KEY]: JSON.stringify([{ id: "seed-02", at: 1 }]) };
    const store = fakeStore(data);
    const res = await appendAccepted(store, { id: "seed-01", at: 2 }, { max: 1 });
    expect(res).toEqual({ ok: false, reason: "full" });
    expect(store.writes).toEqual([]);
    expect(JSON.parse(data[ACCEPTED_KEY])).toEqual([{ id: "seed-02", at: 1 }]);
  });

  it("set 返回 false / 抛错 → write-failed；get 抛错按空处理", async () => {
    const failing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => false,
    };
    expect(await appendAccepted(failing, { id: "seed-01", at: 1 })).toEqual({
      ok: false,
      reason: "write-failed",
    });
    const throwing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => {
        throw new Error("set boom");
      },
    };
    expect(await appendAccepted(throwing, { id: "seed-01", at: 1 })).toEqual({
      ok: false,
      reason: "write-failed",
    });
    const getBoom: KeyValueStore = {
      kind: "memory",
      get: async () => {
        throw new Error("get boom");
      },
      set: async () => true,
    };
    const res = await appendAccepted(getBoom, { id: "seed-01", at: 1 });
    expect(res.ok).toBe(true);
  });

  it("零碰 guild:v1:quests 与 guild:v1:events", async () => {
    const data: Record<string, string> = {
      "guild:v1:quests": "[]",
      "guild:v1:events": "[]",
    };
    const store = fakeStore(data);
    await appendAccepted(store, { id: "seed-01", at: 4 });
    expect(store.writes).toEqual([ACCEPTED_KEY]);
    expect(data["guild:v1:quests"]).toBe("[]");
    expect(data["guild:v1:events"]).toBe("[]");
  });
});
