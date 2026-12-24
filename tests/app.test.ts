// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startApp } from "../src/app";
import { createStore, type KeyValueStore } from "../src/platform/storage";

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

function pick(root: HTMLElement, name: string, id: string): void {
  const btn = root.querySelector<HTMLButtonElement>('[data-' + name + '="' + id + '"]');
  if (!btn) throw new Error("chip not found: " + name + "=" + id);
  btn.click();
}

function fillForm(root: HTMLElement, nickname: string, picks: Record<string, string> = {}): void {
  const input = root.querySelector<HTMLInputElement>("#nickname");
  if (!input) throw new Error("nickname input not found");
  input.value = nickname;
  Object.keys(picks).forEach((k) => pick(root, k, picks[k]));
  const form = root.querySelector("form");
  if (!form) throw new Error("form not found");
  form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = "";
  // jsdom 没有 canvas 2D 实现：避免 getContext 的 not-implemented 噪音，返回值与真实缺省一致（null）
  (HTMLCanvasElement.prototype as unknown as { getContext: () => null }).getContext = () => null;
});

describe("角色创建流程（五维自由组合）", () => {
  it("五组各默认选中第一项；创建 → 保存 → 重载后直接进入大厅", async () => {
    const root = newRoot();
    await startApp(root, await createStore());
    expect(root.textContent).toContain("创建你的冒险者");
    expect(root.querySelectorAll(".chip.is-on").length).toBe(5);
    expect(root.querySelector("canvas")).toBeTruthy();

    fillForm(root, "小冒险家", { race: "elf", hair: "ponytail", outfit: "robe", job: "mage" });
    await vi.waitFor(() => expect(root.textContent).toContain("欢迎，小冒险家"));
    expect(root.textContent).toContain("精灵 · 男 · 马尾 · 法袍 · 法师");

    const raw = localStorage.getItem("guild:v1:profile");
    expect(raw).toBeTruthy();
    const saved = JSON.parse(raw as string);
    expect(saved).toMatchObject({
      schemaVersion: 2,
      nickname: "小冒险家",
      gender: "male",
      race: "elf",
      hair: "ponytail",
      outfit: "robe",
      job: "mage",
    });

    // 模拟刷新：新的 root + 新的 store，从存储恢复
    const root2 = newRoot();
    await startApp(root2, await createStore());
    expect(root2.textContent).toContain("欢迎，小冒险家");
    expect(root2.querySelector("form")).toBeNull();
    expect(root2.querySelector("canvas")).toBeTruthy();
  });

  it("旧 v1 角色自动升级为 v2 并写回", async () => {
    localStorage.setItem(
      "guild:v1:profile",
      JSON.stringify({ schemaVersion: 1, nickname: "老角色", appearance: "silver", job: "mage", createdAt: 5 }),
    );
    const root = newRoot();
    await startApp(root, await createStore());
    expect(root.textContent).toContain("欢迎，老角色");
    expect(root.textContent).toContain("精灵 · 女 · 马尾 · 法袍 · 法师");

    const saved = JSON.parse(localStorage.getItem("guild:v1:profile") as string);
    expect(saved.schemaVersion).toBe(2);
    expect(saved.race).toBe("elf");
  });

  it("空昵称与超长昵称有提示，且不写入存储", async () => {
    const root = newRoot();
    await startApp(root, await createStore());

    fillForm(root, "   ");
    expect(root.textContent).toContain("请输入昵称");

    fillForm(root, "一二三四五六七八九十十一十二十三");
    expect(root.textContent).toContain("昵称最多 12 个字");
    expect(localStorage.getItem("guild:v1:profile")).toBeNull();
  });

  it("存储内容损坏时回到创建页", async () => {
    localStorage.setItem("guild:v1:profile", "{not-json");
    const root = newRoot();
    await startApp(root, await createStore());
    expect(root.textContent).toContain("创建你的冒险者");
  });

  it("写入失败时给出提示，不假装成功", async () => {
    const failing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => false,
    };
    const root = newRoot();
    await startApp(root, failing);
    fillForm(root, "失败测试");
    await vi.waitFor(() => expect(root.textContent).toContain("保存失败"));
    expect(root.textContent).not.toContain("欢迎，");
  });
});

