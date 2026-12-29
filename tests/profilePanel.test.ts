// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createProfile } from "../src/domain/profile";
import type { Quest } from "../src/domain/quest";
import { SEED_TIME_BASE } from "../src/domain/quest";
import type { KeyValueStore } from "../src/platform/storage";
import { adventureExp, renderProfilePanel } from "../src/views/profile";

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

describe("个人面板（T-007 / T-025 精简）", () => {
  it("空数据：昵称 / 五维 label / 头像 canvas / Lv.1 / 两个空态 / 本机披露 / 返回；无副标题与旧静态说明", async () => {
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
    expect(root.querySelector(".profile__panel.p12-panel")).toBeTruthy();
    expect(root.querySelector(".profile__crest")).toBeTruthy();
    expect(root.querySelector(".profile-avatar__frame")).toBeTruthy();
    expect(root.querySelector(".profile__divider.p12-divider")).toBeTruthy();
    expect(root.querySelectorAll(".profile-section__icon").length).toBe(2);
    expect(root.textContent).toContain("冒险等级 Lv.1 · 见习");
    expect(root.textContent).toContain("我发布的 0 条");
    expect(root.textContent).toContain("我的求接 0 条（已提交 0）");
    expect(root.querySelector(".profile-exp__value")?.textContent).toBe("0 / 100");
    expect((root.querySelector('[data-action="back"]') as HTMLElement).classList.contains("p12-btn")).toBe(true);
    expect(root.textContent).toContain("还没有发布过委托");
    expect(root.textContent).toContain("还没有发布过求接帖（发布求接帖后本机会保留记录）");
    expect(root.querySelector(".profile-disclosure")?.textContent).toContain("不会同步给其他人");
    expect(root.querySelector('[data-section="change-character"]')).toBeTruthy();

    // T-025 去除静态说明；T-030 仅恢复本机/红线披露
    expect(root.querySelector(".screen__sub")).toBeNull();
    expect(root.querySelector(".profile-rank__note")).toBeNull();
    expect(root.querySelector(".profile__note")).toBeNull();
    expect(root.querySelector('[data-role="disclosure"]')).toBeNull();
    expect(root.textContent).not.toContain("关于本工具");
    expect(root.textContent).not.toContain("角色资料 ·");
    expect(root.textContent).not.toContain("本地统计");
    expect(root.textContent).not.toContain("还没发布过任务，去任务大厅");
    for (const word of ["报酬", "接单", "其他用户", "信用评级", "http", "已发布成功", "已通过审核"]) {
      expect(root.textContent).not.toContain(word);
    }
    expect(store.writes).toEqual([]);

    (root.querySelector('[data-action="back"]') as HTMLButtonElement).click();
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("有本机发布记录：列表与计数一致；旧 accepted 不显示；求接空态为未发布", async () => {
    const data = {
      "guild:v1:quests": JSON.stringify([MINE]),
      "guild:v1:accepted": JSON.stringify([
        { id: "seed-01", at: SEED_TIME_BASE + 5000 },
        { id: "pinned-recruit", at: SEED_TIME_BASE + 6000 },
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
    expect(pub.textContent).toContain("可求接");
    expect(pub.querySelectorAll(".profile-row").length).toBe(1);

    const acc = root.querySelector('[data-section="accepted"]') as HTMLElement;
    expect(acc.querySelectorAll(".profile-row").length).toBe(0);
    expect(acc.textContent).toContain("还没有发布过求接帖");
    expect(acc.textContent).not.toContain("征集");

    // 发布 1 条 + 求接 0 → 2 分 → Lv.2 正式（本级 EXP 0/100）
    expect(root.textContent).toContain("冒险等级 Lv.2 · 正式");
    expect(root.textContent).toContain("我发布的 1 条");
    expect(root.textContent).toContain("我的求接 0 条（已提交 0）");
    expect(pub.textContent).toContain("我发布的 1 条");
    expect(root.querySelector(".profile-exp__value")?.textContent).toBe("0 / 100");
    expect(store.writes).toEqual([]);
  });

  it("EXP 由 score/level 确定性计算：每级 2 分=100，满级显示 100/100", () => {
    expect(adventureExp(0, 1)).toBe(0);
    expect(adventureExp(1, 1)).toBe(50);
    expect(adventureExp(2, 2)).toBe(0);
    expect(adventureExp(3, 2)).toBe(50);
    expect(adventureExp(8, 5)).toBe(100);
  });

  it("本机存储项过滤 publisher=me；读取抛错时不崩，明确提示委托/求接读取失败且不误报空态", async () => {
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
    expect(root.textContent).toContain("本机委托暂时读取失败，未覆盖原记录");
    expect(root.textContent).not.toContain("还没有发布过委托");
    expect(root.textContent).toContain("本机求接记录暂时读取失败，未覆盖原记录");

    const data = { "guild:v1:quests": JSON.stringify([{ ...MINE, publisher: "seed" }, MINE]) };
    const root2 = newRoot();
    renderProfilePanel({ root: root2, profile: PROFILE, store: fakeStore(data), onBack: vi.fn() });
    await tick();
    await tick();
    expect(root2.querySelectorAll('[data-section="published"] .profile-row').length).toBe(1);
  });

  it("真实本机求接：展示已提交/待提交，已提交才计入成长；取消/生成不计成功", async () => {
    const data = {
      "guild:v1:quests": JSON.stringify([MINE]),
      "guild:v1:intents": JSON.stringify([
        {
          questId: "pinned-recruit",
          questTitle: "征集悬赏人和冒险者",
          category: "guild-collect",
          skill: "像素头像绘制",
          availability: "今晚 2 小时",
          reward: "一杯热可可",
          createdAt: SEED_TIME_BASE + 1000,
          status: "submitted",
          submittedAt: SEED_TIME_BASE + 2000,
        },
        {
          questId: "code-1",
          questTitle: "帮我整理一页图标",
          category: "code",
          skill: "整理图标",
          availability: "周末",
          reward: "两杯热可可",
          createdAt: SEED_TIME_BASE + 3000,
          status: "generated",
        },
      ]),
    };
    const root = newRoot();
    renderProfilePanel({ root, profile: PROFILE, store: fakeStore(data), onBack: vi.fn() });
    await tick();
    await tick();
    expect(root.textContent).toContain("我的求接 2 条（已提交 1）");
    const acc = root.querySelector('[data-section="accepted"]') as HTMLElement;
    expect(acc.querySelectorAll(".profile-row").length).toBe(2);
    expect(acc.querySelector('[data-intent-quest="pinned-recruit"]')?.textContent).toContain("已提交到发布页");
    expect(acc.querySelector('[data-intent-quest="code-1"]')?.textContent).toContain("待提交");
    expect(acc.querySelector('[data-intent-quest="code-1"]')?.textContent).toContain("取消或失败不算提交");
    expect(acc.textContent).toContain("不提供交易、担保、支付或履约");
    expect(root.textContent).toContain("冒险等级 Lv.2 · 正式");
    expect(root.textContent).toContain("我发布的 1 条");
  });

  it("入会后可换角色：保留昵称/加入时间，写入本机并通知上层；不重复等待", async () => {
    const list = [
      {
        id: "standard-r1c1",
        name: "见习剑士",
        meta: { id: "standard-r1c1", name: "见习剑士", gender: "female", race: "elf", hair: "ponytail", outfit: "robe", job: "mage" },
        frontUrl: null,
        sheetUrl: null,
        tags: ["人类"],
      },
      {
        id: "standard-r1c2",
        name: "旅法师",
        meta: { id: "standard-r1c2", name: "旅法师", gender: "female", race: "human", hair: "long", outfit: "cloak", job: "mage" },
        frontUrl: null,
        sheetUrl: null,
        tags: ["精灵"],
      },
    ];
    const data: Record<string, string> = {};
    const store = fakeStore(data);
    const onProfileUpdated = vi.fn();
    const root = newRoot();
    renderProfilePanel({ root, profile: PROFILE, store, onBack: vi.fn(), rosterList: list, onProfileUpdated });
    await tick();
    await tick();
    const target = root.querySelector('[data-section="change-character"] [data-char-id="standard-r1c2"]') as HTMLButtonElement;
    expect(target).toBeTruthy();
    target.click();
    await tick();
    await tick();
    expect(onProfileUpdated).toHaveBeenCalledTimes(1);
    const saved = JSON.parse(data["guild:v1:profile"]) as { nickname: string; charId: string; createdAt: number };
    expect(saved.charId).toBe("standard-r1c2");
    expect(saved.nickname).toBe("小冒险家");
    expect(saved.createdAt).toBe(SEED_TIME_BASE);
    expect(root.querySelector('[data-section="change-character"] .roster__card.is-on')?.getAttribute("data-char-id")).toBe("standard-r1c2");
    expect(store.writes).toEqual(["guild:v1:profile"]);
  });
});
