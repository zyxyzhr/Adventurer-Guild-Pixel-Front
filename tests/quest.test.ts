import { describe, expect, it } from "vitest";
import {
  QUEST_DESC_MAX,
  QUEST_TITLE_MAX,
  SEED_QUESTS,
  SEED_TIME_BASE,
  categoryLabel,
  filterQuests,
  findQuest,
  formatQuestDate,
  isQuest,
  mergeQuests,
  publisherLabel,
  statusLabel,
  type Quest,
} from "../src/domain/quest";

function clone(): Quest[] {
  return JSON.parse(JSON.stringify(SEED_QUESTS)) as Quest[];
}

function make(over: Partial<Quest> = {}): Quest {
  return {
    id: "me-1",
    title: "我发布的任务",
    category: "code",
    description: "描述",
    rewardLabel: "一杯热可可",
    deliveryNote: "交付说明",
    publisher: "me",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE,
    ...over,
  };
}

describe("预置种子任务（T-005 Q1 / Q7）", () => {
  it("8 条：4 代码 + 4 美工；7 open + 1 accepted（acceptedBy seed）；id 稳定 seed-01…seed-08", () => {
    expect(SEED_QUESTS.length).toBe(8);
    const code = SEED_QUESTS.filter((q) => q.category === "code").length;
    const art = SEED_QUESTS.filter((q) => q.category === "art").length;
    expect(code).toBe(4);
    expect(art).toBe(4);

    const open = SEED_QUESTS.filter((q) => q.status === "open").length;
    const accepted = SEED_QUESTS.filter((q) => q.status === "accepted");
    expect(open).toBe(7);
    expect(accepted.length).toBe(1);
    expect(accepted[0].acceptedBy).toBe("seed");

    expect(SEED_QUESTS.map((q) => q.id)).toEqual([
      "seed-01",
      "seed-02",
      "seed-03",
      "seed-04",
      "seed-05",
      "seed-06",
      "seed-07",
      "seed-08",
    ]);
    expect(new Set(SEED_QUESTS.map((q) => q.id)).size).toBe(8);
  });

  it("每条都通过 isQuest；标题 ≤20 字、描述 ≤200 字；种子全部 publisher seed、createdAt 固定常量", () => {
    SEED_QUESTS.forEach((q) => {
      expect(isQuest(q)).toBe(true);
      expect(q.title.length).toBeLessThanOrEqual(QUEST_TITLE_MAX);
      expect(q.description.length).toBeLessThanOrEqual(QUEST_DESC_MAX);
      expect(q.publisher).toBe("seed");
      expect(q.createdAt).toBeLessThanOrEqual(SEED_TIME_BASE);
    });
    const times = SEED_QUESTS.map((q) => q.createdAt);
    expect(new Set(times).size).toBe(8);
  });

  it("种子文案不含「报酬 / 接单 / 其他用户」这类措辞（Q8）", () => {
    const text = SEED_QUESTS.map((q) => [q.title, q.description, q.rewardLabel, q.deliveryNote].join(" ")).join(" ");
    expect(text).not.toContain("报酬");
    expect(text).not.toContain("接单");
    expect(text).not.toContain("其他用户");
  });
});

describe("isQuest 校验（Q2 容错入口）", () => {
  it("接受合法项（含 postedToNote: true 的可选项）", () => {
    expect(isQuest(make())).toBe(true);
    expect(isQuest(make({ status: "accepted", acceptedBy: "seed" }))).toBe(true);
    expect(isQuest(make({ postedToNote: true }))).toBe(true);
  });

  it("拒绝非对象、缺字段、枚举外取值、超字数与状态不一致的项", () => {
    expect(isQuest(null)).toBe(false);
    expect(isQuest("x")).toBe(false);
    expect(isQuest({})).toBe(false);
    expect(isQuest(make({ id: "" }))).toBe(false);
    expect(isQuest(make({ title: "字".repeat(QUEST_TITLE_MAX + 1) }))).toBe(false);
    expect(isQuest(make({ description: "字".repeat(QUEST_DESC_MAX + 1) }))).toBe(false);
    expect(isQuest({ ...make(), category: "text" })).toBe(false);
    expect(isQuest({ ...make(), status: "done" })).toBe(false);
    expect(isQuest({ ...make(), publisher: "other" })).toBe(false);
    expect(isQuest(make({ status: "accepted", acceptedBy: null }))).toBe(false);
    expect(isQuest(make({ status: "open", acceptedBy: "seed" }))).toBe(false);
    expect(isQuest({ ...make(), createdAt: "2026-12-24" })).toBe(false);
    expect(isQuest({ ...make(), postedToNote: false })).toBe(false);
  });
});

