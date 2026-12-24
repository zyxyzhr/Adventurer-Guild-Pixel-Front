// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import { SEED_QUESTS, SEED_TIME_BASE, type Quest } from "../src/domain/quest";
import type { KeyValueStore } from "../src/platform/storage";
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
  });
  await tick();
  return { root, store, onBack };
}

function cards(root: HTMLElement): HTMLButtonElement[] {
  return Array.prototype.slice.call(root.querySelectorAll(".quest-card")) as HTMLButtonElement[];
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
    expect(root.textContent).toContain("任务大厅");
    expect(root.textContent).toContain("本机预置 + 你本机发布的任务");
    expect(cards(root).length).toBe(8);
    expect(root.querySelectorAll(".quest-badge--code").length).toBe(4);
    expect(root.querySelectorAll(".quest-badge--art").length).toBe(4);
    expect(root.querySelectorAll(".quest-badge--open").length).toBe(7);
    expect(root.querySelectorAll(".quest-badge--accepted").length).toBe(1);
    expect(root.textContent).toContain("待接取");
    expect(root.textContent).toContain("已接取");
    expect(root.textContent).toContain("公会委托");
    expect(root.textContent).toContain("谢礼：");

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
  it("点卡片进详情：字段齐全、无接取 / 发布按钮；返回列表还回同一筛选", async () => {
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
    expect(text).not.toContain("接单");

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
    expect(root.textContent).toContain("点上面的「发布任务」写下第一条。");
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
    expect(main.dataset.count).toBe("9");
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

  it("发布后的列表：筛选一次其他 chip 会清掉 notice，新任务仍在「我发布的」里", async () => {
    const { root } = await mount({}, undefined, { now: () => PUBLISH_TIME });
    await openPublish(root);
    fillValid(root);
    submitForm(root);
    await tick();
    await tick();
    expect(root.querySelector('[data-notice="published"]')).toBeTruthy();

    click(root, '[data-filter="art"]');
    expect(root.querySelector('[data-notice="published"]')).toBeNull();
    expect(cards(root).length).toBe(5);
    click(root, '[data-filter="mine"]');
    expect(cards(root).length).toBe(1);
    expect(cards(root)[0].dataset.questId).toBe("me-" + PUBLISH_TIME);
  });
});

/* ---------------- 接取任务（T-007） ---------------- */

const ACCEPT_TIME = 1798085111111;

describe("接取任务（T-007）", () => {
  it("5 个筛选 chip 顺序正确；「我接取的」空态引导", async () => {
    const { root, store } = await mount();
    const chips = Array.prototype.slice.call(root.querySelectorAll("[data-filter]")) as HTMLElement[];
    expect(chips.map((c) => c.dataset.filter)).toEqual(["all", "code", "art", "mine", "accepted"]);
    expect(chips.map((c) => (c.textContent || "").trim())).toEqual([
      "全部",
      "代码",
      "美工",
      "我发布的",
      "我接取的",
    ]);
    click(root, '[data-filter="accepted"]');
    expect(root.textContent).toContain("你还没有接取过任务");
    expect(root.textContent).toContain("去「全部」里挑一条公会委托");
    expect(store.writes).toEqual([]);
  });

  it("种子 open 详情接取：留详情、状态已接取、notice、按钮消失、写 accepted 一次并记 quest_accepted", async () => {
    const data: Record<string, string> = {};
    const { root, store } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    click(root, '[data-quest-id="seed-01"]');
    expect(main.dataset.screen).toBe("detail");
    expect(root.querySelector('[data-action="accept"]')).toBeTruthy();

    click(root, '[data-action="accept"]');
    await tick();
    await tick();
    await vi.waitFor(() => {
      expect(store.writes).toContain("guild:v1:events");
    });

    expect(main.dataset.screen).toBe("detail");
    expect(main.dataset.quest).toBe("seed-01");
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
    expect((root.querySelector('[data-field="状态"]') as HTMLElement).textContent).toContain("已接取");
    expect(root.querySelector(".quest-actions__hint")?.textContent).toBe("已接取（我）");
    const notice = root.querySelector('[data-notice="accepted"]') as HTMLElement | null;
    expect(notice).toBeTruthy();
    expect(notice!.textContent).toContain("已接取：");
    expect(notice!.textContent).not.toContain("原记录已损坏");

    expect(store.writes).toEqual(["guild:v1:accepted", "guild:v1:events"]);
    const saved = JSON.parse(data["guild:v1:accepted"]) as { id: string; at: number }[];
    expect(saved).toEqual([{ id: "seed-01", at: ACCEPT_TIME }]);
    expect(data["guild:v1:quests"]).toBeUndefined();
    const events = JSON.parse(data["guild:v1:events"]) as { t: number; name: string }[];
    expect(events.map((e) => e.name)).toEqual(["quest_accepted"]);
    expect(data["guild:v1:events"]).not.toContain("小冒险家");
  });

  it("接取后返回列表：徽章变已接取，「我接取的」chip 1 条且 5 个 chip 仍在", async () => {
    const data: Record<string, string> = {};
    const { root } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    click(root, '[data-quest-id="seed-02"]');
    click(root, '[data-action="accept"]');
    await tick();
    await tick();
    click(root, '[data-action="back-list"]');
    const card = root.querySelector('[data-quest-id="seed-02"]') as HTMLElement;
    expect(card.querySelector(".quest-badge--accepted")).toBeTruthy();
    expect(card.textContent).toContain("已接取");
    click(root, '[data-filter="accepted"]');
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    expect(main.dataset.count).toBe("1");
    expect(cards(root).length).toBe(1);
    expect(cards(root)[0].dataset.questId).toBe("seed-02");
    click(root, '[data-filter="all"]');
    expect(main.dataset.count).toBe("8");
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

  it("accepted 坏数据：列表不崩（视为无接取），接取成功后重置并提示", async () => {
    const data: Record<string, string> = { "guild:v1:accepted": "{not-json" };
    const { root } = await mount(data, undefined, { now: () => ACCEPT_TIME });
    expect(cards(root).length).toBe(8);
    click(root, '[data-quest-id="seed-03"]');
    click(root, '[data-action="accept"]');
    await tick();
    await tick();
    const notice = root.querySelector('[data-notice="accepted"]') as HTMLElement | null;
    expect(notice).toBeTruthy();
    expect(notice!.textContent).toContain("原记录已损坏，已重置为这条接取记录。");
    expect(notice!.textContent).toContain("已接取：");
    expect(JSON.parse(data["guild:v1:accepted"])).toEqual([{ id: "seed-03", at: ACCEPT_TIME }]);
  });

  it("写失败（D-005）：留详情、错误文案、按钮恢复可点、无 notice、不记 quest_accepted", async () => {
    const { root, store } = await mount({}, undefined, { failWrites: true, now: () => ACCEPT_TIME });
    const main = root.querySelector('[data-view="board"]') as HTMLElement;
    click(root, '[data-quest-id="seed-01"]');
    click(root, '[data-action="accept"]');
    await tick();
    await tick();

    expect(main.dataset.screen).toBe("detail");
    expect(errText(root, "accept")).toBe("保存失败，任务还没有接取；请再点一次。");
    const btn = root.querySelector('[data-action="accept"]') as HTMLButtonElement;
    expect(btn.disabled).toBe(false);
    expect((root.querySelector('[data-field="状态"]') as HTMLElement).textContent).toContain("待接取");
    expect(root.querySelector('[data-notice="accepted"]')).toBeNull();
    expect(store.writes).toEqual(["guild:v1:accepted"]);
    await tick();
    expect(JSON.stringify(store.writes)).not.toContain("guild:v1:events");
  });

  it("满配额：不写、提示 50 条上限、按钮恢复", async () => {
    const data = { "guild:v1:accepted": JSON.stringify([{ id: "seed-02", at: 1 }]) };
    const { root, store } = await mount(data, undefined, { acceptedMax: 1 });
    click(root, '[data-quest-id="seed-01"]');
    click(root, '[data-action="accept"]');
    await tick();
    await tick();
    expect(errText(root, "accept")).toBe("本机接取记录已满（50 条），暂时不能再接取。");
    expect((root.querySelector('[data-action="accept"]') as HTMLButtonElement).disabled).toBe(false);
    expect(store.writes).toEqual([]);
    expect(JSON.parse(data["guild:v1:accepted"])).toEqual([{ id: "seed-02", at: 1 }]);
  });
});
