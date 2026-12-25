// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import {
  COMMENT_DRAFT_MAX,
  SEED_QUESTS,
  SEED_TIME_BASE,
  buildCommentDraft,
  type Quest,
} from "../src/domain/quest";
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
}

interface MountExtra {
  now?: () => number;
  localMax?: number;
  acceptedMax?: number;
  failWrites?: boolean;
  cardBuilder?: (quest: Quest, nickname: string) => Promise<CardDataResult>;
}

async function mount(data: Record<string, string> = {}, initial?: BoardState, extra: MountExtra = {}): Promise<Mounted> {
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
    acceptedMax: extra.acceptedMax,
    cardBuilder: extra.cardBuilder,
  });
  await tick();
  return { root, store, onBack };
}

function cards(root: HTMLElement): HTMLButtonElement[] {
  return Array.prototype.slice.call(
    root.querySelectorAll(".quest-card:not(.quest-card--pinned)"),
  ) as HTMLButtonElement[];
}

function click(root: HTMLElement, selector: string): void {
  const node = root.querySelector(selector) as HTMLElement | null;
  if (!node) throw new Error("not found: " + selector);
  node.click();
}

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("任务大厅列表（T-005）", () => {
  it("默认渲染 8 条预置任务卡、声明行与返回按钮；分类与状态徽章齐", async () => {
    const { root, onBack } = await mount();
    expect(root.querySelector('[data-view="board"]')).toBeTruthy();
    expect(root.textContent).toContain("任务公告栏");
    expect(root.textContent).toContain("冒险者公会");
    expect(root.textContent).toContain("悬赏任务");
    expect(cards(root).length).toBe(8);
    expect(root.querySelectorAll(".quest-badge--code").length).toBe(4);
    expect(root.querySelectorAll(".quest-badge--art").length).toBe(4);
    expect(root.querySelectorAll(".quest-badge--open").length).toBe(7);
    expect(root.querySelectorAll(".quest-badge--accepted").length).toBe(1);
    expect(root.textContent).toContain("待接取");
    expect(root.textContent).toContain("已接取");
    expect(root.textContent).toContain("公会委托");
    expect(root.textContent).toContain("谢礼");
    expect(root.querySelector(".quest-card__reward-v")?.textContent).toBeTruthy();

    click(root, '[data-action="back"]');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("列表文案不出现「报酬 / 接单 / 其他用户」", async () => {
    const { root } = await mount();
    expect(root.textContent).not.toContain("报酬");
    expect(root.textContent).not.toContain("接单");
    expect(root.textContent).not.toContain("其他用户");
  });

  it("筛选：代码 4 条、美工 4 条、我发布的为空态；回到全部恢复 8 条", async () => {
    const { root } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;

    click(root, '[data-filter="code"]');
    expect(cards(root).length).toBe(4);
    expect(cards(root).every((c) => c.querySelector(".quest-badge--code") !== null)).toBe(true);
    expect(main.dataset.count).toBe("4");

    click(root, '[data-filter="art"]');
    expect(cards(root).length).toBe(4);
    expect(root.querySelectorAll(".quest-badge--art").length).toBe(4);

    click(root, '[data-filter="mine"]');
    expect(cards(root).length).toBe(0);
    expect(main.dataset.count).toBe("0");
    expect(root.textContent).toContain("你还没有在本机发布过任务");
    expect(root.querySelector('[data-action="back"]')).toBeTruthy();

    click(root, '[data-filter="all"]');
    expect(cards(root).length).toBe(8);
  });

  it("只读合并 guild:v1:quests：本地任务排最前、带「我发布的」徽章；非法项与 seed 发布者项被丢弃", async () => {
    const stored = [
      { ...mineQuest(), extra: "ignored" },
      { ...mineQuest({ id: "me-bad", title: "" }) },
      { ...mineQuest({ id: "me-seedpub" }), publisher: "seed" },
    ];
    const { root, store } = await mount({ "guild:v1:quests": JSON.stringify(stored) });

    expect(cards(root).length).toBe(9);
    const first = cards(root)[0];
    expect(first.dataset.questId).toBe("me-1");
    expect(first.textContent).toContain("我发布的测试任务");
    expect(first.querySelector(".quest-badge--mine")).toBeTruthy();
    expect(first.textContent).toContain("小冒险家（我）");
    expect(root.textContent).not.toContain("me-bad");

    click(root, '[data-filter="mine"]');
    expect(cards(root).length).toBe(1);
    expect(cards(root)[0].dataset.questId).toBe("me-1");
    expect(store.writes).toEqual([]);
  });

  it("guild:v1:quests 是坏数据时不崩，回落到 8 条种子", async () => {
    const { root } = await mount({ "guild:v1:quests": "{not-json" });
    expect(cards(root).length).toBe(8);
    const { root: root2 } = await mount({ "guild:v1:quests": JSON.stringify({ items: [] }) });
    expect(cards(root2).length).toBe(8);
  });
});

describe("任务详情（T-005 Q6 / Q11）", () => {
  it("点卡片进详情：字段齐全、有接取按钮无发布按钮；返回列表还回同一筛选", async () => {
    const { root } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;

    click(root, '[data-filter="art"]');
    const target = SEED_QUESTS.filter((q) => q.category === "art")[0];
    click(root, '[data-quest-id="' + target.id + '"]');

    expect(main.dataset.screen).toBe("detail");
    expect(main.dataset.quest).toBe(target.id);
    expect(root.querySelector(".quest-card")).toBeNull();

    const text = root.textContent || "";
    expect(text).toContain(target.title);
    expect(text).toContain(target.description);
    expect(text).toContain(target.deliveryNote);
    expect(text).toContain(target.rewardLabel);
    expect(text).toContain("美工任务");
    expect(text).toContain("待接取");
    expect(text).toContain("公会委托");
    expect(text).toContain("12-24");
    ["描述", "交付说明", "谢礼", "分类", "状态", "发布者", "发布时间"].forEach((k) => {
      expect(root.querySelector('[data-field="' + k + '"]')).toBeTruthy();
    });
    expect(root.querySelector('[data-action="accept"]')).toBeTruthy();
    expect(root.querySelector('[data-action="post-note"]')).toBeNull();
    expect(text).not.toContain("报酬");
    expect(text).not.toContain("其他用户");
    expect(text).not.toContain("交易");
    expect(text).not.toContain("信用评级");
    // T-022：正常可用路径不显示旧「去评论区接单」降级区
    expect(root.querySelector('[data-role="comment-guide"]')).toBeNull();
    expect(root.querySelector('[data-role="comment-draft"]')).toBeNull();
    expect(root.querySelector('[data-action="comment-guide"]')).toBeNull();

    click(root, '[data-action="back-list"]');
    expect(main.dataset.screen).toBe("list");
    expect(cards(root).length).toBe(4);
    expect((root.querySelector('[data-filter="art"]') as HTMLElement).classList.contains("is-on")).toBe(true);
  });

  it("种子里的 accepted 任务在详情显示「已接取」", async () => {
    const accepted = SEED_QUESTS.filter((q) => q.status === "accepted")[0];
    const { root } = await mount();
    click(root, '[data-quest-id="' + accepted.id + '"]');
    expect(root.textContent).toContain("已接取");
    expect((root.querySelector('[data-field="状态"]') as HTMLElement).textContent).toContain("已接取");
  });

  it("未知 id：提示任务不存在并提供返回列表，不抛错", async () => {
    const { root } = await mount({}, { screen: "detail", id: "seed-99" });
    expect(root.textContent).toContain("任务不存在或已失效");
    expect(root.querySelector('[data-action="back-list"]')).toBeTruthy();
    click(root, '[data-action="back-list"]');
    expect(cards(root).length).toBe(8);
  });

  it("全流程零写入：进列表、筛选、进详情、返回、回场景都不写存储（Q3）", async () => {
    const { root, store, onBack } = await mount();
    click(root, '[data-filter="code"]');
    click(root, ".quest-card");
    click(root, '[data-action="back-list"]');
    click(root, '[data-action="back"]');
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(store.writes).toEqual([]);
  });
});

/* ---------------- 发布任务（T-006） ---------------- */

const PUBLISH_TIME = 1798084999999;

function field(root: HTMLElement, name: string): HTMLInputElement | HTMLTextAreaElement {
  const node = root.querySelector('[name="' + name + '"]') as HTMLInputElement | HTMLTextAreaElement | null;
  if (!node) throw new Error("field not found: " + name);
  return node;
}

function setField(root: HTMLElement, name: string, value: string): void {
  const node = field(root, name);
  node.value = value;
  node.dispatchEvent(new Event("input", { bubbles: true }));
}

function fillValid(root: HTMLElement, over: Partial<Record<"title" | "description" | "rewardLabel" | "deliveryNote", string>> = {}): void {
  setField(root, "title", over.title ?? "帮我画一个像素招牌");
  click(root, '[data-category="art"]');
  setField(root, "description", over.description ?? "门口缺一块像素招牌，请帮忙画。");
  setField(root, "rewardLabel", over.rewardLabel ?? "一杯热可可");
  setField(root, "deliveryNote", over.deliveryNote ?? "给一张透明底 PNG。");
}

function submitForm(root: HTMLElement): void {
  const form = root.querySelector('[data-form="publish"]') as HTMLFormElement | null;
  if (!form) throw new Error("publish form not found");
  form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}

function errText(root: HTMLElement, name: string): string {
  const node = root.querySelector('[data-err="' + name + '"]') as HTMLElement | null;
  return node ? node.textContent || "" : "";
}

async function openPublish(root: HTMLElement): Promise<void> {
  click(root, '[data-action="publish"]');
  await tick();
}

describe("发布任务（T-006）", () => {
  it("列表有发布按钮；mine 空态引导点发布按钮（旧「后续版本开放」已删）；进入 publish 且可返回原筛选", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;

    expect(root.querySelector('[data-action="publish"]')).toBeTruthy();
    click(root, '[data-filter="mine"]');
    expect(root.textContent).toContain("点下面的「发布悬赏」写下第一条。");
    expect(root.textContent).not.toContain("后续版本开放");

    click(root, '[data-action="publish"]');
    expect(main.dataset.screen).toBe("publish");
    expect(root.querySelector('[data-form="publish"]')).toBeTruthy();
    const text = root.textContent || "";
    expect(text).toContain("发布任务");
    expect(text).toContain("谢礼（展示用，不用写真实金额）");
    expect(text).not.toContain("报酬");
    expect(text).not.toContain("接单");
    expect(text).not.toContain("其他用户");

    click(root, '[data-action="back-list"]');
    expect(main.dataset.screen).toBe("list");
    expect((root.querySelector('[data-filter="mine"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    expect(store.writes).toEqual([]);
  });

  it("空提交：标题 / 描述 / 谢礼 / 交付说明逐字段报错，不写存储，留在 publish", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    await openPublish(root);

    submitForm(root);
    await tick();
    expect(main.dataset.screen).toBe("publish");
    expect(errText(root, "title")).toBe("请输入标题");
    expect(errText(root, "description")).toBe("请写一句任务描述");
    expect(errText(root, "rewardLabel")).toContain("谢礼");
    expect(errText(root, "deliveryNote")).toBeTruthy();
    expect(errText(root, "category")).toBe("");
    expect(store.writes).toEqual([]);
  });

  it("合法提交：只写一次 guild:v1:quests、回列表筛「我发布的」、首卡 me-<createdAt> 带「我发布的」、notice、值已归一化", async () => {
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, undefined, { now: () => PUBLISH_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    await openPublish(root);

    fillValid(root, { title: "  帮我画一个像素招牌  " });
    expect((root.querySelector('[data-counter="title"]') as HTMLElement).textContent).toBe("13/20");
    submitForm(root);
    await tick();
    await tick();

    expect(main.dataset.screen).toBe("list");
    expect(main.dataset.count).toBe("1");
    expect(main.dataset.quest).toBeUndefined();
    expect((root.querySelector('[data-filter="mine"]') as HTMLElement).classList.contains("is-on")).toBe(true);

    const first = cards(root)[0];
    expect(first.dataset.questId).toBe("me-" + PUBLISH_TIME);
    expect(first.querySelector(".quest-badge--mine")).toBeTruthy();
    expect(first.querySelector(".quest-badge--art")).toBeTruthy();
    expect(first.textContent).toContain("帮我画一个像素招牌");
    expect(first.textContent).toContain("小冒险家（我）");

    const notice = root.querySelector('[data-notice="published"]') as HTMLElement | null;
    expect(notice).toBeTruthy();
    expect(notice!.textContent).toContain("已发布：帮我画一个像素招牌");
    expect(notice!.textContent).toContain("排在列表最前");
    expect(notice!.textContent).not.toContain("原记录已损坏");

    click(root, '[data-filter="all"]');
    // 8 条种子 + 置顶征集 + 我刚发布的 1 条
    expect(main.dataset.count).toBe("10");
    expect(cards(root).length).toBe(9);
    expect(cards(root)[0].dataset.questId).toBe("me-" + PUBLISH_TIME);
    click(root, '[data-filter="mine"]');

    expect(store.writes).toEqual(["guild:v1:quests", "guild:v1:events"]);
    const saved = JSON.parse(data["guild:v1:quests"]) as Quest[];
    expect(saved.length).toBe(1);
    expect(saved[0].id).toBe("me-" + PUBLISH_TIME);
    expect(saved[0].title).toBe("帮我画一个像素招牌");
    expect(saved[0].category).toBe("art");
    expect(saved[0].publisher).toBe("me");
    expect(saved[0].status).toBe("open");
    expect(saved[0].acceptedBy).toBeNull();
    expect(saved[0].createdAt).toBe(PUBLISH_TIME);
    expect("postedToNote" in saved[0]).toBe(false);
    const events = JSON.parse(data["guild:v1:events"]) as { t: number; name: string }[];
    expect(events.map((e) => e.name)).toEqual(["quest_published"]);
    expect(data["guild:v1:events"]).not.toContain("帮我画一个像素招牌");
    expect(data["guild:v1:events"]).not.toContain("小冒险家");

    // 新任务可以进详情，7 字段齐
    click(root, '[data-quest-id="me-' + PUBLISH_TIME + '"]');
    expect(main.dataset.screen).toBe("detail");
    expect(root.textContent).toContain("给一张透明底 PNG。");
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
  });

  it("输入时不重绘：chips 选中态、焦点、计数器都不被顶掉；切筛选才清 notice", async () => {
    const { root } = await mount();
    await openPublish(root);

    click(root, '[data-category="art"]');
    const title = field(root, "title") as HTMLInputElement;
    title.focus();
    setField(root, "title", "abc");
    setField(root, "description", "第一行\n第二行");

    expect((root.querySelector('[data-category="art"]') as HTMLElement).getAttribute("aria-pressed")).toBe("true");
    expect((root.querySelector('[data-category="code"]') as HTMLElement).getAttribute("aria-pressed")).toBe("false");
    expect(title.value).toBe("abc");
    expect(document.activeElement).toBe(title);
    expect((root.querySelector('[data-counter="title"]') as HTMLElement).textContent).toBe("3/20");
    expect((root.querySelector('[data-counter="description"]') as HTMLElement).textContent).toBe("7/200");

    // 输入事件清掉本字段错误，不清其他字段错误
    submitForm(root);
    await tick();
    expect(errText(root, "title")).toBe("");
    expect(errText(root, "rewardLabel")).not.toBe("");
    setField(root, "rewardLabel", "热可可");
    expect(errText(root, "rewardLabel")).toBe("");
    expect(errText(root, "deliveryNote")).not.toBe("");
  });

  it("超长兜底：jsdom 不执行 maxLength，校验拦下 21/201/21/101 字并标记计数", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    await openPublish(root);

    fillValid(root, {
      title: "字".repeat(21),
      description: "字".repeat(201),
      rewardLabel: "字".repeat(21),
      deliveryNote: "字".repeat(101),
    });
    expect((root.querySelector('[data-counter="title"]') as HTMLElement).classList.contains("is-over")).toBe(true);
    submitForm(root);
    await tick();

    expect(main.dataset.screen).toBe("publish");
    expect(errText(root, "title")).toBe("标题最多 20 个字");
    expect(errText(root, "description")).toBe("描述最多 200 个字");
    expect(errText(root, "rewardLabel")).toBe("谢礼最多 20 个字");
    expect(errText(root, "deliveryNote")).toBe("交付说明最多 100 个字");
    expect(store.writes).toEqual([]);
  });

  it("写失败（D-005）：留在 publish、表单内容保留、form 错误文案、按钮恢复可点、只尝试写一次", async () => {
    const { root, store } = await mount({}, undefined, { failWrites: true, now: () => PUBLISH_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    await openPublish(root);
    fillValid(root);

    submitForm(root);
    await tick();
    await tick();

    expect(main.dataset.screen).toBe("publish");
    expect(errText(root, "form")).toBe("保存失败，任务还没有发布；表单内容已保留，请再点一次。");
    expect(field(root, "title").value).toBe("帮我画一个像素招牌");
    expect((root.querySelector('[data-category="art"]') as HTMLElement).getAttribute("aria-pressed")).toBe("true");
    const submit = root.querySelector('[data-action="publish-submit"]') as HTMLButtonElement;
    expect(submit.disabled).toBe(false);
    expect(submit.textContent).toBe("发布任务");
    expect(store.writes).toEqual(["guild:v1:quests"]);
    expect(root.querySelector('[data-notice="published"]')).toBeNull();
  });

  it("满配额（Q10）：不写、不跳转、form 给上限提示", async () => {
    const data = { "guild:v1:quests": JSON.stringify([mineQuest({ id: "me-1" })]) };
    const { root, store } = await mount(data, undefined, { localMax: 1, now: () => PUBLISH_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    await openPublish(root);
    fillValid(root);

    submitForm(root);
    await tick();
    await tick();

    expect(main.dataset.screen).toBe("publish");
    expect(errText(root, "form")).toContain("最多保存 1 条任务");
    expect(store.writes).toEqual([]);
  });

  it("坏数据（Q8）：发布成功后被覆盖为这一条，notice 提示原记录已损坏", async () => {
    const data: Record<string, string> = { "guild:v1:quests": "{not-json" };
    const { root } = await mount(data, undefined, { now: () => PUBLISH_TIME });
    expect(cards(root).length).toBe(8);

    await openPublish(root);
    fillValid(root);
    submitForm(root);
    await tick();
    await tick();

    const notice = root.querySelector('[data-notice="published"]') as HTMLElement | null;
    expect(notice).toBeTruthy();
    expect(notice!.textContent).toContain("原记录已损坏，已重置为这条新任务。");
    expect(notice!.textContent).toContain("已发布：帮我画一个像素招牌");
    expect(cards(root).length).toBe(1);
    expect((JSON.parse(data["guild:v1:quests"]) as Quest[]).length).toBe(1);
    click(root, '[data-filter="all"]');
    expect(cards(root).length).toBe(9);
  });

  it("取消返回：publish → 返回列表还回原筛选、零写入", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    click(root, '[data-filter="code"]');
    await openPublish(root);
    setField(root, "title", "写了一半");
    click(root, '[data-action="back-list"]');

    expect(main.dataset.screen).toBe("list");
    expect((root.querySelector('[data-filter="code"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    expect(cards(root).length).toBe(4);
    expect(store.writes).toEqual([]);
  });

  it("发布后的列表：切 Tab / 分类会清掉 notice，新任务仍在「我的委托」里", async () => {
    const { root } = await mount({}, undefined, { now: () => PUBLISH_TIME });
    await openPublish(root);
    fillValid(root);
    submitForm(root);
    await tick();
    await tick();
    expect(root.querySelector('[data-notice="published"]')).toBeTruthy();

    click(root, '[data-filter="all"]');
    expect(root.querySelector('[data-notice="published"]')).toBeNull();
    expect(cards(root).length).toBe(9);
    click(root, '[data-filter="art"]');
    expect(cards(root).length).toBe(5);
    click(root, '[data-filter="mine"]');
    expect(cards(root).length).toBe(1);
    expect(cards(root)[0].dataset.questId).toBe("me-" + PUBLISH_TIME);
  });
});

/* ---------------- 接取任务（T-007） ---------------- */

const ACCEPT_TIME = 1798085111111;

describe("接取任务（T-007 / T-022 改为发布小红书求接帖）", () => {
  it("三 Tab + 两个分类 chip；「接取指引」固定三步指引、不显示空态按钮", async () => {
    const { root, store } = await mount();
    const tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]')) as HTMLElement[];
    expect(tabs.map((c) => c.dataset.tab)).toEqual(["all", "mine", "accepted"]);
    expect(tabs.map((c) => (c.textContent || "").trim())).toEqual(["悬赏任务", "我的委托", "接取指引"]);
    const chips = Array.prototype.slice.call(root.querySelectorAll("[data-filter]")) as HTMLElement[];
    expect(chips.map((c) => c.dataset.filter)).toEqual(["all", "mine", "accepted", "code", "art"]);
    expect(chips.map((c) => (c.textContent || "").trim())).toEqual([
      "悬赏任务",
      "我的委托",
      "接取指引",
      "代码",
      "美工",
    ]);
    click(root, '[data-filter="accepted"]');
    const guide = root.querySelector('[data-role="accept-guide"]') as HTMLElement;
    expect(guide).toBeTruthy();
    expect(guide.querySelectorAll(".accept-guide__step").length).toBe(3);
    expect(guide.textContent).toContain("点「接取任务」，跳转小红书发布求接帖");
    expect(root.querySelector('[data-action="empty-publish"]')).toBeNull();
    expect(root.textContent).not.toContain("你还没有接取过任务");
    expect(store.writes).toEqual([]);
  });

  it("种子 open 详情「接取任务」：postNote 带任务卡与「想接：」标题/意向正文，不写 accepted、不记 quest_accepted", async () => {
    stubCanvas();
    const calls: {
      title: string;
      content: string;
      pageType: string;
      mediaInfo: { image_resources: { url: string }[] };
    }[] = [];
    installMiniTool({
      async postNote(opts: { title: string; content: string; pageType: string; mediaInfo: { image_resources: { url: string }[] } }) {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
      async writeTempFile() {
        return { filePath: "wxfile://tmp/card.png" };
      },
    });
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    click(root, '[data-quest-id="seed-01"]');
    expect(main.dataset.screen).toBe("detail");
    expect(root.querySelector('[data-action="accept"]')).toBeTruthy();

    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="accept-intent"]')).not.toBeNull();
    });
    expect(calls.length).toBe(1);
    expect(calls[0].title).toBe("想接：公告板列表加分类筛选");
    expect(calls[0].title.length).toBeLessThanOrEqual(20);
    expect(calls[0].content.length).toBeLessThanOrEqual(1000);
    expect(calls[0].content).toContain("#冒险者公会任务单");
    expect(calls[0].content).toContain("【想接的任务】公告板列表加分类筛选");
    expect(calls[0].content).toContain("我想接这条委托，会按交付说明来做～ 具体可以在评论区商量。");
    expect(calls[0].content).toContain("评论区");
    expect(calls[0].pageType).toBe("photo_publish");
    expect(calls[0].mediaInfo.image_resources[0].url).toBe("wxfile://tmp/card.png");

    expect(main.dataset.screen).toBe("detail");
    expect((root.querySelector('[data-field="状态"]') as HTMLElement).textContent).toContain("待接取");
    expect(root.querySelector('[data-action="accept"]')).not.toBeNull();
    expect((root.querySelector('[data-notice="accept-intent"]') as HTMLElement).textContent).toBe(
      "已唤起小红书发布页，发布结果以小红书为准。",
    );
    expect(data["guild:v1:accepted"]).toBeUndefined();
    expect(data["guild:v1:quests"]).toBeUndefined();
    expect(store.writes).toEqual(["guild:v1:events"]);
    const events = JSON.parse(data["guild:v1:events"]) as { name: string }[];
    expect(events.map((e) => e.name)).toEqual(["quest_accept_intent_posted"]);
    expect(data["guild:v1:events"]).not.toContain("小冒险家");
  });

  it("接取意向唤起后返回列表：任务仍是待接取，「接取指引」不生成新的接取记录", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:ok" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    click(root, '[data-quest-id="seed-02"]');
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="accept-intent"]')).not.toBeNull();
    });
    click(root, '[data-action="back-list"]');
    const card = root.querySelector('[data-quest-id="seed-02"]') as HTMLElement;
    expect(card.querySelector(".quest-badge--accepted")).toBeNull();
    expect(card.textContent).toContain("待接取");
    click(root, '[data-filter="accepted"]');
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    expect(main.dataset.count).toBe("0");
    expect(root.querySelector('[data-role="accept-guide"]')).not.toBeNull();
    expect(data["guild:v1:accepted"]).toBeUndefined();
    click(root, '[data-filter="all"]');
    expect(main.dataset.count).toBe("9");
  });

  it("自己发布的任务：详情无接取按钮，显示「这是你发布的任务，等别的冒险者来接吧」", async () => {
    const data = { "guild:v1:quests": JSON.stringify([mineQuest()]) };
    const { root } = await mount(data);
    click(root, '[data-quest-id="me-1"]');
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect(root.textContent).toContain("这是你发布的任务，等别的冒险者来接吧");
  });

  it("已被接走（seed-04 accepted / seed）：无接取按钮，提示已被接取（公会委托）", async () => {
    const { root } = await mount();
    const taken = SEED_QUESTS.filter((q) => q.status === "accepted")[0];
    click(root, '[data-quest-id="' + taken.id + '"]');
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect(root.textContent).toContain("已被接取（公会委托）");
  });

  it("已接取（我）：读 accepted 记录合成，详情无按钮，提示已接取（我）；列表筛「我接取的」可见", async () => {
    const data = { "guild:v1:accepted": JSON.stringify([{ id: "seed-05", at: 100 }]) };
    const { root, store } = await mount(data);
    const card = root.querySelector('[data-quest-id="seed-05"]') as HTMLElement;
    expect(card.querySelector(".quest-badge--accepted")).toBeTruthy();
    click(root, '[data-quest-id="seed-05"]');
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect(root.querySelector(".quest-actions__hint")?.textContent).toBe("已接取（我）");
    click(root, '[data-action="back-list"]');
    click(root, '[data-filter="accepted"]');
    expect(cards(root).length).toBe(1);
    expect(store.writes).toEqual([]);
  });

  it("accepted 坏数据：列表不崩（视为无记录），接取指引仍显示三步", async () => {
    const data: Record<string, string> = { "guild:v1:accepted": "{not-json" };
    const { root, store } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    expect(cards(root).length).toBe(8);
    click(root, '[data-filter="accepted"]');
    expect(root.querySelector('[data-role="accept-guide"]')).not.toBeNull();
    expect(store.writes).toEqual([]);
    expect(data["guild:v1:accepted"]).toBe("{not-json");
  });

  it("postNote 不可用：留详情、错误文案、按钮恢复、显示 comment-guide 降级；不写 accepted、不记事件", async () => {
    stubCanvas();
    installMiniTool({});
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, undefined, { failWrites: true, now: () => ACCEPT_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    click(root, '[data-quest-id="seed-01"]');
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(errText(root, "accept")).toContain("当前版本不支持唤起笔记发布页");
    });
    expect(main.dataset.screen).toBe("detail");
    const btn = root.querySelector('[data-action="accept"]') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    expect(root.querySelector('[data-role="comment-guide"]')).not.toBeNull();
    expect(root.querySelector('[data-role="comment-draft"]')).not.toBeNull();
    expect(root.querySelector('[data-notice="accept-intent"]')).toBeNull();
    expect(data["guild:v1:accepted"]).toBeUndefined();
    expect(store.writes).toEqual([]);
  });

  it("旧 accepted 记录只读：详情提示已接取（我），接取指引列出旧记录，不写存储", async () => {
    const data = { "guild:v1:accepted": JSON.stringify([{ id: "seed-02", at: 1 }]) };
    const { root, store } = await mount(data);
    click(root, '[data-quest-id="seed-02"]');
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect(root.querySelector(".quest-actions__hint")?.textContent).toBe("已接取（我）");
    click(root, '[data-action="back-list"]');
    click(root, '[data-filter="accepted"]');
    expect(root.querySelector('[data-role="accept-guide"]')).not.toBeNull();
    expect(cards(root).length).toBe(1);
    expect(cards(root)[0].dataset.questId).toBe("seed-02");
    expect(JSON.parse(data["guild:v1:accepted"])).toEqual([{ id: "seed-02", at: 1 }]);
    expect(store.writes).toEqual([]);
  });
});

/* ---------- T-008：任务单卡片 + postNote ---------- */

const origGetContext = HTMLCanvasElement.prototype.getContext;
const origToDataURL = HTMLCanvasElement.prototype.toDataURL;
const origImage = (globalThis as unknown as { Image: unknown }).Image;

function stubCanvas(ok = true): void {
  HTMLCanvasElement.prototype.getContext = (function () {
    if (!ok) return null;
    return {
      fillStyle: "",
      font: "",
      textAlign: "left",
      textBaseline: "alphabetic",
      fillRect() {},
      strokeRect() {},
      drawImage() {},
      fillText() {},
      measureText(text: string) {
        return { width: String(text).length * 30 };
      },
      save() {},
      restore() {},
    };
  } as unknown) as typeof HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.toDataURL = (function () {
    return "data:image/png;base64,AAAA";
  }) as typeof HTMLCanvasElement.prototype.toDataURL;
  // T-015：jsdom 的 Image 不触发 onload/onerror（会等 1500 ms 超时）→ 替身赋 src 即微任务触发 onload
  class FakeImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 1080;
    naturalHeight = 1440;
    width = 1080;
    height = 1440;
    private _src = "";
    get src(): string {
      return this._src;
    }
    set src(v: string) {
      this._src = v;
      Promise.resolve().then(() => {
        const cb = this.onload;
        if (typeof cb === "function") cb();
      });
    }
  }
  (globalThis as unknown as { Image: unknown }).Image = FakeImage;
}

