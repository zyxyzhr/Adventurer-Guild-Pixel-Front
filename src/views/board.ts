/**
 * S3 任务大厅（T-005）：公告板列表 + 任务详情（纯信息展示）。
 *
 * 结构（口径 Q4 / Q5 / Q6）：
 * - 视图内状态机 list / detail，`app.ts` 只传 profile / store / onBack。
 * - 列表 = 种子任务 + 只读合并的本地任务；筛选「全部 / 代码 / 美工 / 我发布的」；筛选后为空走空态。
 * - 详情只展示信息，不放接取 / 发布按钮（T-007 / T-008 再加）。
 * - 不写任何存储（store 只读，T-005 Q3）。
 * - 素材未交付（P-05）：全部 CSS 占位，只用 CSS 变量（不新增 hex、不新增图片）。
 */

import type { CharacterProfile } from "../domain/profile";
import {
  QUEST_FILTERS,
  SEED_QUESTS,
  categoryLabel,
  filterQuests,
  findQuest,
  formatQuestDate,
  isQuest,
  mergeQuests,
  publisherLabel,
  statusLabel,
  type Quest,
  type QuestFilter,
} from "../domain/quest";
import type { KeyValueStore } from "../platform/storage";
import { loadStoredQuests } from "../state/questStore";
import { el } from "./dom";

export interface BoardOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  /** 只读：T-005 只加载本地任务，不写入任何 key。 */
  store: KeyValueStore;
  onBack: () => void;
  /** 直接进入指定子状态（测试 / 后续深链入口用）；默认从列表开始。 */
  initial?: BoardState;
}

export type BoardState =
  | { screen: "list"; filter: QuestFilter }
  | { screen: "detail"; id: string };

