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
  applyAccepted,
  canAcceptQuest,
  categoryLabel,
  filterQuests,
  findQuest,
  formatQuestDate,
  isQuest,
  mergeQuests,
  publisherLabel,
  statusLabel,
  type AcceptedRecord,
  type Quest,
  type QuestFilter,
} from "../domain/quest";
import { appendEvent } from "../platform/events";
import type { KeyValueStore } from "../platform/storage";
import { appendAccepted, loadAccepted } from "../state/acceptedStore";
import { loadStoredQuests } from "../state/questStore";
import { el } from "./dom";
import { renderPublishForm, type PublishedPayload } from "./publish";

export interface BoardOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  /** 读写：T-005 只读加载，T-006 发布写入 guild:v1:quests（只此一个 key）。 */
  store: KeyValueStore;
  onBack: () => void;
  /** 直接进入指定子状态（测试 / 后续深链入口用）；默认从列表开始。 */
  initial?: BoardState;
  /** 发布表单 createdAt 来源（测试可注入固定值）。 */
  now?: () => number;
  /** 本机任务条数上限（测试可注入小值）。 */
  localMax?: number;
  /** 本机接取记录条数上限（测试可注入小值）。 */
  acceptedMax?: number;
}

export type BoardState =
  | { screen: "list"; filter: QuestFilter }
  | { screen: "detail"; id: string }
  | { screen: "publish" };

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
  /** 只存本机发布的任务（已校验、publisher "me"）；发布后用写回结果整体替换（T-006）。 */
  let localQuests: Quest[] = [];
  /** mergeQuests 结果（未合成接取态）；接取只改 accepted 后重新 applyAccepted 合成（T-007 Q2）。 */
  let merged: Quest[] = mergeQuests(SEED_QUESTS, []);
  /** 本机接取记录（guild:v1:accepted，T-007 Q1）。 */
  let accepted: AcceptedRecord[] = [];
  let destroyed = false;
  /** 发布成功后的顶部一行提示（只活到下一次导航）。 */
  let publishedNotice: string | null = null;
  /** 接取成功后的详情顶部提示（只活到下一次导航）。 */
  let acceptedNotice: string | null = null;
  /** 重绘列表后要恢复的滚动位置；null = 不动。 */
  let pendingScroll: number | null = null;

  function refreshQuests(): void {
    quests = applyAccepted(merged, accepted);
  }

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
    publishedNotice = null;
    acceptedNotice = null;
    state = next;
    render();
  }

  function render(): void {
    main.textContent = "";
    main.dataset.screen = state.screen;
    if (state.screen === "list") {
      delete main.dataset.quest;
      renderList(state.filter);
    } else if (state.screen === "detail") {
      main.dataset.quest = state.id;
      renderDetail(state.id);
    } else {
      delete main.dataset.quest;
      delete main.dataset.count;
      renderPublish();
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

    if (publishedNotice) {
      const notice = el("p", "publish__notice", publishedNotice);
      notice.dataset.notice = "published";
      notice.setAttribute("role", "status");
      main.appendChild(notice);
    }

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
        publishedNotice = null;
        acceptedNotice = null;
        state = { screen: "list", filter: spec.id };
        render();
      });
      filters.appendChild(btn);
    });
    main.appendChild(filters);

    const publish = el("button", "primary board__publish", "发布任务");
    publish.type = "button";
    publish.dataset.action = "publish";
    publish.addEventListener("click", () => {
      pendingScroll = 0;
      go({ screen: "publish" });
    });
    main.appendChild(publish);

    const visible = filterQuests(quests, filter);
    main.dataset.count = String(visible.length);

    if (visible.length === 0) {
      const stub = el("section", "stub board__empty");
      const empty =
        filter === "mine"
          ? { title: "你还没有在本机发布过任务", hint: "点上面的「发布任务」写下第一条。" }
          : filter === "accepted"
            ? { title: "你还没有接取过任务", hint: "去「全部」里挑一条公会委托，点进详情就能接取。" }
            : { title: "这一类暂时没有任务", hint: "换个筛选看看，或回到「全部」查看所有任务。" };
      stub.appendChild(el("p", "stub__title", empty.title));
      stub.appendChild(el("p", "stub__hint", empty.hint));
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

    if (acceptedNotice) {
      const notice = el("p", "publish__notice", acceptedNotice);
      notice.dataset.notice = "accepted";
      notice.setAttribute("role", "status");
      main.appendChild(notice);
    }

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

    main.appendChild(buildDetailActions(quest));
  }

  /** 详情底部操作区（T-007 Q3 / Q4 / Q5）：可接 → 接取按钮；自己发布 / 已接取 / 已被接走 → 说明行。 */
  function buildDetailActions(quest: Quest): HTMLElement {
    const actions = el("div", "quest-actions");
    const acceptedIds = accepted.map((r) => r.id);

    if (quest.publisher === "me") {
      actions.appendChild(el("p", "quest-actions__hint", "这是你发布的任务，等别的冒险者来接吧"));
      return actions;
    }
    if (quest.acceptedBy === "me") {
      actions.appendChild(el("p", "quest-actions__hint", "已接取（我）"));
      return actions;
    }
    if (!canAcceptQuest(quest, acceptedIds)) {
      actions.appendChild(el("p", "quest-actions__hint", "已被接取（公会委托）"));
      return actions;
    }

    const accept = el("button", "primary", "接取任务");
    accept.type = "button";
    accept.dataset.action = "accept";
    accept.addEventListener("click", () => acceptQuest(quest.id));
    actions.appendChild(accept);

    const err = el("p", "err");
    err.dataset.err = "accept";
    actions.appendChild(err);
    return actions;
  }

  /** 接取（T-007）：写 guild:v1:accepted 一次；成功留详情并重绘，写失败 / 满不静默覆盖状态。 */
  function acceptQuest(id: string): void {
    const quest = findQuest(quests, id);
    if (!quest) return;
    if (!canAcceptQuest(quest, accepted.map((r) => r.id))) return;

    const btn = main.querySelector('[data-action="accept"]') as HTMLButtonElement | null;
    const err = main.querySelector('[data-err="accept"]') as HTMLElement | null;
    if (btn) btn.disabled = true;
    if (err) err.textContent = "";

    const at = options.now ? options.now() : Date.now();
    void appendAccepted(store, { id, at }, { max: options.acceptedMax }).then((res) => {
      if (destroyed) return;
      if (!res.ok) {
        if (btn) btn.disabled = false;
        if (err) {
          err.textContent =
            res.reason === "full"
              ? "本机接取记录已满（50 条），暂时不能再接取。"
              : "保存失败，任务还没有接取；请再点一次。";
        }
        return;
      }
      accepted = res.accepted;
      refreshQuests();
      const parts: string[] = [];
      if (res.reset) parts.push("原记录已损坏，已重置为这条接取记录。");
      parts.push(res.already ? "这条任务已经接取过了。" : "已接取：" + quest.title);
      acceptedNotice = parts.join(" ");
      render();
      if (!res.already) void appendEvent(store, "quest_accepted");
    });
  }

  function renderPublish(): void {
    const backList = el("button", "secondary board__back", "← 返回列表");
    backList.type = "button";
    backList.dataset.action = "back-list";
    backList.addEventListener("click", () => go({ screen: "list", filter: lastFilter }));
    main.appendChild(backList);

    renderHead("发布任务", "填好后只保存在本机，刷新也在；不会出现在别人的手机上。");

    renderPublishForm({
      mount: main,
      store,
      existingIds: quests.map((q) => q.id),
      max: options.localMax,
      now: options.now,
      onPublished: (payload: PublishedPayload) => {
        if (destroyed) return;
        localQuests = payload.quests;
        merged = mergeQuests(SEED_QUESTS, localQuests);
        refreshQuests();
        const parts: string[] = [];
        if (payload.reset) parts.push("原记录已损坏，已重置为这条新任务。");
        parts.push(
          "已发布：" +
            payload.quest.title +
            (payload.lostOnReload ? "（当前环境不支持本地保存，刷新后会丢失）" : "（排在列表最前）"),
        );
        publishedNotice = parts.join(" ");
        lastFilter = "mine";
        pendingScroll = 0;
        state = { screen: "list", filter: "mine" };
        render();
        void appendEvent(store, "quest_published");
      },
    });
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

  // 加载本机发布的任务与接取记录，到达后合并重绘（保持当前筛选 / 详情与滚动位置）。
  void Promise.all([loadStoredQuests(store), loadAccepted(store)]).then(
    ([stored, acceptedRecords]) => {
      if (destroyed) return;
      const kept = stored.filter(isQuest);
      localQuests = kept;
      merged = mergeQuests(SEED_QUESTS, kept);
      accepted = acceptedRecords;
      refreshQuests();
      // 正在发布表单里时不重绘（免得顶掉输入）；列表 / 详情照常刷新。
      if (state.screen === "publish") return;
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
