/**
 * 本地任务存储（S3 / T-005 只读加载；S4 / T-006 追加写入）。
 *
 * 边界：
 * - T-005 只读加载：缺失 / 空串 / 坏 JSON / 非数组 / get 抛错 → []，不写。
 * - T-006 追加写入（Q8 / Q10 / Q11）：只写 guild:v1:quests，写回 = 清理后的本地 me 数组 + 新任务；
 *   坏数据（坏 JSON / 非数组）直接覆盖为 [新任务] 并返回 reset 标记；满配额不写；
 *   set 返回 false 或抛错 → write-failed；不写其他 key（events 留 T-007）。
 */

import type { KeyValueStore } from "../platform/storage";
import { QUEST_LOCAL_MAX, isQuest, type Quest } from "../domain/quest";
import { STORAGE_KEYS } from "./profileStore";

export type QuestsLoadState = "ok" | "empty" | "corrupt" | "read-failed";

export interface StoredQuestsResult {
  state: QuestsLoadState;
  quests: unknown[];
}

/** 区分无数据（empty）/ 损坏（corrupt）/ 读取失败（read-failed）；读取失败只读返回空列表，绝不触发写回。 */
export async function loadStoredQuestsResult(store: KeyValueStore): Promise<StoredQuestsResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(STORAGE_KEYS.quests);
  } catch {
    return { state: "read-failed", quests: [] };
  }
  if (raw === null || raw === undefined || raw === "") return { state: "empty", quests: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { state: "corrupt", quests: [] };
  }
  if (!Array.isArray(parsed)) return { state: "corrupt", quests: [] };
  return { state: "ok", quests: parsed };
}

/** 读取本机发布的任务原始数组（兼容旧调用；读取失败/损坏一律返回空数组，不写回）。 */
export async function loadStoredQuests(store: KeyValueStore): Promise<unknown[]> {
  return (await loadStoredQuestsResult(store)).quests;
}

export type AppendFailureReason = "full" | "write-failed" | "read-failed";

export type AppendResult =
  | { ok: true; quest: Quest; quests: Quest[]; reset: boolean }
  | { ok: false; reason: AppendFailureReason };

export interface AppendOptions {
  /** 本机任务条数上限（默认 QUEST_LOCAL_MAX = 50；测试可传小值）。 */
  max?: number;
}

/**
 * 追加一条本机任务并整体写回 guild:v1:quests（裸 Quest[] 数组，不引入 wrapper）。
 * - 读出现有值：坏 JSON / 非数组 → 视作空并标记 reset（Q8）；只保留 isQuest 且 publisher "me" 的项；
 * - 已有 max 条 → { ok: false, reason: "full" }，不写（Q10）；
 * - set 返回 false / 抛错 → { ok: false, reason: "write-failed" }（D-005 由调用方提示，不静默）。
 */
export async function appendStoredQuest(
  store: KeyValueStore,
  quest: Quest,
  opts: AppendOptions = {},
): Promise<AppendResult> {
  const max = typeof opts.max === "number" && opts.max > 0 ? opts.max : QUEST_LOCAL_MAX;

  let raw: string | null = null;
  try {
    raw = await store.get(STORAGE_KEYS.quests);
  } catch {
    // 读取失败：不能把现有记录当空数组覆盖；保留输入由表单重试。
    return { ok: false, reason: "read-failed" };
  }

  let reset = false;
  let existing: Quest[] = [];
  if (raw) {
    let parsed: unknown = null;
    let parsedOk = true;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsedOk = false;
    }
    if (!parsedOk || !Array.isArray(parsed)) {
      reset = true;
    } else {
      existing = (parsed as unknown[]).filter(isQuest).filter((q) => q.publisher === "me");
    }
  }

  if (existing.length >= max) return { ok: false, reason: "full" };

  const next = existing.concat([quest]);
  let saved = false;
  try {
    saved = await store.set(STORAGE_KEYS.quests, JSON.stringify(next));
  } catch {
    saved = false;
  }
  if (!saved) return { ok: false, reason: "write-failed" };
  return { ok: true, quest, quests: next, reset };
}

export type MarkResult =
  | { ok: true; quest: Quest; quests: Quest[]; already: boolean }
  | { ok: false; reason: "not-found" | "write-failed" | "read-failed" };

export type DeleteResult =
  | { ok: true; quest: Quest; quests: Quest[] }
  | { ok: false; reason: "not-found" | "write-failed" | "read-failed" };

/**
 * 把本机某条任务标记为已发任务墙（T-008 Q6）：只写 guild:v1:quests 一个 key。
 * - 坏 JSON / 非数组 → 找不到记录：{ ok:false, reason:"not-found" }，不写、不覆盖；
 * - 只在该 key 的合法 me 项里找 id；找不到 → not-found；已 postedToNote === true → already 且不写；
 * - 否则整写回，仅把该条改成 postedToNote: true，其它字段原样；set false / 抛错 → write-failed。
 */
export async function markPostedToNote(store: KeyValueStore, id: string): Promise<MarkResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(STORAGE_KEYS.quests);
  } catch {
    return { ok: false, reason: "read-failed" };
  }
  if (!raw) return { ok: false, reason: "not-found" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "not-found" };
  }
  if (!Array.isArray(parsed)) return { ok: false, reason: "not-found" };

  const existing = (parsed as unknown[]).filter(isQuest).filter((q) => q.publisher === "me");
  const hit = existing.filter((q) => q.id === id)[0];
  if (!hit) return { ok: false, reason: "not-found" };
  if (hit.postedToNote === true) {
    return { ok: true, quest: hit, quests: existing, already: true };
  }

  let marked: Quest | null = null;
  const next = existing.map((q) => {
    if (q.id !== id) return q;
    const copy: Quest = { ...q, postedToNote: true };
    marked = copy;
    return copy;
  });
  if (!marked) return { ok: false, reason: "not-found" };

  let saved = false;
  try {
    saved = await store.set(STORAGE_KEYS.quests, JSON.stringify(next));
  } catch {
    saved = false;
  }
  if (!saved) return { ok: false, reason: "write-failed" };
  return { ok: true, quest: marked, quests: next, already: false };
}

/** 确认删除一条本机任务（释放 1 个名额）：读取失败或损坏时不写，保留输入可重试。 */
export async function deleteStoredQuest(store: KeyValueStore, id: string): Promise<DeleteResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(STORAGE_KEYS.quests);
  } catch {
    return { ok: false, reason: "read-failed" };
  }
  if (!raw) return { ok: false, reason: "not-found" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, reason: "not-found" };
  }
  if (!Array.isArray(parsed)) return { ok: false, reason: "not-found" };
  const existing = (parsed as unknown[]).filter(isQuest).filter((q) => q.publisher === "me");
  const hit = existing.filter((q) => q.id === id)[0];
  if (!hit) return { ok: false, reason: "not-found" };
  const next = existing.filter((q) => q.id !== id);
  let saved = false;
  try {
    saved = await store.set(STORAGE_KEYS.quests, JSON.stringify(next));
  } catch {
    saved = false;
  }
  if (!saved) return { ok: false, reason: "write-failed" };
  return { ok: true, quest: hit, quests: next };
}