export function renderBoard(options: BoardOptions): () => void {
  const { root, profile, store } = options;
  const nickname = profile.nickname;
  root.textContent = "";

  const main = el("main", "screen board");
  main.dataset.view = "board";

  let state: BoardState = options.initial || { screen: "list", filter: "all" };
  /** 记住列表当前筛选：进详情再返回时还回同一筛选（口径 Q4）。 */
  let lastFilter: QuestFilter = state.screen === "list" ? state.filter : "all";
  let quests: Quest[] = mergeQuests(SEED_QUESTS, []);
  let destroyed = false;
  /** 重绘列表后要恢复的滚动位置；null = 不动。 */
  let pendingScroll: number | null = null;

  function currentScroll(): number {
    if (typeof window === "undefined") return 0;
    const y = typeof window.scrollY === "number" ? window.scrollY : 0;
    return y > 0 ? y : 0;
  }

  function applyScroll(y: number): void {
    if (y <= 0) return;
    if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
      try {
        window.scrollTo(0, y);
      } catch {
        // 极简环境（jsdom / 旧容器）不支持滚动时忽略
      }
    }
  }

  function go(next: BoardState): void {
    if (state.screen === "list" && next.screen === "detail") {
      pendingScroll = currentScroll();
    }
    state = next;
    render();
  }

  function render(): void {
    main.textContent = "";
    main.dataset.screen = state.screen;
    if (state.screen === "list") {
      delete main.dataset.quest;
      renderList(state.filter);
    } else {
      main.dataset.quest = state.id;
      renderDetail(state.id);
    }
    if (pendingScroll !== null) {
      const y = pendingScroll;
      pendingScroll = null;
      if (state.screen === "list") applyScroll(y);
    }
  }

  function renderHead(title: string, sub: string): void {
    const head = el("header", "screen__head");
    head.appendChild(el("p", "eyebrow", "冒险者公会"));
    head.appendChild(el("h1", "screen__title", title));
    head.appendChild(el("p", "screen__sub", sub));
    main.appendChild(head);
  }

  function renderList(filter: QuestFilter): void {
    lastFilter = filter;

    renderHead("任务大厅", "本机预置 + 你本机发布的任务 · 冒险者 " + nickname);

    const filters = el("div", "chips board__filters");
    filters.setAttribute("role", "group");
    filters.setAttribute("aria-label", "任务筛选");
    QUEST_FILTERS.forEach((spec) => {
      const on = spec.id === filter;
      const btn = el("button", "chip board__chip" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.filter = spec.id;
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.appendChild(el("span", "chip__label", spec.label));
      btn.addEventListener("click", () => {
        if (state.screen === "list" && state.filter === spec.id) return;
        pendingScroll = 0;
        state = { screen: "list", filter: spec.id };
        render();
      });
      filters.appendChild(btn);
    });
    main.appendChild(filters);

    const visible = filterQuests(quests, filter);
    main.dataset.count = String(visible.length);

    if (visible.length === 0) {
      const stub = el("section", "stub board__empty");
      stub.appendChild(
        el(
          "p",
          "stub__title",
          filter === "mine" ? "你还没有在本机发布过任务" : "这一类暂时没有任务",
        ),
      );
      stub.appendChild(
        el(
          "p",
          "stub__hint",
          filter === "mine"
            ? "发布任务在后续版本开放；先翻翻公告板上的预置任务。"
            : "换个筛选看看，或回到「全部」查看所有任务。",
        ),
      );
      main.appendChild(stub);
    } else {
      const list = el("div", "board__list");
      list.dataset.count = String(visible.length);
      visible.forEach((quest) => list.appendChild(buildCard(quest)));
      main.appendChild(list);
    }

    const back = el("button", "secondary", "返回公会场景");
    back.type = "button";
    back.dataset.action = "back";
    back.addEventListener("click", () => options.onBack());
    main.appendChild(back);
  }

  function buildCard(quest: Quest): HTMLButtonElement {
    const card = el("button", "quest-card");
    card.type = "button";
    card.dataset.questId = quest.id;

    const tags = el("span", "quest-card__tags");
    tags.appendChild(
      el("span", "quest-badge quest-badge--" + quest.category, categoryLabel(quest.category)),
    );
    tags.appendChild(
      el(
        "span",
        "quest-badge quest-badge--" + quest.status,
        statusLabel(quest.status),
      ),
    );
    if (quest.publisher === "me") {
      tags.appendChild(el("span", "quest-badge quest-badge--mine", "我发布的"));
    }
    card.appendChild(tags);

    card.appendChild(el("span", "quest-card__title", quest.title));
    card.appendChild(
      el(
        "span",
        "quest-card__meta",
        [
          publisherLabel(quest, nickname),
          "谢礼：" + quest.rewardLabel,
          formatQuestDate(quest.createdAt),
        ].join(" · "),
      ),
    );

    card.addEventListener("click", () => go({ screen: "detail", id: quest.id }));
    return card;
  }

  function renderDetail(id: string): void {
    const backList = el("button", "secondary board__back", "← 返回列表");
    backList.type = "button";
    backList.dataset.action = "back-list";
    backList.addEventListener("click", () => go({ screen: "list", filter: lastFilter }));
    main.appendChild(backList);

    const quest = findQuest(quests, id);
    if (!quest) {
      renderHead("任务不存在或已失效", "回列表重新挑一条吧。");
      const stub = el("section", "stub board__missing");
      stub.appendChild(el("p", "stub__title", "这条任务找不到了"));
      stub.appendChild(
        el("p", "stub__hint", "可能是本地记录被清理或已经失效，返回列表可以看到其它任务。"),
      );
      main.appendChild(stub);
      return;
    }

    renderHead(quest.title, categoryLabel(quest.category) + " · " + statusLabel(quest.status));

    const detail = el("div", "quest-detail");
    detail.dataset.questId = quest.id;
    detail.appendChild(detailRow("描述", quest.description));
    detail.appendChild(detailRow("交付说明", quest.deliveryNote));
    detail.appendChild(detailRow("谢礼", quest.rewardLabel));
    detail.appendChild(detailRow("分类", categoryLabel(quest.category)));
    detail.appendChild(detailRow("状态", statusLabel(quest.status)));
    detail.appendChild(detailRow("发布者", publisherLabel(quest, nickname)));
    detail.appendChild(detailRow("发布时间", formatQuestDate(quest.createdAt)));
    main.appendChild(detail);
  }

  function detailRow(key: string, value: string): HTMLElement {
    const row = el("div", "quest-detail__row");
    row.dataset.field = key;
    row.appendChild(el("span", "quest-detail__k", key));
    row.appendChild(el("span", "quest-detail__v", value));
    return row;
  }

  root.appendChild(main);
  render();

  // 只读加载本机发布的任务，加载完成后合并重绘（保持当前筛选 / 详情与滚动位置）。
  void loadStoredQuests(store).then(
    (stored) => {
      if (destroyed) return;
      const kept = stored.filter(isQuest);
      quests = mergeQuests(SEED_QUESTS, kept);
      pendingScroll = state.screen === "list" ? currentScroll() : null;
      render();
    },
    () => {
      // 读取失败保持种子列表，不弹错（store 自身已容错）。
    },
  );

  return () => {
    destroyed = true;
  };
}
