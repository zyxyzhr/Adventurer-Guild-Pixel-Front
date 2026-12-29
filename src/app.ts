import {
  NICKNAME_MAX,
  createProfile,
  hasErrors,
  validateProfileInput,
  type CharacterProfile,
  type ProfileErrors,
} from "./domain/profile";
import { isQuest } from "./domain/quest";
import { appendEvent, loadEvents } from "./platform/events";
import { loadProfile, saveProfile } from "./state/profileStore";
import { loadStoredQuests } from "./state/questStore";
import type { KeyValueStore, StoreKind } from "./platform/storage";
import type { NpcStore } from "./render/npc";
import { applyP12Skin } from "./render/p12";
import {
  createSpriteStore,
  DEFAULT_CHAR_ID,
  dimsFromMeta,
  findRosterEntry,
  roster as defaultRoster,
  type RosterEntry,
  type SpriteStore,
} from "./render/roster";
import { drawRosterPortrait } from "./render/scene";
import { renderBoard, type BoardState } from "./views/board";
import { renderHallScene } from "./views/hall";
import { renderProfilePanel } from "./views/profile";

export interface AppContext {
  root: HTMLElement;
  store: KeyValueStore;
}

export interface AppOptions {
  /** 测试注入：角色名册（默认自动发现）；传 [] 可测空名册占位态。 */
  rosterList?: readonly RosterEntry[];
  /** 测试注入：精灵图片加载器。 */
  sprites?: SpriteStore;
  /** 测试注入：看板娘素材加载器。 */
  npcStore?: NpcStore;
  /** 测试开关：跳过待机/入场界面（生产默认必须展示）。 */
  skipWaiting?: boolean;
  /** 测试可调：待机进度时长（ms）；生产默认使用 renderWaiting 的 950ms。 */
  waitingDurationMs?: number;
}

/** 一次运行内的会话：记录当前视图的清理函数（场景视图要清定时器/监听）。 */
interface Session extends AppContext {
  leave: (() => void) | null;
  options: AppOptions;
  /** 本机是否已与看板娘对话过（首次打开写 npc_talked）。 */
  npcTalked: boolean;
  /** 本机是否已有发布（events quest_published 或 guild:v1:quests）。 */
  hasPublished: boolean;
  /** 完成创建后直接打开发布表单（品牌页「发布委托」）。 */
  pendingPublish: boolean;
}

type FormErrors = ProfileErrors & { form?: string };

const ERROR_KEYS = ["nickname", "charId", "form"] as const;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function errorSlot(name: string): HTMLElement {
  const node = el("p", "err");
  node.dataset.err = name;
  return node;
}

function storageNotice(kind: StoreKind): string | null {
  if (kind === "memory") return "当前环境不支持本地保存，角色只在本次会话有效。";
  if (kind === "dev-browser") return "开发模式：数据保存在浏览器本地存储（真机以小红书容器为准）。";
  return null;
}

export async function startApp(root: HTMLElement, store: KeyValueStore, options: AppOptions = {}): Promise<void> {
  root.textContent = "";
  const session: Session = {
    root,
    store,
    leave: null,
    options,
    npcTalked: false,
    hasPublished: false,
    pendingPublish: false,
  };
  applyP12Skin();
  // T-017：旧存档无 charId 时由 upgradeProfile 运行时映射默认角色。
  // T-023：同时读取本机 events / quests 作为看板娘开场状态（只读）。
  const [profile, events, quests] = await Promise.all([
    loadProfile(store),
    loadEvents(store),
    loadStoredQuests(store),
  ]);
  session.npcTalked = events.some((e) => e.name === "npc_talked");
  session.hasPublished =
    events.some((e) => e.name === "quest_published") ||
    (Array.isArray(quests) && quests.filter(isQuest).some((q) => q.publisher === "me"));
  if (profile) {
    // 老用户直接进大厅，不再等入场界面。
    showHall(session, profile);
    return;
  }
  if (options.skipWaiting) renderCreate(session);
  else renderBrand(session);
}

