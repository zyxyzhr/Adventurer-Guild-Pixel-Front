// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import {
  NOTE_TOPIC,
  NOTE_TOPIC_HINT,
  PINNED_QUEST,
  SEED_TIME_BASE,
  buildIntentNoteContent,
  type Quest,
} from "../src/domain/quest";
import { encodeRecentQuestScore } from "../src/domain/recentQuests";
import type { KeyValueStore } from "../src/platform/storage";
import type { CardDataResult } from "../src/render/card";
import { renderBoard, type BoardState } from "../src/views/board";

interface Recorder extends KeyValueStore {
  writes: string[];
}

function fakeStore(data: Record<string, string> = {}): Recorder {
  const writes: string[] = [];
  return {
    kind: "xhs",
    writes,
    async get(key: string): Promise<string | null> {
      return Object.prototype.hasOwnProperty.call(data, key) ? (data[key] as string) : null;
    },
    async set(key: string, value: string): Promise<boolean> {
      writes.push(key);
      data[key] = value;
      return true;
    },
  };
}

const PROFILE = createProfile({
  nickname: "小冒险家",
  charId: "standard-r1c1",
  gender: "male",
  race: "human",
  hair: "short",
  outfit: "tunic",
  job: "swordsman",
})!;

const QUESTS_KEY = "guild:v1:quests";
const ACCEPTED_KEY = "guild:v1:accepted";
const EVENTS_KEY = "guild:v1:events";

function mineQuest(over: Partial<Quest> = {}): Quest {
  return {
    id: "me-1",
    title: "我发布的测试任务",
    category: "code",
    description: "这是我本机发布的一条任务描述。",
    rewardLabel: "一杯热可可",
    deliveryNote: "交付说明：发我一份说明就行。",
    publisher: "me",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE + 3600000,
    ...over,
  };
}

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

interface Mounted {
  root: HTMLElement;
  store: Recorder;
  onBack: ReturnType<typeof vi.fn>;
  data: Record<string, string>;
  failNextRead: (key?: string) => void;
}

interface MountExtra {
  now?: () => number;
  localMax?: number;
  failWrites?: boolean;
  cardBuilder?: (quest: Quest, nickname: string) => Promise<CardDataResult>;
  intentCardBuilder?: (input: unknown) => Promise<CardDataResult>;
  failReadOnceKey?: string;
}

async function mount(
  data: Record<string, string> = {},
  initial?: BoardState,
  extra: MountExtra = {},
): Promise<Mounted> {
  const root = newRoot();
  const store = fakeStore(data);
  if (extra.failWrites) {
    store.set = async (key: string): Promise<boolean> => {
      store.writes.push(key);
      return false;
    };
  }
  const baseGet = store.get.bind(store);
  let pendingFailKey: string | null = extra.failReadOnceKey || null;
  store.get = async (key: string): Promise<string | null> => {
    if (pendingFailKey === key) {
      pendingFailKey = null;
      throw new Error("getStorage boom");
    }
    return baseGet(key);
  };
  const onBack = vi.fn();
  renderBoard({
    root,
    profile: PROFILE,
    store,
    onBack,
    initial,
    now: extra.now,
    localMax: extra.localMax,
    cardBuilder: extra.cardBuilder,
    intentCardBuilder: extra.intentCardBuilder,
  });
  await tick();
  return {
    root,
    store,
    onBack,
    data,
    failNextRead: (key: string = QUESTS_KEY) => {
      pendingFailKey = key;
    },
  };
}

function click(root: HTMLElement, selector: string): void {
  const node = root.querySelector(selector) as HTMLElement | null;
  if (!node) throw new Error("not found: " + selector);
  node.click();
}

function questCards(root: HTMLElement): HTMLElement[] {
  return Array.prototype.slice.call(
    root.querySelectorAll(".quest-card:not(.quest-card--pinned)"),
  ) as HTMLElement[];
}

function setXhs(mt: Record<string, unknown> | null, buildVersion = 9999000): void {
  if (!mt) {
    delete (window as unknown as { xhs?: unknown }).xhs;
    return;
  }
  (window as unknown as { xhs?: unknown }).xhs = {
    miniTool: mt,
    launchOptions: { miniToolEnv: { buildVersion } },
  };
}

const OK_CARD = async (): Promise<CardDataResult> => ({
  ok: true,
  dataUrl: "data:image/png;base64,AAA",
  width: 640,
  height: 360,
});

