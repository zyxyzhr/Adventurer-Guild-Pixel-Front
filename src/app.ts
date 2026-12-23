import {
  APPEARANCES,
  JOBS,
  NICKNAME_MAX,
  appearanceLabel,
  createProfile,
  hasErrors,
  jobLabel,
  validateProfileInput,
  type CharacterProfile,
  type ProfileErrors,
} from "./domain/profile";
import { loadProfile, saveProfile } from "./state/profileStore";
import type { KeyValueStore, StoreKind } from "./platform/storage";

export interface AppContext {
  root: HTMLElement;
  store: KeyValueStore;
}

type FormErrors = ProfileErrors & { form?: string };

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

  const main = el("main", "screen create");
  const head = el("header", "screen__head");
  head.appendChild(el("p", "eyebrow", "冒险者公会"));
  head.appendChild(el("h1", "screen__title", "创建你的冒险者"));
  head.appendChild(el("p", "screen__sub", "取个名字，挑好外观和职业，然后进入公会。"));
  main.appendChild(head);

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
  const nickErr = el("p", "err");
  nickErr.dataset.err = "nickname";
  form.appendChild(nickErr);

  let appearance = "";
  let job = "";

  form.appendChild(buildChips("外观", "appearance", APPEARANCES, (v) => { appearance = v; }));
  const appErr = el("p", "err");
  appErr.dataset.err = "appearance";
  form.appendChild(appErr);

  form.appendChild(buildChips("职业", "job", JOBS, (v) => { job = v; }));
  const jobErr = el("p", "err");
  jobErr.dataset.err = "job";
  form.appendChild(jobErr);

  const formErr = el("p", "err err--form");
  formErr.dataset.err = "form";
  form.appendChild(formErr);

  const submit = el("button", "primary", "进入公会");
  submit.type = "submit";
  form.appendChild(submit);

  const notice = storageNotice(store.kind);
  if (notice) form.appendChild(el("p", "notice", notice));

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const errors: FormErrors = validateProfileInput({ nickname: input.value, appearance, job });
    paintErrors(form, errors);
    if (hasErrors(errors)) return;
    const profile = createProfile({ nickname: input.value, appearance, job });
    if (!profile) return;
    void persistAndEnter(ctx, profile, form);
  });

  main.appendChild(form);
  root.appendChild(main);
}

type Chip = { readonly id: string; readonly label: string; readonly hint: string };

function buildChips(
  title: string,
  name: string,
  options: readonly Chip[],
  onPick: (value: string) => void,
): HTMLElement {
  const wrap = el("div", "field");
  wrap.appendChild(el("span", "field__label", title));
  const group = el("div", "chips");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", title);

  const buttons: HTMLButtonElement[] = [];
  options.forEach((opt) => {
    const btn = el("button", "chip");
    btn.type = "button";
    btn.dataset[name] = opt.id;
    btn.setAttribute("aria-pressed", "false");
    btn.appendChild(el("span", "chip__label", opt.label));
    btn.appendChild(el("span", "chip__hint", opt.hint));
    btn.addEventListener("click", () => {
      buttons.forEach((b) => {
        b.classList.remove("is-on");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("is-on");
      btn.setAttribute("aria-pressed", "true");
      onPick(opt.id);
    });
    buttons.push(btn);
    group.appendChild(btn);
  });
  wrap.appendChild(group);
  return wrap;
}

function paintErrors(form: HTMLFormElement, errors: FormErrors): void {
  const keys = ["nickname", "appearance", "job", "form"] as const;
  keys.forEach((key) => {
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
    el("p", "screen__sub", jobLabel(profile.job) + " · " + appearanceLabel(profile.appearance)),
  );
  main.appendChild(head);

  const stub = el("section", "stub");
  stub.appendChild(el("p", "stub__title", "公会大厅建设中"));
  stub.appendChild(el("p", "stub__hint", "角色已保存到本地存储。下一步：场景与触控移动（S2）。"));
  main.appendChild(stub);

  root.appendChild(main);
}