/** 首次进入：品牌入口 + 艾琳欢迎 + 快速创建入口（测试 skipWaiting 可绕过）。 */
function renderBrand(ctx: Session): void {
  const { root } = ctx;
  root.textContent = "";
  const main = el("main", "screen brand");
  main.dataset.view = "brand";
  const panel = el("section", "brand__panel");
  const crest = el("div", "brand__crest");
  crest.setAttribute("aria-hidden", "true");
  panel.appendChild(crest);
  panel.appendChild(el("p", "brand__eyebrow", "冒险者公会"));
  panel.appendChild(el("h1", "brand__title", "冒险者公会 · 像素委托卡"));
  panel.appendChild(el("p", "brand__tagline", "创建像素角色，生成专属委托卡"));
  panel.appendChild(
    el(
      "p",
      "brand__text",
      "离线纯前端小工具：选角色、写委托、生成卡片，再到小红书笔记里分享。不需要登录，数据只保存在本机。",
    ),
  );
  const erin = el("p", "brand__erin");
  erin.appendChild(el("b", "", "看板娘艾琳："));
  erin.appendChild(
    document.createTextNode("欢迎来到冒险者公会！可以发布委托、成为冒险者，或者先逛逛大厅。"),
  );
  panel.appendChild(erin);

  const actions = el("div", "brand__actions");
  const become = el("button", "primary", "成为冒险者");
  become.type = "button";
  become.dataset.action = "brand-create";
  become.addEventListener("click", () => renderCreate(ctx));
  actions.appendChild(become);

  const publish = el("button", "secondary", "发布委托");
  publish.type = "button";
  publish.dataset.action = "brand-publish";
  publish.addEventListener("click", () => {
    ctx.pendingPublish = true;
    renderCreate(ctx);
  });
  actions.appendChild(publish);

  const browse = el("button", "secondary", "先逛逛");
  browse.type = "button";
  browse.dataset.action = "brand-browse";
  browse.addEventListener("click", () => renderCreate(ctx));
  actions.appendChild(browse);
  panel.appendChild(actions);
  panel.appendChild(
    el("p", "brand__note", "发布委托需要先创建像素角色；创建完成后会直接进入大厅或发布表单。"),
  );
  main.appendChild(panel);
  root.appendChild(main);
}

/** 重新读取本机状态（返回大厅时刷新；只读，不回退已置位的标记）。 */
async function refreshHallStatus(session: Session): Promise<void> {
  try {
    const [events, quests] = await Promise.all([
      loadEvents(session.store),
      loadStoredQuests(session.store),
    ]);
    if (events.some((e) => e.name === "npc_talked")) session.npcTalked = true;
    if (
      events.some((e) => e.name === "quest_published") ||
      (Array.isArray(quests) && quests.filter(isQuest).some((q) => q.publisher === "me"))
    ) {
      session.hasPublished = true;
    }
  } catch {
    // 只读状态失败不影响大厅。
  }
}

