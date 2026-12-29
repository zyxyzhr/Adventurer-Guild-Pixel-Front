import { describe, expect, it } from "vitest";
import type { KeyValueStore } from "../src/platform/storage";
import {
  INTENTS_KEY,
  INTENT_LOCAL_MAX,
  isIntentRecord,
  loadIntentsResult,
  markIntentSubmitted,
  normalizeIntentList,
  saveGeneratedIntent,
  type IntentRecord,
} from "../src/state/intentStore";

function fakeStore(data: Record<string, string> = {}): KeyValueStore & { writes: string[] } {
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

function input(over: Partial<Omit<IntentRecord, "status" | "submittedAt">> = {}) {
  return {
    questId: "pinned-recruit",
    questTitle: "征集悬赏人和冒险者",
    category: "code" as const,
    skill: "像素头像绘制",
    availability: "今晚 2 小时",
    reward: "一杯热可可",
    createdAt: 1798520000000,
    ...over,
  };
}

describe("本机求接记录 intentStore（T-030 P0）", () => {
  it("读取状态区分 empty / corrupt / read-failed / ok；坏项被清理", async () => {
    expect(await loadIntentsResult(fakeStore())).toEqual({ state: "empty", intents: [] });
    expect(await loadIntentsResult(fakeStore({ [INTENTS_KEY]: "{bad" }))).toEqual({
      state: "corrupt",
      intents: [],
    });
    expect(await loadIntentsResult(fakeStore({ [INTENTS_KEY]: "{\"a\":1}" }))).toEqual({
      state: "corrupt",
      intents: [],
    });
    const throwing: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("getStorage:fail");
      },
      async set(): Promise<boolean> {
        return true;
      },
    };
    expect(await loadIntentsResult(throwing)).toEqual({ state: "read-failed", intents: [] });
    const ok = await loadIntentsResult(
      fakeStore({
        [INTENTS_KEY]: JSON.stringify([
          { ...input(), status: "submitted", submittedAt: 1798520100000 },
          { ...input(), questId: "x", status: "bad" },
          { ...input() },
        ]),
      }),
    );
    expect(ok.state).toBe("ok");
    expect(ok.intents.length).toBe(1);
    expect(ok.intents[0].status).toBe("submitted");
  });

  it("normalizeIntentList 同 questId 只保留最早一条，非法项丢弃；支持 guild-collect 置顶分类", () => {
    const list = normalizeIntentList([
      null,
      { ...input(), status: "generated" },
      { ...input(), questId: "code-1", category: "code", status: "generated" },
      { ...input(), questId: "bad-cat", category: "other", status: "generated" },
      { ...input(), status: "submitted", skill: "覆盖项" },
    ]);
    expect(list.map((r) => r.questId)).toEqual(["pinned-recruit", "code-1"]);
    expect(list[0].skill).toBe("像素头像绘制");
    expect(isIntentRecord({ ...input(), status: "submitted" })).toBe(true);
    expect(isIntentRecord({ ...input(), createdAt: NaN })).toBe(false);
    expect(isIntentRecord({ ...input(), skill: "" })).toBe(false);
  });

  it("保存 generated：读失败不覆盖原记录；损坏数据重置并报告 reset；同 questId 覆盖且回到 generated", async () => {
    const data: Record<string, string> = {};
    const store = fakeStore(data);
    const first = await saveGeneratedIntent(store, input());
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.reset).toBe(false);
      expect(first.record.status).toBe("generated");
    }
    expect(JSON.parse(data[INTENTS_KEY])[0].status).toBe("generated");

    const mark = await markIntentSubmitted(store, "pinned-recruit", 1798520999000);
    expect(mark.ok).toBe(true);
    const again = await saveGeneratedIntent(store, input({ skill: "改过的技能" }));
    expect(again.ok).toBe(true);
    if (again.ok) {
      expect(again.intents.length).toBe(1);
      expect(again.record.status).toBe("generated");
      expect(again.record.skill).toBe("改过的技能");
      expect(again.record.submittedAt).toBeUndefined();
    }

    const corruptData: Record<string, string> = { [INTENTS_KEY]: "{bad" };
    const resetRes = await saveGeneratedIntent(fakeStore(corruptData), input());
    expect(resetRes.ok).toBe(true);
    if (resetRes.ok) expect(resetRes.reset).toBe(true);

    const bag = new Map<string, string>();
    const failing: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("boom");
      },
      async set(key: string, value: string): Promise<boolean> {
        bag.set(key, value);
        return true;
      },
    };
    expect(await saveGeneratedIntent(failing, input())).toEqual({ ok: false, reason: "read-failed" });
    expect(bag.size).toBe(0);
  });

  it("满 50 条返回 full 不写；同 questId 更新不占新名额；非法输入 invalid", async () => {
    const many = Array.from({ length: INTENT_LOCAL_MAX }, (_, i) => ({
      ...input({ questId: "q-" + i, createdAt: 1000 + i }),
      status: "submitted" as const,
      submittedAt: 2000 + i,
    }));
    const data: Record<string, string> = { [INTENTS_KEY]: JSON.stringify(many) };
    const store = fakeStore(data);
    expect(await saveGeneratedIntent(store, input({ questId: "new-one" }))).toEqual({
      ok: false,
      reason: "full",
    });
    expect(store.writes).toEqual([]);
    const update = await saveGeneratedIntent(store, input({ questId: "q-0", skill: "更新" }));
    expect(update.ok).toBe(true);
    if (update.ok) expect(update.intents.length).toBe(INTENT_LOCAL_MAX);
    expect(await saveGeneratedIntent(store, input({ skill: "" }))).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("markIntentSubmitted：仅成功后标记 submitted；已标记 already 不写；读失败/写失败/不存在不写", async () => {
    const data: Record<string, string> = {};
    const store = fakeStore(data);
    await saveGeneratedIntent(store, input());
    const ok = await markIntentSubmitted(store, "pinned-recruit", 1798520100000);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.already).toBe(false);
      expect(ok.record.status).toBe("submitted");
      expect(ok.record.submittedAt).toBe(1798520100000);
    }
    const writesBefore = store.writes.length;
    const already = await markIntentSubmitted(store, "pinned-recruit", 1798520200000);
    expect(already).toMatchObject({ ok: true, already: true });
    expect(store.writes.length).toBe(writesBefore);
    expect(await markIntentSubmitted(store, "missing", 1)).toEqual({ ok: false, reason: "not-found" });

    const readFail: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        throw new Error("boom");
      },
      async set(): Promise<boolean> {
        return true;
      },
    };
    expect(await markIntentSubmitted(readFail, "pinned-recruit", 1)).toEqual({
      ok: false,
      reason: "read-failed",
    });

    const writeFail: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        return data[INTENTS_KEY] ?? null;
      },
      async set(): Promise<boolean> {
        return false;
      },
    };
    const data2 = { [INTENTS_KEY]: JSON.stringify([{ ...input(), status: "generated" }]) };
    const writeFail2: KeyValueStore = {
      kind: "memory",
      async get(): Promise<string | null> {
        return data2[INTENTS_KEY] ?? null;
      },
      async set(): Promise<boolean> {
        return false;
      },
    };
    expect(await markIntentSubmitted(writeFail2, "pinned-recruit", 1)).toEqual({
      ok: false,
      reason: "write-failed",
    });
    expect(writeFail.kind).toBe("memory");
  });
});
