// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startApp, type AppOptions } from "../src/app";
import { createStore, type KeyValueStore } from "../src/platform/storage";
import type { NpcStore } from "../src/render/npc";
import type { RosterEntry } from "../src/render/roster";

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

const ROSTER: RosterEntry[] = [
  {
    id: "standard-r1c1",
    name: "见习剑士",
    meta: { id: "standard-r1c1", name: "见习剑士", row: 1, col: 1, gender: "male", race: "human", hair: "short", outfit: "tunic", job: "swordsman" },
    frontUrl: "./assets/characters/roster/standard-r1c1/front.png",
    sheetUrl: "./assets/characters/roster/standard-r1c1/sheet.png",
    tags: ["人类", "剑士"],
  },
  {
    id: "standard-r1c2",
    name: "森林法师",
    meta: { id: "standard-r1c2", name: "森林法师", row: 1, col: 2, gender: "female", race: "elf", hair: "ponytail", outfit: "robe", job: "mage" },
    frontUrl: "./assets/characters/roster/standard-r1c2/front.png",
    sheetUrl: null,
    tags: ["精灵", "法师"],
  },
];

const OPTS: AppOptions = { rosterList: ROSTER, skipWaiting: true };

function fillForm(root: HTMLElement, nickname: string, charId?: string): void {
  const input = root.querySelector<HTMLInputElement>("#nickname");
  if (!input) throw new Error("nickname input not found");
  input.value = nickname;
  if (charId) {
    const card = root.querySelector<HTMLButtonElement>('[data-char-id="' + charId + '"]');
    if (!card) throw new Error("roster card not found: " + charId);
    card.click();
  }
  const form = root.querySelector("form");
  if (!form) throw new Error("form not found");
  form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = "";
  // jsdom 没有 canvas 2D 实现：避免 getContext 的 not-implemented 噪音（返回值与真实缺省一致 null）
  (HTMLCanvasElement.prototype as unknown as { getContext: () => null }).getContext = () => null;
});

