import { describe, expect, it } from "vitest";
import {
  QUEST_DESC_MAX,
  QUEST_LOCAL_MAX,
  QUEST_NOTE_MAX,
  QUEST_REWARD_MAX,
  QUEST_TITLE_MAX,
  QUESTS_ACCEPTED_MAX,
  COMMENT_DRAFT_MAX,
  NOTE_CONTENT_MAX,
  NOTE_TOPIC,
  QUEST_FILTERS,
  SEED_QUESTS,
  SEED_TIME_BASE,
  adventureRank,
  applyAccepted,
  buildLocalQuest,
  buildCommentDraft,
  buildNoteContent,
  buildNoteTitle,
  canAcceptQuest,
  categoryLabel,
  filterQuests,
  findQuest,
  formatQuestDate,
  hasQuestErrors,
  isQuest,
  mergeQuests,
  normalizeAcceptedList,
  normalizeQuestInput,
  publisherLabel,
  statusLabel,
  validateQuestInput,
  type Quest,
  type QuestFormInput,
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
    expect(isQuest(make({ rewardLabel: "字".repeat(QUEST_REWARD_MAX + 1) }))).toBe(false);
    expect(isQuest(make({ deliveryNote: "字".repeat(QUEST_NOTE_MAX + 1) }))).toBe(false);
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

describe("发布表单归一化与校验（T-006 Q3–Q6）", () => {
  it("常量：谢礼 20、交付说明 100、本机上限 50；isQuest 卡上限但不卡非空", () => {
    expect(QUEST_REWARD_MAX).toBe(20);
    expect(QUEST_NOTE_MAX).toBe(100);
    expect(QUEST_LOCAL_MAX).toBe(50);
    expect(isQuest(make({ rewardLabel: "字".repeat(QUEST_REWARD_MAX) }))).toBe(true);
    expect(isQuest(make({ deliveryNote: "字".repeat(QUEST_NOTE_MAX) }))).toBe(true);
    expect(isQuest(make({ rewardLabel: "" }))).toBe(true);
    expect(isQuest(make({ deliveryNote: "" }))).toBe(true);
  });

  it("归一化：首尾空白、多空格收敛、标题内换行折成空格、\\r\\n 统一、连续空行收敛为最多 1 个空行", () => {
    const clean = normalizeQuestInput({
      title: "  帮我  画\n个招牌  ",
      category: " art ",
      description: "第一行  \r\n\r\n\r\n\r\n第二行\t\n\n",
      rewardLabel: "  一杯  热可可 ",
      deliveryNote: "  a\r\n\r\n\r\nb  ",
    });
    expect(clean.title).toBe("帮我 画 个招牌");
    expect(clean.category).toBe("art");
    expect(clean.description).toBe("第一行\n\n第二行");
    expect(clean.rewardLabel).toBe("一杯 热可可");
    expect(clean.deliveryNote).toBe("a\n\nb");
  });

  it("空字段 / 纯空白 / 非法分类：逐字段报错（提示文案不含「报酬 / 接单 / 其他用户」）", () => {
    const errors = validateQuestInput(
      normalizeQuestInput({ title: "   ", category: "text", description: "\n \n", rewardLabel: "", deliveryNote: " " }),
    );
    expect(hasQuestErrors(errors)).toBe(true);
    expect(errors.title).toBe("请输入标题");
    expect(errors.description).toBe("请写一句任务描述");
    expect(errors.rewardLabel).toContain("谢礼");
    expect(errors.rewardLabel).toContain("不用写真实金额");
    expect(errors.deliveryNote).toBeTruthy();
    expect(errors.category).toBe("请选择任务分类");
    const all = Object.keys(errors).map((k) => (errors as Record<string, string>)[k]).join(" ");
    expect(all).not.toContain("报酬");
    expect(all).not.toContain("接单");
    expect(all).not.toContain("其他用户");
  });

  it("超长边界：刚好上限通过，多 1 个字报错（按 .length 计）", () => {
    const ok: QuestFormInput = {
      title: "字".repeat(QUEST_TITLE_MAX),
      category: "code",
      description: "字".repeat(QUEST_DESC_MAX),
      rewardLabel: "字".repeat(QUEST_REWARD_MAX),
      deliveryNote: "字".repeat(QUEST_NOTE_MAX),
    };
    expect(hasQuestErrors(validateQuestInput(ok))).toBe(false);

    const bad = { ...ok };
    expect(validateQuestInput({ ...bad, title: ok.title + "多" }).title).toBe("标题最多 20 个字");
    expect(validateQuestInput({ ...bad, description: ok.description + "多" }).description).toBe("描述最多 200 个字");
    expect(validateQuestInput({ ...bad, rewardLabel: ok.rewardLabel + "多" }).rewardLabel).toBe("谢礼最多 20 个字");
    expect(validateQuestInput({ ...bad, deliveryNote: ok.deliveryNote + "多" }).deliveryNote).toBe("交付说明最多 100 个字");
  });
});

describe("buildLocalQuest（T-006 Q7：id 与字段形状）", () => {
  const valid: QuestFormInput = {
    title: "  帮我  画个招牌 ",
    category: "art",
    description: "门口缺一块像素招牌",
    rewardLabel: " 一杯热可可 ",
    deliveryNote: "给一张 PNG",
  };

  it("组装出 publisher me / status open / acceptedBy null 的合法 Quest；不含 postedToNote 键", () => {
    const quest = buildLocalQuest(valid, 1798084999999, [])!;
    expect(quest).toBeTruthy();
    expect(isQuest(quest)).toBe(true);
    expect(quest.id).toBe("me-1798084999999");
    expect(quest.title).toBe("帮我 画个招牌");
    expect(quest.rewardLabel).toBe("一杯热可可");
    expect(quest.publisher).toBe("me");
    expect(quest.status).toBe("open");
    expect(quest.acceptedBy).toBeNull();
    expect(quest.createdAt).toBe(1798084999999);
    expect("postedToNote" in quest).toBe(false);
    expect(Object.keys(quest).sort()).toEqual(
      ["acceptedBy", "category", "createdAt", "deliveryNote", "description", "id", "publisher", "rewardLabel", "status", "title"].sort(),
    );
  });

  it("同 createdAt 撞 id 时追加 -2、-3…", () => {
    const a = buildLocalQuest(valid, 1000, [])!;
    const b = buildLocalQuest(valid, 1000, [a.id])!;
    const c = buildLocalQuest(valid, 1000, [a.id, b.id])!;
    expect(a.id).toBe("me-1000");
    expect(b.id).toBe("me-1000-2");
    expect(c.id).toBe("me-1000-3");
    expect(new Set([a.id, b.id, c.id]).size).toBe(3);
  });

  it("输入不合法返回 null（不抛错）", () => {
    expect(buildLocalQuest({ ...valid, title: "" }, 1000, [])).toBeNull();
    expect(buildLocalQuest({ ...valid, title: "字".repeat(QUEST_TITLE_MAX + 1) }, 1000, [])).toBeNull();
    expect(buildLocalQuest({ ...valid, category: "text" }, 1000, [])).toBeNull();
  });
});

/* ---------------- 接取记录与成长反馈（T-007） ---------------- */

describe("接取状态机（T-007 Q1 / Q2 / Q8 / Q17）", () => {
  const seedOpen = SEED_QUESTS.filter((q) => q.status === "open")[0];
  const seedTaken = SEED_QUESTS.filter((q) => q.status === "accepted")[0];
  const mine: Quest = {
    id: "me-1",
    title: "我发布的任务",
    category: "code",
    description: "描述",
    rewardLabel: "热可可",
    deliveryNote: "交付",
    publisher: "me",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE + 1,
  };

  it("常量与筛选表：上限 50、5 项筛选", () => {
    expect(QUESTS_ACCEPTED_MAX).toBe(50);
    expect(QUEST_FILTERS.map((f) => f.id)).toEqual(["all", "code", "art", "mine", "accepted"]);
    expect(QUEST_FILTERS.map((f) => f.label)).toEqual(["全部", "代码", "美工", "我发布的", "我接取的"]);
  });

  it("normalizeAcceptedList：过滤非法项、同 id 保留最早 at", () => {
    expect(
      normalizeAcceptedList([
        { id: "seed-01", at: 9 },
        { id: "seed-02", at: 4 },
        { id: "seed-01", at: 2 },
        { id: "", at: 1 },
        { id: "x".repeat(65), at: 1 },
        { id: "seed-03", at: "3" },
        null,
      ]),
    ).toEqual([
      { id: "seed-01", at: 2 },
      { id: "seed-02", at: 4 },
    ]);
  });

  it("canAcceptQuest：只接种子 open 且未在我接取记录里的任务", () => {
    expect(canAcceptQuest(seedOpen, [])).toBe(true);
    expect(canAcceptQuest(seedOpen, [seedOpen.id])).toBe(false);
    expect(canAcceptQuest(seedTaken, [])).toBe(false);
    expect(canAcceptQuest(mine, [])).toBe(false);
  });

  it("applyAccepted：返回新对象不改入参 / 种子；未知 id 与已 accepted 不覆盖；me 任务不应用", () => {
    const before = JSON.stringify(SEED_QUESTS);
    const seeds = mergeQuests(SEED_QUESTS, []);
    const out = applyAccepted(seeds, [
      { id: seedOpen.id, at: 1 },
      { id: seedTaken.id, at: 2 },
      { id: "seed-unknown", at: 3 },
    ]);
    expect(JSON.stringify(SEED_QUESTS)).toBe(before);
    const hit = findQuest(out, seedOpen.id)!;
    expect(hit.status).toBe("accepted");
    expect(hit.acceptedBy).toBe("me");
    expect(hit).not.toBe(findQuest(seeds, seedOpen.id));
    const taken = findQuest(out, seedTaken.id)!;
    expect(taken.acceptedBy).toBe("seed");
    expect(taken.status).toBe("accepted");

    const withMine = [mine].concat(seeds);
    const out2 = applyAccepted(withMine, [{ id: "me-1", at: 1 }]);
    expect(findQuest(out2, "me-1")!.acceptedBy).toBeNull();
    expect(findQuest(out2, "me-1")!.status).toBe("open");
  });

  it("filterQuests(\"accepted\")：只回我接取的任务", () => {
    const list = applyAccepted(mergeQuests(SEED_QUESTS, []), [{ id: seedOpen.id, at: 1 }]);
    const accepted = filterQuests(list, "accepted");
    expect(accepted.length).toBe(1);
    expect(accepted[0].id).toBe(seedOpen.id);
    expect(filterQuests(list, "all").length).toBe(8);
  });

  it("adventureRank：score = 发布×2 + 接取，level 1..5，称号表", () => {
    expect(adventureRank(0, 0)).toEqual({ score: 0, level: 1, title: "见习" });
    expect(adventureRank(1, 0)).toEqual({ score: 2, level: 2, title: "正式" });
    expect(adventureRank(0, 1)).toEqual({ score: 1, level: 1, title: "见习" });
    expect(adventureRank(2, 1)).toEqual({ score: 5, level: 3, title: "资深" });
    expect(adventureRank(3, 1)).toEqual({ score: 7, level: 4, title: "精锐" });
    expect(adventureRank(4, 1)).toEqual({ score: 9, level: 5, title: "传说" });
    expect(adventureRank(50, 50).level).toBe(5);
    expect(adventureRank(-3, NaN)).toEqual({ score: 0, level: 1, title: "见习" });
  });
});

describe("任务墙笔记模板（T-008 Q4 / Q5）", () => {
  const quest: Quest = {
    id: "me-1",
    title: "帮我画一张公会徽章草图",
    category: "art",
    description: "像素风，颜色别太亮。",
    rewardLabel: "一袋橘子",
    deliveryNote: "交付说明：发我一张图就好。",
    publisher: "me",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE,
  };

  it("常量：NOTE_CONTENT_MAX = 1000，话题为 #冒险者公会任务单", () => {
    expect(NOTE_CONTENT_MAX).toBe(1000);
    expect(NOTE_TOPIC).toBe("#冒险者公会任务单");
  });

  it("buildNoteTitle：等于标题，超长卡到 QUEST_TITLE_MAX", () => {
    expect(buildNoteTitle(quest)).toBe("帮我画一张公会徽章草图");
    const long = { ...quest, title: "超长标题".repeat(10) };
    expect(buildNoteTitle(long).length).toBe(QUEST_TITLE_MAX);
  });

  it("buildNoteContent：含模板各段、话题首行、发布者/日期与末句", () => {
    const text = buildNoteContent(quest, "小冒险家");
    expect(text.split("\n")[0]).toBe("#冒险者公会任务单");
    expect(text).toContain("【任务】帮我画一张公会徽章草图");
    expect(text).toContain("【分类】美工任务");
    expect(text).toContain("【谢礼】一袋橘子");
    expect(text).toContain("【描述】\n像素风，颜色别太亮。");
    expect(text).toContain("【交付说明】\n交付说明：发我一张图就好。");
    expect(text).toContain("发布者：小冒险家");
    expect(text).toContain("发布日期：" + formatQuestDate(quest.createdAt));
    expect(text).toContain("这是我在「冒险者公会」小工具里发布的任务单；想接的话，欢迎在评论区留言。");
    expect(text.length).toBeLessThanOrEqual(NOTE_CONTENT_MAX);
  });

  it("buildNoteContent：名称截断到 ≤1000；不含红线词与 http", () => {
    const long: Quest = {
      ...quest,
      title: "标".repeat(20),
      description: "描".repeat(200),
      deliveryNote: "交".repeat(100),
    };
    const text = buildNoteContent(long, "昵称".repeat(6));
    expect(text.length).toBeLessThanOrEqual(NOTE_CONTENT_MAX);
    for (const word of ["报酬", "接单", "其他用户", "信用评级", "http", "已发布成功", "已通过审核"]) {
      expect(text).not.toContain(word);
    }
    // 超限输入被 slice 到 1000（防御，实际表单限长到不了这里）
    const over = {
      ...long,
      description: "描".repeat(2000),
    } as unknown as Quest;
    expect(buildNoteContent(over, "小冒险家").length).toBe(NOTE_CONTENT_MAX);
  });
});


describe("评论区接单话术（T-009 Q5）", () => {
  it("buildCommentDraft：含昵称与标题、≤120、无红线词与 http", () => {
    const q: Quest = { ...SEED_QUESTS[0], title: "帮我画一张像素头像" };
    const text = buildCommentDraft(q, "小冒险家");
    expect(text).toBe("嗨，我是小冒险家。这条「帮我画一张像素头像」我想接！会按交付说明来做～");
    expect(text).toContain("小冒险家");
    expect(text).toContain(q.title);
    for (const word of ["报酬", "接单", "其他用户", "信用评级", "交易", "http", "已发布成功", "已通过审核", "一定", "保证"]) {
      expect(text).not.toContain(word);
    }
    expect(COMMENT_DRAFT_MAX).toBe(120);
    expect(text.length).toBeLessThanOrEqual(COMMENT_DRAFT_MAX);
  });

  it("buildCommentDraft：超长输入被 slice 到 COMMENT_DRAFT_MAX", () => {
    const long: Quest = { ...SEED_QUESTS[0], title: "标".repeat(20) };
    expect(buildCommentDraft(long, "昵".repeat(12)).length).toBeLessThanOrEqual(COMMENT_DRAFT_MAX);
    const over = { ...SEED_QUESTS[0], title: "标".repeat(400) } as unknown as Quest;
    expect(buildCommentDraft(over, "小冒险家").length).toBe(COMMENT_DRAFT_MAX);
  });
});
