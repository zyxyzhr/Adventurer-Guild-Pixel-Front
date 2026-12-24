/**
 * 本地任务读取（S3 / T-005）：guild:v1:quests 的**只读**加载与容错。
 *
 * 边界（T-005 Q2 / Q3）：
 * - T-005 只读：不提供 save，也不碰其他 key（事件留 T-007）；写入归 T-006。
 * - 缺失 / 空串 / 坏 JSON / 非数组 → 返回空数组，不抛错；数组里的非法项由 mergeQuests 丢弃。
 */

import type { KeyValueStore } from "../platform/storage";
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