describe("角色创建流程（T-017 名册选择）", () => {
  it("默认选中名册中随机一个可改角色，昵称预填可改；创建 → 保存 → 重载后直接进入大厅", async () => {
    const root = newRoot();
    await startApp(root, await createStore(), OPTS);
    expect(root.textContent).toContain("创建你的冒险者");
    expect(root.textContent).toContain("创建像素角色，生成专属委托卡");
    expect(root.querySelectorAll(".roster__card").length).toBe(2);
    const on = root.querySelector(".roster__card.is-on");
    expect(on).toBeTruthy();
    expect(["standard-r1c1", "standard-r1c2"]).toContain(on?.getAttribute("data-char-id"));
    expect((root.querySelector("#nickname") as HTMLInputElement).value.length).toBeGreaterThan(0);
    expect(root.querySelector("canvas")).toBeTruthy();

    fillForm(root, "小冒险家", "standard-r1c2");
    await vi.waitFor(() => expect(root.textContent).toContain("小冒险家"));
    expect(root.querySelector(".scene")).toBeTruthy();
    expect(root.querySelector(".scene__chiprank")?.textContent).toContain("法师 · 精灵");

    const raw = localStorage.getItem("guild:v1:profile");
    expect(raw).toBeTruthy();
    const saved = JSON.parse(raw as string);
    expect(saved).toMatchObject({
      schemaVersion: 2,
      charId: "standard-r1c2",
      nickname: "小冒险家",
      gender: "female",
      race: "elf",
      hair: "ponytail",
      outfit: "robe",
      job: "mage",
    });

    // 模拟刷新：新的 root + 新的 store，从存储恢复
    const root2 = newRoot();
    await startApp(root2, await createStore(), OPTS);
    expect(root2.textContent).toContain("小冒险家");
    expect(root2.querySelector("form")).toBeNull();
    expect(root2.querySelector("canvas")).toBeTruthy();
  });

  it("旧 v1 角色自动升级为 v2 + 默认 charId 并写回", async () => {
    localStorage.setItem(
      "guild:v1:profile",
      JSON.stringify({ schemaVersion: 1, nickname: "老角色", appearance: "silver", job: "mage", createdAt: 5 }),
    );
    const root = newRoot();
    await startApp(root, await createStore(), OPTS);
    expect(root.textContent).toContain("老角色");
    expect(root.querySelector(".scene__chiprank")?.textContent).toContain("法师 · 精灵");

    const saved = JSON.parse(localStorage.getItem("guild:v1:profile") as string);
    expect(saved.schemaVersion).toBe(2);
    expect(saved.race).toBe("elf");
    expect(saved.charId).toBe("standard-r1c1");

    (root.querySelector(".scene__chip") as HTMLButtonElement).click();
    expect(root.textContent).toContain("精灵 · 女 · 马尾 · 法袍 · 法师");
  });

  it("旧 v2 角色缺 charId：运行时映射默认角色，不改写旧字段", async () => {
    localStorage.setItem(
      "guild:v1:profile",
      JSON.stringify({
        schemaVersion: 2,
        nickname: "旧档冒险家",
        gender: "male",
        race: "human",
        hair: "short",
        outfit: "tunic",
        job: "swordsman",
        createdAt: 9,
      }),
    );
    const root = newRoot();
    await startApp(root, await createStore(), OPTS);
    expect(root.textContent).toContain("旧档冒险家");
    expect(root.querySelector(".scene")).toBeTruthy();
    const stored = JSON.parse(localStorage.getItem("guild:v1:profile") as string);
    expect(stored.charId).toBeUndefined();
    expect(stored.race).toBe("human");
  });

  it("空昵称与超长昵称有提示，且不写入存储；T-025 空昵称提交聚焦 #nickname 并标 aria-invalid", async () => {
    const root = newRoot();
    await startApp(root, await createStore(), OPTS);
    expect(root.querySelector(".screen__sub")).toBeNull();
    const input = root.querySelector("#nickname") as HTMLInputElement;
    fillForm(root, "   ");
    expect(root.textContent).toContain("请输入昵称");
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(root.querySelector('[data-err="nickname"]')?.textContent).toBe("请输入昵称");
    expect(localStorage.getItem("guild:v1:profile")).toBeNull();
    expect(root.querySelector(".scene")).toBeNull();
    input.value = "小";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.getAttribute("aria-invalid")).toBeNull();
    expect(root.querySelector('[data-err="nickname"]')?.textContent).toBe("");

    fillForm(root, "一二三四五六七八九十十一十二十三");
    expect(root.textContent).toContain("昵称最多 12 个字");
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(localStorage.getItem("guild:v1:profile")).toBeNull();
  });

  it("存储内容损坏时回到创建页", async () => {
    localStorage.setItem("guild:v1:profile", "{not-json");
    const root = newRoot();
    await startApp(root, await createStore(), OPTS);
    expect(root.textContent).toContain("创建你的冒险者");
  });

  it("名册为空（素材未到位）：明确占位错误态，不白屏", async () => {
    const root = newRoot();
    await startApp(root, await createStore(), { rosterList: [], skipWaiting: true });
    expect(root.textContent).toContain("创建你的冒险者");
    expect(root.textContent).toContain("角色名册还没准备好");
    expect(root.querySelector('[data-role="roster-empty"]')).toBeTruthy();
  });

  it("写入失败时给出提示，不假装成功", async () => {
    const failing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => false,
    };
    const root = newRoot();
    await startApp(root, failing, OPTS);
    fillForm(root, "失败测试");
    await vi.waitFor(() => expect(root.textContent).toContain("保存失败"));
    expect(root.querySelector(".scene")).toBeNull();
  });
});

