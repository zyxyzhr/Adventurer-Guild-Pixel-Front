// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import { NOTE_TOPIC, PINNED_QUEST, SEED_TIME_BASE, buildNoteContent, type Quest } from "../src/domain/quest";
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
}

interface MountExtra {
  now?: () => number;
  localMax?: number;
  failWrites?: boolean;
  cardBuilder?: (quest: Quest, nickname: string) => Promise<CardDataResult>;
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
  });
  await tick();
  return { root, store, onBack, data };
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
    expect(root.querySelector(".board__empty")?.textContent).toContain("还没有发布过悬赏");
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

  it("本机任务详情：无接取按钮；有「再发一次到小红书」；不显示旧说明句", async () => {
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest({ postedToNote: true })]) };
    const { root } = await mount(data, { screen: "detail", id: "me-1" });
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect(root.querySelector('[data-action="post-note"]')).not.toBeNull();
    expect(root.textContent).toContain("再发一次到小红书");
    expect(root.textContent).not.toContain("这是你发布的任务");
    expect(root.textContent).toContain("已发过小红书");
  });
});

describe("postNote 话题 tags（T-025）", () => {
  it("置顶接取意向：postNote 入参同时带 tags 与 content 首行话题+显式换行；不写 accepted", async () => {
    const calls: Record<string, unknown>[] = [];
    setXhs({
      postNote: async (opts: Record<string, unknown>) => {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, { screen: "detail", id: PINNED_QUEST.id }, { cardBuilder: OK_CARD });
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    expect(calls[0].tags).toBe(NOTE_TOPIC);
    const content = calls[0].content as string;
    expect(content.startsWith(NOTE_TOPIC + " \n")).toBe(true);
    expect(content).toBe(buildNoteContent(PINNED_QUEST, PROFILE.nickname, "accept-intent"));
    expect(calls[0].title).toBe("想接：" + PINNED_QUEST.title);
    expect(root.querySelector('[data-notice="accept-intent"]')?.textContent).toContain("已唤起小红书发布页");
    expect(data[ACCEPTED_KEY]).toBeUndefined();
    expect(JSON.parse(data[EVENTS_KEY] || "[]").map((e: { name: string }) => e.name)).toEqual([
      "quest_accept_intent_posted",
    ]);
  });

  it("发布悬赏提交：postNote 入参带 tags 与首行话题；成功写 postedToNote；不承诺发布成功", async () => {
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
    expect(String(calls[0].content).startsWith(NOTE_TOPIC + " \n")).toBe(true);
    await vi.waitFor(() => {
      const saved = JSON.parse(data[QUESTS_KEY]) as Quest[];
      expect(saved[0].postedToNote).toBe(true);
    });
    const saved = JSON.parse(data[QUESTS_KEY]) as Quest[];
    expect(saved.length).toBe(1);
    expect(root.querySelector('[data-screen="list"]')).not.toBeNull();
    expect(root.querySelector('[data-notice="published"]')?.textContent).not.toContain("审核");
    expect(JSON.parse(data[EVENTS_KEY] || "[]").map((e: { name: string }) => e.name)).toEqual([
      "quest_published",
      "quest_posted_to_note",
    ]);
  });

  it("postNote 不可用：保持详情、显示 comment-guide 降级与错误文案，不写 accepted", async () => {
    const { root, store } = await mount({}, { screen: "detail", id: PINNED_QUEST.id }, { cardBuilder: OK_CARD });
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-err="accept"]')?.textContent).toContain("当前版本不支持");
    });
    expect(root.querySelector(".comment-guide")).not.toBeNull();
    expect(store.writes).toEqual([]);
  });
});

describe("发布表单与相册兜底（T-006 / T-016b）", () => {
  it("发布页无说明副标题/长段落，保留字段标签、占位符与计数；空提交逐字段报错且不写存储", async () => {
    const { root, store } = await mount({}, { screen: "publish" });
    expect(root.querySelector(".board__head-sub")).toBeNull();
    expect(root.textContent).not.toContain("填好后只保存在本机");
    expect(root.querySelector('[data-field="rewardLabel"] .field__label')?.textContent).toBe("谢礼");
    expect(root.querySelectorAll(".counter").length).toBe(4);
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

  it("分享给好友：9.53+ 详情显示次要按钮，点击调 share({type:'card'}) 并给非阻塞提示", async () => {
    const shares: string[] = [];
    setXhs({
      share: async (opts: { type: string }) => {
        shares.push(opts.type);
        return { errMsg: "share:ok" };
      },
    });
    const data: Record<string, string> = { [QUESTS_KEY]: JSON.stringify([mineQuest()]) };
    const { root } = await mount(data, { screen: "detail", id: "me-1" });
    click(root, '[data-action="share-card"]');
    await vi.waitFor(() => {
      expect(shares.length).toBe(1);
    });
    expect(shares).toEqual(["card"]);
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="share-notice"]')?.textContent).toContain("已打开分享面板");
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