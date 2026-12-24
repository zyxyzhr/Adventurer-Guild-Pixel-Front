import {
  GENDERS,
  HAIRS,
  JOBS,
  NICKNAME_MAX,
  OUTFITS,
  RACES,
  createProfile,
  hasErrors,
  validateProfileInput,
  type CharacterProfile,
  type GenderId,
  type HairId,
  type JobId,
  type OutfitId,
  type ProfileErrors,
  type RaceId,
} from "./domain/profile";
import { drawAvatar } from "./render/avatar";
import { appendEvent } from "./platform/events";
import { loadProfile, saveProfile } from "./state/profileStore";
import type { KeyValueStore, StoreKind } from "./platform/storage";
import { renderBoard } from "./views/board";
import { renderHallScene } from "./views/hall";
import { renderProfilePanel } from "./views/profile";

export interface AppContext {
  root: HTMLElement;
  store: KeyValueStore;
}

/** 一次运行内的会话：记录当前视图的清理函数（场景视图要清定时器/监听）。 */
interface Session extends AppContext {
  leave: (() => void) | null;
}

type FormErrors = ProfileErrors & { form?: string };
type DimKey = "gender" | "race" | "hair" | "outfit" | "job";

interface ChipOption {
  readonly id: string;
  readonly label: string;
  readonly hint: string;
}

interface Dimension {
  readonly key: DimKey;
  readonly title: string;
  readonly options: readonly ChipOption[];
}

const DIMENSIONS: readonly Dimension[] = [
  { key: "gender", title: "性别", options: GENDERS },
  { key: "race", title: "种族", options: RACES },
  { key: "hair", title: "发型", options: HAIRS },
  { key: "outfit", title: "服饰", options: OUTFITS },
  { key: "job", title: "职业（武器）", options: JOBS },
];

const ERROR_KEYS = ["nickname", "gender", "race", "hair", "outfit", "job", "form"] as const;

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

export async function startApp(root: HTMLElement, store: KeyValueStore): Promise<void> {
  root.textContent = "";
  const session: Session = { root, store, leave: null };
  const profile = await loadProfile(store);
  if (profile) showHall(session, profile);
  else renderCreate(session);
}

function renderCreate(ctx: Session): void {
  const { root, store } = ctx;
  root.textContent = "";

  const draft: Record<DimKey, string> = {
    gender: GENDERS[0].id,
    race: RACES[0].id,
    hair: HAIRS[0].id,
    outfit: OUTFITS[0].id,
    job: JOBS[0].id,
  };

  const main = el("main", "screen create");
  const head = el("header", "screen__head");
  head.appendChild(el("p", "eyebrow", "冒险者公会"));
  head.appendChild(el("h1", "screen__title", "创建你的冒险者"));
  head.appendChild(el("p", "screen__sub", "五个维度自由搭配：性别 · 种族 · 发型 · 服饰 · 职业。"));
  main.appendChild(head);

  const preview = el("div", "avatar");
  const canvas = document.createElement("canvas");
  canvas.className = "avatar__canvas";
  canvas.setAttribute("aria-label", "角色预览");
  preview.appendChild(canvas);
  main.appendChild(preview);

  const refresh = (): void => {
    drawAvatar(canvas, {
      gender: draft.gender as GenderId,
      race: draft.race as RaceId,
      hair: draft.hair as HairId,
      outfit: draft.outfit as OutfitId,
      job: draft.job as JobId,
    });
  };

  const form = el("form", "form");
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
  nickField.appendChild(input);
  form.appendChild(nickField);
  form.appendChild(errorSlot("nickname"));

  DIMENSIONS.forEach((dim) => {
    form.appendChild(
      buildChips(dim, draft[dim.key], (value) => {
        draft[dim.key] = value;
        refresh();
      }),
    );
    form.appendChild(errorSlot(dim.key));
  });

  form.appendChild(errorSlot("form"));

  const submit = el("button", "primary", "进入公会");
  submit.type = "submit";
  form.appendChild(submit);

  const notice = storageNotice(store.kind);
  if (notice) form.appendChild(el("p", "notice", notice));

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const payload = {
      nickname: input.value,
      gender: draft.gender,
      race: draft.race,
      hair: draft.hair,
      outfit: draft.outfit,
      job: draft.job,
    };
    const errors: FormErrors = validateProfileInput(payload);
    paintErrors(form, errors);
    if (hasErrors(errors)) return;
    const profile = createProfile(payload);
    if (!profile) return;
    void persistAndEnter(ctx, profile, form);
  });

  refresh();
  main.appendChild(form);
  root.appendChild(main);
}

function buildChips(dim: Dimension, initial: string, onPick: (value: string) => void): HTMLElement {
  const wrap = el("div", "field");
  wrap.appendChild(el("span", "field__label", dim.title));
  const group = el("div", "chips");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", dim.title);

  const buttons: HTMLButtonElement[] = [];

  const select = (value: string): void => {
    buttons.forEach((b) => {
      const on = b.dataset[dim.key] === value;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };

  dim.options.forEach((opt) => {
    const btn = el("button", "chip");
    btn.type = "button";
    btn.dataset[dim.key] = opt.id;
    btn.appendChild(el("span", "chip__label", opt.label));
    btn.appendChild(el("span", "chip__hint", opt.hint));
    btn.addEventListener("click", () => {
      select(opt.id);
      onPick(opt.id);
    });
    buttons.push(btn);
    group.appendChild(btn);
  });

  select(initial);
  wrap.appendChild(group);
  return wrap;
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
    showHall(ctx, profile);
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

/** S2 公会场景。 */
function showHall(session: Session, profile: CharacterProfile): void {
  clearView(session);
  session.leave = renderHallScene({
    root: session.root,
    profile,
    onOpenBoard: () => showBoard(session, profile),
    onOpenProfile: () => showProfile(session, profile),
  });
}

/** S3 任务大厅（T-005）：列表 + 详情 + 发布 + 接取，返回回场景。 */
function showBoard(session: Session, profile: CharacterProfile): void {
  clearView(session);
  void appendEvent(session.store, "board_opened");
  session.leave = renderBoard({
    root: session.root,
    profile,
    store: session.store,
    onBack: () => showHall(session, profile),
  });
}

/** S5 个人面板（T-007）：只读展示，返回回场景。 */
function showProfile(session: Session, profile: CharacterProfile): void {
  clearView(session);
  void appendEvent(session.store, "profile_opened");
  session.leave = renderProfilePanel({
    root: session.root,
    profile,
    store: session.store,
    onBack: () => showHall(session, profile),
  });
}