function fillPublish(root: HTMLElement): HTMLFormElement {
  const form = root.querySelector('form[data-form="publish"]') as HTMLFormElement;
  const set = (id: string, value: string): void => {
    const input = root.querySelector("#" + id) as HTMLInputElement | HTMLTextAreaElement;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  set("quest-title", "帮我整理一页像素图标");
  set("quest-description", "希望按 8bit 风格整理一页图标，并附上说明。");
  set("quest-rewardLabel", "两杯热可可");
  set("quest-deliveryNote", "发我源文件和一张预览截图。");
  return form;
}

function fillIntent(root: HTMLElement): HTMLFormElement {
  const form = root.querySelector('form[data-form="intent"]') as HTMLFormElement;
  const set = (name: string, value: string): void => {
    const input = root.querySelector('form[data-form="intent"] [name="' + name + '"]') as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  };
  set("skill", "像素头像绘制");
  set("availability", "今晚 2 小时");
  set("reward", "一杯热可可");
  return form;
}

beforeEach(() => {
  document.body.innerHTML = "";
  delete (window as unknown as { xhs?: unknown }).xhs;
});

afterEach(() => {
  document.body.innerHTML = "";
  delete (window as unknown as { xhs?: unknown }).xhs;
});

describe("任务公告栏列表（T-025 精简）", () => {
  it("默认只有置顶征集一张卡；仅两个 Tab，无筛选/排序/接取指引/topic-guide/tagline", async () => {
    const { root, store } = await mount();
    expect(root.querySelectorAll(".board__tab").length).toBe(2);
    expect(
      Array.prototype.map.call(root.querySelectorAll(".board__tab"), (n: HTMLElement) => n.dataset.tab),
    ).toEqual(["all", "mine"]);
    expect(root.querySelectorAll(".quest-card").length).toBe(1);
    expect(root.querySelector(".quest-card--pinned")).not.toBeNull();
    expect(root.querySelector('[data-quest-id="pinned-recruit"]')).not.toBeNull();
    expect(root.querySelector(".board__filterrow")).toBeNull();
    expect(root.querySelector(".board__filters")).toBeNull();
    expect(root.querySelector(".board__sort")).toBeNull();
    expect(root.querySelector(".accept-guide")).toBeNull();
    expect(root.querySelector(".topic-guide")).toBeNull();
    expect(root.querySelector(".board__tagline")).toBeNull();
    expect(root.querySelector(".board__publish")).not.toBeNull();
    expect(root.querySelector(".board__title")?.textContent).toContain("任务公告栏");
    expect(root.textContent).not.toContain("报酬");
    expect(root.textContent).not.toContain("接单");
    expect(root.textContent).not.toContain("其他用户");
    expect(store.writes).toEqual([]);
  });

  it("只读加载本机发布：置顶卡在前，本机卡在后并带「我发布的」；非法项与 seed 混入项丢弃", async () => {
    const data: Record<string, string> = {};
    data[QUESTS_KEY] = JSON.stringify([
      mineQuest({ id: "me-old", createdAt: SEED_TIME_BASE + 1 }),
      mineQuest({ id: "me-new", createdAt: SEED_TIME_BASE + 9 }),
      mineQuest({ id: "bad-seed", publisher: "seed" }),
      { id: "broken", title: 3 },
    ]);
    const { root, store } = await mount(data);
    const ids = Array.prototype.map.call(
      root.querySelectorAll(".quest-card"),
      (n: HTMLElement) => n.dataset.questId,
    );
    expect(ids).toEqual([PINNED_QUEST.id, "me-new", "me-old"]);
    expect(root.querySelector(".quest-card[data-quest-id='me-new']")?.textContent).toContain("我发布的");
    expect(root.querySelectorAll(".quest-card").length).toBe(3);
    expect(store.writes).toEqual([]);
  });

  it("坏数据 guild:v1:quests 不崩，只剩置顶卡；旧 seed accepted 记录不再展示", async () => {
    const data: Record<string, string> = {
      [QUESTS_KEY]: "{bad",
      [ACCEPTED_KEY]: JSON.stringify([{ id: "seed-01", at: 1 }]),
    };
    const { root } = await mount(data);
    expect(root.querySelectorAll(".quest-card").length).toBe(1);
    expect(root.querySelector(".accept-guide")).toBeNull();
    expect(root.querySelector('[data-tab="accepted"]')).toBeNull();
  });

  it("我的委托 Tab：空态一行短句 + 去发布；有本机任务时只列本机", async () => {
    const { root } = await mount();
    click(root, '[data-tab="mine"]');
    expect(root.querySelector(".board__empty")?.textContent).toContain("还没有发布过委托");
    expect(root.querySelector(".board__empty")?.textContent).not.toContain("写下第一条");
    expect(root.querySelector('[data-action="empty-publish"]')).not.toBeNull();

    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest()]) };
    const second = await mount(data, { screen: "list", tab: "mine" });
    expect(questCards(second.root).length).toBe(1);
    expect(second.root.querySelector(".quest-card--pinned")).toBeNull();
    expect(second.root.querySelector(".board__empty")).toBeNull();
  });
});

