// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  NPC_INTRO_TEXT,
  NPC_MENU_PROMPT,
  NPC_TOPICS,
  greetingText,
  openNpcDialog,
  replyText,
  topicLabel,
  type NpcDialogOptions,
} from "../src/views/npcDialog";

const FORBIDDEN = [
  "报酬",
  "接单",
  "其他用户",
  "信用评级",
  "平台",
  "市场",
  "登录",
  "云端",
  "审核",
  "已发布成功",
  "已通过审核",
];

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

interface Mounted {
  root: HTMLElement;
  opener: HTMLButtonElement;
  onClose: ReturnType<typeof vi.fn>;
  onOpenBoard: ReturnType<typeof vi.fn>;
  handle: ReturnType<typeof openNpcDialog>;
  dialog: HTMLElement;
  closeBtn: HTMLButtonElement;
}

function mount(over: Partial<NpcDialogOptions> = {}): Mounted {
  const root = newRoot();
  const opener = document.createElement("button");
  opener.type = "button";
  opener.textContent = "看板娘";
  root.appendChild(opener);
  opener.focus();
  const onClose = vi.fn();
  const onOpenBoard = vi.fn();
  const handle = openNpcDialog({
    root,
    portrait: () => null,
    firstTime: true,
    hasPublished: false,
    opener,
    onClose,
    onOpenBoard,
    ...over,
  });
  const dialog = root.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;
  const closeBtn = root.querySelector<HTMLButtonElement>(".npc-dialog__close") as HTMLButtonElement;
  return { root, opener, onClose, onOpenBoard, handle, dialog, closeBtn };
}

