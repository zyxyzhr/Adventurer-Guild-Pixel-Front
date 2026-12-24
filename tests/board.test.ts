// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import { SEED_QUESTS, SEED_TIME_BASE, type Quest } from "../src/domain/quest";
import type { KeyValueStore } from "../src/platform/storage";
import { renderBoard } from "../src/views/board";

interface Recorder extends KeyValueStore {
  writes: string[];
}

function fakeStore(data: Record<string, string> = {}): Recorder {
  const writes: string[] = [];
  return {
    kind: "memory",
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

async function mount(data: Record<string, string> = {}, initial?: { screen: "detail"; id: string }): Promise<Mounted> {
  const root = newRoot();
  const store = fakeStore(data);
  const onBack = vi.fn();
  renderBoard({ root, profile: PROFILE, store, onBack, initial });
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
    expect(root.querySelector('[data-action="accept"]')).toBeNull();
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
