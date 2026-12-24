/**
 * 本地接取记录（T-007 Q1）：key guild:v1:accepted，裸数组 { id, at }[]，上限 QUESTS_ACCEPTED_MAX。
 *
 * 边界：
 * - 不碰 guild:v1:quests（种子是代码常量，接取态在运行时由 applyAccepted 合成，T-007 Q2）。
 * - loadAccepted：缺失 / 空串 / 坏 JSON / 非数组 / get 抛错 → []；只留合法项并按 id 去重（保留最早一条）。
 * - appendAccepted：语义照 appendStoredQuest —— 同 id 返回 already 不写；满 full；坏数据覆盖并重置；
 *   set false / 抛错 → write-failed（D-005 由调用方提示，不静默）；只写 guild:v1:accepted 一个 key。
 */

import type { KeyValueStore } from "../platform/storage";
import {
  QUESTS_ACCEPTED_MAX,
  isAcceptedRecord,
  normalizeAcceptedList,
  type AcceptedRecord,
} from "../domain/quest";

export const ACCEPTED_KEY = "guild:v1:accepted";

/** 读取本机接取记录；任何异常一律回落空数组（不写回、不提示）。 */
export async function loadAccepted(store: KeyValueStore): Promise<AcceptedRecord[]> {
  let raw: string | null = null;
  try {
    raw = await store.get(ACCEPTED_KEY);
  } catch {
    return [];
  }
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  return normalizeAcceptedList(parsed);
}

export type AcceptFailureReason = "full" | "write-failed";

export type AcceptResult =
  | { ok: true; record: AcceptedRecord; accepted: AcceptedRecord[]; already: boolean; reset: boolean }
  | { ok: false; reason: AcceptFailureReason };

export interface AcceptOptions {
  /** 本机接取记录上限（默认 QUESTS_ACCEPTED_MAX = 50；测试可传小值）。 */
  max?: number;
}

/**
 * 追加一条接取记录并整体写回 guild:v1:accepted（裸 { id, at }[] 数组）。
 * - 已有同 id → { ok:true, already:true } 不写（幂等）；
 * - 坏 JSON / 非数组 → 覆盖为 [新记录] 并带 reset（Q6）；
 * - 已有 max 条 → { ok:false, reason:"full" } 不写；
 * - set 返回 false / 抛错 → { ok:false, reason:"write-failed" }。
 */
export async function appendAccepted(
  store: KeyValueStore,
  record: AcceptedRecord,
  opts: AcceptOptions = {},
): Promise<AcceptResult> {
  const max = typeof opts.max === "number" && opts.max > 0 ? opts.max : QUESTS_ACCEPTED_MAX;

  let raw: string | null = null;
  try {
    raw = await store.get(ACCEPTED_KEY);
  } catch {
    raw = null;
  }

  let reset = false;
  let existing: AcceptedRecord[] = [];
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
      existing = normalizeAcceptedList(parsed);
    }
  }

  const hit = existing.filter((r) => r.id === record.id)[0];
  if (hit) {
    if (reset) await writeBack(store, existing);
    return { ok: true, record: hit, accepted: existing, already: true, reset };
  }

  if (existing.length >= max) return { ok: false, reason: "full" };

  const clean: AcceptedRecord = { id: record.id.trim(), at: record.at };
  if (!isAcceptedRecord(clean)) return { ok: false, reason: "write-failed" };

  const next = existing.concat([clean]);
  const saved = await writeBack(store, next);
  if (!saved) return { ok: false, reason: "write-failed" };
  return { ok: true, record: clean, accepted: next, already: false, reset };
}

async function writeBack(store: KeyValueStore, list: AcceptedRecord[]): Promise<boolean> {
  try {
    return await store.set(ACCEPTED_KEY, JSON.stringify(list));
  } catch {
    return false;
  }
}
