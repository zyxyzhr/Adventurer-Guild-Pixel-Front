import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../src/platform/storage";
import type { Quest } from "../src/domain/quest";
import {
  appendStoredQuest,
  deleteStoredQuest,
  loadStoredQuests,
  loadStoredQuestsResult,
  markPostedToNote,
} from "../src/state/questStore";
import { createXhsStore } from "../src/platform/storage";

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

function quest(id: string, over: Partial<Quest> = {}): Quest {
  return {
    id,
    title: "我发布的测试任务",
    category: "code",
    description: "描述",
    rewardLabel: "一杯热可可",
    deliveryNote: "交付说明",
    publisher: "me",
    status: "open",
    acceptedBy: null,
    createdAt: 1798084999999,
    ...over,
  };
}

describe("appendStoredQuest（T-006 Q8 / Q10 / Q11）", () => {
  it("空存储：写一次 guild:v1:quests，值为 [新任务] 裸数组，reset=false", async () => {
    const store = fakeStore();
    const fresh = quest("me-9");
    const result = await appendStoredQuest(store, fresh);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reset).toBe(false);
    expect(result.quest).toEqual(fresh);
    expect(result.quests).toEqual([fresh]);
    expect(store.writes).toEqual(["guild:v1:quests"]);
  });

  it("保留现有 me 项、追加在尾；非法项与混入的 seed 发布者项被清理；不写 events", async () => {
    const data: Record<string, string> = {
      "guild:v1:quests": JSON.stringify([
        quest("me-1", { createdAt: 100 }),
        { ...quest("me-bad"), title: "" },
        { ...quest("me-seedpub"), publisher: "seed" },
        "bad",
      ]),
      "guild:v1:events": "[]",
    };
    const store = fakeStore(data);
    const fresh = quest("me-2", { createdAt: 200 });
    const result = await appendStoredQuest(store, fresh);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.reset).toBe(false);
    expect(result.quests.map((q) => q.id)).toEqual(["me-1", "me-2"]);
    expect(store.writes).toEqual(["guild:v1:quests"]);
    expect(store.writes).not.toContain("guild:v1:events");
    expect(data["guild:v1:events"]).toBe("[]");
    const saved = JSON.parse(data["guild:v1:quests"]) as Quest[];
    expect(saved.map((q) => q.id)).toEqual(["me-1", "me-2"]);
    expect("postedToNote" in saved[1]).toBe(false);
  });

  it("坏 JSON / 非数组：直接覆盖为 [新任务] 并返回 reset=true", async () => {
    for (const bad of ["{not-json", JSON.stringify({ items: [] }), JSON.stringify("text")]) {
      const store = fakeStore({ "guild:v1:quests": bad });
      const fresh = quest("me-reset");
      const result = await appendStoredQuest(store, fresh);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.reset).toBe(true);
      expect(result.quests).toEqual([fresh]);
      expect(store.writes).toEqual(["guild:v1:quests"]);
    }
  });

  it("满配额：返回 full、不写任何 key", async () => {
    const store = fakeStore({ "guild:v1:quests": JSON.stringify([quest("me-1"), quest("me-2")]) });
    const result = await appendStoredQuest(store, quest("me-3"), { max: 2 });
    expect(result).toEqual({ ok: false, reason: "full" });
    expect(store.writes).toEqual([]);
  });

  it("set 返回 false → write-failed（不抛错、不静默）", async () => {
    const store = fakeStore();
    store.set = async (): Promise<boolean> => false;
    const result = await appendStoredQuest(store, quest("me-x"));
    expect(result).toEqual({ ok: false, reason: "write-failed" });
  });

  it("set 抛错 → write-failed；get 抛错 → read-failed（不覆盖原记录）", async () => {
    const store = fakeStore();
    store.set = async (): Promise<boolean> => {
      throw new Error("quota");
    };
    await expect(appendStoredQuest(store, quest("me-x"))).resolves.toEqual({ ok: false, reason: "write-failed" });

    const store2 = fakeStore();
    store2.get = async (): Promise<string | null> => {
      throw new Error("boom");
    };
    await expect(appendStoredQuest(store2, quest("me-y"))).resolves.toEqual({
      ok: false,
      reason: "read-failed",
    });
    expect(store2.writes).toEqual([]);
  });
});