function restoreCanvas(): void {
  HTMLCanvasElement.prototype.getContext = origGetContext;
  HTMLCanvasElement.prototype.toDataURL = origToDataURL;
  (globalThis as unknown as { Image: unknown }).Image = origImage;
}

function setXhs(x: unknown): void {
  if (x === undefined) delete (window as unknown as { xhs?: unknown }).xhs;
  else (window as unknown as { xhs?: unknown }).xhs = x;
}

function installMiniTool(mt: Record<string, unknown> | undefined): void {
  setXhs(mt === undefined ? undefined : { miniTool: mt });
}

function mineData(over: Partial<Quest> = {}): Record<string, string> {
  return { "guild:v1:quests": JSON.stringify([mineQuest(over)]) };
}

afterEach(() => {
  restoreCanvas();
  setXhs(undefined);
});

describe("任务墙：发布到任务墙（T-008）", () => {
  it("仅 me 详情有「再发一次到小红书」按钮；种子详情完全没有", async () => {
    stubCanvas();
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" });
    const btn = root.querySelector('[data-action="post-note"]') as HTMLButtonElement | null;
    expect(btn).not.toBeNull();
    expect(btn!.textContent).toBe("再发一次到小红书");
    expect(root.querySelector('[data-action="save-card"]')).toBeNull();
    expect(root.querySelector(".quest-actions__hint--posted")).toBeNull();

    const seed = await mount({}, { screen: "detail", id: "seed-01" });
    expect(seed.root.querySelector('[data-action="post-note"]')).toBeNull();
    const cat = seed.root.querySelector(".quest-detail__cat") as HTMLElement | null;
    expect(cat).not.toBeNull();
    expect(cat!.dataset.slot).toBe("cat-code");
    expect(root.querySelector('[data-err="post-note"]')).not.toBeNull();
  });

  it("postNote 成功：参数合规、写 postedToNote、notice 不承诺审核、事件只记名、列表出徽章", async () => {
    stubCanvas();
    const calls: unknown[] = [];
    const datas: string[] = [];
    installMiniTool({
      async postNote(opts: unknown) {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
      async writeTempFile(opts: { data: string }) {
        datas.push(opts.data);
        return { filePath: "wxfile://tmp/card.png" };
      },
    });
    const data = mineData();
    const { root, store } = await mount(data, { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="posted"]')).not.toBeNull();
    });

    expect(calls.length).toBe(1);
    const opts = calls[0] as {
      title: string;
      content: string;
      pageType: string;
      mediaInfo: { image_resources: { url: string }[] };
    };
    expect(opts.title).toBe("我发布的测试任务");
    expect(opts.title.length).toBeLessThanOrEqual(20);
    expect(opts.content.length).toBeLessThanOrEqual(1000);
    expect(opts.content).toContain("#冒险者公会任务单");
    expect(opts.content).not.toContain("http");
    expect(opts.pageType).toBe("photo_publish");
    expect(opts.mediaInfo.image_resources.length).toBe(1);
    expect(opts.mediaInfo.image_resources[0].url).toBe("wxfile://tmp/card.png");
    expect(datas[0].indexOf("data:image/png;base64,")).toBe(0);

    await vi.waitFor(() => {
      const saved = JSON.parse(data["guild:v1:quests"]) as Quest[];
      expect(saved[0].postedToNote).toBe(true);
    });
    const saved = JSON.parse(data["guild:v1:quests"]) as Quest[];
    expect(saved.length).toBe(1);
    expect(saved[0].title).toBe("我发布的测试任务");
    expect(saved[0].createdAt).toBe(SEED_TIME_BASE + 3600000);

    const notice = root.querySelector('[data-notice="posted"]') as HTMLElement;
    expect(notice.textContent).toBe("已唤起小红书发布页，发布结果以小红书为准。");
    const all = root.textContent || "";
    expect(all).not.toContain("已发布成功");
    expect(all).not.toContain("已通过审核");
    expect(all).not.toContain("已发布到小红书");
    expect((root.querySelector('[data-action="post-note"]') as HTMLElement).textContent).toBe("再发一次到小红书");
    expect((root.querySelector(".quest-actions__hint--posted") as HTMLElement).textContent).toBe(
      "已发过小红书 · 以实际发布结果为准",
    );
    expect(errText(root, "post-note")).toBe("");

    await vi.waitFor(() => {
      expect(decodeURIComponent(store.writes.join(",")).length).toBeGreaterThan(0);
      const ev = data["guild:v1:events"];
      expect(ev).toBeTruthy();
      expect(ev!).toContain("quest_posted_to_note");
    });
    const events = JSON.parse(data["guild:v1:events"]) as { t: number; name: string }[];
    expect(events.map((e) => e.name)).toContain("quest_posted_to_note");
    events.forEach((e) => {
      expect(Object.keys(e).sort()).toEqual(["name", "t"]);
    });
    const rawEvents = data["guild:v1:events"];
    expect(rawEvents).not.toContain("我发布的测试任务");
    expect(rawEvents).not.toContain("小冒险家");

    // 返回列表：me 卡片出「已发任务墙」徽章
    click(root, '[data-action="back-list"]');
    await tick();
    const card = root.querySelector('[data-quest-id="me-1"]') as HTMLElement;
    expect(card.querySelector(".quest-badge--posted")).not.toBeNull();
    expect((card.querySelector(".quest-badge--posted") as HTMLElement).textContent).toBe("已发任务墙");
  });

  it("writeTempFile 缺失 / 抛错 → 回退 data URI 传给 postNote", async () => {
    stubCanvas();
    const calls: { mediaInfo: { image_resources: { url: string }[] } }[] = [];
    installMiniTool({
      async postNote(opts: { mediaInfo: { image_resources: { url: string }[] } }) {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
      async writeTempFile(): Promise<unknown> {
        throw new Error("no temp file");
      },
    });
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    expect(calls[0].mediaInfo.image_resources[0].url.indexOf("data:image/png;base64,")).toBe(0);
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="posted"]')).not.toBeNull();
    });
  });

  it("postNote 不存在 → 提示不支持、不写标记不记事件；相册可用才显示兜底按钮", async () => {
    stubCanvas();
    const data = mineData();
    const { root, store } = await mount(data, { screen: "detail", id: "me-1" });
    // 无 window.xhs：不显示兜底
    installMiniTool({});
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toBe("当前版本不支持唤起笔记发布页；可以先保存卡片图片，再在小红书里手动发布笔记。");
    });
    expect(root.querySelector('[data-action="save-card"]')).toBeNull();
    expect(root.querySelector('[data-notice="posted"]')).toBeNull();
    expect(data["guild:v1:quests"]).toBe(JSON.stringify([mineQuest()]));
    expect(store.writes).toEqual([]);
    expect((root.querySelector('[data-action="post-note"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it("postNote 抛错 / errMsg 失败 → 错误文案 + 相册兜底按钮（可用时），不写标记、不记事件", async () => {
    stubCanvas();
    const data = mineData();
    installMiniTool({
      async postNote(): Promise<unknown> {
        throw new Error("boom");
      },
      async saveImageToPhotosAlbum() {
        return { errMsg: "saveImageToPhotosAlbum:ok" };
      },
    });
    const { root, store } = await mount(data, { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toBe("没能唤起笔记发布页，请再试一次；也可以先保存卡片图片再手动发布。");
    });
    expect((root.querySelector('[data-action="save-card"]') as HTMLButtonElement | null)).not.toBeNull();
    expect(root.querySelector('[data-notice="posted"]')).toBeNull();
    expect(data["guild:v1:quests"]).toBe(JSON.stringify([mineQuest()]));
    expect(store.writes).toEqual([]);

    // errMsg 非 :ok 也算失败
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
    });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toContain("没能唤起笔记发布页");
    });
    expect(data["guild:v1:quests"]).toBe(JSON.stringify([mineQuest()]));
  });

  it("兜底（T-016）：卡片预生成就绪后点「保存卡片到相册」→ 相册 API 在 click 同步栈内被直接调用，filePath 为 dataUrl", async () => {
    stubCanvas();
    const saved: unknown[] = [];
    let inClick = false;
    let calledSyncing = false;
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
      async saveImageToPhotosAlbum(opts: unknown) {
        saved.push(opts);
        if (inClick) calledSyncing = true;
        return { errMsg: "saveImageToPhotosAlbum:ok" };
      },
    });
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      const btn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement | null;
      expect(btn).not.toBeNull();
      expect(btn!.disabled).toBe(false);
      expect(btn!.textContent).toBe("保存卡片到相册");
    });
    const btn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement;
    inClick = true;
    btn.click();
    inClick = false;
    // 同步返回前已调用（click 回调同步栈内直接调相册 API）
    expect(saved.length).toBe(1);
    expect(calledSyncing).toBe(true);
    const filePath = (saved[0] as { filePath: string }).filePath;
    expect(filePath.indexOf("data:image/png;base64,")).toBe(0);
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="saved-card"]')).not.toBeNull();
    });
    expect(saved.length).toBe(1);
    expect((root.querySelector('[data-notice="saved-card"]') as HTMLElement).textContent).toBe(
      "卡片已保存到相册，可手动发布笔记",
    );
    expect(errText(root, "post-note")).toBe("");
  });

  it("兜底（T-016）：预生成未完成 → 按钮禁用显示「卡片准备中…」，不调相册；就绪后变可点", async () => {
    stubCanvas();
    const saved: unknown[] = [];
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
      async saveImageToPhotosAlbum(opts: unknown) {
        saved.push(opts);
        return { errMsg: "saveImageToPhotosAlbum:ok" };
      },
    });
    let resolveCard: (v: CardDataResult) => void = () => undefined;
    const pending = new Promise<CardDataResult>((res) => {
      resolveCard = res;
    });
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" }, {
      cardBuilder: () => pending,
    });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-action="save-card"]')).not.toBeNull();
    });
    const btn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement;
    // 初始详情未显示兜底按钮；失败后按钮出现，此时预生成仍未完成
    expect(btn.textContent).toBe("卡片准备中…");
    expect(btn.disabled).toBe(true);
    btn.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    btn.click();
    expect(saved).toEqual([]);
    expect(root.querySelector('[data-notice="saved-card"]')).toBeNull();

    resolveCard({ ok: true, dataUrl: "data:image/png;base64,PRE", width: 1080, height: 1440 });
    await vi.waitFor(() => {
      const ready = root.querySelector('[data-action="save-card"]') as HTMLButtonElement;
      expect(ready.disabled).toBe(false);
      expect(ready.textContent).toBe("保存卡片到相册");
    });
    click(root, '[data-action="save-card"]');
    expect(saved).toEqual([{ filePath: "data:image/png;base64,PRE" }]);
  });

  it("相册保存失败 → 错误文案", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
      async saveImageToPhotosAlbum() {
        return false;
      },
    });
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      const btn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement | null;
      expect(btn).not.toBeNull();
      expect(btn!.disabled).toBe(false);
    });
    click(root, '[data-action="save-card"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toBe("没能保存到相册，可稍后再试");
    });
    expect(root.querySelector('[data-notice="saved-card"]')).toBeNull();
  });

  it("相册保存抛错 → 错误文案", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
      saveImageToPhotosAlbum() {
        throw new Error("boom");
      },
    });
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      const btn = root.querySelector('[data-action="save-card"]') as HTMLButtonElement | null;
      expect(btn).not.toBeNull();
      expect(btn!.disabled).toBe(false);
    });
    click(root, '[data-action="save-card"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toBe("没能保存到相册，可稍后再试");
    });
    expect(root.querySelector('[data-notice="saved-card"]')).toBeNull();
  });

  it("相册不可用（canSaveImage false）→ 不渲染兜底按钮", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
    });
    const { root } = await mount(mineData(), { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toContain("没能唤起笔记发布页");
    });
    expect(root.querySelector('[data-action="save-card"]')).toBeNull();
  });

  it("JS-MEDIA-001/016b 源码守卫：board.ts 相册调用仅 1 处且在 saveBtn.onclick 同步回调内；xhs.ts 不再有封装调用", () => {
    const boardSrc = readFileSync(resolve(__dirname, "../src/views/board.ts"), "utf8");
    const callRe = /\.saveImageToPhotosAlbum\s*\(/g;
    const boardCalls = boardSrc.match(callRe) ?? [];
    expect(boardCalls.length).toBe(1);
    const callIdx = boardSrc.search(/\.saveImageToPhotosAlbum\s*\(/);
    // T-016b：必须用 .onclick 绑定（压缩后反引号 `click` 不被平台扫描器识别）
    const clickIdx = boardSrc.indexOf("saveBtn.onclick = ");
    const appendIdx = boardSrc.indexOf("actions.appendChild(saveBtn)");
    expect(clickIdx).toBeGreaterThan(-1);
    expect(callIdx).toBeGreaterThan(clickIdx);
    expect(callIdx).toBeLessThan(appendIdx);
    // 相册调用不得再包在 addEventListener("click" 内
    const oldBind = boardSrc.indexOf('saveBtn.addEventListener("click"');
    expect(oldBind).toBe(-1);
    // onclick 回调体里相册调用前不得出现 await / async（同步栈）
    const between = boardSrc.slice(clickIdx, callIdx);
    expect(between).not.toMatch(/\bawait\b/);
    expect(between).not.toMatch(/\basync\b/);
    expect(between).not.toContain("`click`");

    const xhsSrc = readFileSync(resolve(__dirname, "../src/platform/xhs.ts"), "utf8");
    expect(xhsSrc).not.toMatch(/\.saveImageToPhotosAlbum\s*\(/);
    expect(xhsSrc).not.toMatch(/export\s+async\s+function\s+saveImage\b/);
    expect(xhsSrc).toContain("export function canSaveImage(): boolean");
  });

  it("postNote 已唤起但写标记失败（D-005 不静默）：notice + 错误文案 + 事件已记", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:ok" };
      },
      async writeTempFile() {
        return { filePath: "wxfile://tmp/card.png" };
      },
    });
    const data = mineData();
    const { root } = await mount(data, { screen: "detail", id: "me-1" }, { failWrites: true });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toBe(
        "发布页已唤起；本地「已发小红书」标记没保存成功（不影响发布页，刷新后可能看不到标记）。",
      );
    });
    expect((root.querySelector('[data-notice="posted"]') as HTMLElement).textContent).toBe(
      "已唤起小红书发布页，发布结果以小红书为准。",
    );
    expect(data["guild:v1:quests"]).toBe(JSON.stringify([mineQuest()]));
    expect((root.querySelector('[data-action="post-note"]') as HTMLElement).textContent).toBe("再发一次到小红书");
    expect(root.querySelector(".quest-actions__hint--posted")).toBeNull();
  });

  it("卡片生成失败（无 canvas）→ 文案提示，不调 postNote、不写标记、不记事件", async () => {
    stubCanvas(false);
    const calls: unknown[] = [];
    installMiniTool({
      async postNote(opts: unknown) {
        calls.push(opts);
      },
    });
    const data = mineData();
    const { root, store } = await mount(data, { screen: "detail", id: "me-1" });
    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(errText(root, "post-note")).toBe("这张卡片没能生成（当前环境不支持画布），换台设备再试。");
    });
    expect(calls).toEqual([]);
    expect(store.writes).toEqual([]);
    expect(data["guild:v1:quests"]).toBe(JSON.stringify([mineQuest()]));
    expect((root.querySelector('[data-action="post-note"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it("再次发起：已 postedToNote 的详情按钮文案与小字、点后仍调 postNote、mark 幂等不重写 quests、事件 +1", async () => {
    stubCanvas();
    const calls: unknown[] = [];
    installMiniTool({
      async postNote(opts: unknown) {
        calls.push(opts);
      },
    });
    const data = mineData({ postedToNote: true });
    const before = data["guild:v1:quests"];
    const { root, store } = await mount(data, { screen: "detail", id: "me-1" });
    const btn = root.querySelector('[data-action="post-note"]') as HTMLButtonElement;
    expect(btn.textContent).toBe("再发一次到小红书");
    expect(root.querySelector(".quest-actions__hint--posted")).not.toBeNull();

    click(root, '[data-action="post-note"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="posted"]')).not.toBeNull();
    });
    expect(calls.length).toBe(1);
    expect(data["guild:v1:quests"]).toBe(before);
    await vi.waitFor(() => {
      expect(data["guild:v1:events"]).toBeTruthy();
    });
    const events = JSON.parse(data["guild:v1:events"]) as { name: string }[];
    expect(events.filter((e) => e.name === "quest_posted_to_note").length).toBe(1);
    expect(store.writes).toContain("guild:v1:events");
    expect(store.writes).not.toContain("guild:v1:quests");
    // 旧字段不变
    expect(JSON.parse(data["guild:v1:quests"])).toEqual([mineQuest({ postedToNote: true })]);
  });

  it("已发任务墙的 me 卡在列表显示徽章；种子卡没有；旧接取流不受影响", async () => {
    stubCanvas();
    const data = mineData({ postedToNote: true });
    const { root } = await mount(data, { screen: "list", filter: "mine" });
    const card = root.querySelector('[data-quest-id="me-1"]') as HTMLElement;
    expect((card.querySelector(".quest-badge--posted") as HTMLElement).textContent).toBe("已发任务墙");
    expect(root.querySelector('[data-action="post-note"]')).toBeNull();

    const seed = await mount({}, { screen: "detail", id: "seed-01" });
    expect(seed.root.querySelector('[data-action="accept"]')).not.toBeNull();
    expect(seed.root.querySelector('[data-action="post-note"]')).toBeNull();
  });
});


