/**
 * 看板娘离线对话（T-023 / D-034）：RPG 视觉小说式底部浮层。
 * 状态机 closed → intro（首次）→ menu → reply；纯本地分支脚本，不接网络 / LLM / 自由文本输入。
 * 可访问性：role=dialog + aria-modal，打开聚焦关闭按钮，关闭归还焦点，Esc 关闭，触控目标 ≥44px。
 */

import { NPC_FALLBACK_NAME } from "../render/npc";
import { el } from "./dom";

export type NpcTopicId = "publish" | "accept" | "mine" | "npc" | "board" | "bye";
export type NpcScreen = "intro" | "menu" | "reply";

export interface NpcTopic {
  id: NpcTopicId;
  label: string;
}

export const NPC_TOPICS: readonly NpcTopic[] = [
  { id: "publish", label: "怎么发布悬赏？" },
  { id: "accept", label: "怎么接任务？" },
  { id: "mine", label: "我的委托在哪？" },
  { id: "npc", label: "看板娘是谁 / 征集说明" },
  { id: "board", label: "去公告板看看" },
  { id: "bye", label: "再见" },
];

export const NPC_INTRO_TEXT =
  "你好呀，我是公会看板娘艾琳。第一次来吗？我可以带你看看怎么发布悬赏、怎么接任务。";

export const NPC_MENU_PROMPT = "想聊点什么？";

const TOPIC_REPLIES: Record<NpcTopicId, string> = {
  publish:
    "点公告板里的「发布悬赏」，填好任务标题、分类和交付说明。提交后会自动跳到小红书发布页，带上这张任务卡片；等其他人看到笔记，就会在评论区联系你，和你商量接取。",
  accept:
    "在「悬赏任务」里点开想接的委托，点「接取任务」，会跳到小红书发布求接帖。想接请在小红书笔记的评论区和悬赏人联系、商量细节；站内不做接取。",
  mine: "点开公告板，切到「我的委托」Tab，就能看到你发布的任务。点进详情，还可以「再发一次到小红书」。",
  npc: "我是公会看板娘艾琳。公告板最上面那条「征集悬赏人和冒险者」正在征集悬赏人和冒险者，发布悬赏或发布求接帖都算参与哦。",
  board: "",
  bye: "",
};

export function greetingText(firstTime: boolean, hasPublished: boolean): string {
  if (firstTime) {
    return hasPublished
      ? NPC_INTRO_TEXT + "你的委托在公告板「我的委托」，随时可以回去看看。"
      : NPC_INTRO_TEXT;
  }
  if (hasPublished) return "欢迎回来！你的委托在公告板「我的委托」，想再发一次到小红书也可以点开看看。";
  return "你好呀，我是看板娘艾琳。要发布悬赏，还是先看看公告板？我也可以给你讲讲怎么接任务。";
}

export function topicLabel(id: NpcTopicId): string {
  const hit = NPC_TOPICS.filter((t) => t.id === id)[0];
  return hit ? hit.label : "";
}

export function replyText(id: NpcTopicId): string {
  return TOPIC_REPLIES[id] || "";
}

export interface NpcDialogOptions {
  root: HTMLElement;
  /** 名字条文本（默认 看板娘·艾琳，可由 meta 覆盖）。 */
  npcName?: string;
  /** 读取已加载的半身立绘；缺图返回 null → CSS 占位。 */
  portrait: () => HTMLImageElement | null;
  /** 首次对话：先显示 intro，再进 menu。 */
  firstTime: boolean;
  /** 本机已有发布：开口提示「我的委托」。 */
  hasPublished: boolean;
  /** 打开对话前的焦点元素；关闭时归还。 */
  opener?: HTMLElement | null;
  /** 关闭后的回调（清引用 / 重绘）。 */
  onClose?: () => void;
  /** 「去公告板看看」：先关闭对话，再调用。 */
  onOpenBoard: () => void;
}

export interface NpcDialogHandle {
  close(): void;
  refreshPortrait(): void;
  isOpen(): boolean;
}