describe("任务详情与置顶征集（T-025）", () => {
  it("置顶详情字段齐全、无「说明」行、双 CTA；不写存储；返回列表", async () => {
    const { root, store } = await mount();
    click(root, '[data-quest-id="pinned-recruit"]');
    expect(root.querySelector('[data-screen="detail"]')).not.toBeNull();
    expect(root.querySelector('[data-field="状态"]')?.textContent).toContain("征集");
    expect(root.querySelector('[data-field="说明"]')).toBeNull();
    expect(root.textContent).not.toContain("这是置顶的虚拟任务");
    expect(root.querySelector('[data-action="pinned-publish"]')).not.toBeNull();
    expect(root.querySelector('[data-action="accept"]')).not.toBeNull();
    expect(root.querySelector(".quest-actions__hint")).toBeNull();
    click(root, '[data-action="back-list"]');
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
    expect(store.writes).toEqual([]);
  });

  it("未知 id：标题 + 一行短句，不抛错，可返回列表", async () => {
    const { root } = await mount({}, { screen: "detail", id: "missing" });
    expect(root.textContent).toContain("任务不存在或已失效");
    expect(root.querySelector(".board__missing")?.textContent).toContain("这条任务找不到了");
    expect(root.querySelector(".board__missing .stub__hint")).toBeNull();
    click(root, '[data-action="back-list"]');
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
  });

  it("本机任务详情：无接取按钮；有「提交到小红书发布页」与删除确认入口；不显示旧说明句", async () => {
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest({ postedToNote: true })]) };
    const { root } = await mount(data, { screen: "detail", id: "me-1" });
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect(root.querySelector('[data-action="post-note"]')).not.toBeNull();
    expect(root.textContent).toContain("提交到小红书发布页");
    expect(root.textContent).not.toContain("这是你发布的任务");
    expect(root.textContent).toContain("已提交过发布页（不代表审核通过）");
    expect(root.textContent).toContain("删除本机委托");
    const hint = root.querySelector('[data-role="note-topic-hint"]');
    expect(hint?.textContent).toBe(NOTE_TOPIC_HINT);
    expect(hint?.textContent).toContain("#冒险者公会任务单");
  });
});

describe("postNote 话题 tags（T-025）", () => {
  it("求接表单提交：保存 generated 记录并生成求接名片，postNote 标题/正文/话题正确；成功才标记 submitted", async () => {
    const calls: Record<string, unknown>[] = [];
    setXhs({
      postNote: async (opts: Record<string, unknown>) => {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "detail", id: PINNED_QUEST.id }, {
      cardBuilder: OK_CARD,
      intentCardBuilder: OK_CARD,
    });
    click(root, '[data-action="accept"]');
    expect(root.querySelector('[data-form="intent"]')).not.toBeNull();
    expect(root.querySelector('[data-form="intent"] [data-role="note-topic-hint"]')?.textContent).toBe(
      NOTE_TOPIC_HINT,
    );
    const form = fillIntent(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await new Promise((r) => setTimeout(r, 300));
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    expect(calls[0].tags).toBe(NOTE_TOPIC);
    const details = { skill: "像素头像绘制", availability: "今晚 2 小时", reward: "一杯热可可" };
    expect(calls[0].content).toBe(buildIntentNoteContent(PINNED_QUEST, PROFILE.nickname, details));
    expect(calls[0].title).toBe("求接：" + PINNED_QUEST.title);
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="accept-intent"]')?.textContent).toContain(
        "已提交到小红书发布页",
      );
    });
    expect(root.querySelector('[data-notice="accept-intent"]')?.textContent).toContain("手动重新输入一次");
    expect(data[ACCEPTED_KEY]).toBeUndefined();
    const intents = JSON.parse(data["guild:v1:intents"]) as Array<{ status: string; questId: string }>;
    expect(intents[0]).toMatchObject({ questId: PINNED_QUEST.id, status: "submitted" });
  });

  it("发布悬赏提交：postNote 入参带 tags 与末尾话题；成功写 postedToNote；不承诺发布成功", async () => {
    const calls: Record<string, unknown>[] = [];
    setXhs({
      postNote: async (opts: Record<string, unknown>) => {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "publish" }, { cardBuilder: OK_CARD, now: () => SEED_TIME_BASE + 123 });
    const form = fillPublish(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    expect(calls[0].tags).toBe(NOTE_TOPIC);
    expect(String(calls[0].content).startsWith("【任务】")).toBe(true);
    expect(String(calls[0].content).endsWith("\n\n" + NOTE_TOPIC)).toBe(true);
    await vi.waitFor(() => {
      const saved = JSON.parse(data[QUESTS_KEY]) as Quest[];
      expect(saved[0].postedToNote).toBe(true);
    });
    const saved = JSON.parse(data[QUESTS_KEY]) as Quest[];
    expect(saved.length).toBe(1);
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
    const notice = root.querySelector('[data-notice="published"]')?.textContent || "";
    expect(notice).toContain("不代表审核通过");
    expect(notice).toContain("手动重新输入一次");
    expect(notice).not.toContain("已通过审核");
    expect(notice).not.toContain("已发布成功");
    expect(JSON.parse(data[EVENTS_KEY] || "[]").map((e: { name: string }) => e.name)).toEqual([
      "quest_published",
      "quest_posted_to_note",
    ]);
  });

  it("求接提交时 postNote 不可用：保留 generated 记录，详情显示错误、comment-guide 与「当前版本不支持」", async () => {
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "detail", id: PINNED_QUEST.id }, {
      cardBuilder: OK_CARD,
      intentCardBuilder: OK_CARD,
    });
    click(root, '[data-action="accept"]');
    const form = fillIntent(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(root.querySelector('[data-err="accept"]')?.textContent).toContain("当前版本不支持");
    });
    expect(root.querySelector(".comment-guide")).not.toBeNull();
    expect(data[ACCEPTED_KEY]).toBeUndefined();
    expect(data[QUESTS_KEY]).toBeUndefined();
    const intents = JSON.parse(data["guild:v1:intents"]) as Array<{ status: string }>;
    expect(intents[0].status).toBe("generated");
  });
});

