// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import type { Quest } from "../src/domain/quest";
import { SEED_TIME_BASE } from "../src/domain/quest";
import type { KeyValueStore } from "../src/platform/storage";
import { renderProfilePanel } from "../src/views/profile";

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

const PROFILE = createProfile(
  {
    nickname: "小冒险家",
    charId: "standard-r1c1",
    gender: "female",
    race: "elf",
    hair: "ponytail",
    outfit: "robe",
    job: "mage",
  },
  SEED_TIME_BASE,
)!;

const MINE: Quest = {
  id: "me-1",
  title: "我的招牌任务",
  category: "art",
  description: "描述",
  rewardLabel: "热可可",
  deliveryNote: "交付说明",
  publisher: "me",
  status: "open",
  acceptedBy: null,
  createdAt: SEED_TIME_BASE,
};

function tick(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

beforeEach(() => {
  document.body.innerHTML = "";
  (HTMLCanvasElement.prototype as unknown as { getContext: () => null }).getContext = () => null;
});

describe("个人面板（T-007 FR-006）", () => {
  it("空数据：显示昵称 / 五维 label / 头像 canvas / Lv.1 见习 / 两处空态 / 免责行 / 返回", async () => {
    const root = newRoot();
    const onBack = vi.fn();
    const store = fakeStore();
    renderProfilePanel({ root, profile: PROFILE, store, onBack });
    await tick();

    expect(root.querySelector('[data-view="profile"]')).toBeTruthy();
    expect(root.textContent).toContain("个人面板");
    expect(root.textContent).toContain("小冒险家");
    expect(root.textContent).toContain("精灵 · 女 · 马尾 · 法袍 · 法师");
    expect(root.textContent).toContain("加入于 12-24");
    expect(root.querySelector("canvas.avatar__canvas")).toBeTruthy();
    expect(root.textContent).toContain("冒险等级 Lv.1 · 见习");
    expect(root.textContent).toContain("已发布 0 条 · 已接取 0 条");
    expect(root.textContent).toContain("还没发布过任务，去任务大厅点「发布任务」试试。");
    expect(root.textContent).toContain("还没接取过任务，去任务大厅看看公会委托吧。");
    expect(root.textContent).toContain("本地统计，仅作成长反馈，不代表真实信用或交易。");
    expect(store.writes).toEqual([]);

    (root.querySelector('[data-action="back"]') as HTMLButtonElement).click();
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("有发布与接取记录：列表与计数一致，成长等级按发布×2 + 接取计算", async () => {
    const data = {
      "guild:v1:quests": JSON.stringify([MINE]),
      "guild:v1:accepted": JSON.stringify([
        { id: "seed-01", at: SEED_TIME_BASE + 5000 },
        { id: "seed-99", at: SEED_TIME_BASE + 6000 },
      ]),
    };
    const root = newRoot();
    const store = fakeStore(data);
    renderProfilePanel({ root, profile: PROFILE, store, onBack: vi.fn() });
    await tick();
    await tick();

    const pub = root.querySelector('[data-section="published"]') as HTMLElement;
    expect(pub.textContent).toContain("我的招牌任务");
    expect(pub.textContent).toContain("美工任务");
    expect(pub.textContent).toContain("待接取");
    expect(pub.querySelectorAll(".profile-row").length).toBe(1);

    const acc = root.querySelector('[data-section="accepted"]') as HTMLElement;
    // 未知 id seed-99 被忽略；只显示合成后 acceptedBy "me" 的任务
    expect(acc.querySelectorAll(".profile-row").length).toBe(1);
    expect(acc.textContent).toContain("公告板列表加分类筛选");
    expect(acc.textContent).toContain("已接取");

    expect(root.textContent).toContain("冒险等级 Lv.2 · 正式");
    expect(root.textContent).toContain("已发布 1 条 · 已接取 1 条");
    expect(store.writes).toEqual([]);
  });

  it("披露块（T-010 Q6）：底部静态三条，位于返回按钮之前，无禁词、无事件、不写存储", async () => {
    const root = newRoot();
    const store = fakeStore();
    renderProfilePanel({ root, profile: PROFILE, store, onBack: vi.fn() });
    await tick();

    const box = root.querySelector('[data-role="disclosure"]') as HTMLElement | null;
    expect(box).not.toBeNull();
    expect(box!.tagName).toBe("SECTION");
    expect((box!.querySelector(".profile__disclosure-title") as HTMLElement).textContent).toBe("关于本工具");
    const lines = box!.querySelectorAll(".profile__disclosure-line");
    expect(lines.length).toBe(3);
    const text = (box!.textContent || "").trim();
    expect(text).toContain("本工具为本地演示：任务只存在本机，不提供跨用户同步或真实交易。");
    expect(text).toContain("唤起发布页、评论区草稿、保存相册等平台能力取决于容器版本；不可用时给出可选中文本或手动指引。");
    expect(text).toContain("不上报数据，不采集不必要的个人信息。");
    for (const word of ["报酬", "接单", "其他用户", "信用评级", "http", "已发布成功", "已通过审核", "已发布到小红书"]) {
      expect(text).not.toContain(word);
    }
    // 「交易」只允许出现在否定句里
    const tradeHits = text.split("交易").length - 1;
    expect(tradeHits).toBe(1);
    expect(text).toContain("不提供跨用户同步或真实交易");

    const back = root.querySelector('[data-action="back"]') as HTMLElement;
    expect(box!.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(box!.querySelectorAll("button, a, input, [data-action]").length).toBe(0);
    expect(store.writes).toEqual([]);
  });

  it("读取抛错时不崩，保持空态", async () => {
    const root = newRoot();
    const store: KeyValueStore = {
      kind: "memory",
      get: async () => {
        throw new Error("get boom");
      },
      set: async () => true,
    };
    renderProfilePanel({ root, profile: PROFILE, store, onBack: vi.fn() });
    await tick();
    await tick();
    expect(root.textContent).toContain("还没发布过任务");
    expect(root.textContent).toContain("还没接取过任务");
  });
});
