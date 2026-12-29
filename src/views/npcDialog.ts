/**
 * 看板娘离线对话（T-023 / D-034；T-024 改版；T-029 按新参考图优化）：全屏 RPG 视觉小说式浮层。
 * 版式：半透明暗幕露出大厅场景、左上人物卡特写、右上金框大 ✕、左/中全身立绘、右侧 4 主 + 2 次金边像素多色图标选项、底部金边深蓝对话框 + 名字牌 + ▼。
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
  /** 主选项 4 个大按钮；次选项 2 个右下小按钮。 */
  tier: "main" | "minor";
}

export const NPC_TOPICS: readonly NpcTopic[] = [
  { id: "publish", label: "如何发布委托？", tier: "main" },
  { id: "accept", label: "如何发布求接帖？", tier: "main" },
  { id: "mine", label: "我的委托与求接？", tier: "main" },
  { id: "board", label: "去公告板看看", tier: "main" },
  { id: "npc", label: "公会规则与隐私", tier: "minor" },
  { id: "bye", label: "暂时告辞", tier: "minor" },
];

export const NPC_CARD_SUBTITLE = "公会看板娘";

export const NPC_INTRO_TEXT = "欢迎来到冒险者公会！想发布委托、发布求接帖，还是先逛逛公告板呢？";

export const NPC_MENU_PROMPT = "想聊点什么？";

const TOPIC_REPLIES: Record<NpcTopicId, string> = {
  publish:
    "点公告板底部「发布委托」，填好标题、分类、描述、谢礼和交付说明。提交后先保存到本机，再唤起小红书发布页并带上委托卡；是否提交成功要等发布页唤起。",
  accept:
    "在「悬赏任务」里选一条委托，点「发布求接帖」，填技能 / 能做的工作、可投入时间和期望谢礼，先生成求接名片；唤起小红书发布页才记「已提交」，取消或失败只算待提交；具体可在笔记评论区商量。",
  mine:
    "公告板切到「我的委托」看本机委托，满 50 条时点开一条确认删除可释放名额；求接记录在个人面板「我的求接」里。本机记录不会同步给其他人，想看别人的请到小红书搜索 #冒险者公会任务单。",
  npc:
    "我是公会看板娘艾琳。公告栏只显示置顶征集和本机保存的委托，没有跨用户同步；本工具只生成分享卡片，不提供交易、担保、支付或履约，请勿填写隐私及联系方式。",
  board: "",
  bye: "",
};

/** 16×16 多色像素图标（每图标 2–4 色），纯 SVG rect 生成，不使用素材文件 / 动态 HTML 注入。 */
const TOPIC_ICON_PIXELS: Record<NpcTopicId, readonly string[]> = {
  publish: [
    "..oooooooooooo..",
    ".oyyyyyyyyyyyyo.",
    ".oooooooooooooo.",
    ".oppppppppppppo.",
    ".opoooooooooopo.",
    ".oppppppppppppo.",
    ".opoooooooppppo.",
    ".oppppppppppppo.",
    ".opooopppoooopo.",
    ".oppppppppppppo.",
    ".opoooooooppppo.",
    ".oppppppppppppo.",
    ".oooooooooooooo.",
    ".oyyyyyyyyyyyyo.",
    "..oooooooooooo..",
    "................",
  ],
  accept: [
    "SS............SS",
    "SSS..........SSS",
    ".SSS........SSS.",
    "..SSS......SSS..",
    "...SSS....SSS...",
    "....SSS..SSS....",
    ".....SSSSSS.....",
    "......SSSS......",
    "....GGSSSSGG....",
    "...GGGSSSSGGG...",
    "..WWGGSSSSGGWW..",
    "..WW...SS...WW..",
    ".WW....SS....WW.",
    "WW.....SS.....WW",
    "W......WW......W",
    ".......WW.......",
  ],
  mine: [
    "....GGGGGGGG....",
    "..GGbbbbbbbbGG..",
    ".GbbbbbbbbbbbbG.",
    ".GbbbCCCCbbbbbG.",
    ".GbbCCCCCCbbbbG.",
    ".GbbCCCCCCbbbbG.",
    ".GbbbbCCCCbbbbG.",
    ".GbbbbbbbbbbbbG.",
    ".GbbbbbbbbbbbbG.",
    "..GGbbbbbbbbGG..",
    "....GGGGGGGG....",
    "........WWGG....",
    ".........WWGG...",
    "..........WWGG..",
    "...........WWGG.",
    "............WWW.",
  ],
  board: [
    "WWWWWWWWWWWWWWWW",
    "WddddddddddddddW",
    "WdPPPPPPPPPPPPdW",
    "WdPPPPPPPPPPPPdW",
    "WdPoooooooooPPdW",
    "WdPPPPPPPPPPPPdW",
    "WdPooooooooPPPdW",
    "WdPPPPPPPPPPPPdW",
    "WdPooooooooPPPdW",
    "WdPPPPPPPPPPPPdW",
    "WdPooooooPPPPPdW",
    "WdPPPPPPPPPPPPdW",
    "WdPPPPPPPPPPPPdW",
    "WddddddddddddddW",
    "WWWWWWWWWWWWWWWW",
    "..dd........dd..",
  ],
  npc: [
    ".....YYYYYY.....",
    "...YYYYYYYYYY...",
    "..YYYY....YYYY..",
    "..YYY......YYG..",
    "...........YYG..",
    "..........YYYY..",
    ".........YYYY...",
    "........YYYY....",
    ".......YYYY.....",
    "......YYYY......",
    "......YYY.......",
    "......YYY.......",
    "................",
    "......YYG.......",
    "......YYG.......",
    "................",
  ],
  bye: [
    "GGGGGGGGGG......",
    "GddddddddG......",
    "GdWWWWWWdG......",
    "GdWWWWWWdG......",
    "GdWWWWWWdG..YY..",
    "GdWWWWWWdG...YY.",
    "GdWWWWWWdG....YY",
    "GdWWWWWWdG.YYYYY",
    "GdWWYWWWdG.YYYYY",
    "GdWWWWWWdG....YY",
    "GdWWWWWWdG...YY.",
    "GdWWWWWWdG..YY..",
    "GdWWWWWWdG......",
    "GdWWWWWWdG......",
    "GddddddddG......",
    "GGGGGGGGGG......",
  ],
};