describe("发布表单与相册兜底（T-006 / T-016b）", () => {
  it("发布页无说明副标题/长段落，保留字段标签、占位符与计数；空提交逐字段报错且不写存储", async () => {
    const { root, store } = await mount({}, { screen: "publish" });
    expect(root.querySelector(".board__head-sub")).toBeNull();
    expect(root.textContent).not.toContain("填好后只保存在本机");
    expect(root.querySelector('[data-field="rewardLabel"] .field__label')?.textContent).toBe("谢礼");
    expect(root.querySelectorAll(".counter").length).toBe(4);
    expect(root.querySelector('[data-role="note-topic-hint"]')?.textContent).toBe(NOTE_TOPIC_HINT);
    const form = root.querySelector('form[data-form="publish"]') as HTMLFormElement;
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    expect(root.querySelector('[data-err="title"]')?.textContent).toBe("请输入标题");
    expect(root.querySelector('[data-err="rewardLabel"]')?.textContent).toBe("请写一句谢礼");
    expect(store.writes).toEqual([]);
    expect(root.querySelector('[data-screen="publish"]')).not.toBeNull();
  });

  it("写失败（D-005）：留在表单、保留输入、错误文案可见、按钮恢复", async () => {
    const { root } = await mount({}, { screen: "publish" }, { failWrites: true });
    const form = fillPublish(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await tick();
    await tick();
    expect(root.querySelector('[data-screen="publish"]')).not.toBeNull();
    expect(root.querySelector('[data-err="form"]')?.textContent).toContain("保存失败");
    expect((root.querySelector("#quest-title") as HTMLInputElement).value).toBe("帮我整理一页像素图标");
    expect((root.querySelector('[data-action="publish-submit"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it("postNote 失败 + 相册可用：显示保存卡片兜底；点击后相册 API 被调用", async () => {
    const saved: string[] = [];
    setXhs({
      postNote: async () => ({ errMsg: "postNote:fail" }),
      saveImageToPhotosAlbum: async (opts: { filePath: string }) => {
        saved.push(opts.filePath);
        return { errMsg: "saveImageToPhotosAlbum:ok" };
      },
    });
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest()]) };
    const { root } = await mount(data, { screen: "detail", id: "me-1" }, { cardBuilder: OK_CARD });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      const btn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement | null;
      expect(btn).not.toBeNull();
      expect(btn?.disabled).toBe(false);
    });
    const saveBtn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement;
    saveBtn.click();
    expect(saved.length).toBe(1);
    expect(saved[0]).toBe("data:image/png;base64,AAA");
  });

  it("分享公会：优先 share({type:'image'}) 分享卡片图片，并给非阻塞提示", async () => {
    const shares: unknown[] = [];
    setXhs({
      share: async (opts: unknown) => {
        shares.push(opts);
        return { errMsg: "share:ok" };
      },
    });
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest()]) };
    const { root } = await mount(data, { screen: "detail", id: "me-1" }, { cardBuilder: OK_CARD });
    click(root, '[data-action="share-card"]');
    await vi.waitFor(() => {
      expect(shares.length).toBe(1);
    });
    expect(shares[0]).toMatchObject({ type: "image", image_resource: "data:image/png;base64,AAA" });
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="share-notice"]')?.textContent).toContain("已打开分享面板");
    });
  });
});

