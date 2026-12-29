/**
 * 本机求接记录（T-030）：把「生成求接名片」与「提交到小红书发布页」分开记录。
 * key = guild:v1:intents，裸 IntentRecord[]；取消或唤起失败只保留 generated（待提交），不算成功。
 * 读取失败绝不覆盖原记录；损坏数据在下次成功生成时重置并标记 reset。
 */

import type { KeyValueStore } from "../platform/storage";
import type { QuestCategory } from "../domain/quest";

/** 求接记录允许普通任务分类与置顶征集虚拟分类（PINNED_QUEST.category = guild-collect）。 */
function isIntentCategory(v: unknown): v is QuestCategory {
  return v === "code" || v === "art" || v === "guild-collect";
}

export const INTENTS_KEY = "guild:v1:intents";
export const INTENT_LOCAL_MAX = 50;
export const INTENT_SKILL_MAX = 60;
export const INTENT_TIME_MAX = 40;
export const INTENT_REWARD_MAX = 30;

export type IntentStatus = "generated" | "submitted";

export interface IntentRecord {
  questId: string;
  questTitle: string;
  category: QuestCategory;
  /** 技能 / 能做的工作 */
  skill: string;
  /** 可投入时间 */
  availability: string;
  /** 期望谢礼 */
  reward: string;
  status: IntentStatus;
  /** 求接名片生成时间（真实日期） */
  createdAt: number;
  submittedAt?: number;
}

export interface IntentLoadResult {
  state: "ok" | "empty" | "corrupt" | "read-failed";
  intents: IntentRecord[];
}

function isNonEmpty(v: unknown, max: number): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= max;
}

export function isIntentRecord(v: unknown): v is IntentRecord {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  if (!isNonEmpty(r.questId, 64)) return false;
  if (!isNonEmpty(r.questTitle, 40)) return false;
  if (!isIntentCategory(r.category)) return false;
  if (!isNonEmpty(r.skill, INTENT_SKILL_MAX)) return false;
  if (!isNonEmpty(r.availability, INTENT_TIME_MAX)) return false;
  if (!isNonEmpty(r.reward, INTENT_REWARD_MAX)) return false;
  if (r.status !== "generated" && r.status !== "submitted") return false;
  if (typeof r.createdAt !== "number" || !isFinite(r.createdAt)) return false;
  if (r.submittedAt !== undefined && (typeof r.submittedAt !== "number" || !isFinite(r.submittedAt))) return false;
  return true;
}

export function normalizeIntentList(raw: readonly unknown[]): IntentRecord[] {
  const out: IntentRecord[] = [];
  raw.forEach((item) => {
    if (!isIntentRecord(item)) return;
    if (out.some((r) => r.questId === item.questId)) return;
    out.push(item);
  });
  return out;
}

export async function loadIntentsResult(store: KeyValueStore): Promise<IntentLoadResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(INTENTS_KEY);
  } catch {
    return { state: "read-failed", intents: [] };
  }
  if (raw === null || raw === undefined || raw === "") return { state: "empty", intents: [] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { state: "corrupt", intents: [] };
  }
  if (!Array.isArray(parsed)) return { state: "corrupt", intents: [] };
  return { state: "ok", intents: normalizeIntentList(parsed) };
}

export async function loadIntents(store: KeyValueStore): Promise<IntentRecord[]> {
  return (await loadIntentsResult(store)).intents;
}

export type IntentSaveResult =
  | { ok: true; record: IntentRecord; intents: IntentRecord[]; reset: boolean }
  | { ok: false; reason: "read-failed" | "write-failed" | "full" | "invalid" };

/** 保存一条「已生成（待提交）」记录；同一 questId 覆盖为最新内容且状态回到 generated。 */
export async function saveGeneratedIntent(
  store: KeyValueStore,
  input: Omit<IntentRecord, "status" | "submittedAt">,
): Promise<IntentSaveResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(INTENTS_KEY);
  } catch {
    return { ok: false, reason: "read-failed" };
  }
  let reset = false;
  let existing: IntentRecord[] = [];
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) existing = normalizeIntentList(parsed);
      else reset = true;
    } catch {
      reset = true;
    }
  }
  const record: IntentRecord = {
    questId: input.questId,
    questTitle: input.questTitle,
    category: input.category,
    skill: input.skill,
    availability: input.availability,
    reward: input.reward,
    status: "generated",
    createdAt: input.createdAt,
  };
  if (!isIntentRecord(record)) return { ok: false, reason: "invalid" };
  const rest = existing.filter((r) => r.questId !== record.questId);
  if (!existing.some((r) => r.questId === record.questId) && rest.length >= INTENT_LOCAL_MAX) {
    return { ok: false, reason: "full" };
  }
  const next = [record].concat(rest);
  let saved = false;
  try {
    saved = await store.set(INTENTS_KEY, JSON.stringify(next));
  } catch {
    saved = false;
  }
  if (!saved) return { ok: false, reason: "write-failed" };
  return { ok: true, record, intents: next, reset };
}

export type IntentMarkResult =
  | { ok: true; record: IntentRecord; intents: IntentRecord[]; already: boolean }
  | { ok: false; reason: "not-found" | "read-failed" | "write-failed" };

/** 唤起小红书发布页成功后标记 submitted；取消/失败不要调用。 */
export async function markIntentSubmitted(
  store: KeyValueStore,
  questId: string,
  at: number,
): Promise<IntentMarkResult> {
  let raw: string | null = null;
  try {
    raw = await store.get(INTENTS_KEY);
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
  const intents = normalizeIntentList(parsed);
  const hit = intents.filter((r) => r.questId === questId)[0];
  if (!hit) return { ok: false, reason: "not-found" };
  if (hit.status === "submitted") return { ok: true, record: hit, intents, already: true };
  let marked: IntentRecord | null = null;
  const next = intents.map((r) => {
    if (r.questId !== questId) return r;
    const copy: IntentRecord = { ...r, status: "submitted", submittedAt: at };
    marked = copy;
    return copy;
  });
  if (!marked) return { ok: false, reason: "not-found" };
  let saved = false;
  try {
    saved = await store.set(INTENTS_KEY, JSON.stringify(next));
  } catch {
    saved = false;
  }
  if (!saved) return { ok: false, reason: "write-failed" };
  return { ok: true, record: marked, intents: next, already: false };
}
