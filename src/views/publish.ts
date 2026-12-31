/**
 * S4 发布任务表单（T-006）：归一化 → 校验 → 写 guild:v1:quests（只写一次）→ 回调。
 *
 * 口径（Q1–Q13）：
 * - 纯 DOM 构建（textContent / addEventListener，无 innerHTML / 行内事件）；样式只用 CSS 变量。
 * - 输入事件只就地更新计数 / 清本字段错误，**不重绘整表**（chips 选中态、焦点、计数不被顶掉）。
 * - 字数上限用 .length 校验兜底（jsdom / 旧内核不执行 maxLength）。
 * - 写失败 / 满配额：留在表单、保留输入、[data-err="form"] 给文案、按钮恢复（D-005 不静默）。
 * - 坏数据（reset）：由调用方在列表顶部提示；这里不额外弹错。
 */

import type { KeyValueStore } from "../platform/storage";
import {
  QUEST_CATEGORIES,
  QUEST_DESC_MAX,
  QUEST_NOTE_MAX,
  QUEST_REWARD_MAX,
  QUEST_TITLE_MAX,
  NOTE_TOPIC_HINT,
  buildLocalQuest,
  hasQuestErrors,
  normalizeQuestInput,
  validateQuestInput,
  type Quest,
  type QuestFormErrors,
  type QuestFormInput,
} from "../domain/quest";
import { appendStoredQuest } from "../state/questStore";
import { el } from "./dom";

export interface PublishedPayload {
  quest: Quest;
  /** 写回后的完整本地任务数组（已清理非法项 / 混入的 seed 项）。 */
  quests: Quest[];
  /** 原存储是坏数据，已被这条新任务覆盖（Q8）。 */
  reset: boolean;
  /** store.kind === "memory"：刷新后会丢失（Q12）。 */
  lostOnReload: boolean;
}

export interface PublishFormOptions {
  mount: HTMLElement;
  store: KeyValueStore;
  /** 现有全部任务 id（本机），用于 id 撞车时追加 -2、-3…（Q7）。 */
  existingIds: readonly string[];
  /** 本机任务条数上限（默认 QUEST_LOCAL_MAX）。 */
  max?: number;
  /** createdAt 来源（测试可注入固定值）。 */
  now?: () => number;
  /** 本机满了时去「我的委托」管理（由 board 提供）。 */
  onManage?: () => void;
  onPublished: (payload: PublishedPayload) => void;
}

const FIELD_ORDER = ["title", "category", "description", "rewardLabel", "deliveryNote", "form"] as const;

/** 与 create 页同口径的内存兜底提示（Q12）。 */
const MEMORY_NOTICE = "当前环境不支持本地保存，任务只在本次会话有效。";

