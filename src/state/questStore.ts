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

/** 读取本机发布的任务原始数组；任何异常一律回落空数组（不写回、不提示）。 */
export async function loadStoredQuests(store: KeyValueStore): Promise<unknown[]> {
  let raw: string | null = null;
  try {
    raw = await store.get(STORAGE_KEYS.quests);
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
  return Array.isArray(parsed) ? parsed : [];
}

export type AppendFailureReason = "full" | "write-failed";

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
    raw = null;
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