describe("T-030 上线前整改回归", () => {
  it("公告板：本机保存与话题提示、双入口常驻，不出现全站/跨用户暗示", async () => {
    const { root } = await mount();
    const hint = root.querySelector('[data-role="board-local-hint"]')?.textContent || "";
    expect(hint).toContain("本机保存");
    expect(hint).toContain("#冒险者公会任务单");
    expect(hint).toContain("不提供交易、担保、支付或履约");
    expect(root.querySelector(".board__publish")?.textContent).toContain("发布委托");
    expect(root.querySelector(".board__publish-intent")?.textContent).toContain("发布求接帖");
    expect(root.textContent).not.toContain("其他用户");
    expect(root.textContent).not.toContain("全站");
  });

  it("本机委托读取抛错：显示救援提示与原记录保护说明，不误报空态；重试恢复列表", async () => {
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest()]) };
    const { root } = await mount(data, { screen: "list" }, { failReadOnceKey: QUESTS_KEY });
    const warn = root.querySelector('[data-role="quests-read-failed"]');
    expect(warn).not.toBeNull();
    expect(warn?.textContent).toContain("读取本机委托失败");
    expect(warn?.textContent).toContain("原记录保持不变");
    expect(root.querySelector(".board__empty")).toBeNull();
    click(root, '[data-action="retry-load"]');
    await tick();
    await tick();
    expect(root.querySelector('[data-role="quests-read-failed"]')).toBeNull();
    expect(questCards(root).length).toBe(1);
    expect(JSON.parse(data[QUESTS_KEY]).length).toBe(1);
  });

  it("发布追加时读取抛错一次：留在表单、不覆盖旧记录、保留输入；恢复后重试两条都在", async () => {
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest({ id: "me-old" })]) };
    const mounted = await mount(data, { screen: "publish" }, { cardBuilder: OK_CARD });
    const { root, failNextRead } = mounted;
    const form = fillPublish(root);
    failNextRead(QUESTS_KEY);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await tick();
    await tick();
    expect(root.querySelector('[data-screen="publish"]')).not.toBeNull();
    expect(root.querySelector('[data-err="form"]')?.textContent).toContain("读取本机记录失败");
    expect((root.querySelector("#quest-title") as HTMLInputElement).value).toBe("帮我整理一页像素图标");
    expect(JSON.parse(data[QUESTS_KEY]).map((q: Quest) => q.id)).toEqual(["me-old"]);
    // 重试保存成功（后续 postNote 不可用只提示本机已保存）
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(JSON.parse(data[QUESTS_KEY]).length).toBe(2);
    });
    expect(JSON.parse(data[QUESTS_KEY]).map((q: Quest) => q.id)).toContain("me-old");
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
  });

  it("满额：提示整理入口；确认删除释放名额后可继续发布", async () => {
    const data: Record<string, string> = {
      [QUESTS_KEY]: JSON.stringify([
        mineQuest({ id: "me-1", title: "第一条" }),
        mineQuest({ id: "me-2", title: "第二条" }),
      ]),
    };
    const { root } = await mount(data, { screen: "publish" }, { localMax: 2, cardBuilder: OK_CARD });
    const form = fillPublish(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(root.querySelector('[data-err="form"]')?.textContent).toContain("名额已满");
    });
    expect(root.querySelector('[data-err="form"]')?.textContent).toContain("确认删除");
    expect((root.querySelector("#quest-title") as HTMLInputElement).value).toBe("帮我整理一页像素图标");
    const manage = root.querySelector('[data-action="manage-mine"]') as HTMLButtonElement | null;
    expect(manage).not.toBeNull();
    expect(manage?.hidden).toBe(false);
    expect(JSON.parse(data[QUESTS_KEY]).length).toBe(2);

    manage?.click();
    await tick();
    await tick();
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
    expect(questCards(root).length).toBe(2);
    click(root, '[data-quest-id="me-1"] .quest-card__title');
    expect(root.querySelector('[data-screen="detail"]')).not.toBeNull();
    click(root, '[data-action="delete-quest"]');
    expect(root.querySelector('[data-role="delete-confirm"]')?.textContent).toContain("释放 1 个名额");
    click(root, '[data-action="delete-cancel"]');
    expect(root.querySelector('[data-role="delete-confirm"]')).toBeNull();
    expect(JSON.parse(data[QUESTS_KEY]).length).toBe(2);
    click(root, '[data-action="delete-quest"]');
    click(root, '[data-action="delete-confirm"]');
    await tick();
    await tick();
    expect(JSON.parse(data[QUESTS_KEY]).map((q: Quest) => q.id)).toEqual(["me-2"]);
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
    expect(root.querySelector('[data-notice="board"]')?.textContent).toContain("释放 1 个名额");

    // 释放后重新发布成功
    click(root, '[data-action="publish"]');
    const form2 = fillPublish(root);
    form2.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(JSON.parse(data[QUESTS_KEY]).length).toBe(2);
    });
    expect(JSON.parse(data[QUESTS_KEY]).map((q: Quest) => q.id)).toContain("me-2");
  });

  it("发布取消：明确已保存本机 + 已取消 + 取消不算成功，不误报已唤起；重试成功后才标记已提交", async () => {
    let calls = 0;
    setXhs({
      postNote: async () => {
        calls += 1;
        return calls === 1 ? { errMsg: "postNote:cancel" } : { errMsg: "postNote:ok" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "publish" }, { cardBuilder: OK_CARD, now: () => SEED_TIME_BASE + 123 });
    const form = fillPublish(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(calls).toBe(1);
    });
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="published"]')?.textContent).toContain("已取消发布");
    });
    const notice = root.querySelector('[data-notice="published"]')?.textContent || "";
    expect(notice).toContain("已保存到本机");
    expect(notice).toContain("取消不算成功");
    expect(notice).not.toContain("已唤起");
    const saved = JSON.parse(data[QUESTS_KEY]) as Quest[];
    expect(saved.length).toBe(1);
    expect(saved[0].postedToNote).toBeUndefined();

    // 进详情重试，成功才写 postedToNote 并明确不代表审核通过
    click(root, ".quest-card:not(.quest-card--pinned) .quest-card__title");
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(JSON.parse(data[QUESTS_KEY])[0].postedToNote).toBe(true);
    });
    expect(calls).toBe(2);
    expect(root.textContent).toContain("不代表审核通过");
    expect(root.textContent).not.toContain("已发布成功");
  });

  it("发布失败：只报未唤起发布页 + 已保存本机，可重试或保存卡片；不同时报已发布", async () => {
    setXhs({
      postNote: async () => ({ errMsg: "postNote:fail" }),
      saveImageToPhotosAlbum: async () => ({ errMsg: "saveImageToPhotosAlbum:ok" }),
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "publish" }, { cardBuilder: OK_CARD });
    const form = fillPublish(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="published"]')?.textContent).toContain("没能唤起发布页");
    });
    const notice = root.querySelector('[data-notice="published"]')?.textContent || "";
    expect(notice).toContain("已保存到本机");
    expect(notice).toContain("重试");
    expect(notice).toContain("保存卡片");
    expect(notice).not.toContain("已发布");
    expect(notice).not.toContain("已唤起发布页");
    // 列表上可再次点开详情保存卡片
    click(root, ".quest-card:not(.quest-card--pinned) .quest-card__title");
    await vi.waitFor(() => {
      expect(root.querySelector('[data-action="save-card"]')).not.toBeNull();
    });
    expect(JSON.parse(data[QUESTS_KEY])[0].postedToNote).toBeUndefined();
  });

  it("求接名额读取失败：保留表单，不覆盖已有求接；取消仅算待提交并给出可操作留言草稿", async () => {
    const existing = {
      questId: "old-quest",
      questTitle: "旧委托",
      category: "code",
      skill: "旧技能",
      availability: "旧时间",
      reward: "旧谢礼",
      createdAt: 123,
      status: "submitted",
      submittedAt: 456,
    };
    const data: Record<string, string> = { "guild:v1:intents": JSON.stringify([existing]) };
    const mounted = await mount(data, { screen: "detail", id: PINNED_QUEST.id }, {
      cardBuilder: OK_CARD,
      intentCardBuilder: OK_CARD,
    });
    const { root, failNextRead } = mounted;
    click(root, '[data-action="accept"]');
    const form = fillIntent(root);
    failNextRead("guild:v1:intents");
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(root.querySelector('[data-err="form"]')?.textContent).toContain("读取本机求接记录失败");
    });
    expect(root.querySelector('[data-form="intent"]')).not.toBeNull();
    expect((root.querySelector('[name="skill"]') as HTMLInputElement).value).toBe("像素头像绘制");
    expect(JSON.parse(data["guild:v1:intents"]).length).toBe(1);
    expect(JSON.parse(data["guild:v1:intents"])[0].skill).toBe("旧技能");

    // 恢复后重试但用户取消发布：只保存 generated，并进入详情展示实际留言草稿
    setXhs({ postNote: async () => ({ errMsg: "postNote:cancel" }) });
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(root.querySelector('[data-err="accept"]')?.textContent).toContain("已取消发布");
    });
    expect(root.querySelector('[data-screen="detail"]')).not.toBeNull();
    expect(root.querySelector('[data-err="accept"]')?.textContent).toContain("取消不算成功");
    expect(root.querySelector(".comment-guide")).not.toBeNull();
    const draft = root.querySelector('[data-role="comment-draft"]')?.textContent || "";
    expect(draft).toContain("想接");
    expect(draft).toContain("征集悬赏人和冒险者");
    expect(draft).toContain(PROFILE.nickname);
    const intents = JSON.parse(data["guild:v1:intents"]) as Array<{ questId: string; status: string }>;
    const current = intents.filter((r) => r.questId === PINNED_QUEST.id)[0];
    expect(current.status).toBe("generated");
  });

  it("求接提交时不可用：详情直接展示可复制草稿（不是空提示）", async () => {
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "detail", id: PINNED_QUEST.id }, { intentCardBuilder: OK_CARD });
    click(root, '[data-action="accept"]');
    const form = fillIntent(root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(root.querySelector('[data-err="accept"]')?.textContent).toContain("当前版本不支持");
    });
    expect(root.querySelector('[data-err="accept"]')?.textContent).toContain("在下方复制留言草稿");
    const draft = root.querySelector(".comment-guide [data-role=\"comment-draft\"]")?.textContent || "";
    expect(draft.length).toBeGreaterThan(10);
    expect(draft).toContain("想接");
    expect(draft).toContain(PINNED_QUEST.title);
  });

  it("分享图片：失败时降级分享公会卡片；再次失败给保存图片提示", async () => {
    const shares: unknown[] = [];
    let mode: "image-fail" | "all-fail" = "image-fail";
    setXhs({
      share: async (opts: { type: string }) => {
        shares.push(opts);
        if (mode === "image-fail" && opts.type === "image") return { errMsg: "share:fail" };
        if (mode === "all-fail") return { errMsg: "share:fail" };
        return { errMsg: "share:ok" };
      },
    });
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest()]) };
    const { root } = await mount(data, { screen: "detail", id: "me-1" }, { cardBuilder: OK_CARD });
    click(root, '[data-action="share-card"]');
    await vi.waitFor(() => {
      expect(shares.length).toBe(2);
    });
    expect(shares[0]).toMatchObject({ type: "image" });
    expect(shares[1]).toEqual({ type: "card" });
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="share-notice"]')?.textContent).toContain("已改为分享");
    });

    mode = "all-fail";
    click(root, '[data-action="share-card"]');
    await vi.waitFor(() => {
      expect(shares.length).toBe(4);
    });
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="share-notice"]')?.textContent).toContain("保存卡片到相册");
    });
  });
});

