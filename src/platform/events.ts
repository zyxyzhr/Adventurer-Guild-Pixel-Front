/**
 * FR-008 本地验证事件（T-007 Q12–Q14）：key guild:v1:events，裸数组 { t, name }[]。
 *
 * 边界：
 * - 只本地、不上报；只存 { t: 时间戳, name: 事件名 }，不含昵称 / 任务 id / 标题 / 五维 / 设备信息。
 * - 事件名 snake_case、只增不改；上限 EVENT_MAX = 100，保留最新（append 后 slice(-100)）。
 * - 写失败静默（吞掉、不弹错、不阻塞主流程）：D-005「写失败不得静默」约束用户数据
 *   （profile / quests / accepted），events 是自用遥测，不在此列（D-014）。
 * - 写入串行化（内部队列），避免异步读改写并发丢事件。
 */

import type { KeyValueStore } from "./storage";

export const EVENT_KEY = "guild:v1:events";
export const EVENT_MAX = 100;

export const EVENT_NAMES = [
  "character_created",
  "board_opened",
  "quest_published",
  "quest_accepted",
  "profile_opened",
  "quest_posted_to_note",
  "comment_guide_opened",
  "quest_accept_intent_posted",
  "npc_talked",
] as const;

export type EventName = (typeof EVENT_NAMES)[number];

export interface GuildEvent {
  t: number;
  name: string;
}

function isGuildEvent(v: unknown): v is GuildEvent {
  if (!v || typeof v !== "object") return false;
  const e = v as Record<string, unknown>;
  if (typeof e.t !== "number" || !isFinite(e.t)) return false;
  return typeof e.name === "string" && e.name.length > 0;
}

/** 读取本地事件；缺失 / 坏 JSON / 非数组 / get 抛错 → []，非法项丢弃。 */
export async function loadEvents(store: KeyValueStore): Promise<GuildEvent[]> {
  let raw: string | null = null;
  try {
    raw = await store.get(EVENT_KEY);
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
  return parsed.filter(isGuildEvent).map((e) => ({ t: e.t, name: e.name }));
}

let queue: Promise<unknown> = Promise.resolve();

/**
 * 追加一条事件（只写 { t, name }），保留最新 EVENT_MAX 条。
 * 任何失败静默（返回 false，不抛错），不影响调用方主流程。
 */
export function appendEvent(store: KeyValueStore, name: EventName, now?: number): Promise<boolean> {
  const run = async (): Promise<boolean> => {
    try {
      const existing = await loadEvents(store);
      const event: GuildEvent = { t: typeof now === "number" && isFinite(now) ? now : Date.now(), name };
      const next = existing.concat([event]).slice(-EVENT_MAX);
      return await store.set(EVENT_KEY, JSON.stringify(next));
    } catch {
      return false;
    }
  };
  const p = queue.then(run, run);
  queue = p.then(
    () => undefined,
    () => undefined,
  );
  return p;
}
