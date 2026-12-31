import { describe, expect, it } from "vitest";
import {
  buildRecentQuestEntries,
  decodeRecentQuestScore,
  encodeRecentQuestScore,
  formatRecentQuestTime,
  RANKING_MAX_SCORE,
  RECENT_ANCHOR_MS,
  RECENT_LIMIT,
  RECENT_SLOT_MS,
} from "../src/domain/recentQuests";

describe("T-033 最近委托分数编码", () => {
  it("锚点起点：代码任务 0、美工任务 1，可按分类位解码", () => {
    expect(encodeRecentQuestScore(RECENT_ANCHOR_MS, "code")).toBe(0);
    expect(encodeRecentQuestScore(RECENT_ANCHOR_MS, "art")).toBe(1);
    expect(decodeRecentQuestScore(0)).toEqual({ category: "code", postedAt: RECENT_ANCHOR_MS });
    expect(decodeRecentQuestScore(1)).toEqual({ category: "art", postedAt: RECENT_ANCHOR_MS });
  });

  it("时间越近分数越高；15 分钟槽内向下取整，分类位不影响跨槽时间顺序", () => {
    const a = encodeRecentQuestScore(Date.UTC(2026, 11, 31, 17, 0), "art")!;
    const b = encodeRecentQuestScore(Date.UTC(2026, 11, 31, 17, 14, 59, 999), "art")!;
    const c = encodeRecentQuestScore(Date.UTC(2026, 11, 31, 17, 15), "code")!;
    expect(a).toBe(b);
    expect(c).toBeGreaterThan(a);
    const decoded = decodeRecentQuestScore(
      encodeRecentQuestScore(Date.UTC(2026, 11, 31, 17, 44, 59), "art")!,
    );
    expect(decoded).toEqual({ category: "art", postedAt: Date.UTC(2026, 11, 31, 17, 30) });
  });

  it("超出范围、锚点之前、非有限数、非整数返回值均为 null", () => {
    expect(encodeRecentQuestScore(RECENT_ANCHOR_MS - 1, "code")).toBeNull();
    expect(encodeRecentQuestScore(Number.NaN, "code")).toBeNull();
    expect(encodeRecentQuestScore(Number.POSITIVE_INFINITY, "code")).toBeNull();
    const maxCodeSlot = RANKING_MAX_SCORE / 2;
    expect(
      encodeRecentQuestScore(RECENT_ANCHOR_MS + maxCodeSlot * RECENT_SLOT_MS, "code"),
    ).toBe(RANKING_MAX_SCORE);
    expect(
      encodeRecentQuestScore(RECENT_ANCHOR_MS + (maxCodeSlot + 1) * RECENT_SLOT_MS, "code"),
    ).toBeNull();

    expect(decodeRecentQuestScore(-1)).toBeNull();
    expect(decodeRecentQuestScore(RANKING_MAX_SCORE + 1)).toBeNull();
    expect(decodeRecentQuestScore(12.5)).toBeNull();
    expect(decodeRecentQuestScore(Number.NaN)).toBeNull();
    expect(decodeRecentQuestScore(RANKING_MAX_SCORE)).toMatchObject({ category: "code" });
  });
});

describe("T-033 最近委托列表整理", () => {
  const now = Date.UTC(2026, 11, 31, 18, 0);
  const scoreAt = (time: number, category: "code" | "art" = "code"): number =>
    encodeRecentQuestScore(time, category)!;

  it("按分数降序取前 5 条，重排 rank，昵称空值/空白兜底并裁剪", () => {
    const rows = [
      { rank: 99, score: scoreAt(Date.UTC(2026, 11, 31, 16, 0)), nickname: "第五" },
      { rank: 1, score: scoreAt(Date.UTC(2026, 11, 31, 17, 45), "art"), nickname: "  Alice  " },
      { rank: 2, score: scoreAt(Date.UTC(2026, 11, 31, 17, 30)), nickname: null },
      { rank: 3, score: scoreAt(Date.UTC(2026, 11, 31, 17, 15)), nickname: "" },
      { rank: 4, score: scoreAt(Date.UTC(2026, 11, 31, 17, 0)), nickname: "x".repeat(40) },
      { rank: 5, score: scoreAt(Date.UTC(2026, 11, 31, 16, 45)), nickname: "第六条" },
    ];
    const entries = buildRecentQuestEntries(rows, now);
    expect(entries).toHaveLength(RECENT_LIMIT);
    expect(entries.map((e) => e.nickname)).toEqual([
      "Alice",
      "匿名冒险者",
      "匿名冒险者",
      "x".repeat(24),
      "第六条",
    ]);
    expect(entries.map((e) => e.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(entries[0].category).toBe("art");
    expect(entries[1].category).toBe("code");
    expect(entries[0].postedAt).toBe(Date.UTC(2026, 11, 31, 17, 45));
  });

  it("过滤非法行、非法分数及答案明显晚于当前时间（超过一个槽）的分数", () => {
    const rows = [
      null,
      "bad",
      { score: "123", nickname: "字符串分数" },
      { score: 12.5, nickname: "小数" },
      { score: RANKING_MAX_SCORE + 1, nickname: "越界" },
      { score: scoreAt(Date.UTC(2026, 11, 31, 18, 45)), nickname: "未来" },
      { score: scoreAt(Date.UTC(2026, 11, 31, 17, 30)), nickname: "有效" },
    ];
    const entries = buildRecentQuestEntries(rows, now);
    expect(entries).toHaveLength(1);
    expect(entries[0].nickname).toBe("有效");
    expect(entries[0].rank).toBe(1);
  });

  it("真实空数组返回空列表，非数组返回空列表；可限制条数", () => {
    expect(buildRecentQuestEntries([], now)).toEqual([]);
    expect(buildRecentQuestEntries(null, now)).toEqual([]);
    expect(buildRecentQuestEntries({ data: [] }, now)).toEqual([]);
    const rows = [0, 1, 2, 3].map((i) => ({
      score: scoreAt(Date.UTC(2026, 11, 31, 17, 0) + i * RECENT_SLOT_MS),
      nickname: `n${i}`,
    }));
    expect(buildRecentQuestEntries(rows, now, 2)).toHaveLength(2);
  });

  it("展示时间为本地时区 MM-DD HH:mm", () => {
    expect(formatRecentQuestTime(new Date(2026, 11, 31, 17, 30).getTime())).toBe("12-31 17:30");
    expect(formatRecentQuestTime(new Date(2026, 0, 2, 3, 4).getTime())).toBe("01-02 03:04");
  });
});