describe("关闭与源码守卫（T-025）", () => {
  it("关闭 ✕ 与 Esc 回大厅，清掉 board-open class", async () => {
    const { root, onBack } = await mount();
    expect(document.documentElement.classList.contains("board-open")).toBe(true);
    click(root, '[data-action="close-board"]');
    expect(onBack).toHaveBeenCalledTimes(1);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it("源码守卫：相册调用仅 1 处且在 .onclick 回调内；无静态说明文案残留", () => {
    const src = readFileSync(resolve(__dirname, "../src/views/board.ts"), "utf8");
    expect(src.split("saveImageToPhotosAlbum({").length - 1).toBe(1);
    expect(src.indexOf("saveBtn.onclick")).toBeGreaterThan(-1);
    expect(src.indexOf("saveImageToPhotosAlbum")).toBeGreaterThan(src.indexOf("saveBtn.onclick"));
    expect(src).not.toContain("去小红书逛逛任务墙");
    expect(src).not.toContain("buildAcceptGuide");
    expect(src).not.toContain('el("section", "topic-guide"');
    expect(src).not.toContain("board__tagline");
    expect(src).not.toContain("发布任务，让冒险者助你完成委托");
  });
});

describe("T-033 最近委托轻量索引", () => {
  const NOW = SEED_TIME_BASE;

  it("公告板展示最近 5 条：榜位 1 总榜、昵称兜底、分类与时间；不落盘昵称、不出现全站暗示", async () => {
    const calls: unknown[] = [];
    setXhs({
      async getRankList(opts: unknown) {
        calls.push(opts);
        return {
          data: [
            { rank: 9, score: encodeRecentQuestScore(NOW - 60 * 60 * 1000, "code"), nickname: "旧条目" },
            { rank: 2, score: encodeRecentQuestScore(NOW - 15 * 60 * 1000, "code"), nickname: null },
            { rank: 1, score: encodeRecentQuestScore(NOW - 0, "art"), nickname: "画师阿蓝" },
            { rank: 3, score: encodeRecentQuestScore(NOW - 30 * 60 * 1000, "code"), nickname: " " },
            { rank: 4, score: encodeRecentQuestScore(NOW - 45 * 60 * 1000, "art"), nickname: "第四条" },
            { rank: 5, score: encodeRecentQuestScore(NOW - 75 * 60 * 1000, "code"), nickname: "第六条" },
          ],
        };
      },
    });
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, { screen: "list", tab: "all" }, { now: () => NOW });
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="recent-quests"]')?.getAttribute("data-state")).toBe("ready");
    });
    expect(calls).toEqual([{ board: 1, period: "all" }]);
    const section = root.querySelector('[data-role="recent-quests"]') as HTMLElement;
    expect(section.textContent).toContain("最近委托");
    expect(section.textContent).toContain("完整内容见小红书 #冒险者公会任务单 笔记");
    expect(section.textContent).toContain("这里只显示昵称、分类与时间");
    const items = Array.from(section.querySelectorAll(".recent__item")) as HTMLElement[];
    expect(items).toHaveLength(5);
    expect(items.map((n) => n.dataset.rank)).toEqual(["1", "2", "3", "4", "5"]);
    expect(items[0].textContent).toContain("画师阿蓝");
    expect(items[0].textContent).toContain("美工任务");
    expect(items[1].textContent).toContain("匿名冒险者");
    expect(items[1].textContent).toContain("代码任务");
    expect(items[2].textContent).toContain("匿名冒险者");
    expect(items[3].textContent).toContain("第四条");
    expect(items[4].textContent).toContain("旧条目");
    expect(section.textContent).not.toContain("第六条");
    expect(root.textContent).not.toContain("其他用户");
    expect(root.textContent).not.toContain("全站");
    expect(store.writes).toEqual([]);
    expect(JSON.stringify(data)).not.toContain("画师阿蓝");
  });

  it("真实空榜显示空态；未授权 1005 隐藏区域且不伪造列表", async () => {
    setXhs({ getRankList: async () => ({ data: [] }) });
    const empty = await mount({}, { screen: "list", tab: "all" }, { now: () => NOW });
    await vi.waitFor(() => {
      expect(
        empty.root.querySelector('[data-role="recent-quests"]')?.getAttribute("data-state"),
      ).toBe("empty");
    });
    expect(empty.root.querySelector('[data-role="recent-quests"]')?.textContent).toContain(
      "最近还没有人发布委托",
    );

    document.body.innerHTML = "";
    setXhs({ getRankList: async () => ({ errCode: 1005, errMsg: "unauthorized" }) });
    const blocked = await mount({}, { screen: "list", tab: "all" }, { now: () => NOW });
    await vi.waitFor(() => {
      expect(blocked.root.querySelector('[data-role="recent-quests"]')).toBeNull();
    });
    expect(blocked.root.textContent).not.toContain("最近还没有人发布委托");
  });

  it("榜单 2002 未就绪：显示加载态并有限退避重试，就绪后展示", async () => {
    let calls = 0;
    setXhs({
      async getRankList() {
        calls += 1;
        if (calls === 1) return { errCode: 2002, errMsg: "not ready" };
        return {
          data: [
            { rank: 1, score: encodeRecentQuestScore(NOW, "code"), nickname: "重试后的条目" },
          ],
        };
      },
    });
    const { root } = await mount({}, { screen: "list", tab: "all" }, { now: () => NOW });
    await vi.waitFor(
      () => {
        expect(root.querySelector('[data-role="recent-quests"]')?.getAttribute("data-state")).toBe(
          "ready",
        );
      },
      { timeout: 2500 },
    );
    expect(calls).toBeGreaterThanOrEqual(2);
    expect(root.querySelector('[data-role="recent-quests"]')?.textContent).toContain("重试后的条目");
  });

  it("发布悬赏 postNote 成功后提交编码分数（榜位 1）；提交失败不影响笔记发布提示", async () => {
    const submits: unknown[] = [];
    setXhs({
      postNote: async () => ({ errMsg: "postNote:ok" }),
      submitScore: async (opts: unknown) => {
        submits.push(opts);
        return { score: (opts as { score: number }).score };
      },
    });
    const FIXED = SEED_TIME_BASE + 123;
    const data: Record<string, string> = {};
    const first = await mount(data, { screen: "publish" }, { cardBuilder: OK_CARD, now: () => FIXED });
    const form = fillPublish(first.root);
    form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(submits.length).toBe(1);
    });
    const saved = JSON.parse(data[QUESTS_KEY]) as Quest[];
    expect(saved[0].postedToNote).toBe(true);
    expect(submits[0]).toEqual({
      board: 1,
      score: encodeRecentQuestScore(FIXED, saved[0].category),
    });
    expect(first.root.querySelector('[data-notice="published"]')?.textContent).toContain(
      "不代表审核通过",
    );

    document.body.innerHTML = "";
    const submits2: unknown[] = [];
    setXhs({
      postNote: async () => ({ errMsg: "postNote:ok" }),
      submitScore: async (opts: unknown) => {
        submits2.push(opts);
        throw { errCode: 1005 };
      },
    });
    const data2: Record<string, string> = {};
    const second = await mount(data2, { screen: "publish" }, { cardBuilder: OK_CARD, now: () => FIXED });
    const form2 = fillPublish(second.root);
    form2.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    await vi.waitFor(() => {
      expect(submits2.length).toBe(1);
      expect(JSON.parse(data2[QUESTS_KEY] || "[]")[0]?.postedToNote).toBe(true);
    });
    expect(second.root.textContent).not.toContain("最近委托榜同步失败");
  });

  it("我的委托 Tab 不显示最近委托区", async () => {
    setXhs({ getRankList: async () => ({ data: [] }) });
    const { root } = await mount({}, { screen: "list", tab: "mine" });
    await tick();
    expect(root.querySelector('[data-role="recent-quests"]')).toBeNull();
  });
});