describe("S2 公会场景与视图切换", () => {
  const stored = JSON.stringify({
    schemaVersion: 2,
    nickname: "小冒险家",
    gender: "male",
    race: "human",
    hair: "short",
    outfit: "tunic",
    job: "swordsman",
    createdAt: 1,
  });

  async function enterScene(): Promise<HTMLElement> {
    localStorage.setItem("guild:v1:profile", stored);
    const root = newRoot();
    await startApp(root, await createStore());
    return root;
  }

  it("场景视图包含画布、方向键、公告板热点，出生点在可走范围内", async () => {
    const root = await enterScene();
    expect(root.querySelector(".scene")).toBeTruthy();
    expect(root.querySelector(".scene__canvas")).toBeTruthy();
    expect(root.querySelectorAll(".dpad__btn").length).toBe(4);
    expect(root.querySelector('[data-hotspot="board"]')).toBeTruthy();
    const frame = root.querySelector(".scene__frame") as HTMLElement;
    expect(frame.dataset.pos).toBe("180,520");
  });

  it("触控方向键按下移动、松开停止，且页面不会因方向键被滚动", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    try {
      const root = await enterScene();
      const frame = root.querySelector(".scene__frame") as HTMLElement;
      const right = root.querySelector('[data-dir="right"]') as HTMLButtonElement;

      const ev = new Event("pointerdown", { cancelable: true });
      right.dispatchEvent(ev);
      expect(ev.defaultPrevented).toBe(true);
      expect(right.getAttribute("aria-pressed")).toBe("true");

      vi.advanceTimersByTime(500);
      const moved = (frame.dataset.pos || "").split(",").map(Number);
      expect(moved[0]).toBeGreaterThan(180);
      expect(moved[1]).toBe(520);

      right.dispatchEvent(new Event("pointerup"));
      expect(right.getAttribute("aria-pressed")).toBe("false");
      const stopped = frame.dataset.pos;
      vi.advanceTimersByTime(500);
      expect(frame.dataset.pos).toBe(stopped);

      // 一直按左键不会越出可走范围左边界
      const left = root.querySelector('[data-dir="left"]') as HTMLButtonElement;
      left.dispatchEvent(new Event("pointerdown"));
      vi.advanceTimersByTime(10000);
      left.dispatchEvent(new Event("pointerup"));
      expect((frame.dataset.pos || "").split(",")[0]).toBe("14");
    } finally {
      vi.useRealTimers();
    }
  });

  it("点公告板进入任务大厅列表（8 条预置任务），可看详情，返回后回场景且位置重置", async () => {
    const root = await enterScene();
    (root.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    expect(root.textContent).toContain("任务大厅");
    expect(root.querySelector(".scene")).toBeNull();
    expect(root.querySelector('[data-view="board"]')).toBeTruthy();
    expect(root.querySelectorAll(".quest-card").length).toBe(8);

    (root.querySelector(".quest-card") as HTMLButtonElement).click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("detail");
    expect(root.querySelector(".quest-detail")).toBeTruthy();
    (root.querySelector('[data-action="back-list"]') as HTMLButtonElement).click();
    expect(root.querySelectorAll(".quest-card").length).toBe(8);

    (root.querySelector('[data-action="back"]') as HTMLButtonElement).click();
    expect(root.querySelector('[data-view="hall"]')).toBeTruthy();
    expect(root.querySelector(".scene__frame")?.getAttribute("data-pos")).toBe("180,520");
  });

  it("素材缺失（jsdom 无图片加载）时场景仍正常渲染不抛错", async () => {
    const root = await enterScene();
    expect(root.querySelector(".scene__frame")).toBeTruthy();
    expect(root.textContent).toContain("欢迎，小冒险家");
  });

  it("大厅发布任务（T-006）：填表提交后回列表筛「我发布的」首卡为我发布，重启后仍在，零 events 写入", async () => {
    localStorage.removeItem("guild:v1:quests");
    const root = await enterScene();
    (root.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    (root.querySelector('[data-action="publish"]') as HTMLButtonElement).click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("publish");

    const put = (name: string, value: string): void => {
      const node = root.querySelector('[name="' + name + '"]') as HTMLInputElement | HTMLTextAreaElement;
      node.value = value;
      node.dispatchEvent(new Event("input", { bubbles: true }));
    };
    put("title", "会发光的门牌");
    (root.querySelector('[data-category="art"]') as HTMLButtonElement).click();
    put("description", "公会门口想挂一块会发光的像素门牌。");
    put("rewardLabel", "两块蜂蜜糖");
    put("deliveryNote", "给一张透明底 PNG。");
    const form = root.querySelector('[data-form="publish"]') as HTMLFormElement;
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));

    await vi.waitFor(() => {
      expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("list");
    });
    expect((root.querySelector(".quest-card") as HTMLElement).dataset.questId).toMatch(/^me-\d+$/);
    expect(root.querySelector(".quest-card")?.textContent).toContain("会发光的门牌");
    expect(localStorage.getItem("guild:v1:events")).toBeNull();

    // 重启 app（等价于刷新）后任务还在
    const root2 = newRoot();
    await startApp(root2, await createStore());
    (root2.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    await vi.waitFor(() => {
      expect(root2.querySelectorAll(".quest-card").length).toBe(9);
    });
    expect(root2.querySelector(".quest-card")?.textContent).toContain("会发光的门牌");
    localStorage.removeItem("guild:v1:quests");
  });
});