describe("mergeQuests（Q1 / Q2）", () => {
  it("本地任务在前（createdAt 倒序）、种子在后；非法项与种子发布者混入项被丢弃", () => {
    const mine = [
      make({ id: "me-old", createdAt: 100 }),
      make({ id: "me-new", createdAt: 300 }),
      make({ id: "me-bad", title: "" }),
      { ...make({ id: "me-seedpub" }), publisher: "seed" },
      null,
    ];
    const merged = mergeQuests(SEED_QUESTS, mine);
    expect(merged.length).toBe(10);
    expect(merged.slice(0, 2).map((q) => q.id)).toEqual(["me-new", "me-old"]);
    expect(merged.slice(2).map((q) => q.id)).toEqual(SEED_QUESTS.map((q) => q.id));
  });

  it("id 重复只保留先到的一条（本地优先、种子里撞 id 也不重复）", () => {
    const merged = mergeQuests(SEED_QUESTS, [make({ id: "seed-01" }), make({ id: "me-1" })]);
    expect(merged.length).toBe(9);
    expect(merged[0].id).toBe("seed-01");
    expect(merged[0].publisher).toBe("me");
    expect(merged.filter((q) => q.id === "seed-01").length).toBe(1);
  });

  it("本地任务为空时就是种子列表本身", () => {
    const merged = mergeQuests(SEED_QUESTS, []);
    expect(merged.map((q) => q.id)).toEqual(SEED_QUESTS.map((q) => q.id));
  });
});

describe("筛选与查询（Q4）", () => {
  it("all / code / art 按分类；mine 只留本机发布", () => {
    const mine = [make({ id: "me-1" })];
    const merged = mergeQuests(SEED_QUESTS, mine);
    expect(filterQuests(merged, "all").length).toBe(9);
    expect(filterQuests(merged, "code").every((q) => q.category === "code")).toBe(true);
    expect(filterQuests(merged, "code").length).toBe(5);
    expect(filterQuests(merged, "art").length).toBe(4);
    expect(filterQuests(SEED_QUESTS, "code").length).toBe(4);
    expect(filterQuests(SEED_QUESTS, "art").length).toBe(4);
    expect(filterQuests(merged, "mine").map((q) => q.id)).toEqual(["me-1"]);
    expect(filterQuests(SEED_QUESTS, "mine")).toEqual([]);
  });

  it("findQuest 命中与落空", () => {
    expect(findQuest(SEED_QUESTS, "seed-03")?.title).toBe(SEED_QUESTS[2].title);
    expect(findQuest(SEED_QUESTS, "seed-99")).toBeNull();
  });
});

describe("文案与日期（Q8 / Q11）", () => {
  it("分类 / 状态 / 发布者文案", () => {
    expect(categoryLabel("code")).toBe("代码任务");
    expect(categoryLabel("art")).toBe("美工任务");
    expect(statusLabel("open")).toBe("待接取");
    expect(statusLabel("accepted")).toBe("已接取");
    expect(publisherLabel(make(), "小冒险家")).toBe("小冒险家（我）");
    expect(publisherLabel(SEED_QUESTS[0], "小冒险家")).toBe("公会委托");
  });

  it("日期显示为绝对 mm-dd（种子固定 12-24）", () => {
    expect(formatQuestDate(SEED_TIME_BASE)).toBe("12-24");
    const jan5 = new Date(2026, 0, 5, 9, 0).getTime();
    expect(formatQuestDate(jan5)).toBe("01-05");
  });
});

describe("种子列表可独立断言", () => {
  it("克隆种子上执行 filter 不改变 SEED_QUESTS 本体", () => {
    const copy = clone();
    copy[0].title = "改过的";
    expect(SEED_QUESTS[0].title).not.toBe("改过的");
  });
});