function renderCreate(ctx: Session): void {
  const { root, store } = ctx;
  root.textContent = "";

  const list = ctx.options.rosterList || defaultRoster();
  const main = el("main", "screen create");
  const head = el("header", "screen__head");
  head.appendChild(el("p", "eyebrow", "冒险者公会"));
  head.appendChild(el("h1", "screen__title", "创建你的冒险者"));
  head.appendChild(el("p", "screen__tagline", "创建像素角色，生成专属委托卡"));
  main.appendChild(head);

  if (list.length === 0) {
    const empty = el("div", "roster-empty");
    empty.dataset.role = "roster-empty";
    empty.appendChild(el("p", "roster-empty__title", "角色名册还没准备好"));
    empty.appendChild(el("p", "roster-empty__text", "请稍后再试；大厅与任务功能不受影响。"));
    main.appendChild(empty);
    root.appendChild(main);
    return;
  }

  const NICK_POOL = ["小冒险家", "像素旅人", "公会新星", "栗子骑士", "星灯法师", "林间弓手"];
  let selected: RosterEntry =
    list[Math.floor(Math.random() * list.length)] || findRosterEntry(list, DEFAULT_CHAR_ID) || list[0];

  let sprites: SpriteStore;
  if (ctx.options.sprites) {
    sprites = ctx.options.sprites;
  } else {
    const store_ = createSpriteStore({ onReady: () => refreshAll() });
    sprites = store_;
  }
  const preloadAll = (): void => {
    sprites.preload(
      list.reduce<string[]>((acc, e) => {
        if (e.frontUrl) acc.push(e.frontUrl);
        if (e.sheetUrl) acc.push(e.sheetUrl);
        return acc;
      }, []),
    );
  };

  const preview = el("div", "avatar");
  const canvas = document.createElement("canvas");
  canvas.className = "avatar__canvas";
  canvas.width = 80;
  canvas.height = 112;
  canvas.setAttribute("aria-label", "角色预览");
  preview.appendChild(canvas);
  main.appendChild(preview);

  const thumbs: Array<{ canvas: HTMLCanvasElement; entry: RosterEntry }> = [];

  function refreshAll(): void {
    drawRosterPortrait(canvas, draftProfile(), selected, sprites);
    thumbs.forEach(({ canvas: thumb, entry }) => {
      drawRosterPortrait(thumb, draftProfile(), entry, sprites);
    });
  }

  function draftProfile(): CharacterProfile {
    const dims = dimsFromMeta(selected.meta);
    return {
      schemaVersion: 2,
      charId: selected.id,
      nickname: "预览",
      ...dims,
      createdAt: 0,
    };
  }

  const form = el("form", "form create__form");
  form.setAttribute("novalidate", "");

  const nickField = el("label", "field");
  nickField.appendChild(el("span", "field__label", "昵称"));
  const input = el("input", "field__input");
  input.id = "nickname";
  input.name = "nickname";
  input.type = "text";
  input.maxLength = NICKNAME_MAX;
  input.autocomplete = "off";
  input.placeholder = "1–" + NICKNAME_MAX + " 个字";
  input.value = NICK_POOL[Math.floor(Math.random() * NICK_POOL.length)];
  nickField.appendChild(input);
  form.appendChild(nickField);
  form.appendChild(errorSlot("nickname"));
  input.addEventListener("input", () => {
    input.removeAttribute("aria-invalid");
    const slot = form.querySelector('[data-err="nickname"]');
    if (slot) slot.textContent = "";
  });

  const rosterField = el("div", "field field--roster");
  rosterField.appendChild(el("span", "field__label", "选择角色（可改）"));
  const grid = el("div", "roster");
  grid.setAttribute("role", "group");
  grid.setAttribute("aria-label", "角色名册");
  const cards: HTMLButtonElement[] = [];

  const selectCard = (entry: RosterEntry): void => {
    selected = entry;
    cards.forEach((card) => {
      const on = card.dataset.charId === entry.id;
      card.classList.toggle("is-on", on);
      card.setAttribute("aria-pressed", on ? "true" : "false");
    });
    drawRosterPortrait(canvas, draftProfile(), selected, sprites);
  };

  list.forEach((entry) => {
    const card = el("button", "roster__card");
    card.type = "button";
    card.dataset.charId = entry.id;
    const thumb = document.createElement("canvas");
    thumb.className = "roster__thumb";
    thumb.width = 80;
    thumb.height = 112;
    card.appendChild(thumb);
    card.appendChild(el("span", "roster__name", entry.name));
    const tagLine = entry.tags.length > 0 ? entry.tags.join(" · ") : "";
    if (tagLine) card.appendChild(el("span", "roster__tags", tagLine));
    card.addEventListener("click", () => {
      selectCard(entry);
    });
    cards.push(card);
    thumbs.push({ canvas: thumb, entry });
    grid.appendChild(card);
  });

  selectCard(selected);
  rosterField.appendChild(grid);
  form.appendChild(rosterField);
  form.appendChild(errorSlot("charId"));
  form.appendChild(errorSlot("form"));

  const submit = el("button", "primary create__submit", "进入公会");
  submit.type = "submit";
  form.appendChild(submit);

  const notice = storageNotice(store.kind);
  if (notice) form.appendChild(el("p", "notice", notice));

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const payload = {
      nickname: input.value,
      charId: selected.id,
      ...dimsFromMeta(selected.meta),
    };
    const errors: FormErrors = validateProfileInput(payload);
    paintErrors(form, errors);
    if (errors.nickname) {
      // T-025：未填姓名时把用户带回昵称栏并弹起键盘（不 preventScroll），高对比标错。
      input.setAttribute("aria-invalid", "true");
      try {
        input.focus();
      } catch {
        // 极简环境不支持 focus 时忽略
      }
      if (typeof input.scrollIntoView === "function") {
        try {
          input.scrollIntoView({ block: "center", behavior: "smooth" });
        } catch {
          // 极简环境不支持 scrollIntoView 时忽略
        }
      }
    } else if (input.getAttribute("aria-invalid") !== null) {
      input.removeAttribute("aria-invalid");
    }
    if (hasErrors(errors)) return;
    const profile = createProfile(payload);
    if (!profile) return;
    void persistAndEnter(ctx, profile, form);
  });

  preloadAll();
  refreshAll();
  main.appendChild(form);
  root.appendChild(main);
}

