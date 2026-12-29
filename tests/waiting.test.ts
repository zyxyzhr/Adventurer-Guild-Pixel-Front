// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startApp } from "../src/app";
import { createProfile } from "../src/domain/profile";
import { createStore } from "../src/platform/storage";
import type { RosterEntry } from "../src/render/roster";
import { renderWaiting } from "../src/views/waiting";

const ROSTER: RosterEntry[] = [
  {
    id: "standard-r1c1",
    name: "见习剑士",
    meta: {
      id: "standard-r1c1",
      name: "见习剑士",
      row: 1,
      col: 1,
      gender: "male",
      race: "human",
      hair: "short",
      outfit: "tunic",
      job: "swordsman",
    },
    frontUrl: "./assets/characters/roster/standard-r1c1/front.png",
    sheetUrl: "./assets/characters/roster/standard-r1c1/sheet.png",
    tags: ["人类", "剑士"],
  },
];

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

function fillForm(root: HTMLElement, nickname: string): void {
  const input = root.querySelector<HTMLInputElement>("#nickname");
  if (!input) throw new Error("nickname input not found");
  input.value = nickname;
  const form = root.querySelector("form");
  if (!form) throw new Error("form not found");
  form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
}

function stubReducedMotion(matches: boolean): () => void {
  const original = Object.getOwnPropertyDescriptor(window, "matchMedia");
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
  return () => {
    if (original) Object.defineProperty(window, "matchMedia", original);
    else delete (window as unknown as { matchMedia?: unknown }).matchMedia;
  };
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = "";
  (HTMLCanvasElement.prototype as unknown as { getContext: () => null }).getContext = () => null;
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("待机/入场界面（T-028 / FR-013）", () => {
  it("结构正确；进度 0→100；完成前点击不跳过；完成后点非按钮区域只进入一次", () => {
    vi.useFakeTimers();
    const root = newRoot();
    const onEnter = vi.fn();
    const stop = renderWaiting({ root, onEnter, durationMs: 800 });

    const main = root.querySelector("main.waiting") as HTMLElement;
    expect(main).toBeTruthy();
    expect(main.dataset.view).toBe("waiting");
    expect(main.dataset.ready).toBe("false");
    expect(main.dataset.progress).toBe("0");
    const art = root.querySelector(".waiting__art") as HTMLImageElement;
    expect(art.alt).toBe("冒险者公会");
    expect(art.getAttribute("src")).toContain("./assets/ui/waiting/loading-bg.png");
    expect(root.textContent).toContain("正在连接公会…");
    expect(root.textContent).toContain("点击任意位置继续");
    const status = root.querySelector(".waiting__status") as HTMLElement;
    const hint = root.querySelector(".waiting__hint") as HTMLElement;
    expect(status.textContent).toBe("正在连接公会…");
    expect(hint.getAttribute("aria-hidden")).toBe("true");
    const btn = root.querySelector('[data-action="enter-guild"]') as HTMLButtonElement;
    expect(btn.textContent).toBe("进入公会");
    expect(btn.disabled).toBe(true);
    expect(btn.getAttribute("aria-label")).toBe("进入公会");
    const bar = root.querySelector('[role="progressbar"]') as HTMLElement;
    expect(bar.getAttribute("aria-valuenow")).toBe("0");

    // 完成前点击（含按钮）不可跳过
    (root.querySelector(".waiting__hint") as HTMLElement).click();
    main.click();
    expect(onEnter).not.toHaveBeenCalled();

    vi.advanceTimersByTime(400);
    expect(main.dataset.ready).toBe("false");
    const mid = Number(main.dataset.progress);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(100);
    (root.querySelector(".waiting__hint") as HTMLElement).click();
    expect(onEnter).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(main.dataset.ready).toBe("true");
    expect(main.dataset.progress).toBe("100");
    expect(bar.getAttribute("aria-valuenow")).toBe("100");
    expect(btn.disabled).toBe(false);
    expect(status.textContent).toBe("");
    expect(status.getAttribute("aria-label")).toBe("公会已就绪");
    expect(hint.getAttribute("aria-hidden")).toBe("false");

    (root.querySelector(".waiting__hint") as HTMLElement).click();
    expect(onEnter).toHaveBeenCalledTimes(1);
    main.click();
    (root.querySelector(".waiting__hint") as HTMLElement).click();
    expect(onEnter).toHaveBeenCalledTimes(1);
    stop();
  });

  it("完成后点按钮进入一次；重复点击不重复触发；返回的 stop 清掉定时器", () => {
    vi.useFakeTimers();
    const root = newRoot();
    const onEnter = vi.fn();
    const stop = renderWaiting({ root, onEnter, durationMs: 400 });
    const btn = root.querySelector('[data-action="enter-guild"]') as HTMLButtonElement;
    btn.click();
    expect(onEnter).not.toHaveBeenCalled();

    vi.advanceTimersByTime(500);
    expect(btn.disabled).toBe(false);
    btn.click();
    btn.click();
    (root.querySelector("main.waiting") as HTMLElement).click();
    expect(onEnter).toHaveBeenCalledTimes(1);
    stop();
    // 清理后不再有 pending timer
    expect(vi.getTimerCount()).toBe(0);
  });

  it("prefers-reduced-motion：直接 100% 并启用按钮", () => {
    const restore = stubReducedMotion(true);
    try {
      const root = newRoot();
      const onEnter = vi.fn();
      const stop = renderWaiting({ root, onEnter });
      const main = root.querySelector("main.waiting") as HTMLElement;
      expect(main.dataset.ready).toBe("true");
      expect(main.dataset.progress).toBe("100");
      const btn = root.querySelector('[data-action="enter-guild"]') as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
      btn.click();
      expect(onEnter).toHaveBeenCalledTimes(1);
      stop();
    } finally {
      restore();
    }
  });

  it("首次启动先展示加载页面；完成后进入创建页，不出现品牌入口", async () => {
    const root = newRoot();
    await startApp(root, await createStore(), { rosterList: ROSTER, waitingDurationMs: 10 });
    expect(root.querySelector('[data-view="waiting"]')).toBeTruthy();
    expect(root.querySelector(".waiting__art")).toBeTruthy();
    expect(root.textContent).toContain("正在连接公会…");
    expect(root.querySelector('[data-view="brand"]')).toBeNull();
    expect(root.querySelector("form")).toBeNull();

    const main = root.querySelector("main.waiting") as HTMLElement;
    await vi.waitFor(() => expect(main.dataset.ready).toBe("true"));
    (root.querySelector('[data-action="enter-guild"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector("form")).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();
    expect(root.textContent).toContain("创建你的冒险者");
    expect(root.textContent).toContain("创建像素角色，生成专属委托卡");
  });

  it("加载页后创建角色保存成功：直接进大厅，不重复播放加载页", async () => {
    const root = newRoot();
    const store = await createStore();
    await startApp(root, store, { rosterList: ROSTER, waitingDurationMs: 10 });
    const main = root.querySelector("main.waiting") as HTMLElement;
    await vi.waitFor(() => expect(main.dataset.ready).toBe("true"));
    (root.querySelector('[data-action="enter-guild"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector("form")).toBeTruthy());
    fillForm(root, "新冒险家");
    await vi.waitFor(() => expect(root.querySelector(".scene")).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();
    expect(localStorage.getItem("guild:v1:profile")).toBeTruthy();
  });

  it("已有角色启动先展示加载页面，完成后进大厅；个人/公告板返回不重播", async () => {
    const profile = createProfile(
      {
        nickname: "小冒险家",
        charId: "standard-r1c1",
        gender: "male",
        race: "human",
        hair: "short",
        outfit: "tunic",
        job: "swordsman",
      },
      123456,
    )!;
    localStorage.setItem("guild:v1:profile", JSON.stringify(profile));

    const root = newRoot();
    const store = await createStore();
    await startApp(root, store, { rosterList: ROSTER, waitingDurationMs: 10 });
    const main = root.querySelector("main.waiting") as HTMLElement;
    expect(main).toBeTruthy();
    expect(root.querySelector(".scene")).toBeNull();
    await vi.waitFor(() => expect(main.dataset.ready).toBe("true"));
    (root.querySelector('[data-action="enter-guild"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector(".scene")).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();

    // 个人面板 → 返回大厅：不重复出现待机
    (root.querySelector(".scene__chip") as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector('[data-view="profile"]')).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();
    (root.querySelector('.profile [data-action="back"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector(".scene")).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();

    // 公告栏 → 返回大厅：不重复出现待机
    (root.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector(".board")).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();
    (root.querySelector(".board__close") as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector(".scene")).toBeTruthy());
    expect(root.querySelector(".waiting")).toBeNull();

    // 新会话（刷新后新的 root/store）：同样先加载再进大厅
    const root2 = newRoot();
    await startApp(root2, await createStore(), { rosterList: ROSTER, waitingDurationMs: 10 });
    const main2 = root2.querySelector("main.waiting") as HTMLElement;
    expect(main2).toBeTruthy();
    expect(root2.querySelector(".scene")).toBeNull();
    await vi.waitFor(() => expect(main2.dataset.ready).toBe("true"));
    (root2.querySelector('[data-action="enter-guild"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root2.querySelector(".scene")).toBeTruthy());
    expect(root2.querySelector(".waiting")).toBeNull();
    expect(root2.querySelector('[data-hotspot="npc"]')).toBeTruthy();
    expect(root2.querySelector('[data-role="npc-alert"]')?.textContent).toBe("!");
    expect(root2.querySelector('[data-role="board-tip"]')?.textContent).toContain("公告板");
  });

  it("skipWaiting 测试开关：无角色直达创建页，有角色直达大厅", async () => {
    const root = newRoot();
    await startApp(root, await createStore(), { rosterList: ROSTER, skipWaiting: true });
    expect(root.querySelector(".waiting")).toBeNull();
    expect(root.querySelector("form")).toBeTruthy();

    const profile = createProfile(
      {
        nickname: "老冒险家",
        charId: "standard-r1c1",
        gender: "male",
        race: "human",
        hair: "short",
        outfit: "tunic",
        job: "swordsman",
      },
      123456,
    )!;
    localStorage.setItem("guild:v1:profile", JSON.stringify(profile));
    const root2 = newRoot();
    await startApp(root2, await createStore(), { rosterList: ROSTER, skipWaiting: true });
    await vi.waitFor(() => expect(root2.querySelector(".scene")).toBeTruthy());
    expect(root2.querySelector(".waiting")).toBeNull();
  });
});
