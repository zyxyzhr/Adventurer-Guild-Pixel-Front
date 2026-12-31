/**
 * T-033 最近委托轻量索引：用排行榜分数承载「时间槽 + 分类位」。
 *
 * 平台普通排行榜只返回 { rank, score, nickname }，没有文本字段；这里只编码轻量索引，
 * 完整委托正文仍在小红书 postNote 笔记里。昵称由平台返回值临时展示，不写入本地存储。
 */

import type { QuestCategory } from "./quest";

/** 榜位 1 专用作「最近委托」；周期固定总榜。 */
export const RECENT_BOARD = 1;
export const RECENT_PERIOD = "all" as const;
/** 最多展示 5 条（一个榜位每个用户只保留最高分，因此最多 5 位发布者）。 */
export const RECENT_LIMIT = 5;
/** 排行榜客户端最低版本 9.51（判断值 9510）。 */
export const RANKING_MIN_CLIENT_VERSION = 9510;

/**
 * 15 分钟槽：score = slot * 2 + 分类位。
 * 锚点 2024-01-01 UTC，可用至约 2038 年，score 仍在平台 ±1,000,000 内。
 */
export const RECENT_ANCHOR_MS = Date.UTC(2024, 0, 1);
export const RECENT_SLOT_MS = 15 * 60 * 1000;
/** 服务端分数上限（含）。 */
export const RANKING_MAX_SCORE = 1_000_000;

export interface RecentQuestEntry {
  rank: number;
  nickname: string;
  category: QuestCategory;
  /** 由分数解码出的 15 分钟时间槽起点（毫秒）。 */
  postedAt: number;
}

export interface DecodedRecentQuestScore {
  category: QuestCategory;
  postedAt: number;
}

const FALLBACK_NICKNAME = "匿名冒险者";
const NICKNAME_MAX = 24;

/** 把发布时间/分类编码成排行榜分数；超出可编码范围返回 null（调用方跳过提交）。 */
export function encodeRecentQuestScore(postedAt: number, category: QuestCategory): number | null {
  if (!Number.isFinite(postedAt)) return null;
  const slot = Math.floor((postedAt - RECENT_ANCHOR_MS) / RECENT_SLOT_MS);
  const score = slot * 2 + (category === "art" ? 1 : 0);
  if (!Number.isInteger(score) || score < 0 || score > RANKING_MAX_SCORE) return null;
  return score;
}

/** 解码排行榜分数；非法值（非整数、越界、负数）返回 null。 */
export function decodeRecentQuestScore(score: number): DecodedRecentQuestScore | null {
  if (!Number.isFinite(score) || !Number.isInteger(score)) return null;
  if (score < 0 || score > RANKING_MAX_SCORE) return null;
  const slot = Math.floor(score / 2);
  return {
    category: score % 2 === 1 ? "art" : "code",
    postedAt: RECENT_ANCHOR_MS + slot * RECENT_SLOT_MS,
  };
}

function nicknameOf(value: unknown): string {
  if (typeof value !== "string") return FALLBACK_NICKNAME;
  const name = value.trim();
  if (!name) return FALLBACK_NICKNAME;
  return name.slice(0, NICKNAME_MAX);
}

/**
 * 把 getRankList 返回的原始行整理成最多 5 条最近委托：
 * - 只接受可解码的整数分数；过滤明显晚于当前时间（超过一个时间槽）的异常未来值；
 * - 按分数（即时间槽）降序，同槽先写入者在前由平台保证；
 * - 昵称只在内存中展示，空值兜底；不修改/持久化原始行。
 */
export function buildRecentQuestEntries(
  rows: unknown,
  nowMs: number = Date.now(),
  limit: number = RECENT_LIMIT,
): RecentQuestEntry[] {
  if (!Array.isArray(rows) || limit <= 0) return [];
  const maxFuture = nowMs + RECENT_SLOT_MS;
  const valid: Array<{ score: number; nickname: string; category: QuestCategory; postedAt: number }> = [];
  for (const raw of rows) {
    if (!raw || typeof raw !== "object") continue;
    const info = raw as { score?: unknown; nickname?: unknown };
    if (typeof info.score !== "number") continue;
    const decoded = decodeRecentQuestScore(info.score);
    if (!decoded) continue;
    if (decoded.postedAt > maxFuture) continue;
    valid.push({ score: info.score, nickname: nicknameOf(info.nickname), ...decoded });
  }
  valid.sort((a, b) => b.score - a.score);
  return valid.slice(0, limit).map((item, index) => ({
    rank: index + 1,
    nickname: item.nickname,
    category: item.category,
    postedAt: item.postedAt,
  }));
}

/** 展示用时间（本地时区，15 分钟粒度）：MM-DD HH:mm。 */
export function formatRecentQuestTime(postedAt: number): string {
  const d = new Date(postedAt);
  const pad = (n: number): string => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