describe("S2 公会场景 v2 与视图切换（T-017）", () => {
  const stored = JSON.stringify({
    schemaVersion: 2,
    charId: "standard-r1c1",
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
    await startApp(root, await createStore(), OPTS);
    return root;
  }

  it("场景包含画布、HUD chip、摇杆容器、公告板热点；出生点 180,470、初始朝下帧 0、交互键隐藏", async () => {
    const root = await enterScene();
    expect(root.querySelector(".scene")).toBeTruthy();
    expect(root.querySelector(".scene__canvas")).toBeTruthy();
    expect(root.querySelector(".scene__chip")?.textContent).toContain("小冒险家");
    expect(root.querySelector('[data-action="open-profile"]')).toBeTruthy();
    const joyIdle = root.querySelector(".joystick") as HTMLElement;
    expect(joyIdle).toBeTruthy();
    expect(joyIdle.classList.contains("is-idle")).toBe(true);
    expect(joyIdle.classList.contains("is-active")).toBe(false);
    expect(root.querySelector(".joystick__thumb")).toBeTruthy();
    expect(root.querySelector('[data-hotspot="board"]')).toBeTruthy();
    expect(root.querySelectorAll(".dpad__btn").length).toBe(0);
    const frame = root.querySelector(".scene__frame") as HTMLElement;
    expect(frame.dataset.pos).toBe("180,470");
    expect(frame.dataset.facing).toBe("down");
    expect(frame.dataset.frame).toBe("0");
    const action = root.querySelector(".scene__action") as HTMLButtonElement;
    expect(action.disabled).toBe(true);
    expect(action.getAttribute("aria-hidden")).toBe("true");
    expect((root.querySelector(".scene__hint") as HTMLElement).hidden).toBe(true);
  });

  it("键盘方向键：移动改坐标与朝向/帧 data；松开停止并回帧 0；一直按不越界", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    try {
      const root = await enterScene();
      const frame = root.querySelector(".scene__frame") as HTMLElement;
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      vi.advanceTimersByTime(250);
      expect(frame.dataset.facing).toBe("up");
      const moved1 = (frame.dataset.pos || "").split(",").map(Number);
      expect(moved1[1]).toBeLessThan(470);
      expect(moved1[0]).toBe(180);
      // 移动中帧号随时间变化（走到非 0 帧）
      expect(["1", "2"]).toContain(frame.dataset.frame);

      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
      expect(frame.dataset.frame).toBe("0");
      const stopped = frame.dataset.pos;
      vi.advanceTimersByTime(500);
      expect(frame.dataset.pos).toBe(stopped);

      // 一直按左键不会越出可走范围左边界
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
      vi.advanceTimersByTime(5000);
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
      expect((frame.dataset.pos || "").split(",")[0]).toBe("20");
      expect(frame.dataset.facing).toBe("side");
      expect(frame.dataset.flip).toBe("1");
    } finally {
      vi.useRealTimers();
    }
  });

  it("虚拟摇杆：左半屏 pointerdown 落点即圆心，拖动走位并转向，松开停止", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    try {
      const root = await enterScene();
      const main = root.querySelector(".scene") as HTMLElement;
      const frame = root.querySelector(".scene__frame") as HTMLElement;

      // 右半屏落点无效
      main.dispatchEvent(new MouseEvent("pointerdown", { clientX: 800, clientY: 600, bubbles: true, cancelable: true }));
      expect(root.querySelector(".joystick")?.classList.contains("is-active")).toBe(false);

      main.dispatchEvent(new MouseEvent("pointerdown", { clientX: 80, clientY: 600, bubbles: true, cancelable: true }));
      const joy = root.querySelector(".joystick") as HTMLElement;
      expect(joy.classList.contains("is-active")).toBe(true);
      expect(joy.classList.contains("is-idle")).toBe(false);
      expect(joy.style.left).toBe("80px");
      expect(joy.style.top).toBe("600px");
      expect(joy.getAttribute("aria-hidden")).toBe("false");

      // 死区内轻微拖动：不动
      main.dispatchEvent(new MouseEvent("pointermove", { clientX: 83, clientY: 600, bubbles: true }));
      vi.advanceTimersByTime(300);
      expect(frame.dataset.pos).toBe("180,470");

      // 向右拖 30px（> 6.4 死区）→ 向右走 + side 朝向
      main.dispatchEvent(new MouseEvent("pointermove", { clientX: 110, clientY: 600, bubbles: true }));
      vi.advanceTimersByTime(500);
      const moved = (frame.dataset.pos || "").split(",").map(Number);
      expect(moved[0]).toBeGreaterThan(180);
      expect(moved[1]).toBe(470);
      expect(frame.dataset.facing).toBe("side");
      expect(frame.dataset.flip).toBe("0");

      // T-027：半径内（dx=30）底盘不动；超出半径（dx=60）拇指夹紧 32、底盘跟随 28，拇指绝对位置在手指下。
      const base = root.querySelector(".joystick__base") as HTMLElement;
      const thumb = root.querySelector(".joystick__thumb") as HTMLElement;
      expect(base.style.transform).toBe("");
      main.dispatchEvent(new MouseEvent("pointermove", { clientX: 140, clientY: 600, bubbles: true }));
      expect(thumb.style.transform).toMatch(/^translate\(32px(, ?0px)?\)$/);
      expect(base.style.transform).toMatch(/^translate\(28px(, ?0px)?\)$/);
      vi.advanceTimersByTime(200);
      expect((frame.dataset.pos || "").split(",").map(Number)[0]).toBeGreaterThan(moved[0]);

      // 回到半径内 dx=20：底盘回到原位。
      main.dispatchEvent(new MouseEvent("pointermove", { clientX: 100, clientY: 600, bubbles: true }));
      expect(thumb.style.transform).toMatch(/^translate\(20px(, ?0px)?\)$/);
      expect(base.style.transform).toBe("");

      main.dispatchEvent(new MouseEvent("pointerup", { clientX: 100, clientY: 600, bubbles: true }));
      expect(joy.classList.contains("is-active")).toBe(false);
      expect(joy.classList.contains("is-idle")).toBe(true);
      expect(joy.style.left).toBe("");
      expect(joy.style.top).toBe("");
      expect(joy.getAttribute("aria-hidden")).toBe("true");
      expect(base.style.transform).toBe("");
      expect(thumb.style.transform).toMatch(/^translate\(0px(, ?0px)?\)$/);
      const posAfter = frame.dataset.pos;
      vi.advanceTimersByTime(400);
      expect(frame.dataset.pos).toBe(posAfter);
    } finally {
      vi.useRealTimers();
    }
  });

  it("靠近公告板：交互键出现/可点并进入任务大厅；远离时隐藏", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    let root: HTMLElement;
    try {
      root = await enterScene();
      const action = root.querySelector(".scene__action") as HTMLButtonElement;
      expect(action.disabled).toBe(true);
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      vi.advanceTimersByTime(3000);
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
      const frame = root.querySelector(".scene__frame") as HTMLElement;
      expect(frame.dataset.pos).toBe("180,240");
      expect(action.disabled).toBe(false);
      expect(action.dataset.near).toBe("1");
      expect(action.getAttribute("aria-hidden")).toBe("false");
      const boardHint = root.querySelector(".scene__hint") as HTMLElement;
      expect(boardHint.hidden).toBe(false);
      expect(boardHint.dataset.target).toBe("board");
      expect(boardHint.classList.contains("scene__hint--board")).toBe(true);
      expect(boardHint.parentElement?.classList.contains("scene__frame")).toBe(true);
      expect(parseFloat(boardHint.style.left)).toBeCloseTo(50, 2);
      expect(parseFloat(boardHint.style.top)).toBeCloseTo(14.063, 2);
    } finally {
      vi.useRealTimers();
    }
    const action = root.querySelector(".scene__action") as HTMLButtonElement;
    action.click();
    expect(root.querySelector(".scene")).toBeNull();
    expect(root.querySelector('[data-view="board"]')).toBeTruthy();
  });

  it("点公告板热点进入任务大厅列表（T-025 仅置顶征集），可看详情，返回后回场景且位置重置", async () => {
    const root = await enterScene();
    (root.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    expect(root.textContent).toContain("任务公告栏");
    expect(root.querySelector(".scene")).toBeNull();
    expect(root.querySelector('[data-view="board"]')).toBeTruthy();
    expect(root.querySelectorAll(".quest-card").length).toBe(1);
    expect(root.querySelector(".quest-card--pinned")).toBeTruthy();
    expect(root.querySelectorAll(".board__tab").length).toBe(2);
    expect(root.querySelector("[data-filter]")).toBeNull();

    (root.querySelector(".quest-card--pinned") as HTMLButtonElement).click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.screen).toBe("detail");
    expect(root.querySelector(".quest-detail")).toBeTruthy();
    (root.querySelector('[data-action="back-list"]') as HTMLButtonElement).click();
    expect(root.querySelectorAll(".quest-card").length).toBe(1);

    (root.querySelector('[data-action="back"]') as HTMLButtonElement).click();
    expect(root.querySelector('[data-view="hall"]')).toBeTruthy();
    expect(root.querySelector(".scene__frame")?.getAttribute("data-pos")).toBe("180,470");
  });

  it("素材缺失（jsdom 无图片加载 / 名册无图）时场景仍正常渲染不抛错", async () => {
    const root = await enterScene();
    expect(root.querySelector(".scene__frame")).toBeTruthy();
    expect(root.textContent).toContain("小冒险家");
  });

  it("大厅发布任务（T-006）：填表提交后回列表筛「我发布的」首卡为我发布，重启后仍在，events 记 quest_published", async () => {
    localStorage.removeItem("guild:v1:quests");
    localStorage.removeItem("guild:v1:accepted");
    localStorage.removeItem("guild:v1:events");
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
    await vi.waitFor(() => {
      const raw = localStorage.getItem("guild:v1:events");
      expect(raw).toBeTruthy();
      expect(raw).toContain("quest_published");
      expect(raw).not.toContain("会发光的门牌");
      expect(raw).not.toContain("小冒险家");
    });

    // 重启 app（等价于刷新）后任务还在
    const root2 = newRoot();
    await startApp(root2, await createStore(), OPTS);
    (root2.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    await vi.waitFor(() => {
      expect(root2.querySelectorAll(".quest-card:not(.quest-card--pinned)").length).toBe(1);
    });
    expect(root2.querySelector(".quest-card:not(.quest-card--pinned)")?.textContent).toContain("会发光的门牌");
    localStorage.removeItem("guild:v1:quests");
    localStorage.removeItem("guild:v1:events");
  });

  it("个人面板与接取指引（T-022）：大厅 chip/按钮进面板显示资料/成长/空态；接取任务不再写本地记录，重启后仍无接取记录", async () => {
    localStorage.removeItem("guild:v1:quests");
    localStorage.removeItem("guild:v1:accepted");
    localStorage.removeItem("guild:v1:events");
    const root = await enterScene();

    const openProfile = root.querySelector(".scene__chip") as HTMLButtonElement;
    expect(openProfile).toBeTruthy();
    openProfile.click();
    expect(root.querySelector('[data-view="profile"]')).toBeTruthy();
    expect(root.textContent).toContain("个人面板");
    expect(root.textContent).toContain("小冒险家");
    expect(root.textContent).toContain("人类 · 男 · 短发 · 布衣 · 剑士");
    expect(root.textContent).toContain("冒险等级 Lv.1 · 见习");
    expect(root.textContent).toContain("我发布的 0 条");
    expect(root.textContent).toContain("我的求接 0 条（已提交 0）");
    expect(root.textContent).toContain("还没有发布过委托");
    expect(root.textContent).toContain("还没有发布过求接帖");
    expect(root.querySelector('[data-role="disclosure"]')).toBeNull();
    expect(root.querySelector(".profile-disclosure")?.textContent).toContain("不会同步给其他人");
    expect(root.textContent).not.toContain("本地统计");

    (root.querySelector('[data-action="back"]') as HTMLButtonElement).click();
    expect(root.querySelector('[data-view="hall"]')).toBeTruthy();

    (root.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    expect(root.querySelectorAll(".quest-card").length).toBe(1);
    expect(root.querySelector(".quest-card--pinned")).toBeTruthy();
    (root.querySelector('[data-quest-id="pinned-recruit"]') as HTMLButtonElement).click();
    const accept = root.querySelector('[data-action="accept"]') as HTMLButtonElement;
    expect(accept.textContent).toBe("发布求接帖");
    accept.click();
    // 求接改为独立表单屏（P0）：不再直接唤起发布页，也不写旧 accepted；表单默认值可编辑
    expect(root.querySelector('[data-form="intent"]')).toBeTruthy();
    expect(root.querySelector('[data-action="intent-submit"]')).toBeTruthy();
    expect(localStorage.getItem("guild:v1:accepted")).toBeNull();
    expect(localStorage.getItem("guild:v1:quests")).toBeNull();

    // 返回列表：我的委托仍为空，空态保留
    (root.querySelector('[data-action="close-board"]') as HTMLButtonElement).click();
    expect(root.querySelector(".scene")).toBeTruthy();
    (root.querySelector('[data-hotspot="board"]') as HTMLButtonElement).click();
    await vi.waitFor(() => expect(root.querySelector(".board")).toBeTruthy());
    (root.querySelector('[data-tab="mine"]') as HTMLButtonElement).click();
    expect((root.querySelector('[data-view="board"]') as HTMLElement).dataset.count).toBe("0");
    expect(root.querySelector('[data-role="accept-guide"]')).toBeNull();
    expect(root.querySelector(".board__empty")?.textContent).toContain("还没有发布过委托");

    await vi.waitFor(() => {
      const raw = localStorage.getItem("guild:v1:events") || "";
      expect(raw).toContain("board_opened");
      expect(raw).toContain("profile_opened");
      expect(raw).not.toContain("quest_accepted");
      expect(raw).not.toContain("小冒险家");
      expect(raw).not.toContain("quest_accepted");
    });

    // 重启 app（等价刷新）：仍无接取记录，个人面板计数为 0
    const root2 = newRoot();
    await startApp(root2, await createStore(), OPTS);
    (root2.querySelector(".scene__profile") as HTMLButtonElement).click();
    await vi.waitFor(() => {
      expect(root2.textContent).toContain("我发布的 0 条");
      expect(root2.textContent).toContain("我的求接 0 条（已提交 0）");
    });
    expect(root2.textContent).toContain("冒险等级 Lv.1 · 见习");
    expect(root2.textContent).toContain("还没有发布过求接帖");
    localStorage.removeItem("guild:v1:accepted");
    localStorage.removeItem("guild:v1:events");
  });
});