function paintErrors(form: HTMLFormElement, errors: FormErrors): void {
  ERROR_KEYS.forEach((key) => {
    const node = form.querySelector('[data-err="' + key + '"]');
    if (node) node.textContent = errors[key] || "";
  });
}

async function persistAndEnter(
  ctx: Session,
  profile: CharacterProfile,
  form: HTMLFormElement,
): Promise<void> {
  const saved = await saveProfile(ctx.store, profile);
  if (saved) {
    await appendEvent(ctx.store, "character_created");
    enterGuild(ctx, profile);
    return;
  }
  const errors: FormErrors = { form: "保存失败，请重试（若一直失败，可能是当前容器版本不支持本地存储）。" };
  paintErrors(form, errors);
}

/** 卸载当前视图（清掉场景视图的定时器与窗口监听）。 */
function clearView(session: Session): void {
  const leave = session.leave;
  session.leave = null;
  if (leave) {
    try {
      leave();
    } catch {
      // 清理失败不影响后续视图挂载。
    }
  }
}

/** 创建完成：直接进大厅；品牌页点了「发布委托」则直达发布表单，不再走入场等待。 */
function enterGuild(session: Session, profile: CharacterProfile): void {
  const pendingPublish = session.pendingPublish;
  session.pendingPublish = false;
  if (pendingPublish) {
    showBoard(session, profile, { screen: "publish" });
    return;
  }
  showHall(session, profile);
}

/** S2 公会场景 v2。 */
function showHall(session: Session, profile: CharacterProfile): void {
  clearView(session);
  void refreshHallStatus(session);
  session.leave = renderHallScene({
    root: session.root,
    profile,
    onOpenBoard: () => showBoard(session, profile),
    onOpenProfile: () => showProfile(session, profile),
    rosterList: session.options.rosterList,
    sprites: session.options.sprites,
    npcStore: session.options.npcStore,
    npcTalked: session.npcTalked,
    hasPublished: session.hasPublished,
    getNpcStatus: () => ({ talked: session.npcTalked, hasPublished: session.hasPublished }),
    onNpcTalked: () => {
      if (session.npcTalked) return;
      session.npcTalked = true;
      void appendEvent(session.store, "npc_talked");
    },
  });
}

/** S3 任务大厅（T-005）：列表 + 详情 + 发布 + 接取，返回回场景。 */
function showBoard(session: Session, profile: CharacterProfile, initial?: BoardState): void {
  clearView(session);
  void appendEvent(session.store, "board_opened");
  session.leave = renderBoard({
    root: session.root,
    profile,
    store: session.store,
    initial,
    onBack: () => showHall(session, profile),
  });
}

/** S5 个人面板（T-007）：只读展示，返回回场景。 */
function showProfile(session: Session, profile: CharacterProfile): void {
  clearView(session);
  void appendEvent(session.store, "profile_opened");
  let active = profile;
  session.leave = renderProfilePanel({
    root: session.root,
    profile,
    store: session.store,
    onProfileUpdated: (next) => {
      active = next;
    },
    onBack: () => showHall(session, active),
    rosterList: session.options.rosterList,
    sprites: session.options.sprites,
  });
}