describe("markPostedToNote（T-008 Q6）", () => {
  it("正常：只改该条 postedToNote:true，其它字段原样，只写 guild:v1:quests", async () => {
    const data: Record<string, string> = {
      "guild:v1:quests": JSON.stringify([quest("me-1"), quest("me-2")]),
    };
    const store = fakeStore(data);
    const res = await markPostedToNote(store, "me-1");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.already).toBe(false);
      expect(res.quest.postedToNote).toBe(true);
      expect(res.quests.map((q) => q.id)).toEqual(["me-1", "me-2"]);
    }
    expect(store.writes).toEqual(["guild:v1:quests"]);
    const saved = JSON.parse(data["guild:v1:quests"]) as Quest[];
    expect(saved[0].postedToNote).toBe(true);
    expect(saved[0].title).toBe("我发布的测试任务");
    expect(saved[0].description).toBe("描述");
    expect(saved[0].deliveryNote).toBe("交付说明");
    expect(saved[0].createdAt).toBe(1798084999999);
    expect("postedToNote" in saved[1]).toBe(false);
  });

  it("已 postedToNote:true → ok:true already:true 且不写", async () => {
    const data: Record<string, string> = {
      "guild:v1:quests": JSON.stringify([quest("me-1", { postedToNote: true })]),
    };
    const store = fakeStore(data);
    const res = await markPostedToNote(store, "me-1");
    expect(res).toMatchObject({ ok: true, already: true });
    expect(store.writes).toEqual([]);
  });

  it("找不到 id / 种子属于别人 / 缺失 key → not-found 不写", async () => {
    const store = fakeStore({
      "guild:v1:quests": JSON.stringify([quest("me-1"), { ...quest("seed-01"), publisher: "seed" }]),
    });
    expect(await markPostedToNote(store, "seed-01")).toEqual({ ok: false, reason: "not-found" });
    expect(await markPostedToNote(store, "nope")).toEqual({ ok: false, reason: "not-found" });
    expect(await markPostedToNote(fakeStore(), "me-1")).toEqual({ ok: false, reason: "not-found" });
    expect(store.writes).toEqual([]);
  });

  it("坏 JSON / 非数组 → not-found 且不覆盖原数据", async () => {
    for (const raw of ["{not-json", "{\"a\":1}", "null", "\"x\""]) {
      const data = { "guild:v1:quests": raw };
      const store = fakeStore(data);
      expect(await markPostedToNote(store, "me-1")).toEqual({ ok: false, reason: "not-found" });
      expect(store.writes).toEqual([]);
      expect(data["guild:v1:quests"]).toBe(raw);
    }
  });

  it("写失败（set false / 抛错）→ write-failed", async () => {
    const data: Record<string, string> = { "guild:v1:quests": JSON.stringify([quest("me-1")]) };
    const store: KeyValueStore = {
      kind: "memory",
      async get(key: string): Promise<string | null> {
        return data[key] ?? null;
      },
      async set(): Promise<boolean> {
        return false;
      },
    };
    expect(await markPostedToNote(store, "me-1")).toEqual({ ok: false, reason: "write-failed" });
    const throwing: KeyValueStore = {
      kind: "memory",
      async get(key: string): Promise<string | null> {
        return data[key] ?? null;
      },
      async set(): Promise<boolean> {
        throw new Error("boom");
      },
    };
    expect(await markPostedToNote(throwing, "me-1")).toEqual({ ok: false, reason: "write-failed" });
    // 原数据未变
    expect(JSON.parse(data["guild:v1:quests"])[0].postedToNote).toBeUndefined();
  });

  it("get 抛错 → read-failed 不抛、不写", async () => {
    const store: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("boom");
      },
      async set(): Promise<boolean> {
        return true;
      },
    };
    expect(await markPostedToNote(store, "me-1")).toEqual({ ok: false, reason: "read-failed" });
  });
});