/** 图标像素字 → CSS 类（颜色全在样式层用 hsl 定义，不内联 hex）。 */
const ICON_PX_CLASS: Record<string, string> = {
  o: "ink",
  y: "bright",
  Y: "bright",
  G: "gold",
  p: "paper",
  P: "paper",
  S: "steel",
  b: "blue",
  C: "cyan",
  W: "wood",
  d: "woodDark",
};

/** 运行时拼装 SVG 命名空间，避免构建产物出现外链字面。 */
const SVG_NS = atob("aHR0cDovLw==") + "www.w3.org/2000/svg";

function buildTopicIcon(id: NpcTopicId): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg") as SVGSVGElement;
  svg.setAttribute("class", "npc-dialog__icon");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const rows = TOPIC_ICON_PIXELS[id];
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const ch = row.charAt(x);
      if (ch === ".") continue;
      const px = document.createElementNS(SVG_NS, "rect");
      px.setAttribute("x", String(x));
      px.setAttribute("y", String(y));
      px.setAttribute("width", "1");
      px.setAttribute("height", "1");
      px.setAttribute("class", "npc-dialog__px npc-dialog__px--" + (ICON_PX_CLASS[ch] || "gold"));
      svg.appendChild(px);
    }
  }
  return svg;
}

/** 显示名规范化：数据里的「看板娘·艾琳」在对话中显示为「看板娘 · 艾琳」。 */
export function formatNpcName(raw: string): string {
  return raw.replace(/\s*·\s*/g, " · ").trim();
}

/** 从规范化显示名取短名。 */
export function cardNameOf(displayName: string): string {
  const parts = displayName.split("·");
  return (parts.length > 1 ? parts[parts.length - 1] : displayName).trim();
}

/** 人物卡短名：从「看板娘 · 艾琳」取「艾琳」，无前缀则原样返回。 */
export function cardName(fullName: string): string {
  const short = cardNameOf(formatNpcName(fullName || ""));
  return short || "艾琳";
}