export function openNpcDialog(options: NpcDialogOptions): NpcDialogHandle {
  const name = options.npcName || "看板娘·艾琳";
  const opener = options.opener || (document.activeElement as HTMLElement | null);
  let screen: NpcScreen = options.firstTime ? "intro" : "menu";
  let currentTopic: NpcTopicId | null = null;
  let closed = false;

  const overlay = el("div", "npc-dialog");
  overlay.dataset.role = "npc-dialog";
  const sheet = el("div", "npc-dialog__sheet");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", "npc-dialog-name");
  sheet.tabIndex = -1;

  const body = el("div", "npc-dialog__body");
  const portraitSlot = el("div", "npc-dialog__portrait");
  portraitSlot.setAttribute("aria-hidden", "true");
  const main = el("div", "npc-dialog__main");
  const head = el("header", "npc-dialog__head");
  const nameNode = el("span", "npc-dialog__name", name);
  nameNode.id = "npc-dialog-name";
  const closeBtn = el("button", "npc-dialog__close", "✕");
  closeBtn.type = "button";
  closeBtn.dataset.action = "close-npc-dialog";
  closeBtn.setAttribute("aria-label", "关闭对话");
  head.appendChild(nameNode);
  head.appendChild(closeBtn);
  main.appendChild(head);

  const scroll = el("div", "npc-dialog__scroll");
  scroll.dataset.role = "npc-dialog-body";
  main.appendChild(scroll);
  body.appendChild(portraitSlot);
  body.appendChild(main);
  sheet.appendChild(body);
  overlay.appendChild(sheet);

  function buildPlaceholder(): HTMLElement {
    const box = el("div", "npc-dialog__placeholder");
    box.appendChild(el("span", "npc-dialog__silhouette"));
    box.appendChild(el("span", "npc-dialog__fallback-name", NPC_FALLBACK_NAME));
    return box;
  }

  function refreshPortrait(): void {
    portraitSlot.textContent = "";
    const img = options.portrait();
    if (img) {
      portraitSlot.classList.remove("is-fallback");
      img.className = "npc-dialog__art";
      img.setAttribute("alt", "");
      portraitSlot.appendChild(img);
      return;
    }
    portraitSlot.classList.add("is-fallback");
    portraitSlot.appendChild(buildPlaceholder());
  }

  function focusFirstControl(): void {
    const first = scroll.querySelector<HTMLButtonElement>("button");
    if (first) first.focus();
  }

  function goMenu(): void {
    screen = "menu";
    currentTopic = null;
    render();
    focusFirstControl();
  }

  function openBoard(): void {
    close();
    options.onOpenBoard();
  }

  function choose(id: NpcTopicId): void {
    if (id === "bye") {
      close();
      return;
    }
    if (id === "board") {
      openBoard();
      return;
    }
    screen = "reply";
    currentTopic = id;
    render();
    focusFirstControl();
  }

  function render(): void {
    scroll.textContent = "";
    if (screen === "intro") {
      const text = el("p", "npc-dialog__text", greetingText(true, options.hasPublished));
      scroll.appendChild(text);
      const actions = el("div", "npc-dialog__actions");
      const next = el("button", "npc-dialog__btn npc-dialog__btn--primary", "继续");
      next.type = "button";
      next.dataset.action = "npc-continue";
      next.addEventListener("click", goMenu);
      actions.appendChild(next);
      scroll.appendChild(actions);
      return;
    }

    if (screen === "reply" && currentTopic) {
      const text = el("p", "npc-dialog__text", replyText(currentTopic));
      scroll.appendChild(text);
      const actions = el("div", "npc-dialog__actions");
      const back = el("button", "npc-dialog__btn npc-dialog__btn--primary", "返回话题");
      back.type = "button";
      back.dataset.action = "npc-back";
      back.addEventListener("click", goMenu);
      actions.appendChild(back);
      scroll.appendChild(actions);
      return;
    }

    scroll.appendChild(el("p", "npc-dialog__text", greetingText(false, options.hasPublished)));
    scroll.appendChild(el("p", "npc-dialog__prompt", NPC_MENU_PROMPT));
    const list = el("div", "npc-dialog__options");
    list.setAttribute("role", "group");
    list.setAttribute("aria-label", "对话选项");
    NPC_TOPICS.forEach((topic) => {
      const btn = el("button", "npc-dialog__option", topic.label);
      btn.type = "button";
      btn.dataset.npcOption = topic.id;
      if (topic.id === "bye" || topic.id === "board") btn.classList.add("npc-dialog__option--minor");
      btn.addEventListener("click", () => choose(topic.id));
      list.appendChild(btn);
    });
    scroll.appendChild(list);
  }

  function onKeyDown(ev: KeyboardEvent): void {
    if (ev.key === "Escape") {
      ev.preventDefault();
      close();
    }
  }

  function close(): void {
    if (closed) return;
    closed = true;
    window.removeEventListener("keydown", onKeyDown);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if (opener && typeof opener.focus === "function" && document.body.contains(opener)) {
      try {
        opener.focus();
      } catch {
        // 归还焦点失败不影响关闭。
      }
    }
    if (options.onClose) options.onClose();
  }

  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (ev) => {
    if (ev.target === overlay) close();
  });
  window.addEventListener("keydown", onKeyDown);

  refreshPortrait();
  render();
  options.root.appendChild(overlay);
  closeBtn.focus();

  return {
    close,
    refreshPortrait,
    isOpen: () => !closed,
  };
}