describe("大厅舞台底座与摇杆常驻样式（T-020 / D-030）", () => {
  it("样式：.scene 暖深棕渐变底座 + frame 底座压条；.joystick 常驻淡显（is-idle）落指加深（is-active），左下安全区定位", () => {
    const css = readFileSync(resolve(__dirname, "../src/style.css"), "utf8");
    const sceneBlock = css.slice(css.indexOf("\n.scene {"), css.indexOf("\n.scene__frame {"));
    expect(sceneBlock).toContain("background-color: hsl(15 25% 12%)");
    expect(sceneBlock).toContain("repeating-linear-gradient(0deg, hsl(16 26% 15%) 0 8px");
    expect(sceneBlock).not.toContain("linear-gradient(180deg");
    expect(sceneBlock).not.toContain("--bg");
    const frameBlock = css.slice(css.indexOf("\n.scene__frame {"), css.indexOf("\n.scene__canvas {"));
    expect(frameBlock).toContain("box-shadow: 0 6px 0 hsl(15 30% 20%)");
    const joyBlock = css.slice(css.indexOf("\n.joystick {"), css.indexOf("\n.joystick__base {"));
    expect(joyBlock).toContain("bottom: calc(34px + var(--xhs-bottom-safe))");
    expect(joyBlock).toContain("display: block");
    expect(joyBlock).toContain("opacity: 0.28");
    expect(joyBlock).not.toContain("display: none");
    expect(joyBlock).toContain(".joystick.is-idle");
    expect(joyBlock).toContain(".joystick.is-active");
    expect(joyBlock).toMatch(/\.joystick\.is-active \{\s*opacity: 1;/);
    // 交互键在右下并避让底部安全区
    const actionBlock = css.slice(css.indexOf("\n.scene__action {"), css.indexOf("\n.scene__action[aria-hidden"));
    expect(actionBlock).toContain("right: 22px");
    expect(actionBlock).toContain("calc(26px + var(--xhs-bottom-safe))");
    // T-027：提示胶囊锚定目标上方（默认 top/translate，JS 写 left/top），不再固定在底部中央。
    const hintBlock = css.slice(css.indexOf("\n.scene__hint {"), css.indexOf("\n.scene__hint[hidden]"));
    expect(hintBlock).toContain("transform: translate(-50%, -100%)");
    expect(hintBlock).toContain("top: 10%");
    expect(hintBlock).not.toContain("bottom: 24%");
    expect(sceneBlock).toContain("touch-action: none");
  });

  it("WebView 61 兼容：无 inset/min/gap 硬依赖，安全区有基础值 + env 分层升级，旧内核有宽度与间距回退", () => {
    const css = readFileSync(resolve(__dirname, "../src/style.css"), "utf8");
    expect(css).not.toContain("inset:");
    expect(css).toContain("--xhs-top-safe: 56px;");
    expect(css).toContain("--xhs-bottom-safe: 0px;");
    expect(css).toContain("@supports (padding-top: env(safe-area-inset-top))");
    expect(css).toContain("--xhs-top-safe: calc(env(safe-area-inset-top, 0px) + 56px)");
    expect(css).toContain("--xhs-bottom-safe: env(safe-area-inset-bottom, 0px)");
    expect(css).toContain("@supports (padding-top: constant(safe-area-inset-top))");
    expect(css).toContain("@supports not (aspect-ratio: 1 / 1)");
    expect(css).toContain("@supports not (width: min(1px, 2px))");
    expect(css).toContain("@supports not (row-gap: 1px)");
    // 入场页 360x640 回退宽度：按视口减安全区乘比例，不会把底部按钮裁掉
    expect(css).toContain("width: calc((100vh - var(--xhs-top-safe) - var(--xhs-bottom-safe)) * 0.55102);");
    // 旧内核规则块在 @supports 内，不得裸写 min() 作为唯一宽度
    const fallbackBlock = css.slice(css.indexOf("@supports not (width: min(1px, 2px))"));
    expect(fallbackBlock).toContain(".waiting__bar");
    expect(fallbackBlock).toContain("width: 66%");
    expect(fallbackBlock).toContain("max-width: 240px");
    expect(fallbackBlock).toContain(".profile__panel");
    expect(fallbackBlock).toContain("width: 92vw");
    expect(fallbackBlock).toContain(".npc-dialog__card");
    expect(fallbackBlock).toContain("width: 48vw");
  });
});

describe("看板娘与离线对话（T-023）", () => {
  const stored = JSON.stringify({
    schemaVersion: 2,
    charId: "standard-r1c1",
    nickname: "小冒险家",
    gender: "male",
    race: "human",
    hair: "short",
    outfit: "tunic",
    job: "swordsman",
    createdAt: 1,
  });

  async function enter(events?: unknown[], quests?: unknown[], extra: AppOptions = {}): Promise<HTMLElement> {
    localStorage.setItem("guild:v1:profile", stored);
    if (events) localStorage.setItem("guild:v1:events", JSON.stringify(events));
    if (quests) localStorage.setItem("guild:v1:quests", JSON.stringify(quests));
    const root = newRoot();
    await startApp(root, await createStore(), { ...OPTS, ...extra });
    return root;
  }

  it("看板娘热点常驻；缺图纯 CSS 占位；点立绘开首次 intro，npc_talked 只记一次，Esc 关闭归还焦点", async () => {
    const root = await enter();
    const npc = root.querySelector('[data-hotspot="npc"]') as HTMLButtonElement;
    expect(npc).toBeTruthy();
    expect(npc.classList.contains("has-sprite")).toBe(false);
    expect(npc.querySelector(".scene__npc-figure")).toBeTruthy();
    expect(npc.querySelector(".scene__npc-label")?.textContent).toBe("看板娘");
    expect(npc.getAttribute("aria-label")).toBe("看板娘（交谈）");
    // 出生点不触发看板娘交互键
    expect((root.querySelector(".scene__action") as HTMLButtonElement).disabled).toBe(true);
    expect((root.querySelector(".scene__hint") as HTMLElement).hidden).toBe(true);

    npc.focus();
    npc.click();
    const dialog = root.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(root.querySelector(".npc-dialog__text")?.textContent).toContain("欢迎来到冒险者公会");
    expect(root.querySelector(".npc-dialog__portrait")?.classList.contains("is-fallback")).toBe(true);
    expect(root.querySelector(".npc-dialog__fallback-name")?.textContent).toBe("看板娘");
    expect(document.activeElement).toBe(root.querySelector(".npc-dialog__close"));

    await vi.waitFor(() => {
      const raw = JSON.parse(localStorage.getItem("guild:v1:events") || "[]") as Array<{ name: string }>;
      expect(raw.filter((e) => e.name === "npc_talked").length).toBe(1);
    });

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(root.querySelector(".npc-dialog")).toBeNull();
    expect(document.activeElement).toBe(npc);

    // 第二次打开：直接进 menu，不再写 npc_talked
    npc.click();
    expect(root.querySelectorAll(".npc-dialog__option").length).toBe(6);
    expect(root.querySelector('[data-action="npc-continue"]')).toBeNull();
    (root.querySelector(".npc-dialog__close") as HTMLButtonElement).click();
    await new Promise((r) => setTimeout(r, 0));
    const raw = JSON.parse(localStorage.getItem("guild:v1:events") || "[]") as Array<{ name: string }>;
    expect(raw.filter((e) => e.name === "npc_talked").length).toBe(1);
  });

  it("靠近看板娘：提示胶囊 + 单键「与看板娘交谈」，E 同口径打开对话；公告板区域仍显示公告板", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    let root: HTMLElement;
    const action = () => root.querySelector(".scene__action") as HTMLButtonElement;
    const hint = () => root.querySelector(".scene__hint") as HTMLElement;
    try {
      root = await enter();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
      vi.advanceTimersByTime(1500);
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft" }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" }));
      vi.advanceTimersByTime(500);
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowUp" }));
      const frame = root.querySelector(".scene__frame") as HTMLElement;
      expect(frame.dataset.pos).toBe("36,422");
      expect(action().disabled).toBe(false);
      expect(action().textContent).toBe("与看板娘交谈");
      expect(action().dataset.target).toBe("npc");
      expect(action().dataset.action).toBe("talk-npc");
      expect(hint().hidden).toBe(false);
      expect(hint().textContent).toBe("看板娘");
      expect(hint().dataset.target).toBe("npc");
      expect(hint().classList.contains("scene__hint--npc")).toBe(true);
      expect(hint().parentElement?.classList.contains("scene__frame")).toBe(true);
      expect(parseFloat(hint().style.left)).toBeCloseTo(15.556, 2);
      expect(parseFloat(hint().style.top)).toBeCloseTo(51.563, 2);

      window.dispatchEvent(new KeyboardEvent("keydown", { key: "e" }));
      expect(root.querySelector('[role="dialog"]')).toBeTruthy();
      expect(root.querySelector('[data-action="npc-continue"]')).toBeTruthy();
      (root.querySelector(".npc-dialog__close") as HTMLButtonElement).click();
      action().click();
      expect(root.querySelectorAll(".npc-dialog__option").length).toBe(6);

      // 对话打开时方向键不移动角色
      const before = frame.dataset.pos;
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
      vi.advanceTimersByTime(300);
      expect(frame.dataset.pos).toBe(before);
      window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowRight" }));
    } finally {
      vi.useRealTimers();
    }
  });

  it("对话选项「去公告板看看」：关闭浮层并进入公告栏；返回后仍回大厅", async () => {
    const root = await enter();
    (root.querySelector('[data-hotspot="npc"]') as HTMLButtonElement).click();
    (root.querySelector('[data-action="npc-continue"]') as HTMLButtonElement).click();
    (root.querySelector('[data-npc-option="board"]') as HTMLButtonElement).click();
    expect(root.querySelector(".npc-dialog")).toBeNull();
    expect(root.querySelector('[data-view="board"]')).toBeTruthy();
    expect(root.querySelectorAll(".quest-card").length).toBe(1);
    (root.querySelector('[data-action="back"]') as HTMLButtonElement).click();
    expect(root.querySelector(".scene")).toBeTruthy();
  });

  it("状态感知：本机已有发布（events / quests）时开场提示「我的委托」", async () => {
    const events = [
      { t: 1, name: "npc_talked" },
      { t: 2, name: "quest_published" },
    ];
    const root = await enter(events);
    (root.querySelector('[data-hotspot="npc"]') as HTMLButtonElement).click();
    expect(root.querySelector(".npc-dialog__text")?.textContent).toContain("你的委托在公告板「我的委托」");
    expect(root.querySelectorAll(".npc-dialog__option").length).toBe(6);

    // 仅有本机 quests（已对话过）也视为已有发布
    const quest = {
      id: "me-1",
      title: "我发布的任务",
      category: "code",
      description: "说明",
      rewardLabel: "一杯热可可",
      deliveryNote: "交付说明",
      publisher: "me",
      status: "open",
      acceptedBy: null,
      createdAt: 1,
    };
    const root2 = await enter([{ t: 1, name: "npc_talked" }], [quest]);
    (root2.querySelector('[data-hotspot="npc"]') as HTMLButtonElement).click();
    expect(root2.querySelector(".npc-dialog__text")?.textContent).toContain("你的委托在公告板「我的委托」");
  });

  it("真素材态（注入已加载图片）：站立热点 has-sprite、半身立绘入槽", async () => {
    const idle = document.createElement("img");
    const portrait = document.createElement("img");
    const npcStore: NpcStore = {
      get: (kind) => (kind === "idle" ? idle : kind === "portrait" ? portrait : null),
      name: () => "看板娘·艾琳",
      meta: () => null,
    };
    const root = await enter([], [], { npcStore });
    const npc = root.querySelector('[data-hotspot="npc"]') as HTMLButtonElement;
    expect(npc.classList.contains("has-sprite")).toBe(true);
    npc.click();
    expect(root.querySelector(".npc-dialog__name")?.textContent).toBe("看板娘 · 艾琳");
    const slot = root.querySelector(".npc-dialog__portrait") as HTMLElement;
    expect(slot.classList.contains("is-fallback")).toBe(false);
    expect(slot.contains(portrait)).toBe(true);
  });
});