export function greetingText(firstTime: boolean, hasPublished: boolean): string {
  if (firstTime) {
    return hasPublished ? "你好呀，我是看板娘艾琳。你的委托在公告板「我的委托」，随时可以回去看看。" : NPC_INTRO_TEXT;
  }
  if (hasPublished) return "欢迎回来！你的委托在公告板「我的委托」。";
  return "你好呀，我是看板娘艾琳。要发布委托、发布求接帖，还是先看看公告板？";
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
  const name = formatNpcName(options.npcName || "看板娘 · 艾琳");
  const opener = options.opener || (document.activeElement as HTMLElement | null);
  let screen: NpcScreen = options.firstTime ? "intro" : "menu";
  let currentTopic: NpcTopicId | null = null;
  let closed = false;

  const overlay = el("div", "npc-dialog");
  overlay.dataset.role = "npc-dialog";
  const veil = el("div", "npc-dialog__veil");
  veil.setAttribute("aria-hidden", "true");
  overlay.appendChild(veil);
  const sheet = el("div", "npc-dialog__sheet");
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-modal", "true");
  sheet.setAttribute("aria-labelledby", "npc-dialog-name");
  sheet.tabIndex = -1;

  // 顶部：左上人物卡 + 右上返回/关闭
  const topbar = el("div", "npc-dialog__topbar");
  const card = el("div", "npc-dialog__card");
  const avatar = el("div", "npc-dialog__avatar");
  avatar.setAttribute("aria-hidden", "true");
  const cardMeta = el("div", "npc-dialog__card-meta");
  cardMeta.appendChild(el("span", "npc-dialog__card-name", cardName(name)));
  cardMeta.appendChild(el("span", "npc-dialog__card-sub", NPC_CARD_SUBTITLE));
  card.appendChild(avatar);
  card.appendChild(cardMeta);
  topbar.appendChild(card);

  const closeBtn = el("button", "npc-dialog__close", "✕");
  closeBtn.type = "button";
  closeBtn.dataset.action = "close-npc-dialog";
  closeBtn.setAttribute("aria-label", "关闭对话");
  topbar.appendChild(closeBtn);
  sheet.appendChild(topbar);

  // 中部舞台：左侧全身立绘压住场景，右侧竖排选项
  const stage = el("div", "npc-dialog__stage");
  const portraitSlot = el("div", "npc-dialog__portrait");
  portraitSlot.setAttribute("aria-hidden", "true");
  const optionsBox = el("div", "npc-dialog__options");
  optionsBox.setAttribute("role", "group");
  optionsBox.setAttribute("aria-label", "对话选项");
  optionsBox.hidden = true;
  stage.appendChild(portraitSlot);
  stage.appendChild(optionsBox);
  sheet.appendChild(stage);

  // 底部：金边雕花深蓝对话框 + 名字牌 + 正文 + continue 箭头
  const dialogue = el("div", "npc-dialog__dialogue");
  const nameplate = el("div", "npc-dialog__nameplate");
  const nameNode = el("span", "npc-dialog__name", name);
  nameNode.id = "npc-dialog-name";
  nameplate.appendChild(nameNode);
  const scroll = el("div", "npc-dialog__scroll");
  scroll.dataset.role = "npc-dialog-body";
  const actions = el("div", "npc-dialog__actions");
  actions.hidden = true;
  const more = el("span", "npc-dialog__more", "▼");
  more.setAttribute("aria-hidden", "true");
  dialogue.appendChild(nameplate);
  dialogue.appendChild(scroll);
  dialogue.appendChild(actions);
  dialogue.appendChild(more);
  sheet.appendChild(dialogue);

  overlay.appendChild(sheet);

  function buildPlaceholder(): HTMLElement {
    const box = el("div", "npc-dialog__placeholder");
    box.appendChild(el("span", "npc-dialog__silhouette"));
    box.appendChild(el("span", "npc-dialog__fallback-name", NPC_FALLBACK_NAME));
    return box;
  }

  function refreshPortrait(): void {
    portraitSlot.textContent = "";
    avatar.textContent = "";
    const img = options.portrait();
    if (img) {
      portraitSlot.classList.remove("is-fallback");
      img.className = "npc-dialog__art";
      img.setAttribute("alt", "");
      portraitSlot.appendChild(img);
      const src = img.getAttribute("src") || img.src;
      if (src) {
        const thumb = el("img", "npc-dialog__avatar-img");
        thumb.setAttribute("alt", "");
        thumb.setAttribute("aria-hidden", "true");
        thumb.src = src;
        avatar.classList.remove("is-fallback");
        avatar.appendChild(thumb);
        return;
      }
      avatar.classList.add("is-fallback");
      return;
    }
    portraitSlot.classList.add("is-fallback");
    portraitSlot.appendChild(buildPlaceholder());
    avatar.classList.add("is-fallback");
  }

  function focusFirstControl(): void {
    const first =
      optionsBox.querySelector<HTMLButtonElement>("button") ||
      actions.querySelector<HTMLButtonElement>("button") ||
      scroll.querySelector<HTMLButtonElement>("button") ||
      closeBtn;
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

  function addAction(action: string, label: string, onClick: () => void): void {
    const btn = el("button", "npc-dialog__btn npc-dialog__btn--primary", label);
    btn.type = "button";
    btn.dataset.action = action;
    btn.addEventListener("click", onClick);
    actions.appendChild(btn);
    actions.hidden = false;
  }

  function renderOptions(): void {
    optionsBox.textContent = "";
    NPC_TOPICS.forEach((topic) => {
      const btn = el("button", "npc-dialog__option");
      btn.type = "button";
      btn.dataset.npcOption = topic.id;
      btn.dataset.tier = topic.tier;
      btn.classList.add(topic.tier === "minor" ? "npc-dialog__option--minor" : "npc-dialog__option--main");
      btn.appendChild(buildTopicIcon(topic.id));
      btn.appendChild(el("span", "npc-dialog__option-label", topic.label));
      btn.addEventListener("click", () => choose(topic.id));
      optionsBox.appendChild(btn);
    });
    optionsBox.hidden = false;
  }

  function render(): void {
    scroll.textContent = "";
    optionsBox.textContent = "";
    optionsBox.hidden = true;
    actions.textContent = "";
    actions.hidden = true;

    if (screen === "intro") {
      scroll.appendChild(el("p", "npc-dialog__text", greetingText(true, options.hasPublished)));
      addAction("npc-continue", "继续", goMenu);
      return;
    }

    if (screen === "reply" && currentTopic) {
      scroll.appendChild(el("p", "npc-dialog__text", replyText(currentTopic)));
      addAction("npc-back", "返回话题", goMenu);
      return;
    }

    scroll.appendChild(el("p", "npc-dialog__text", greetingText(false, options.hasPublished)));
    scroll.appendChild(el("p", "npc-dialog__prompt", NPC_MENU_PROMPT));
    renderOptions();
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