describe("读取状态区分 / 读失败保护 / 删除整理（T-030 P0）", () => {
  it("loadStoredQuestsResult 区分 empty / corrupt / ok / read-failed", async () => {
    expect(await loadStoredQuestsResult(fakeStore())).toEqual({ state: "empty", quests: [] });
    expect(await loadStoredQuestsResult(fakeStore({ "guild:v1:quests": "" }))).toEqual({ state: "empty", quests: [] });
    expect(await loadStoredQuestsResult(fakeStore({ "guild:v1:quests": "{bad" }))).toEqual({ state: "corrupt", quests: [] });
    expect(await loadStoredQuestsResult(fakeStore({ "guild:v1:quests": "{\"a\":1}" }))).toEqual({ state: "corrupt", quests: [] });
    const ok = await loadStoredQuestsResult(fakeStore({ "guild:v1:quests": JSON.stringify([quest("me-1")]) }));
    expect(ok.state).toBe("ok");
    expect(ok.quests.length).toBe(1);
    const throwing: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("boom");
      },
      async set(): Promise<boolean> {
        return true;
      },
    };
    expect(await loadStoredQuestsResult(throwing)).toEqual({ state: "read-failed", quests: [] });
  });

  it("回归：getStorage 对 guild:v1:quests 读取抛错一次时追加，不覆盖第一条；恢复后重试两条都在", async () => {
    const bag = new Map<string, string>();
    let failNext = false;
    const mt = {
      async getStorage({ key }: { key: string }) {
        if (key === "guild:v1:quests" && failNext) {
          failNext = false;
          throw new Error("simulated getStorage failure");
        }
        return { data: bag.has(key) ? (bag.get(key) as string) : null };
      },
      async setStorage({ key, data }: { key: string; data: string }) {
        bag.set(key, data);
        return { errMsg: "setStorage:ok" };
      },
    };
    const store = createXhsStore(mt);
    const first = quest("me-1");
    const second = quest("me-2");
    expect((await appendStoredQuest(store, first)).ok).toBe(true);
    failNext = true;
    const failed = await appendStoredQuest(store, second);
    expect(failed).toEqual({ ok: false, reason: "read-failed" });
    // 原记录完好，没有被当成空数组覆盖
    expect(JSON.parse(bag.get("guild:v1:quests") as string).map((q: Quest) => q.id)).toEqual(["me-1"]);
    const retried = await appendStoredQuest(store, second);
    expect(retried.ok).toBe(true);
    if (retried.ok) {
      expect(retried.quests.map((q) => q.id)).toEqual(["me-1", "me-2"]);
      expect(retried.reset).toBe(false);
    }
    expect(JSON.parse(bag.get("guild:v1:quests") as string).map((q: Quest) => q.id)).toEqual(["me-1", "me-2"]);
  });

  it("deleteStoredQuest：确认删除只删一条并释放名额；读失败/写失败/损坏不写", async () => {
    const data: Record<string, string> = {
      "guild:v1:quests": JSON.stringify([quest("me-1"), quest("me-2")]),
    };
    const store = fakeStore(data);
    const res = await deleteStoredQuest(store, "me-1");
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.quests.map((q) => q.id)).toEqual(["me-2"]);
    expect(store.writes).toEqual(["guild:v1:quests"]);
    const added = await appendStoredQuest(store, quest("me-3"), { max: 2 });
    expect(added.ok).toBe(true);

    const throwingStore: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("boom");
      },
      async set(): Promise<boolean> {
        return true;
      },
    };
    expect(await deleteStoredQuest(throwingStore, "me-2")).toEqual({ ok: false, reason: "read-failed" });

    const failWriteData: Record<string, string> = { "guild:v1:quests": JSON.stringify([quest("me-1")]) };
    const failWriteStore: KeyValueStore = {
      kind: "memory",
      async get(key: string): Promise<string | null> {
        return failWriteData[key] ?? null;
      },
      async set(): Promise<boolean> {
        return false;
      },
    };
    expect(await deleteStoredQuest(failWriteStore, "me-1")).toEqual({ ok: false, reason: "write-failed" });
    expect(JSON.parse(failWriteData["guild:v1:quests"])[0].id).toBe("me-1");
    expect(await deleteStoredQuest(fakeStore({ "guild:v1:quests": "{bad" }), "me-1")).toEqual({
      ok: false,
      reason: "not-found",
    });
  });
});