/* ---------- T-009：评论区接单引导 + 话题引导 ---------- */

describe("评论区接单与话题引导（T-009）", () => {
  it("可接种子详情：按钮在接取任务之后；话术含昵称与标题；参数合规、事件只记名、只写 events", async () => {
    stubCanvas();
    const calls: unknown[] = [];
    const datas: string[] = [];
    installMiniTool({
      async interactionOpenApi(opts: unknown) {
        calls.push(opts);
        return { routed: true, savedToAlbum: false };
      },
      async writeTempFile(opts: { data: string }) {
        datas.push(opts.data);
        return { filePath: "wxfile://tmp/card.png" };
      },
    });
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, { screen: "detail", id: "seed-01" });
    // T-022：先走接取意向降级（无 postNote），才显示旧评论区接单区
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-action="comment-guide"]')).not.toBeNull();
    });

    const accept = root.querySelector('[data-action="accept"]') as HTMLElement | null;
    const btn = root.querySelector('[data-action="comment-guide"]') as HTMLButtonElement | null;
    expect(accept).not.toBeNull();
    expect(btn).not.toBeNull();
    expect(btn!.textContent).toBe("去评论区接单");
    expect(accept!.compareDocumentPosition(btn!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect((root.querySelector(".quest-actions__hint") as HTMLElement).textContent).toBeTruthy();
    expect(root.textContent).toContain("想在小红书让对方看到你接了？可以去这条任务的笔记评论区留言");

    const seed = SEED_QUESTS.filter((q) => q.id === "seed-01")[0];
    const draft = root.querySelector('[data-role="comment-draft"]') as HTMLElement;
    expect(draft.textContent).toBe(buildCommentDraft(seed, "小冒险家"));
    expect(draft.textContent).toContain("小冒险家");
    expect(draft.textContent).toContain(seed.title);
    expect((draft.textContent || "").length).toBeLessThanOrEqual(COMMENT_DRAFT_MAX);
    expect(root.textContent).toContain("长按选中上面的留言，复制后到小红书对应任务的笔记评论区粘贴");
    expect((root.querySelector('[data-role="topic-line"]') as HTMLElement).textContent).toBe("#冒险者公会任务单");
    const all = root.textContent || "";
    for (const word of ["报酬", "其他用户", "信用评级", "交易", "http", "已发布成功", "已通过审核", "一定", "保证"]) {
      expect(all).not.toContain(word);
    }

    click(root, '[data-action="comment-guide"]');
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    const opts = calls[0] as {
      payload: {
        action: string;
        content: string;
        media_bean?: { media_type: string; cover_image_url: string }[];
        miniToolSnapshotInfo?: string;
      };
      saveToAlbum?: boolean;
    };
    expect(opts.payload.action).toBe("post_comment");
    expect(opts.payload.content).toBe(buildCommentDraft(seed, "小冒险家"));
    expect(opts.saveToAlbum).toBe(false);
    expect(opts.payload.media_bean).toEqual([{ media_type: "image", cover_image_url: "wxfile://tmp/card.png" }]);
    expect(datas[0].indexOf("data:image/png;base64,")).toBe(0);
    const snap = opts.payload.miniToolSnapshotInfo as string;
    expect(JSON.parse(snap)).toEqual({ v: 1, q: "seed-01" });
    expect(new TextEncoder().encode(snap).length).toBeLessThanOrEqual(2048);
    expect(errText(root, "comment-guide")).toBe("");
    expect(root.querySelector('[data-notice="posted"]')).toBeNull();

    await vi.waitFor(() => {
      expect(data["guild:v1:events"]).toBeTruthy();
    });
    const events = JSON.parse(data["guild:v1:events"]) as { name: string; t: number }[];
    expect(events.map((e) => e.name)).toEqual(["comment_guide_opened"]);
    expect(Object.keys(events[0]).sort()).toEqual(["name", "t"]);
    expect(store.writes).toEqual(["guild:v1:events"]);
    expect(data["guild:v1:quests"]).toBeUndefined();
    expect(data["guild:v1:accepted"]).toBeUndefined();
  });

  it("writeTempFile 缺失：不带 media_bean 仍调用（data URI 不可传）；无 errMsg 视为成功", async () => {
    stubCanvas();
    const calls: unknown[] = [];
    installMiniTool({
      async interactionOpenApi(opts: unknown) {
        calls.push(opts);
        return undefined;
      },
    });
    const { root } = await mount({}, { screen: "detail", id: "seed-05" });
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-action="comment-guide"]')).not.toBeNull();
    });
    click(root, '[data-action="comment-guide"]');
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    const opts = calls[0] as { payload: Record<string, unknown> };
    expect("media_bean" in opts.payload).toBe(false);
    expect(String(opts.payload.content)).toContain("我想接");
    expect(errText(root, "comment-guide")).toBe("");
  });

  it("routed:false / errMsg 非 :ok / 抛错：错误文案、按钮恢复、事件各记一次、不写任务数据", async () => {
    stubCanvas();
    for (const mode of ["routed-false", "errmsg-fail", "reject"] as const) {
      document.body.innerHTML = "";
      installMiniTool({
        async interactionOpenApi() {
          if (mode === "routed-false") return { routed: false };
          if (mode === "errmsg-fail") return { errMsg: "interactionOpenApi:fail bad" };
          throw new Error("boom");
        },
      });
      const data: Record<string, string> = {};
      const { root, store } = await mount(data, { screen: "detail", id: "seed-01" });
      click(root, '[data-action="accept"]');
      await vi.waitFor(() => {
        expect(root.querySelector('[data-action="comment-guide"]')).not.toBeNull();
      });
      click(root, '[data-action="comment-guide"]');
      await vi.waitFor(() => {
        expect(errText(root, "comment-guide")).toBe(
          "没能唤起评论区；可以长按选中上面的留言，复制后到小红书里手动评论。",
        );
      });
      expect((root.querySelector('[data-action="comment-guide"]') as HTMLButtonElement).disabled).toBe(false);
      expect(root.querySelector('[data-role="comment-draft"]')).not.toBeNull();
      await vi.waitFor(() => {
        expect(data["guild:v1:events"]).toBeTruthy();
      });
      const ev = JSON.parse(data["guild:v1:events"]) as { name: string }[];
      expect(ev.filter((e) => e.name === "comment_guide_opened").length).toBe(1);
      expect(store.writes).toEqual(["guild:v1:events"]);
    }
  });

  it("降级后无 interactionOpenApi 或同步版本 < 9.49：不渲染按钮，话术块 / 指引 / 话题仍在且无错误行", async () => {
    const none = await mount({}, { screen: "detail", id: "seed-01" });
    click(none.root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(none.root.querySelector('[data-role="comment-guide"]')).not.toBeNull();
    });
    expect(none.root.querySelector('[data-action="comment-guide"]')).toBeNull();
    expect(none.root.querySelector('[data-err="comment-guide"]')).toBeNull();
    expect(none.root.querySelector('[data-role="comment-draft"]')).not.toBeNull();
    expect(none.root.textContent).toContain("长按选中上面的留言，复制后到小红书对应任务的笔记评论区粘贴");
    expect(none.root.querySelector('[data-role="topic-line"]')).not.toBeNull();

    setXhs({
      miniTool: { async interactionOpenApi() { return { routed: true }; } },
      launchOptions: { miniToolEnv: { buildVersion: 9480000 } },
    });
    const old = await mount({}, { screen: "detail", id: "seed-05" });
    click(old.root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(old.root.querySelector('[data-role="comment-guide"]')).not.toBeNull();
    });
    expect(old.root.querySelector('[data-action="comment-guide"]')).toBeNull();
    expect(old.root.querySelector('[data-role="comment-draft"]')).not.toBeNull();

    setXhs({
      miniTool: { async interactionOpenApi() { return { routed: true }; } },
      launchOptions: { miniToolEnv: { buildVersion: 9490000 } },
    });
    const ok = await mount({}, { screen: "detail", id: "seed-05" });
    click(ok.root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(ok.root.querySelector('[data-role="comment-guide"]')).not.toBeNull();
    });
    expect(ok.root.querySelector('[data-action="comment-guide"]')).not.toBeNull();
  });

  it("me 详情 / 已接取（我） / 已被接走：均不加评论区接单区，T-007 文案不变", async () => {
    installMiniTool({ async interactionOpenApi() { return { routed: true }; } });
    const me = await mount(mineData(), { screen: "detail", id: "me-1" });
    expect(me.root.querySelector('[data-role="comment-guide"]')).toBeNull();
    expect(me.root.textContent).toContain("这是你发布的任务，等别的冒险者来接吧");
    expect(me.root.querySelector('[data-action="post-note"]')).not.toBeNull();

    const acc = await mount(
      { "guild:v1:accepted": JSON.stringify([{ id: "seed-05", at: 100 }]) },
      { screen: "detail", id: "seed-05" },
    );
    expect(acc.root.querySelector('[data-role="comment-guide"]')).toBeNull();
    expect(acc.root.textContent).toContain("已接取（我）");

    const gone = await mount({}, { screen: "detail", id: "seed-04" });
    expect(gone.root.querySelector('[data-role="comment-guide"]')).toBeNull();
    expect(gone.root.textContent).toContain("已被接取（公会委托）");
  });

  it("列表底部话题块：标题 + 可选中话题 + 说明，位于返回按钮之前；不写存储、无禁词", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    const guide = main.querySelector('[data-role="topic-guide"]') as HTMLElement | null;
    expect(guide).not.toBeNull();
    expect(guide!.textContent).toContain("去小红书逛逛任务墙");
    expect((guide!.querySelector('[data-role="topic-tag"]') as HTMLElement).textContent).toBe("#冒险者公会任务单");
    expect(guide!.textContent).toContain("在小红书搜索这个话题，能看到别人公开出来的任务单；这里列出的是你本机上的任务。");
    const back = main.querySelector('[data-action="back"]') as HTMLElement;
    expect(guide!.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const text = root.textContent || "";
    for (const word of ["报酬", "其他用户", "信用评级", "交易", "http"]) {
      expect(text).not.toContain(word);
    }
    expect(store.writes).toEqual([]);
  });

  it("切筛选清空接单错误、不记事件；话题块在筛选后仍在", async () => {
    stubCanvas();
    installMiniTool({ async interactionOpenApi() { return { routed: false }; } });
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, { screen: "detail", id: "seed-01" });
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-action="comment-guide"]')).not.toBeNull();
    });
    click(root, '[data-action="comment-guide"]');
    await vi.waitFor(() => {
      expect(errText(root, "comment-guide")).toBeTruthy();
    });
    click(root, '[data-action="back-list"]');
    click(root, '[data-filter="code"]');
    expect(root.querySelector('[data-role="topic-guide"]')).not.toBeNull();
    const events = JSON.parse(data["guild:v1:events"] || "[]") as { name: string }[];
    expect(events.filter((e) => e.name === "comment_guide_opened").length).toBe(1);
    expect(store.writes).toEqual(["guild:v1:events"]);
  });
});

