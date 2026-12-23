import {
  GENDERS,
  HAIRS,
  JOBS,
  NICKNAME_MAX,
  OUTFITS,
  RACES,
  createProfile,
  genderLabel,
  hairLabel,
  hasErrors,
  jobLabel,
  outfitLabel,
  raceLabel,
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
import { loadProfile, saveProfile } from "./state/profileStore";
import type { KeyValueStore, StoreKind } from "./platform/storage";

export interface AppContext {
  root: HTMLElement;
  store: KeyValueStore;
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
  const profile = await loadProfile(store);
  if (profile) renderHall({ root, store }, profile);
  else renderCreate({ root, store });
}

function renderCreate(ctx: AppContext): void {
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
  ctx: AppContext,
  profile: CharacterProfile,
  form: HTMLFormElement,
): Promise<void> {
  const saved = await saveProfile(ctx.store, profile);
  if (saved) {
    renderHall(ctx, profile);
    return;
  }
  const errors: FormErrors = { form: "保存失败，请重试（若一直失败，可能是当前容器版本不支持本地存储）。" };
  paintErrors(form, errors);
}

function renderHall(ctx: AppContext, profile: CharacterProfile): void {
  const { root } = ctx;
  root.textContent = "";

  const main = el("main", "screen hall");
  const head = el("header", "screen__head");
  head.appendChild(el("p", "eyebrow", "冒险者公会"));
  head.appendChild(el("h1", "screen__title", "欢迎，" + profile.nickname));
  head.appendChild(
    el(
      "p",
      "screen__sub",
      [
        raceLabel(profile.race),
        genderLabel(profile.gender),
        hairLabel(profile.hair),
        outfitLabel(profile.outfit),
        jobLabel(profile.job),
      ].join(" · "),
    ),
  );
  main.appendChild(head);

  const avatarBox = el("div", "avatar avatar--hall");
  const canvas = document.createElement("canvas");
  canvas.className = "avatar__canvas";
  canvas.setAttribute("aria-label", "我的角色");
  drawAvatar(canvas, profile);
  avatarBox.appendChild(canvas);
  main.appendChild(avatarBox);

  const stub = el("section", "stub");
  stub.appendChild(el("p", "stub__title", "公会大厅建设中"));
  stub.appendChild(el("p", "stub__hint", "角色已保存到本地存储。下一步：场景与触控移动（S2）。"));
  main.appendChild(stub);

  root.appendChild(main);
}