function clickOption(root: HTMLElement, id: string): void {
  (root.querySelector('[data-npc-option="' + id + '"]') as HTMLButtonElement).click();
}

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("看板娘离线对话（T-023）", () => {
  it("纯函数：6 个选项、首次 intro、状态感知开场、回复含小红书/评论区口径且无禁词", () => {
    expect(NPC_TOPICS.length).toBe(6);
    expect(NPC_TOPICS.map((t) => t.label)).toEqual([
      "如何发布委托？",
      "如何发布求接帖？",
      "我的委托与求接？",
      "去公告板看看",
      "公会规则与隐私",
      "暂时告辞",
    ]);
    expect(NPC_TOPICS.filter((t) => t.tier === "main").length).toBe(4);
    expect(NPC_TOPICS.filter((t) => t.tier === "minor").map((t) => t.id)).toEqual(["npc", "bye"]);
    expect(topicLabel("publish")).toBe("如何发布委托？");
    expect(topicLabel("missing" as never)).toBe("");
    expect(greetingText(true, false)).toBe(NPC_INTRO_TEXT);
    expect(greetingText(true, true)).not.toContain(NPC_INTRO_TEXT);
    expect(greetingText(true, true)).toContain("你的委托在公告板「我的委托」");
    expect(greetingText(false, true)).toContain("你的委托在公告板「我的委托」");
    expect(greetingText(false, false)).toContain("要发布委托");
    expect(replyText("publish")).toContain("小红书发布页");
    expect(replyText("accept")).toContain("评论区");
    expect(replyText("accept")).toContain("发布求接帖");
    expect(replyText("mine")).toContain("我的委托");
    expect(replyText("npc")).toContain("看板娘艾琳");
    expect(replyText("npc")).toContain("不提供交易");
    expect(NPC_MENU_PROMPT).toBe("想聊点什么？");

    const all = [
      NPC_INTRO_TEXT,
      NPC_MENU_PROMPT,
      greetingText(false, true),
      greetingText(false, false),
      ...NPC_TOPICS.map((t) => t.label),
      ...NPC_TOPICS.map((t) => replyText(t.id)),
    ].join("\n");
    FORBIDDEN.forEach((word) => expect(all).not.toContain(word));
  });

  it("可访问性与首屏：role=dialog/aria-modal/aria-labelledby、打开聚焦关闭按钮、缺图 CSS 占位", () => {
    const m = mount();
    expect(m.dialog.getAttribute("aria-modal")).toBe("true");
    expect(m.dialog.getAttribute("aria-labelledby")).toBe("npc-dialog-name");
    expect(m.root.querySelector("#npc-dialog-name")?.textContent).toBe("看板娘 · 艾琳");
    expect(m.root.querySelector(".npc-dialog__card-name")?.textContent).toBe("艾琳");
    expect(m.root.querySelector(".npc-dialog__card-sub")?.textContent).toBe("公会看板娘");
    expect(m.root.querySelector(".npc-dialog__more")?.textContent).toBe("▼");
    expect(m.closeBtn.getAttribute("aria-label")).toBe("关闭对话");
    expect(document.activeElement).toBe(m.closeBtn);
    expect(m.root.querySelector(".npc-dialog__portrait")?.classList.contains("is-fallback")).toBe(true);
    expect(m.root.querySelector(".npc-dialog__fallback-name")?.textContent).toBe("看板娘");
    expect(m.root.querySelector(".npc-dialog__text")?.textContent).toBe(NPC_INTRO_TEXT);
    expect(m.root.querySelector('[data-action="npc-continue"]')?.textContent).toBe("继续");
    expect(m.root.querySelectorAll(".npc-dialog__option").length).toBe(0);
  });

  it("状态机 intro → menu → reply → menu；选项回复与返回，再见关闭", () => {
    const m = mount();
    (m.root.querySelector('[data-action="npc-continue"]') as HTMLButtonElement).click();
    expect(m.root.querySelectorAll(".npc-dialog__option").length).toBe(6);
    expect(m.root.querySelectorAll(".npc-dialog__option--main").length).toBe(4);
    expect(m.root.querySelectorAll(".npc-dialog__option--minor").length).toBe(2);
    expect(m.root.querySelector(".npc-dialog__text")?.textContent).toContain("要发布委托");
    expect(document.activeElement).toBe(m.root.querySelector('[data-npc-option="publish"]'));

    clickOption(m.root, "publish");
    expect(m.root.querySelector(".npc-dialog__text")?.textContent).toContain("小红书发布页");
    expect(m.root.querySelector("[data-npc-option]")).toBeNull();
    expect(m.root.querySelector('[data-action="npc-back"]')?.textContent).toBe("返回话题");

    (m.root.querySelector('[data-action="npc-back"]') as HTMLButtonElement).click();
    expect(m.root.querySelectorAll(".npc-dialog__option").length).toBe(6);
    clickOption(m.root, "npc");
    expect(m.root.querySelector(".npc-dialog__text")?.textContent).toContain("看板娘艾琳");
    (m.root.querySelector('[data-action="npc-back"]') as HTMLButtonElement).click();

    clickOption(m.root, "bye");
    expect(m.root.querySelector(".npc-dialog")).toBeNull();
    expect(m.onClose).toHaveBeenCalledTimes(1);
    expect(m.onOpenBoard).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(m.opener);
  });

  it("非首次直接进 menu；hasPublished 开场提示我的委托；meta 名字可覆盖", () => {
    const m = mount({ firstTime: false, hasPublished: true, npcName: "看板娘·小艾" });
    expect(m.root.querySelector(".npc-dialog__name")?.textContent).toBe("看板娘 · 小艾");
    expect(m.root.querySelectorAll(".npc-dialog__option").length).toBe(6);
    expect(m.root.querySelector(".npc-dialog__text")?.textContent).toContain("你的委托在公告板「我的委托」");
    expect(m.root.querySelector('[data-action="npc-continue"]')).toBeNull();
  });

  it("Esc 关闭并归还焦点；关闭按钮与点遮罩也能关闭；重复关闭只回调一次", () => {
    const m = mount();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(m.root.querySelector(".npc-dialog")).toBeNull();
    expect(m.onClose).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(m.opener);
    m.handle.close();
    expect(m.onClose).toHaveBeenCalledTimes(1);

    const m2 = mount();
    m2.closeBtn.click();
    expect(m2.root.querySelector(".npc-dialog")).toBeNull();
    expect(m2.onClose).toHaveBeenCalledTimes(1);

    const m3 = mount();
    const overlay = m3.root.querySelector(".npc-dialog") as HTMLElement;
    overlay.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(m3.root.querySelector(".npc-dialog")).toBeNull();
    expect(m3.onClose).toHaveBeenCalledTimes(1);
  });

  it("去公告板看看：先关闭对话再调用 onOpenBoard", () => {
    const order: string[] = [];
    const root = newRoot();
    const opener = document.createElement("button");
    root.appendChild(opener);
    openNpcDialog({
      root,
      portrait: () => null,
      firstTime: false,
      hasPublished: false,
      opener,
      onClose: () => order.push("close"),
      onOpenBoard: () => order.push("board"),
    });
    clickOption(root, "board");
    expect(order).toEqual(["close", "board"]);
    expect(root.querySelector(".npc-dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("半身立绘：已加载图片直接入槽，refreshPortrait 可切换回占位", () => {
    const img = document.createElement("img");
    let portrait: HTMLImageElement | null = null;
    const m = mount({
      portrait: () => portrait,
    });
    expect(m.root.querySelector(".npc-dialog__portrait")?.classList.contains("is-fallback")).toBe(true);
    portrait = img;
    m.handle.refreshPortrait();
    const slot = m.root.querySelector(".npc-dialog__portrait") as HTMLElement;
    expect(slot.classList.contains("is-fallback")).toBe(false);
    expect(slot.contains(img)).toBe(true);
    expect(img.className).toBe("npc-dialog__art");
    expect(img.getAttribute("alt")).toBe("");
    portrait = null;
    m.handle.refreshPortrait();
    expect(slot.classList.contains("is-fallback")).toBe(true);
    expect(slot.contains(img)).toBe(false);
  });

  it("T-029：16×16 多色像素图标（每项 ≥40 rect、≥2 色）；主 4 次 2 层级与 data-tier", () => {
    const m = mount({ firstTime: false });
    const options = Array.from(m.root.querySelectorAll<HTMLButtonElement>(".npc-dialog__option"));
    expect(options.map((b) => b.dataset.npcOption)).toEqual(["publish", "accept", "mine", "board", "npc", "bye"]);
    expect(options.map((b) => b.dataset.tier)).toEqual(["main", "main", "main", "main", "minor", "minor"]);
    options.forEach((btn) => {
      const svg = btn.querySelector(".npc-dialog__icon") as SVGSVGElement;
      expect(svg.getAttribute("viewBox")).toBe("0 0 16 16");
      const rects = Array.from(svg.querySelectorAll("rect"));
      expect(rects.length).toBeGreaterThanOrEqual(40);
      const colors = new Set(
        rects
          .map((r) => (r.getAttribute("class") || "").replace("npc-dialog__px npc-dialog__px--", ""))
          .filter((c) => c && c !== "npc-dialog__px"),
      );
      expect(colors.size).toBeGreaterThanOrEqual(2);
      expect(colors.size).toBeLessThanOrEqual(4);
    });
  });

  it("文案红线：源码不含 innerHTML / 禁用词，无网络/存储调用", () => {
    const source = readFileSync(resolve(__dirname, "../src/views/npcDialog.ts"), "utf8");
    FORBIDDEN.forEach((word) => expect(source).not.toContain(word));
    ["innerHTML", "fetch(", "XMLHttpRequest", "localStorage", "sessionStorage", "clipboard", "execCommand"].forEach(
      (word) => expect(source).not.toContain(word),
    );
    expect(source).not.toMatch(/https?:/);
  });
});