/* ---------------- 任务公告栏面板 v2（T-018） ---------------- */

describe("任务公告栏面板 v2（T-018）", () => {
  it("全屏 overlay：标题条 / 纹章位 / 关闭 ✕ / 三 Tab / 分类 chips + 最新发布 / 底部发布悬赏 + 副标语", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    expect(main.classList.contains("board")).toBe(true);
    expect(main.getAttribute("role")).toBe("dialog");
    expect(main.querySelector(".board__frame")).toBeTruthy();
    expect(main.querySelector(".board__title")?.textContent).toBe("冒险者公会 · 任务公告栏");
    expect(main.querySelector('[data-slot="crest"]')).toBeTruthy();
    const close = main.querySelector('[data-action="close-board"]') as HTMLButtonElement;
    expect(close).toBeTruthy();
    expect(close.getAttribute("aria-label")).toBe("关闭公告栏");
    expect(close.textContent).toBe("✕");

    const tabs = Array.prototype.slice.call(main.querySelectorAll('[role="tab"]')) as HTMLElement[];
    expect(tabs.length).toBe(3);
    expect(tabs.map((t) => t.textContent)).toEqual(["悬赏任务", "我的委托", "接取指引"]);
    expect(tabs[0].classList.contains("is-on")).toBe(true);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");

    expect(main.querySelector(".board__sort")?.textContent).toBe("最新发布 ▾");
    expect(main.querySelector(".board__publish")?.textContent).toContain("发布悬赏");
    expect(main.querySelector('[data-slot="icon-quill"]')).toBeTruthy();
    expect(main.querySelector(".board__tagline")?.textContent).toBe("发布任务，让冒险者助你完成委托");
    expect(store.writes).toEqual([]);
  });

  it("切 Tab 更新列表与选中态；我的委托空态带去发布按钮，接取指引固定三步无空态按钮", async () => {
    const { root, store } = await mount();
    click(root, '[data-tab="mine"]');
    expect(cards(root).length).toBe(0);
    expect(root.textContent).toContain("你还没有在本机发布过任务");
    expect(root.querySelector(".board__empty-art")).toBeTruthy();
    expect(root.querySelector('[data-action="empty-publish"]')?.textContent).toContain("去发布悬赏");
    expect((root.querySelector('[data-tab="mine"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    expect((root.querySelector('[data-tab="mine"]') as HTMLElement).getAttribute("aria-selected")).toBe("true");
    expect(root.querySelector(".board__filterrow")).toBeNull();

    click(root, '[data-tab="accepted"]');
    expect(root.querySelector('[data-role="accept-guide"]')).not.toBeNull();
    expect(root.textContent).toContain("如何接取");
    expect(root.querySelector('[data-action="empty-publish"]')).toBeNull();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.count).toBe("0");

    (root.querySelector(".board__publish") as HTMLButtonElement).click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("publish");
    expect(root.querySelector('[data-form="publish"]')).toBeTruthy();
    click(root, '[data-action="back-list"]');
    expect((root.querySelector('[data-tab="accepted"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    click(root, '[data-tab="all"]');
    expect(cards(root).length).toBe(8);
    expect(store.writes).toEqual([]);
  });

  it("分类筛选：代码 4 / 美工 4；无结果分类显示「这一类暂时没有悬赏」", async () => {
    const { root } = await mount();
    click(root, '[data-cat="code"]');
    expect(cards(root).length).toBe(4);
    expect(cards(root).every((c) => c.querySelector(".quest-badge--code") !== null)).toBe(true);
    expect((root.querySelector('[data-cat="code"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    click(root, '[data-cat="art"]');
    expect(cards(root).length).toBe(4);
    click(root, '[data-cat="all"]');
    expect(cards(root).length).toBe(8);
  });

  it("排序稳定：卡片按 createdAt 降序（最新在前），时间相同的保持原有相对顺序", async () => {
    const local = [
      mineQuest({ id: "me-old", createdAt: SEED_TIME_BASE - 100000 }),
      mineQuest({ id: "me-new", createdAt: SEED_TIME_BASE + 900000 }),
      mineQuest({ id: "me-mid", createdAt: SEED_TIME_BASE + 100000 }),
    ];
    const { root } = await mount({ "guild:v1:quests": JSON.stringify(local) });
    const ids = cards(root).map((c) => c.dataset.questId);
    expect(ids.slice(0, 3)).toEqual(["me-new", "me-mid", "me-old"]);
    const times = cards(root).map((c) => {
      const q = local.filter((l) => l.id === c.dataset.questId)[0];
      if (q) return q.createdAt;
      const seed = SEED_QUESTS.filter((s) => s.id === c.dataset.questId)[0];
      return seed ? seed.createdAt : 0;
    });
    for (let i = 1; i < times.length; i += 1) {
      expect(times[i - 1]).toBeGreaterThanOrEqual(times[i]);
    }
  });

  it("卡片字段：类别插画槽位 + 类别·状态徽章 + 发布者/日期 + 谢礼标签与文本；无 ¥ / 金币 / 天数 / 人数", async () => {
    const { root } = await mount();
    const card = cards(root).filter((c) => c.dataset.questId === "seed-01")[0];
    expect(card.querySelector('[data-slot="cat-code"]')).toBeTruthy();

    const openCard = cards(root).filter((c) => c.dataset.status === "open")[0];
    const badge = openCard.querySelector(".quest-badge--code,.quest-badge--art") as HTMLElement;
    expect(badge.textContent).toBe("代码 · 待接取");
    const acceptedSeed = SEED_QUESTS.filter((q) => q.status === "accepted")[0];
    const accCard = cards(root).filter((c) => c.dataset.questId === acceptedSeed.id)[0];
    expect(accCard.querySelector(".quest-badge--accepted")?.textContent).toContain("已接取");
    expect(accCard.querySelector(".quest-card__act--gold")?.textContent).toBe("查看详情");

    expect(card.querySelector(".quest-card__reward-k")?.textContent).toBe("谢礼");
    expect(card.querySelector(".quest-card__reward-v")?.textContent).toBeTruthy();
    expect(card.querySelector(".quest-card__meta")?.textContent).toMatch(/^发布者：.+ · \d{2}-\d{2}$/);
    expect(card.querySelector(".quest-card__meta")?.textContent).toContain("公会委托");
    expect(card.querySelector(".quest-card__act--blue")?.textContent).toBe("接取任务");

    const text = root.textContent || "";
    expect(text).not.toContain("¥");
    expect(text).not.toContain("￥");
    expect(text).not.toContain("金币");
    expect(text).not.toMatch(/\d+\s*天/);
    expect(text).not.toMatch(/\d+\s*人/);
    for (const word of ["报酬", "接单", "其他用户", "信用评级", "交易", "平台", "市场", "登录", "云端", "审核", "http"]) {
      expect(text).not.toContain(word);
    }
  });

  it("卡片动作：非我发布可接取 → 蓝色接取任务唤起 postNote 求接帖（不写 accepted）；我的委托/旧已接取 → 金色查看详情", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:ok" };
      },
    });
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    const target = SEED_QUESTS.filter((q) => q.publisher === "seed" && q.status === "open")[0];
    const card = () => root.querySelector('[data-quest-id="' + target.id + '"]') as HTMLElement;
    expect(card().querySelector('[data-action="accept-card"]')?.textContent).toBe("接取任务");

    // 点动作按钮不冒泡到列表卡：直接发起求接帖并进入详情展示提示
    (card().querySelector('[data-action="accept-card"]') as HTMLButtonElement).click();
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="accept-intent"]')?.textContent).toBe(
        "已唤起小红书发布页，发布结果以小红书为准。",
      );
    });
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("list");
    expect(root.textContent).toContain("发布结果以小红书为准");
    expect(data["guild:v1:accepted"]).toBeUndefined();
    expect(store.writes).toEqual(["guild:v1:events"]);

    expect(card().querySelector(".quest-badge--accepted")).toBeNull();
    expect(card().querySelector('[data-action="accept-card"]')).not.toBeNull();
  });

  it("关闭：标题条 ✕ 与 Esc 都回大厅；面板加锁滚动 class，关闭清理并归还焦点", async () => {
    const prev = document.createElement("button");
    document.body.appendChild(prev);
    prev.focus();
    const { root, onBack } = await mount();
    expect(document.body.classList.contains("board-open")).toBe(true);
    expect(document.documentElement.classList.contains("board-open")).toBe(true);
    (root.querySelector('[data-action="close-board"]') as HTMLButtonElement).click();
    expect(onBack).toHaveBeenCalledTimes(1);

    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it("详情带返回列表与关闭 ✕；从我的委托分类进详情返回仍停在该 Tab/分类；关闭按钮可回大厅", async () => {
    const { root, onBack } = await mount();
    click(root, '[data-cat="art"]');
    const target = SEED_QUESTS.filter((q) => q.category === "art")[0];
    click(root, '[data-quest-id="' + target.id + '"]');
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    expect(main.dataset.screen).toBe("detail");
    expect(root.querySelector('[data-action="back-list"]')).toBeTruthy();
    expect(root.querySelector('[data-action="close-board"]')).toBeTruthy();
    click(root, '[data-action="back-list"]');
    expect(cards(root).length).toBe(4);
    expect((root.querySelector('[data-tab="all"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    expect((root.querySelector('[data-cat="art"]') as HTMLElement).classList.contains("is-on")).toBe(true);
    click(root, '[data-action="close-board"]');
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("T-016b 守卫：源码里 saveBtn.onclick 在 saveImageToPhotosAlbum 之前且无 addEventListener(\"click\")", () => {
    const src = readFileSync(resolve(__dirname, "../src/views/board.ts"), "utf8");
    const onclickAt = src.indexOf("saveBtn.onclick = ");
    const albumAt = src.indexOf(".saveImageToPhotosAlbum(");
    const appendAt = src.indexOf("actions.appendChild(saveBtn)");
    expect(onclickAt).toBeGreaterThan(-1);
    expect(albumAt).toBeGreaterThan(onclickAt);
    expect(appendAt).toBeGreaterThan(albumAt);
    expect(src.indexOf('saveBtn.addEventListener("click"')).toBe(-1);
    expect(src.slice(onclickAt, albumAt)).not.toContain("await ");
    expect(src.slice(onclickAt, albumAt)).not.toContain("async ");
    expect(src.indexOf("`click`")).toBe(-1);
  });
});

/* ---------------- T-022：置顶征集 / 跳转小红书 / 分享 ---------------- */

describe("T-022 公告栏置顶征集与分享入口", () => {
  it("置顶虚拟任务卡只在 悬赏任务+全部分类 首位显示；切分类/Tab 隐藏；可点开详情双 CTA 且不写存储", async () => {
    const { root, store } = await mount();
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    const first = main.querySelector(".quest-card") as HTMLElement;
    expect(first.classList.contains("quest-card--pinned")).toBe(true);
    expect(first.dataset.questId).toBe("pinned-recruit");
    expect(first.dataset.pinned).toBe("1");
    expect(first.dataset.readOnly).toBe("1");
    expect(first.dataset.cat).toBe("pinned");
    expect(first.querySelector(".quest-card__pin-flag")?.textContent).toBe("征集");
    expect(first.querySelector(".quest-badge--pinned")?.textContent).toBe("置顶 · 征集");
    expect(first.textContent).toContain("征集悬赏人和冒险者");
    expect(first.querySelector('[data-action="pinned-publish"]')?.textContent).toBe("发布悬赏");
    expect(first.querySelector('[data-action="accept-card"]')?.textContent).toBe("接取任务");
    expect(main.dataset.count).toBe("9");

    click(root, '[data-cat="code"]');
    expect(root.querySelector(".quest-card--pinned")).toBeNull();
    expect(main.dataset.count).toBe("4");
    click(root, '[data-cat="all"]');
    expect(root.querySelector(".quest-card--pinned")).not.toBeNull();
    click(root, '[data-tab="mine"]');
    expect(root.querySelector(".quest-card--pinned")).toBeNull();
    click(root, '[data-tab="accepted"]');
    expect(root.querySelector(".quest-card--pinned")).toBeNull();
    click(root, '[data-tab="all"]');

    click(root, '[data-quest-id="pinned-recruit"]');
    expect(main.dataset.screen).toBe("detail");
    expect(main.dataset.pinned).toBe("1");
    expect(main.dataset.readOnly).toBe("1");
    expect(root.textContent).toContain("公会征集 · 置顶");
    expect((root.querySelector('[data-field="状态"]') as HTMLElement).textContent).toContain("征集");
    expect((root.querySelector('[data-field="说明"]') as HTMLElement).textContent).toContain("虚拟任务");
    expect(root.querySelector('[data-action="pinned-publish"]')).not.toBeNull();
    expect(root.querySelector('[data-action="accept"]')).not.toBeNull();
    expect(root.querySelector('[data-action="post-note"]')).toBeNull();

    click(root, '[data-action="pinned-publish"]');
    expect(main.dataset.screen).toBe("publish");
    expect(root.querySelector('[data-form="publish"]')).not.toBeNull();
    expect(store.writes).toEqual([]);
  });

  it("置顶卡「接取任务」走 postNote 求接帖（虚拟任务卡 + 公会征集），记 quest_accept_intent_posted、不写 accepted/quests", async () => {
    stubCanvas();
    const calls: { title: string; content: string; mediaInfo: { image_resources: { url: string }[] } }[] = [];
    installMiniTool({
      async postNote(opts: { title: string; content: string; mediaInfo: { image_resources: { url: string }[] } }) {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
      async writeTempFile() {
        return { filePath: "wxfile://tmp/pinned.png" };
      },
    });
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, { screen: "detail", id: "pinned-recruit" });
    click(root, '[data-action="accept"]');
    await vi.waitFor(() => {
      expect(root.querySelector('[data-notice="accept-intent"]')).not.toBeNull();
    });
    expect(calls.length).toBe(1);
    expect(calls[0].title).toBe("想接：征集悬赏人和冒险者");
    expect(calls[0].title.length).toBeLessThanOrEqual(20);
    expect(calls[0].content.length).toBeLessThanOrEqual(1000);
    expect(calls[0].content).toContain("【想接的任务】征集悬赏人和冒险者");
    expect(calls[0].content).toContain("【分类】公会征集");
    expect(calls[0].content).toContain("我想接这条委托，会按交付说明来做～ 具体可以在评论区商量。");
    expect(calls[0].mediaInfo.image_resources[0].url).toBe("wxfile://tmp/pinned.png");
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.pinned).toBe("1");
    expect(data["guild:v1:accepted"]).toBeUndefined();
    expect(data["guild:v1:quests"]).toBeUndefined();
    expect(store.writes).toEqual(["guild:v1:events"]);
    const ev = JSON.parse(data["guild:v1:events"]) as { name: string }[];
    expect(ev.map((e) => e.name)).toEqual(["quest_accept_intent_posted"]);
  });

  it("置顶卡点击空白进详情；双 CTA 都在且不写库；发布悬赏进入发布页", async () => {
    const { root, store } = await mount();
    const card = root.querySelector(".quest-card--pinned") as HTMLElement;
    card.click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("detail");
    const ctaPub = root.querySelector('[data-action="pinned-publish"]') as HTMLButtonElement;
    const ctaAccept = root.querySelector('[data-action="accept"]') as HTMLButtonElement;
    expect(ctaPub).not.toBeNull();
    expect(ctaAccept).not.toBeNull();
    ctaAccept.click();
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="comment-guide"]')).not.toBeNull();
    });
    expect(root.querySelector('[data-notice="accept-intent"]')).toBeNull();
    expect(store.writes).toEqual([]);
    ctaPub.click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("publish");
  });

  it("发布提交并本地保存后自动唤起 postNote（任务卡+任务文案）；成功记事件并标 postedToNote，不承诺发布成功", async () => {
    stubCanvas();
    const calls: { title: string; content: string; pageType: string; mediaInfo: { image_resources: { url: string }[] } }[] = [];
    installMiniTool({
      async postNote(opts: { title: string; content: string; pageType: string; mediaInfo: { image_resources: { url: string }[] } }) {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
      async writeTempFile() {
        return { filePath: "wxfile://tmp/pub.png" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, undefined, { now: () => PUBLISH_TIME });
    await openPublish(root);
    fillValid(root);
    submitForm(root);
    await vi.waitFor(() => {
      expect(calls.length).toBe(1);
    });
    expect(calls[0].title).toBe("帮我画一个像素招牌");
    expect(calls[0].content).toContain("#冒险者公会任务单");
    expect(calls[0].content).toContain("【任务】帮我画一个像素招牌");
    expect(calls[0].pageType).toBe("photo_publish");
    expect(calls[0].mediaInfo.image_resources[0].url).toBe("wxfile://tmp/pub.png");

    await vi.waitFor(() => {
      const notice = root.querySelector('[data-notice="published"]') as HTMLElement | null;
      expect(notice).not.toBeNull();
      expect(notice!.textContent).toContain("已唤起小红书发布页，发布结果以小红书为准。");
    });
    const notice = root.querySelector('[data-notice="published"]') as HTMLElement;
    expect(notice.textContent).toContain("已发布：帮我画一个像素招牌");
    const text = root.textContent || "";
    expect(text).not.toContain("已发布成功");
    expect(text).not.toContain("已通过审核");
    expect(text).not.toContain("已发布到小红书");
    const saved = JSON.parse(data["guild:v1:quests"]) as { id: string; postedToNote?: boolean }[];
    expect(saved[0].id).toBe("me-" + PUBLISH_TIME);
    expect(saved[0].postedToNote).toBe(true);
    await vi.waitFor(() => {
      const events = JSON.parse(data["guild:v1:events"] || "[]") as { name: string }[];
      const names = events.map((e) => e.name);
      expect(names).toContain("quest_published");
      expect(names).toContain("quest_posted_to_note");
    });
  });

  it("发布后 postNote 失败：本地已保存、不标 postedToNote；详情可「再发一次到小红书」重试", async () => {
    stubCanvas();
    installMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail" };
      },
    });
    const data: Record<string, string> = {};
    const { root } = await mount(data, undefined, { now: () => PUBLISH_TIME });
    await openPublish(root);
    fillValid(root);
    submitForm(root);
    await vi.waitFor(() => {
      const notice = root.querySelector('[data-notice="published"]') as HTMLElement | null;
      expect(notice).not.toBeNull();
      expect(notice!.textContent).toContain("未唤起：没能唤起笔记发布页");
    });
    const saved = JSON.parse(data["guild:v1:quests"]) as { id: string; postedToNote?: boolean }[];
    expect(saved[0].id).toBe("me-" + PUBLISH_TIME);
    expect("postedToNote" in saved[0] ? saved[0].postedToNote : false).toBe(false);
    click(root, '[data-quest-id="me-' + PUBLISH_TIME + '"]');
    const retry = root.querySelector('[data-action="post-note"]') as HTMLButtonElement;
    expect(retry).not.toBeNull();
    expect(retry.textContent).toBe("再发一次到小红书");
  });

  it("分享给好友：9.53+ 详情底部次要按钮；点击调 share({type:'card'}) 并给一行非阻塞提示", async () => {
    const calls: unknown[] = [];
    setXhs({
      miniTool: {
        async share(opts: unknown) {
          calls.push(opts);
          return { errMsg: "share:ok" };
        },
      },
      launchOptions: { miniToolEnv: { buildVersion: 9530000 } },
    });
    const { root, store } = await mount({}, { screen: "detail", id: "seed-01" });
    const btn = root.querySelector('[data-action="share-card"]') as HTMLButtonElement;
    expect(btn).not.toBeNull();
    expect(btn.textContent).toBe("分享给好友");
    btn.click();
    await vi.waitFor(() => {
      expect(root.querySelector('[data-role="share-notice"]')).not.toBeNull();
    });
    expect(calls).toEqual([{ type: "card" }]);
    const notice = root.querySelector('[data-role="share-notice"]') as HTMLElement;
    expect(notice.textContent).toBe("已打开分享面板，是否送达以小红书为准。");
    expect(root.textContent).not.toContain("已分享成功");
    expect(root.textContent).not.toContain("已送达");
    expect((root.querySelector('[data-action="share-card"]') as HTMLButtonElement).disabled).toBe(false);
    expect(store.writes).toEqual([]);
  });

  it("分享失败/频控/半屏：一行提示，不承诺已分享；不影响接取主 CTA", async () => {
    for (const mode of ["rate", "blocked", "failed"] as const) {
      document.body.innerHTML = "";
      setXhs({
        miniTool: {
          async share() {
            if (mode === "rate") return { errCode: 15503, errMsg: "fail" };
            if (mode === "blocked") return { errMsg: "fail not full screen" };
            return { errMsg: "share:fail" };
          },
        },
        launchOptions: { miniToolEnv: { buildVersion: 9530000 } },
      });
      const { root } = await mount({}, { screen: "detail", id: "seed-01" });
      expect(root.querySelector('[data-action="accept"]')).not.toBeNull();
      (root.querySelector('[data-action="share-card"]') as HTMLButtonElement).click();
      await vi.waitFor(() => {
        expect(root.querySelector('[data-role="share-notice"]')).not.toBeNull();
      });
      const notice = root.querySelector('[data-role="share-notice"]') as HTMLElement;
      if (mode === "rate") expect(notice.textContent).toBe("今天的分享次数到上限了，明天再试吧。");
      if (mode === "blocked") expect(notice.textContent).toBe("当前容器打不开分享面板，请在全屏页面里再试。");
      if (mode === "failed") expect(notice.textContent).toBe("分享面板暂时打不开，可稍后再试。");
      expect(root.textContent).not.toContain("已分享成功");
    }
  });

  it("分享入口门控：无 share 方法或同步版本 < 9.53 不显示", async () => {
    const none = await mount({}, { screen: "detail", id: "seed-01" });
    expect(none.root.querySelector('[data-action="share-card"]')).toBeNull();

    setXhs({
      miniTool: { async share() { return { errMsg: "share:ok" }; } },
      launchOptions: { miniToolEnv: { buildVersion: 9529000 } },
    });
    const old = await mount({}, { screen: "detail", id: "seed-05" });
    expect(old.root.querySelector('[data-action="share-card"]')).toBeNull();
  });
});