export function renderPublishForm(options: PublishFormOptions): void {
  const { mount, store } = options;
  const now = typeof options.now === "function" ? options.now : () => Date.now();

  const form = el("form", "form publish__form");
  form.setAttribute("novalidate", "");
  form.dataset.form = "publish";

  const drafts: { title: HTMLInputElement; description: HTMLTextAreaElement; rewardLabel: HTMLInputElement; deliveryNote: HTMLTextAreaElement } = {
    title: null as unknown as HTMLInputElement,
    description: null as unknown as HTMLTextAreaElement,
    rewardLabel: null as unknown as HTMLInputElement,
    deliveryNote: null as unknown as HTMLTextAreaElement,
  };
  let category = QUEST_CATEGORIES[0].id as string;
  let submitting = false;

  function errorNode(name: string): HTMLElement {
    const node = el("p", "err");
    node.dataset.err = name;
    return node;
  }

  function counter(name: string, max: number): HTMLElement {
    const node = el("span", "counter", "0/" + max);
    node.dataset.counter = name;
    return node;
  }

  function wireLive(
    name: "title" | "description" | "rewardLabel" | "deliveryNote",
    control: HTMLInputElement | HTMLTextAreaElement,
    max: number,
    counterNode: HTMLElement,
  ): void {
    control.addEventListener("input", () => {
      const len = control.value.length;
      counterNode.textContent = len + "/" + max;
      counterNode.classList.toggle("is-over", len > max);
      const slot = form.querySelector('[data-err="' + name + '"]');
      if (slot) slot.textContent = "";
    });
  }

  function textField(
    name: "title" | "rewardLabel",
    label: string,
    max: number,
    placeholder: string,
  ): HTMLElement {
    const field = el("label", "field field--counted");
    field.dataset.field = name;
    field.appendChild(el("span", "field__label", label));
    const input = el("input", "field__input");
    input.id = "quest-" + name;
    input.name = name;
    input.type = "text";
    input.maxLength = max;
    input.autocomplete = "off";
    input.placeholder = placeholder;
    field.appendChild(input);
    const count = counter(name, max);
    field.appendChild(count);
    wireLive(name, input, max, count);
    drafts[name] = input;
    return field;
  }

  function areaField(
    name: "description" | "deliveryNote",
    label: string,
    max: number,
    rows: number,
    placeholder: string,
  ): HTMLElement {
    const field = el("label", "field field--counted");
    field.dataset.field = name;
    field.appendChild(el("span", "field__label", label));
    const area = el("textarea", "field__area");
    area.id = "quest-" + name;
    area.name = name;
    area.rows = rows;
    area.maxLength = max;
    area.placeholder = placeholder;
    field.appendChild(area);
    const count = counter(name, max);
    field.appendChild(count);
    wireLive(name, area, max, count);
    drafts[name] = area;
    return field;
  }

  // 1) 标题
  form.appendChild(textField("title", "标题", QUEST_TITLE_MAX, "一句话说清要做什么"));
  form.appendChild(errorNode("title"));

  // 2) 分类（单选 chips，复用 .chips / .chip；点击只 toggle class）
  const catField = el("div", "field");
  catField.dataset.field = "category";
  catField.appendChild(el("span", "field__label", "分类"));
  const group = el("div", "chips");
  group.setAttribute("role", "group");
  group.setAttribute("aria-label", "任务分类");
  const catButtons: HTMLButtonElement[] = [];
  const selectCategory = (value: string): void => {
    category = value;
    catButtons.forEach((btn) => {
      const on = btn.dataset.category === value;
      btn.classList.toggle("is-on", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };
  QUEST_CATEGORIES.forEach((spec) => {
    const btn = el("button", "chip");
    btn.type = "button";
    btn.dataset.category = spec.id;
    btn.appendChild(el("span", "chip__label", spec.label));
    btn.addEventListener("click", () => {
      selectCategory(spec.id);
      const slot = form.querySelector('[data-err="category"]');
      if (slot) slot.textContent = "";
    });
    catButtons.push(btn);
    group.appendChild(btn);
  });
  selectCategory(category);
  catField.appendChild(group);
  form.appendChild(catField);
  form.appendChild(errorNode("category"));

  // 3) 描述
  form.appendChild(areaField("description", "描述", QUEST_DESC_MAX, 4, "想请人帮什么忙、有哪些要求"));
  form.appendChild(errorNode("description"));

  // 4) 谢礼（展示用；不做违禁词硬拦，Q13）
  form.appendChild(
    textField("rewardLabel", "谢礼", QUEST_REWARD_MAX, "例如：一杯热可可"),
  );
  form.appendChild(errorNode("rewardLabel"));

  // 5) 交付说明
  form.appendChild(areaField("deliveryNote", "交付说明", QUEST_NOTE_MAX, 3, "希望对方怎么交付，例如：截图 + 一段改动说明"));
  form.appendChild(errorNode("deliveryNote"));

  form.appendChild(errorNode("form"));

  const manage = el("button", "secondary", "去「我的委托」整理（删除后释放名额）");
  manage.type = "button";
  manage.dataset.action = "manage-mine";
  manage.hidden = true;
  manage.addEventListener("click", () => {
    if (options.onManage) options.onManage();
  });
  form.appendChild(manage);

  form.appendChild(
    el(
      "p",
      "notice publish__rules",
      "本工具只在本机生成与保存分享卡片，不提供交易、担保、支付或履约；请勿填写隐私及联系方式。",
    ),
  );

  const submit = el("button", "primary", "保存委托并去发布");
  submit.type = "submit";
  submit.dataset.action = "publish-submit";
  form.appendChild(submit);

  const topicHint = el("p", "notice note-topic-hint", NOTE_TOPIC_HINT);
  topicHint.dataset.role = "note-topic-hint";
  form.appendChild(topicHint);

  if (store.kind === "memory") form.appendChild(el("p", "notice", MEMORY_NOTICE));

  function paint(errors: QuestFormErrors): void {
    FIELD_ORDER.forEach((key) => {
      const slot = form.querySelector('[data-err="' + key + '"]');
      if (slot) slot.textContent = errors[key] || "";
    });
  }

  function controlFor(name: string): HTMLElement | null {
    if (name === "title" || name === "description" || name === "rewardLabel" || name === "deliveryNote") {
      return drafts[name];
    }
    return null;
  }

  function focusFirstError(errors: QuestFormErrors): void {
    for (let i = 0; i < FIELD_ORDER.length; i += 1) {
      const key = FIELD_ORDER[i];
      if (!errors[key]) continue;
      const control = controlFor(key);
      if (!control) continue;
      try {
        control.focus();
        if (typeof control.scrollIntoView === "function") control.scrollIntoView({ block: "center" });
      } catch {
        // 极简环境不支持 focus / scrollIntoView 时忽略
      }
      return;
    }
  }

  form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    if (submitting) return;

    const errors: QuestFormErrors = validateQuestInput(
      normalizeQuestInput({
        title: drafts.title.value,
        category,
        description: drafts.description.value,
        rewardLabel: drafts.rewardLabel.value,
        deliveryNote: drafts.deliveryNote.value,
      }),
    );
    if (hasQuestErrors(errors)) {
      paint(errors);
      focusFirstError(errors);
      return;
    }

    const clean: QuestFormInput = normalizeQuestInput({
      title: drafts.title.value,
      category,
      description: drafts.description.value,
      rewardLabel: drafts.rewardLabel.value,
      deliveryNote: drafts.deliveryNote.value,
    });
    const quest = buildLocalQuest(clean, now(), options.existingIds);
    if (!quest) {
      paint({ form: "内容不符合要求，请检查后再试。" });
      return;
    }

    submitting = true;
    submit.disabled = true;
    submit.textContent = "保存中…";
    manage.hidden = true;
    const max = typeof options.max === "number" && options.max > 0 ? options.max : undefined;
    void appendStoredQuest(store, quest, max ? { max } : {}).then(
      (result) => {
        if (result.ok) {
          options.onPublished({
            quest: result.quest,
            quests: result.quests,
            reset: result.reset,
            lostOnReload: store.kind === "memory",
          });
          return;
        }
        submitting = false;
        submit.disabled = false;
        submit.textContent = "保存委托并去发布";
        manage.hidden = result.reason !== "full";
        paint({
          form:
            result.reason === "full"
              ? "本机最多保存 " + (max || 50) + " 条任务，名额已满：请点下方按钮整理，确认删除一条旧委托后即可释放名额；输入内容已保留。"
              : result.reason === "read-failed"
                ? "读取本机记录失败，未覆盖原记录；表单内容已保留，请稍后重试保存。"
                : "保存失败，任务还只在本页；表单内容已保留，请再点一次。",
        });
      },
      () => {
        submitting = false;
        submit.disabled = false;
        submit.textContent = "保存委托并去发布";
        manage.hidden = true;
        paint({ form: "保存失败，任务还只在本页；表单内容已保留，请再点一次。" });
      },
    );
  });

  mount.appendChild(form);
}