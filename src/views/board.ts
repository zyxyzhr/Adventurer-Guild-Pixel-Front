/**
 * S3 任务公告栏面板 v2（T-005 起，T-018 改版）：全屏木框面板 overlay。
 *
 * 结构（T-018 口径 / D-028）：
 * - T-025 精简：标题条 / 两 Tab（悬赏任务 / 我的委托）/ 任务卡列表（置顶征集 + 本机任务）/
 *   底部固定「发布悬赏」区；无分类筛选、无接取指引、无任务墙跳转块、无静态说明文字。
 * - 原 list / detail / publish 状态机与全部数据流、存储、事件、T-015/T-016b 逻辑不变，仅换皮肤与结构。
 * - 面板为 overlay：锁 body 滚动、focus 管理（打开聚焦面板，关闭归还焦点）、Esc 关闭。
 * - 素材未交付（P-10）：木框/纸卡/按钮/图标全部 CSS（hsl/rgba）占位；--skin-* 变量集中管理贴图槽位，
 *   缺图（默认 none）自动回落纯 CSS；不新增 hex、不新增图片。
 */

import type { CharacterProfile } from "../domain/profile";
import {
  NOTE_TOPIC,
  NOTE_TOPIC_HINT,
  PINNED_QUEST,
  SEED_QUESTS,
  adventureRank,
  buildCommentDraft,
  buildIntentNoteContent,
  buildNoteContent,
  buildNoteTitle,
  canAcceptQuest,
  categoryLabel,
  findQuest,
  formatQuestDate,
  isPinnedQuestId,
  isQuest,
  mergeQuests,
  publisherLabel,
  statusLabel,
  type IntentNoteDetails,
  type Quest,
  type QuestFilter,
} from "../domain/quest";
import {
  buildRecentQuestEntries,
  encodeRecentQuestScore,
  formatRecentQuestTime,
  RECENT_BOARD,
  RECENT_PERIOD,
  type RecentQuestEntry,
} from "../domain/recentQuests";
import { appendEvent } from "../platform/events";
import type { KeyValueStore } from "../platform/storage";
import {
  canFetchRankList,
  canOpenComment,
  canSaveImage,
  canShare,
  canSubmitRankScore,
  fetchRankList,
  getMiniTool,
  isMiniToolOk,
  openCommentDraft,
  postQuestNote,
  canPostNote,
  shareCardImage,
  shareMiniTool,
  submitRankScore,
  writeTempImage,
} from "../platform/xhs";
import {
  buildIntentCardDataUrl,
  buildQuestCardDataUrl,
  type CardDataResult,
  type CardOwner,
  type IntentCardInput,
} from "../render/card";
import {
  INTENT_REWARD_MAX,
  INTENT_SKILL_MAX,
  INTENT_TIME_MAX,
  loadIntentsResult,
  markIntentSubmitted,
  saveGeneratedIntent,
  type IntentRecord,
} from "../state/intentStore";
import {
  deleteStoredQuest,
  loadStoredQuests,
  loadStoredQuestsResult,
  markPostedToNote,
} from "../state/questStore";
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
  /** 卡片生成器（T-016 测试可注入；默认 buildQuestCardDataUrl）。 */
  cardBuilder?: (quest: Quest, nickname: string) => Promise<CardDataResult>;
  /** 求接名片生成器（测试可注入）。 */
  intentCardBuilder?: (input: IntentCardInput) => Promise<CardDataResult>;
}

/** T-025 两个 Tab：悬赏任务（置顶 + 本机发布）/ 我的委托（我发布）。 */
export type BoardTab = "all" | "mine";
export type BoardCat = "all" | "code" | "art";

export type BoardState =
  | { screen: "list"; tab?: BoardTab; cat?: BoardCat; filter?: QuestFilter }
  | { screen: "detail"; id: string }
  | { screen: "intent"; questId: string }
  | { screen: "publish" };

type ListState = { screen: "list"; tab: BoardTab };
type InternalState =
  | ListState
  | { screen: "detail"; id: string }
  | { screen: "intent"; questId: string }
  | { screen: "publish" };

const TABS: { id: BoardTab; label: string }[] = [
  { id: "all", label: "悬赏任务" },
  { id: "mine", label: "我的委托" },
];

/** 面板内分类短标签（「代码」/「美工」）：由 QUEST_CATEGORIES 派生，去掉「任务」后缀。 */
function shortCategoryLabel(id: string): string {
  return categoryLabel(id as Quest["category"]).replace(/任务$/, "");
}

function normalizeList(filter: QuestFilter | undefined, tab?: BoardTab): ListState {
  if (tab === "mine" || filter === "mine") return { screen: "list", tab: "mine" };
  return { screen: "list", tab: "all" };
}

export function renderBoard(options: BoardOptions): () => void {
  const { root, profile, store } = options;
  const nickname = profile.nickname;
  root.textContent = "";

  const main = el("main", "screen board");
  main.dataset.view = "board";
  main.setAttribute("role", "dialog");
  main.setAttribute("aria-modal", "true");
  main.setAttribute("aria-label", "任务公告栏");
  main.tabIndex = -1;

  let state: InternalState;
  if (options.initial && options.initial.screen === "list") {
    state = normalizeList(options.initial.filter, options.initial.tab);
  } else {
    state = (options.initial as InternalState) || normalizeList("all");
  }

  /** 进详情前最后一次列表视图（Tab），返回列表时还原。 */
  let lastList: ListState = state.screen === "list" ? { ...state } : normalizeList("all");
  let quests: Quest[] = mergeQuests(SEED_QUESTS, []);
  /** 只存本机发布的任务（已校验、publisher "me"）；发布后用写回结果整体替换（T-006）。 */
  let localQuests: Quest[] = [];
  /** mergeQuests 结果（T-025：旧 seed accepted 记录不再显示）。 */
  let merged: Quest[] = mergeQuests(SEED_QUESTS, []);
  let destroyed = false;
  /** 发布成功后的顶部一行提示（只活到下一次导航）。 */
  let publishedNotice: string | null = null;
  /** 接取意向 postNote 唤起成功后的提示（只活到下一次导航；T-022 不再写本地接取）。 */
  let intentNotice: string | null = null;
  /** 接取意向唤起失败提示与降级对象（只对失败的那条任务显示 comment-guide）。 */
  let intentError: string | null = null;
  let intentErrorFor: string | null = null;
  let intentFallbackFor: string | null = null;
  /** 接取意向 postNote 请求进行中（防连点）。 */
  let intentBusy = false;
  /** 详情页分享次要入口的一行提示。 */
  let shareNotice: string | null = null;
  let shareBusy = false;
  /** 任务墙提示（T-008）：data-notice="posted" / "saved-card" / "cancelled"。 */
  let postNotice: { kind: "posted" | "saved-card" | "cancelled"; text: string } | null = null;
  /** 列表顶部临时说明（删除成功 / 双入口引导）。 */
  let boardNotice: string | null = null;
  /** 本机求接记录（真实加载，只读用于等级与提示）。 */
  let intentRecords: IntentRecord[] = [];
  /** 读取本机委托失败：禁止把空当结果，显示重试。 */
  let questsReadFailed = false;
  /** 删除确认与失败提示。 */
  let confirmDeleteId: string | null = null;
  let deleteError: string | null = null;
  /** 求接表单进行中。 */
  let intentBusyState = false;
  /** 任务墙错误提示（[data-err="post-note"]），写失败不静默（D-005）。 */
  let postError: string | null = null;
  /** 发布页唤起失败的任务 id：从列表进入该任务详情时保留失败提示与保存卡片兜底。 */
  let postFailFor: string | null = null;
  /** 是否显示「保存卡片到相册」兜底按钮（postNote 不可用 / 失败且容器有相册能力）。 */
  let saveFallback = false;
  /** 任务墙请求进行中（防连点）。 */
  let postBusy = false;
  /** T-033 最近委托轻量索引（排行榜榜位 1 总榜；昵称仅内存展示，不落盘）。 */
  type RecentStatus = "hidden" | "loading" | "ready" | "empty";
  let recentStatus: RecentStatus = "hidden";
  let recentEntries: RecentQuestEntry[] = [];
  let recentFetchSeq = 0;
  let recentRetryTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * T-016（JS-MEDIA-001）：保存到相册的卡片 dataUrl 预生成缓存。相册 API 的调用必须在点击回调
   * 同步栈内完成（调用前不得 await），所以卡片提前生成、按钮就绪后才可点。
   */
  let savedCardUrl: string | null = null;
  let savedCardFor: string | null = null;
  let savedCardBusy = false;
  const nowFn = typeof options.now === "function" ? options.now : () => Date.now();
  if (canFetchRankList()) recentStatus = "loading";
  const cardOwner = (): CardOwner => {
    // 只有真正提交到发布页的求接才计入成长分；generated（取消/失败/待提交）不算成功。
    const submitted = intentRecords.filter((r) => r.status === "submitted").length;
    const rank = adventureRank(quests.length, submitted);
    return { profile, level: rank.level, title: rank.title };
  };
  const cardGenerator =
    options.cardBuilder ?? ((q: Quest, n: string) => buildQuestCardDataUrl(q, n, undefined, cardOwner()));
  const intentCardGenerator = options.intentCardBuilder ?? buildIntentCardDataUrl;
  /** 评论区接单唤起进行中（T-009 防连点）。 */
  let commentBusy = false;
  /** 评论区接单唤起失败提示（[data-err="comment-guide"]，T-009）。 */
  let commentError: string | null = null;
  /** 重绘列表后要恢复的滚动位置；null = 不动。 */
  let pendingScroll: number | null = null;
  /** 下一次 render 后把焦点放到面板（首开 / 换屏）。 */
  let wantFocus = true;
  /** 滚动容器（列表 / 详情 / 发布共用），切屏时重建。 */
  let scrollEl: HTMLElement | null = null;

  function refreshQuests(): void {
    quests = merged;
  }

  function currentScroll(): number {
    if (scrollEl) return scrollEl.scrollTop > 0 ? scrollEl.scrollTop : 0;
    if (typeof window === "undefined") return 0;
    const y = typeof window.scrollY === "number" ? window.scrollY : 0;
    return y > 0 ? y : 0;
  }

  function applyScroll(y: number): void {
    if (y <= 0 || !scrollEl) return;
    try {
      scrollEl.scrollTop = y;
    } catch {
      // 极简环境不支持滚动时忽略
    }
  }

  function clearTransient(): void {
    publishedNotice = null;
    intentNotice = null;
    intentError = null;
    intentErrorFor = null;
    intentFallbackFor = null;
    shareNotice = null;
    postNotice = null;
    postError = null;
    saveFallback = false;
    commentBusy = false;
    commentError = null;
    boardNotice = null;
    confirmDeleteId = null;
    deleteError = null;
  }

  function resolveQuest(id: string): Quest | null {
    if (isPinnedQuestId(id)) return PINNED_QUEST;
    return findQuest(quests, id);
  }

  function go(next: InternalState): void {
    if (state.screen === "list" && next.screen === "detail") {
      lastList = { ...state };
      pendingScroll = currentScroll();
    }
    // 发布失败后从列表进入该条详情：保留失败提示和“保存卡片”兜底，避免只留下列表文案。
    const keepPost =
      next.screen === "detail" && next.id === postFailFor && postError
        ? { error: postError, fallback: saveFallback }
        : null;
    clearTransient();
    if (keepPost) {
      postError = keepPost.error;
      saveFallback = keepPost.fallback;
    }
    state = next;
    wantFocus = true;
    render();
  }

  function goList(view: ListState): void {
    clearTransient();
    lastList = { ...view };
    state = { ...view };
    scrollEl = null;
    render();
  }

  function render(): void {
    main.textContent = "";
    main.dataset.screen = state.screen;
    delete main.dataset.quest;
    delete main.dataset.count;
    delete main.dataset.pinned;
    delete main.dataset.readOnly;
    scrollEl = null;

    const frame = el("div", "board__frame");
    frame.appendChild(buildBar());
    main.appendChild(frame);

    if (state.screen === "list") {
      const view: ListState = state;
      frame.appendChild(buildTabs(view));
      const scroll = el("div", "board__scroll");
      buildList(scroll, view);
      frame.appendChild(scroll);
      scrollEl = scroll;
      frame.appendChild(buildFoot());
    } else if (state.screen === "detail") {
      main.dataset.quest = state.id;
      const scroll = el("div", "board__scroll board__scroll--detail");
      buildDetail(scroll, state.id);
      frame.appendChild(scroll);
      scrollEl = scroll;
    } else if (state.screen === "intent") {
      main.dataset.quest = state.questId;
      const scroll = el("div", "board__scroll board__scroll--form");
      buildIntentForm(scroll, state.questId);
      frame.appendChild(scroll);
      scrollEl = scroll;
    } else {
      const scroll = el("div", "board__scroll board__scroll--form");
      buildPublish(scroll);
      frame.appendChild(scroll);
      scrollEl = scroll;
    }

    if (pendingScroll !== null) {
      const y = pendingScroll;
      pendingScroll = null;
      if (state.screen === "list" || state.screen === "detail") applyScroll(y);
    }
    if (wantFocus) {
      wantFocus = false;
      try {
        main.focus({ preventScroll: true });
      } catch {
        // 极简环境不支持 focus 选项时忽略
      }
    }
  }

  /** 标题条：纹章位（P-10 槽位）+ 「冒险者公会 · 任务公告栏」+ 关闭 ✕。 */
  function buildBar(): HTMLElement {
    const bar = el("header", "board__bar");
    const crest = el("span", "board__crest");
    crest.dataset.slot = "crest";
    crest.setAttribute("aria-hidden", "true");
    bar.appendChild(crest);

    const title = el("h1", "board__title");
    title.appendChild(el("span", "board__title-plain", "冒险者公会 · "));
    title.appendChild(el("span", "board__title-gold", "任务公告栏"));
    bar.appendChild(title);

    const close = el("button", "board__close", "✕");
    close.type = "button";
    close.dataset.action = "close-board";
    close.setAttribute("aria-label", "关闭公告栏");
    close.onclick = () => options.onBack();
    bar.appendChild(close);
    return bar;
  }

  /** 两 Tab：悬赏任务 / 我的委托。 */
  function buildTabs(view: ListState): HTMLElement {
    const tabs = el("div", "board__tabs");
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "公告栏分区");
    TABS.forEach((spec) => {
      const on = spec.id === view.tab;
      const btn = el("button", "board__tab" + (on ? " is-on" : ""));
      btn.type = "button";
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.dataset.tab = spec.id;
      btn.appendChild(el("span", "board__tab-label", spec.label));
      btn.addEventListener("click", () => {
        if (state.screen === "list" && state.tab === spec.id) return;
        pendingScroll = 0;
        goList({ screen: "list", tab: spec.id });
      });
      tabs.appendChild(btn);
    });
    return tabs;
  }

  /** T-033：最近委托轻量索引（昵称 + 分类 + 15 分钟时间；完整内容在笔记）。只读，不写存储。 */
  function buildRecentSection(): HTMLElement {
    const section = el("section", "recent");
    section.dataset.role = "recent-quests";
    section.dataset.state = recentStatus;
    section.setAttribute("aria-label", "最近委托");

    const head = el("div", "recent__head");
    head.appendChild(el("h2", "recent__title", "最近委托"));
    head.appendChild(el("span", "recent__sub", "最多显示 5 条"));
    section.appendChild(head);

    if (recentStatus === "loading") {
      const state = el("p", "recent__state", "正在读取最近委托…");
      state.dataset.role = "recent-state";
      section.appendChild(state);
    } else if (recentStatus === "empty") {
      const state = el("p", "recent__state", "最近还没有人发布委托。");
      state.dataset.role = "recent-state";
      section.appendChild(state);
    } else if (recentStatus === "ready") {
      const list = el("ol", "recent__list");
      recentEntries.forEach((entry) => {
        const item = el("li", "recent__item");
        item.dataset.rank = String(entry.rank);
        item.appendChild(el("span", "recent__rank", String(entry.rank)));
        const body = el("span", "recent__body");
        body.appendChild(el("span", "recent__name", entry.nickname));
        body.appendChild(
          el(
            "span",
            "recent__meta",
            `${categoryLabel(entry.category)} · ${formatRecentQuestTime(entry.postedAt)}`,
          ),
        );
        item.appendChild(body);
        list.appendChild(item);
      });
      section.appendChild(list);
    }

    section.appendChild(
      el(
        "p",
        "recent__hint",
        "完整内容见小红书 #冒险者公会任务单 笔记；这里只显示昵称、分类与时间。",
      ),
    );
    return section;
  }

  /** 只在列表页重绘并保留滚动位置；表单/详情不打断。 */
  function refreshListForRecent(): void {
    if (destroyed || state.screen !== "list") return;
    pendingScroll = currentScroll();
    render();
  }

  /** 拉取最近委托榜；2002 有限退避，1005/1006/失败隐藏降级，绝不伪造列表。 */
  async function loadRecentQuests(attempt = 0, silent = false): Promise<void> {
    if (destroyed) return;
    const seq = ++recentFetchSeq;
    if (!silent) {
      recentStatus = "loading";
      refreshListForRecent();
    }
    const res = await fetchRankList(RECENT_BOARD, RECENT_PERIOD);
    if (destroyed || seq !== recentFetchSeq) return;
    if (!res.ok) {
      if (res.reason === "failed" && res.code === 2002 && attempt < 3) {
        recentStatus = "loading";
        refreshListForRecent();
        if (recentRetryTimer !== null) clearTimeout(recentRetryTimer);
        recentRetryTimer = setTimeout(() => {
          recentRetryTimer = null;
          void loadRecentQuests(attempt + 1, false);
        }, 500 * Math.pow(2, attempt));
        return;
      }
      recentEntries = [];
      recentStatus = "hidden";
      refreshListForRecent();
      return;
    }
    recentEntries = buildRecentQuestEntries(res.rows, nowFn());
    recentStatus = recentEntries.length > 0 ? "ready" : "empty";
    refreshListForRecent();
  }

  /** postNote 成功后提交最近委托分数；失败静默降级，不阻断本地流程与笔记发布。 */
  async function syncRecentQuestToRanking(quest: Quest): Promise<void> {
    if (!canSubmitRankScore()) return;
    const score = encodeRecentQuestScore(quest.createdAt, quest.category);
    if (score === null) return;
    const res = await submitRankScore(RECENT_BOARD, score);
    if (destroyed || !res.ok) return;
    if (canFetchRankList()) await loadRecentQuests(0, true);
  }

  function buildList(scroll: HTMLElement, view: ListState): void {
    if (publishedNotice) {
      const notice = el("p", "publish__notice", publishedNotice);
      notice.dataset.notice = "published";
      notice.setAttribute("role", "status");
      scroll.appendChild(notice);
    }
    if (intentNotice) {
      const notice = el("p", "publish__notice", intentNotice);
      notice.dataset.notice = "accept-intent";
      notice.setAttribute("role", "status");
      scroll.appendChild(notice);
    }
    if (boardNotice) {
      const notice = el("p", "publish__notice", boardNotice);
      notice.dataset.notice = "board";
      notice.setAttribute("role", "status");
      scroll.appendChild(notice);
    }
    if (questsReadFailed) {
      const warn = el("div", "notice board__readfail");
      warn.dataset.role = "quests-read-failed";
      warn.appendChild(
        el("p", "", "读取本机委托失败：页面没有把空结果写回，原记录保持不变。可稍后重试。"),
      );
      const retry = el("button", "secondary", "重新读取本机委托");
      retry.type = "button";
      retry.dataset.action = "retry-load";
      retry.addEventListener("click", () => void reloadLocal());
      warn.appendChild(retry);
      scroll.appendChild(warn);
    }
    const hint = el(
      "p",
      "notice board__local-hint",
      "本机保存 · 不会同步完整委托；最近委托只展示轻量索引，完整内容请到小红书搜索 #冒险者公会任务单。本工具只生成分享卡片，不提供交易、担保、支付或履约，请勿填写隐私及联系方式。",
    );
    hint.dataset.role = "board-local-hint";
    scroll.appendChild(hint);

    if (view.tab === "all" && recentStatus !== "hidden") {
      scroll.appendChild(buildRecentSection());
    }

    const visible = (view.tab === "mine" ? quests.filter((q) => q.publisher === "me") : quests.slice())
      .sort((a, b) => b.createdAt - a.createdAt);
    const showPinned = view.tab === "all";
    const total = visible.length + (showPinned ? 1 : 0);
    main.dataset.count = String(total);

    if (total === 0) {
      scroll.appendChild(buildEmpty());
    } else {
      const list = el("div", "board__list");
      list.dataset.count = String(total);
      if (showPinned) list.appendChild(buildPinnedCard());
      visible.forEach((quest) => list.appendChild(buildCard(quest)));
      scroll.appendChild(list);
    }

    // 兼容旧「返回公会场景」入口与测试（主关闭按钮为标题条 ✕ close-board）。
    const back = el("button", "secondary board__leave", "返回公会场景");
    back.type = "button";
    back.dataset.action = "back";
    back.addEventListener("click", () => options.onBack());
    scroll.appendChild(back);
  }

  /** 空状态（T-025）：最多一行短句 + 去发布按钮。 */
  function buildEmpty(): HTMLElement {
    const stub = el("section", "stub board__empty");
    const art = el("span", "board__empty-art");
    art.setAttribute("aria-hidden", "true");
    stub.appendChild(art);
    stub.appendChild(el("p", "stub__title", "还没有发布过委托"));
    const goBtn = el("button", "primary board__empty-cta", "去发布委托");
    goBtn.type = "button";
    goBtn.dataset.action = "empty-publish";
    goBtn.addEventListener("click", () => {
      pendingScroll = 0;
      go({ screen: "publish" });
    });
    stub.appendChild(goBtn);
    return stub;
  }

  /** 底部固定区：金色主按钮「发布委托」+ 次按钮「发布求接帖」。 */
  function buildFoot(): HTMLElement {
    const foot = el("footer", "board__foot");
    const publish = el("button", "primary board__publish");
    publish.type = "button";
    publish.dataset.action = "publish";
    const quill = el("span", "board__quill");
    quill.dataset.slot = "icon-quill";
    quill.setAttribute("aria-hidden", "true");
    publish.appendChild(quill);
    publish.appendChild(el("span", "board__publish-label", "发布委托"));
    publish.addEventListener("click", () => {
      pendingScroll = 0;
      go({ screen: "publish" });
    });
    foot.appendChild(publish);

    const intent = el("button", "secondary board__publish-intent", "发布求接帖");
    intent.type = "button";
    intent.dataset.action = "publish-intent-entry";
    intent.addEventListener("click", () => {
      pendingScroll = 0;
      clearTransient();
      boardNotice = "请选择一条委托，点卡片或详情里的「发布求接帖」，填写技能、可投入时间和期望谢礼。";
      if (state.screen !== "list" || state.tab !== "all") {
        lastList = { screen: "list", tab: "all" };
        state = { screen: "list", tab: "all" };
        wantFocus = true;
      }
      render();
    });
    foot.appendChild(intent);
    return foot;
  }

  function buildCard(quest: Quest): HTMLElement {
    const card = el("article", "quest-card");
    card.dataset.questId = quest.id;
    card.dataset.cat = quest.category;
    card.dataset.status = quest.status;

    // 左：40×40 类别插画（P-10 槽位 cat-code / cat-art；缺图 CSS 占位像素风）
    const icon = el("span", "quest-card__icon qc-icon qc-icon--" + quest.category);
    icon.dataset.slot = "cat-" + quest.category;
    icon.setAttribute("aria-hidden", "true");
    card.appendChild(icon);

    // 中：标题 + 徽章 + 元信息
    const mid = el("div", "quest-card__main");
    mid.appendChild(el("span", "quest-card__title", quest.title));

    const tags = el("span", "quest-card__tags");
    tags.appendChild(
      el(
        "span",
        "quest-badge quest-badge--" + quest.category + " quest-badge--" + quest.status,
        shortCategoryLabel(quest.category) + " · " + statusLabel(quest.status),
      ),
    );
    if (quest.publisher === "me") {
      tags.appendChild(el("span", "quest-badge quest-badge--mine", "我发布的"));
      if (quest.postedToNote === true) {
        tags.appendChild(el("span", "quest-badge quest-badge--posted", "已提交发布页"));
      }
    }
    mid.appendChild(tags);

    mid.appendChild(
      el(
        "span",
        "quest-card__meta",
        "发布者：" + publisherLabel(quest, nickname) + " · " + formatQuestDate(quest.createdAt),
      ),
    );
    card.appendChild(mid);

    // 右：谢礼小标签 + 文本（不显示 ¥ / 金币 / 剩余天数 / 人数）+ 动作按钮
    const side = el("div", "quest-card__side");
    const reward = el("span", "quest-card__reward");
    reward.appendChild(el("span", "quest-card__reward-k", "谢礼"));
    reward.appendChild(el("span", "quest-card__reward-v", quest.rewardLabel));
    side.appendChild(reward);

    if (quest.publisher !== "me" && canAcceptQuest(quest, [])) {
      const take = el("button", "quest-card__act quest-card__act--blue", "发布求接帖");
      take.type = "button";
      take.dataset.action = "accept-card";
      take.dataset.questId = quest.id;
      take.disabled = intentBusy;
      take.addEventListener("click", (ev) => {
        ev.stopPropagation();
        go({ screen: "intent", questId: quest.id });
      });
      side.appendChild(take);
      const err = el("span", "err quest-card__err", intentErrorFor === quest.id ? intentError || "" : "");
      err.dataset.err = "accept";
      err.dataset.questId = quest.id;
      side.appendChild(err);
    } else {
      const open = el("button", "quest-card__act quest-card__act--gold", "查看详情");
      open.type = "button";
      open.dataset.action = "detail";
      open.dataset.questId = quest.id;
      open.addEventListener("click", (ev) => {
        ev.stopPropagation();
        go({ screen: "detail", id: quest.id });
      });
      side.appendChild(open);
    }
    card.appendChild(side);

    card.addEventListener("click", () => go({ screen: "detail", id: quest.id }));
    return card;
  }

  /** T-022 置顶虚拟任务卡：仅 all/all 列表最前；金边 + 「征集」角标；双 CTA：发布悬赏 / 接取任务。 */
  function buildPinnedCard(): HTMLElement {
    const quest = PINNED_QUEST;
    const card = el("article", "quest-card quest-card--pinned");
    card.dataset.questId = quest.id;
    card.dataset.cat = "pinned";
    card.dataset.status = "open";
    card.dataset.pinned = "1";
    card.dataset.readOnly = "1";

    const icon = el("span", "quest-card__icon qc-icon qc-icon--code");
    icon.dataset.slot = "cat-code";
    icon.setAttribute("aria-hidden", "true");
    icon.appendChild(el("span", "quest-card__pin-flag", "征集"));
    card.appendChild(icon);

    const mid = el("div", "quest-card__main");
    mid.appendChild(el("span", "quest-card__title", quest.title));
    const tags = el("span", "quest-card__tags");
    tags.appendChild(el("span", "quest-badge quest-badge--pinned", "置顶 · 征集"));
    mid.appendChild(tags);
    mid.appendChild(el("span", "quest-card__meta", "悬赏人发布委托 · 冒险者发布求接帖"));
    card.appendChild(mid);

    const side = el("div", "quest-card__side");
    const pub = el("button", "quest-card__act quest-card__act--gold", "发布委托");
    pub.type = "button";
    pub.dataset.action = "pinned-publish";
    pub.addEventListener("click", (ev) => {
      ev.stopPropagation();
      pendingScroll = 0;
      go({ screen: "publish" });
    });
    side.appendChild(pub);

    const take = el("button", "quest-card__act quest-card__act--blue", "发布求接帖");
    take.type = "button";
    take.dataset.action = "accept-card";
    take.dataset.questId = quest.id;
    take.disabled = intentBusy;
    take.addEventListener("click", (ev) => {
      ev.stopPropagation();
      go({ screen: "intent", questId: quest.id });
    });
    side.appendChild(take);

    const err = el("span", "err quest-card__err", intentErrorFor === quest.id ? intentError || "" : "");
    err.dataset.err = "accept";
    err.dataset.questId = quest.id;
    side.appendChild(err);
    card.appendChild(side);

    card.addEventListener("click", () => go({ screen: "detail", id: quest.id }));
    return card;
  }

  function buildDetail(scroll: HTMLElement, id: string): void {
    const backList = el("button", "secondary board__back", "← 返回列表");
    backList.type = "button";
    backList.dataset.action = "back-list";
    backList.addEventListener("click", () => goList({ ...lastList }));
    scroll.appendChild(backList);

    const quest = resolveQuest(id);
    if (!quest) {
      scroll.appendChild(buildPanelHead("任务不存在或已失效"));
      const stub = el("section", "stub board__missing");
      stub.appendChild(el("p", "stub__title", "这条任务找不到了"));
      scroll.appendChild(stub);
      return;
    }

    const pinned = isPinnedQuestId(quest.id);
    if (pinned) {
      main.dataset.pinned = "1";
      main.dataset.readOnly = "1";
    }
    scroll.appendChild(
      buildPanelHead(
        quest.title,
        pinned ? "公会征集 · 置顶" : categoryLabel(quest.category) + " · " + statusLabel(quest.status),
      ),
    );

    if (intentNotice) {
      const notice = el("p", "publish__notice", intentNotice);
      notice.dataset.notice = "accept-intent";
      notice.setAttribute("role", "status");
      scroll.appendChild(notice);
    }
    if (postNotice) {
      const notice = el("p", "publish__notice", postNotice.text);
      notice.dataset.notice = postNotice.kind;
      notice.setAttribute("role", "status");
      scroll.appendChild(notice);
    }

    const detail = el("div", "quest-detail");
    detail.dataset.questId = quest.id;
    if (pinned) {
      detail.dataset.pinned = "1";
      detail.dataset.readOnly = "1";
    }
    // 详情页类别位（P-10 槽位 cat-code / cat-art；置顶虚拟任务用 code 槽占位）
    const visualCat = pinned ? "code" : quest.category;
    const detailCat = el("span", "quest-card__icon quest-detail__cat qc-icon qc-icon--" + visualCat);
    detailCat.dataset.slot = "cat-" + visualCat;
    detailCat.setAttribute("aria-hidden", "true");
    detail.appendChild(detailCat);
    detail.appendChild(detailRow("描述", quest.description));
    detail.appendChild(detailRow("交付说明", quest.deliveryNote));
    detail.appendChild(detailRow("谢礼", quest.rewardLabel));
    detail.appendChild(detailRow("分类", categoryLabel(quest.category)));
    detail.appendChild(detailRow("状态", pinned ? "征集" : statusLabel(quest.status)));
    detail.appendChild(detailRow("发布者", publisherLabel(quest, nickname)));
    detail.appendChild(detailRow("发布时间", formatQuestDate(quest.createdAt)));
    scroll.appendChild(detail);

    scroll.appendChild(buildDetailActions(quest));
  }

  /** 详情 / 发布页的纸面标题（替代旧 screen__head；T-025 起说明副标题可选）。 */
  function buildPanelHead(title: string, sub?: string): HTMLElement {
    const head = el("header", "board__head");
    head.appendChild(el("p", "eyebrow", "冒险者公会"));
    head.appendChild(el("h2", "board__head-title", title));
    if (sub) head.appendChild(el("p", "board__head-sub", sub));
    return head;
  }

  /** 详情底部操作区（T-022：接取/发布走 postNote；置顶虚拟任务双 CTA；旧接取只读）。 */
  function buildDetailActions(quest: Quest): HTMLElement {
    const actions = el("div", "quest-actions");
    const pinned = isPinnedQuestId(quest.id);

    if (pinned) {
      const pub = el("button", "secondary", "发布委托");
      pub.type = "button";
      pub.dataset.action = "pinned-publish";
      pub.addEventListener("click", () => {
        pendingScroll = 0;
        go({ screen: "publish" });
      });
      actions.appendChild(pub);

      const accept = el("button", "primary", "发布求接帖");
      accept.type = "button";
      accept.dataset.action = "accept";
      accept.disabled = intentBusy;
      accept.addEventListener("click", () => {
        pendingScroll = 0;
        go({ screen: "intent", questId: quest.id });
      });
      actions.appendChild(accept);

      const err = el("p", "err", intentErrorFor === quest.id ? intentError || "" : "");
      err.dataset.err = "accept";
      actions.appendChild(err);

      if (intentFallbackFor === quest.id) {
        actions.appendChild(buildCommentGuide(quest));
        if (saveFallback && canSaveImage()) appendSaveFallback(actions, quest, err);
      }
      appendShare(actions, quest);
      return actions;
    }

    if (quest.publisher === "me") {
      const post = el("button", "primary", "提交到小红书发布页");
      post.type = "button";
      post.dataset.action = "post-note";
      post.disabled = postBusy;
      post.addEventListener("click", () => void postToWall(quest.id));
      actions.appendChild(post);

      const topicHint = el("p", "quest-actions__hint note-topic-hint", NOTE_TOPIC_HINT);
      topicHint.dataset.role = "note-topic-hint";
      actions.appendChild(topicHint);

      if (quest.postedToNote === true) {
        actions.appendChild(
          el(
            "p",
            "quest-actions__hint quest-actions__hint--posted",
            "已提交过发布页（不代表审核通过）· 是否发布以小红书为准",
          ),
        );
      }

      const err = el("p", "err", postError || "");
      err.dataset.err = "post-note";
      actions.appendChild(err);

      if (saveFallback && canSaveImage()) appendSaveFallback(actions, quest, err);

      // 50 条上限整理入口：确认删除本机记录，释放名额；不影响已发布的小红书笔记。
      const delBtn = el("button", "secondary", "删除本机委托…");
      delBtn.type = "button";
      delBtn.dataset.action = "delete-quest";
      delBtn.addEventListener("click", () => {
        deleteError = null;
        confirmDeleteId = quest.id;
        render();
      });
      actions.appendChild(delBtn);
      if (confirmDeleteId === quest.id) {
        const confirm = el("div", "delete-confirm");
        confirm.dataset.role = "delete-confirm";
        confirm.appendChild(
          el("p", "quest-actions__hint", "确认删除这条本机委托？会释放 1 个名额；小红书上已发布的笔记不会被删除。"),
        );
        const yes = el("button", "primary", "确认删除");
        yes.type = "button";
        yes.dataset.action = "delete-confirm";
        yes.disabled = postBusy;
        yes.addEventListener("click", () => void confirmDelete(quest.id));
        confirm.appendChild(yes);
        const no = el("button", "secondary", "取消");
        no.type = "button";
        no.dataset.action = "delete-cancel";
        no.addEventListener("click", () => {
          confirmDeleteId = null;
          deleteError = null;
          render();
        });
        confirm.appendChild(no);
        if (deleteError) {
          const derr = el("p", "err", deleteError);
          derr.dataset.err = "delete";
          confirm.appendChild(derr);
        }
        actions.appendChild(confirm);
      } else if (deleteError) {
        const derr = el("p", "err", deleteError);
        derr.dataset.err = "delete";
        actions.appendChild(derr);
      }

      appendShare(actions, quest);
      return actions;
    }
    if (quest.acceptedBy === "me") {
      actions.appendChild(el("p", "quest-actions__hint", "已接取（我）"));
      appendShare(actions, quest);
      return actions;
    }
    if (!canAcceptQuest(quest, [])) {
      actions.appendChild(el("p", "quest-actions__hint", "已被接取（公会委托）"));
      appendShare(actions, quest);
      return actions;
    }

    const accept = el("button", "primary", "发布求接帖");
    accept.type = "button";
    accept.dataset.action = "accept";
    accept.disabled = intentBusy;
    accept.addEventListener("click", () => {
      pendingScroll = 0;
      go({ screen: "intent", questId: quest.id });
    });
    actions.appendChild(accept);

    const err = el("p", "err", intentErrorFor === quest.id ? intentError || "" : "");
    err.dataset.err = "accept";
    actions.appendChild(err);

    if (intentFallbackFor === quest.id) {
      actions.appendChild(buildCommentGuide(quest));
      if (saveFallback && canSaveImage()) appendSaveFallback(actions, quest, err);
    }
    appendShare(actions, quest);
    return actions;
  }

  /** 详情底部「分享公会」：优先分享实际卡片图片，平台不支持/失败时降级分享小工具卡片，再不行提示保存卡片。 */
  function appendShare(actions: HTMLElement, quest: Quest): void {
    if (!canShare()) return;
    const wrap = el("div", "detail-share");
    const btn = el("button", "secondary detail-share__btn", shareBusy ? "正在打开分享…" : "分享公会");
    btn.type = "button";
    btn.dataset.action = "share-card";
    btn.disabled = shareBusy;
    btn.addEventListener("click", () => void shareCard(quest));
    wrap.appendChild(btn);
    if (shareNotice) {
      const note = el("p", "detail-share__notice", shareNotice);
      note.dataset.role = "share-notice";
      note.setAttribute("role", "status");
      wrap.appendChild(note);
    }
    actions.appendChild(wrap);
  }

  async function shareCard(quest: Quest): Promise<void> {
    if (shareBusy || destroyed) return;
    shareBusy = true;
    shareNotice = null;
    render();
    let imageOk = false;
    try {
      const card = await cardGenerator(quest, nickname);
      if (destroyed) return;
      if (card.ok) {
        const imgRes = await shareCardImage(card.dataUrl);
        if (destroyed) return;
        imageOk = imgRes.ok;
      }
    } catch {
      imageOk = false;
    }
    if (imageOk) {
      shareBusy = false;
      shareNotice = "已打开分享面板，可分享这张公会卡片图片；是否送达以小红书为准。";
      if (state.screen === "detail") render();
      return;
    }
    const res = await shareMiniTool({ type: "card" });
    if (destroyed) return;
    shareBusy = false;
    if (res.ok) {
      shareNotice = "当前版本不能直接分享图片，已改为分享「冒险者公会」小工具卡片；是否送达以小红书为准。";
    } else if (res.reason === "rate-limited") {
      shareNotice = "今天的分享次数到上限了，明天再试吧。";
    } else if (res.reason === "blocked") {
      shareNotice = "当前容器打不开分享面板，请在全屏页面里再试；也可以保存卡片到相册。";
    } else {
      shareNotice = "分享面板暂时打不开，可稍后再试，或保存卡片到相册。";
    }
    if (state.screen === "detail") render();
  }

  /**
   * T-016b 相册兜底（T-022 复用）：卡片 dataUrl 预生成；相册调用必须在点击回调同步栈内完成
   * （调用前不得 await）。全包只保留这一处平台方法字面量与 .onclick 绑定。
   */
  function appendSaveFallback(actions: HTMLElement, quest: Quest, err: HTMLElement): void {
    if (!savedCardBusy && !(savedCardFor === quest.id && savedCardUrl)) prepareSaveCard(quest);
    const ready = savedCardFor === quest.id && savedCardUrl !== null;
    const saveBtn = el("button", "secondary", ready ? "保存卡片到相册" : "卡片准备中…");
    saveBtn.type = "button";
    saveBtn.dataset.action = "save-card";
    saveBtn.disabled = !ready || postBusy;
    // T-016b：平台扫描器按字面找 "click" / 'click' 或 .onclick，不认压缩后的反引号 click；
    // 用 onclick 绑定，保证产物保留 .onclick 且相册调用在其同步回调内（JS-MEDIA-001）。
    saveBtn.onclick = () => {
      if (postBusy || destroyed) return;
      const url = savedCardFor === quest.id ? savedCardUrl : null;
      if (!url) {
        postError = "卡片还在准备，请稍等一下再点。";
        err.textContent = postError;
        return;
      }
      const mt = getMiniTool();
      if (!mt || !canSaveImage()) {
        postError = "没能保存到相册，可稍后再试";
        err.textContent = postError;
        return;
      }
      postBusy = true;
      postError = null;
      postNotice = null;
      saveBtn.disabled = true;
      err.textContent = "";
      const tool = mt as unknown as {
        saveImageToPhotosAlbum(opts: { filePath: string }): Promise<{ errMsg?: string }> | { errMsg?: string };
      };
      let ret: Promise<{ errMsg?: string }> | { errMsg?: string };
      try {
        // JS-MEDIA-001：唯一的相册写入调用点，在 click 回调同步栈内直接调用（之前不得有异步等待）。
        ret = tool.saveImageToPhotosAlbum({ filePath: url });
      } catch {
        ret = Promise.reject(new Error("save-failed"));
      }
      Promise.resolve(ret).then(
        (res) => {
          if (destroyed) return;
          postBusy = false;
          if (isMiniToolOk(res)) {
            postNotice = { kind: "saved-card", text: "卡片已保存到相册，可手动发布笔记" };
            postError = null;
            render();
          } else {
            postError = "没能保存到相册，可稍后再试";
            err.textContent = postError;
            saveBtn.disabled = false;
          }
        },
        () => {
          if (destroyed) return;
          postBusy = false;
          postError = "没能保存到相册，可稍后再试";
          err.textContent = postError;
          saveBtn.disabled = false;
        },
      );
    };
    actions.appendChild(saveBtn);
  }

  /** 评论区接单区（T-009 Q2 / Q4）：说明行 + 条件按钮 + 可选中话术 + 话题行；不写存储。 */
  function buildCommentGuide(quest: Quest): HTMLElement {
    const guide = el("div", "comment-guide");
    guide.dataset.role = "comment-guide";
    guide.appendChild(
      el("p", "quest-actions__hint", "想在小红书让对方看到你接了？可以去这条任务的笔记评论区留言"),
    );

    if (canOpenComment()) {
      const btn = el("button", "secondary", "去评论区接单");
      btn.type = "button";
      btn.dataset.action = "comment-guide";
      btn.disabled = commentBusy;
      btn.addEventListener("click", () => void openCommentGuide(quest.id));
      guide.appendChild(btn);

      const err = el("p", "err");
      err.dataset.err = "comment-guide";
      err.textContent = commentError || "";
      guide.appendChild(err);
    }

    const draft = el("p", "comment-draft", buildCommentDraft(quest, nickname));
    draft.dataset.role = "comment-draft";
    guide.appendChild(draft);

    guide.appendChild(
      el("p", "comment-guide__hint", "长按选中上面的留言，复制后到小红书对应任务的笔记评论区粘贴"),
    );

    const topic = el("p", "topic-guide__topic", NOTE_TOPIC);
    topic.dataset.role = "topic-line";
    guide.appendChild(topic);
    guide.appendChild(
      el("p", "comment-guide__hint", "也可以在小红书搜索这个话题，看看别人公开出来的任务单。"),
    );
    return guide;
  }

  /** 唤起评论区并带评论草稿（T-009 Q3 / Q4 / Q7）：卡图 filePath 可选；点击即记事件；失败给手动指引文案。 */
  async function openCommentGuide(id: string): Promise<void> {
    if (commentBusy || destroyed) return;
    const quest = resolveQuest(id);
    if (!quest || quest.publisher === "me") return;
    if (!canAcceptQuest(quest, [])) return;

    commentError = null;
    commentBusy = true;
    const btn = main.querySelector('[data-action="comment-guide"]') as HTMLButtonElement | null;
    const err = main.querySelector('[data-err="comment-guide"]') as HTMLElement | null;
    if (btn) btn.disabled = true;
    if (err) err.textContent = "";

    let media: { media_type: "image"; cover_image_url: string }[] | undefined;
    const card = await cardGenerator(quest, nickname);
    if (card.ok) {
      const tempPath = await writeTempImage(card.dataUrl);
      if (destroyed) return;
      if (tempPath) media = [{ media_type: "image", cover_image_url: tempPath }];
    }

    void appendEvent(store, "comment_guide_opened");
    const res = await openCommentDraft({
      payload: {
        action: "post_comment",
        content: buildCommentDraft(quest, nickname),
        ...(media ? { media_bean: media } : {}),
        miniToolSnapshotInfo: JSON.stringify({ v: 1, q: quest.id }).slice(0, 2048),
      },
      saveToAlbum: false,
    });
    if (destroyed) return;
    commentBusy = false;
    if (btn) btn.disabled = false;
    if (res.ok) return;
    commentError = "没能唤起评论区；可以长按选中上面的留言，复制后到小红书里手动评论。";
    if (err) err.textContent = commentError;
  }

  /** 进详情并展示求接失败/成功提示（不丢 comment-guide 草稿）。 */
  function showIntentResult(questId: string, notice: string | null, error: string | null): void {
    publishedNotice = null;
    intentNotice = notice;
    intentError = error;
    intentErrorFor = error ? questId : null;
    intentFallbackFor = error ? questId : null;
    saveFallback = error ? canSaveImage() : false;
    shareNotice = null;
    postNotice = null;
    postError = null;
    commentError = null;
    boardNotice = null;
    confirmDeleteId = null;
    deleteError = null;
    intentBusy = false;
    intentBusyState = false;
    state = { screen: "detail", id: questId };
    wantFocus = true;
    render();
  }

  /**
   * T-030 求接表单：先生成并保存本机 generated 记录 → 生成求接名片 → postNote；
   * 只有发布页唤起成功才 mark submitted；取消/失败保留待提交并打开可复制留言草稿。
   */
  function buildIntentForm(scroll: HTMLElement, questId: string): void {
    const back = el("button", "secondary board__back", "← 返回委托详情");
    back.type = "button";
    back.dataset.action = "back-detail";
    back.addEventListener("click", () => {
      pendingScroll = 0;
      go({ screen: "detail", id: questId });
    });
    scroll.appendChild(back);

    const quest = resolveQuest(questId);
    if (!quest || quest.publisher === "me" || !canAcceptQuest(quest, [])) {
      scroll.appendChild(buildPanelHead("无法发布求接帖"));
      const stub = el("section", "stub");
      stub.appendChild(el("p", "stub__title", "这条委托现在不能发布求接帖"));
      scroll.appendChild(stub);
      return;
    }

    scroll.appendChild(buildPanelHead("发布求接帖"));
    scroll.appendChild(
      el("p", "notice", "想接的委托：" + quest.title + " · 悬赏人：" + publisherLabel(quest, nickname)),
    );
    scroll.appendChild(
      el(
        "p",
        "notice publish__rules",
        "本工具只在本机生成与保存分享卡片，不提供交易、担保、支付或履约；请勿填写隐私及联系方式。",
      ),
    );

    const existing = intentRecords.filter((r) => r.questId === questId && r.status === "generated")[0];
    const form = el("form", "form intent__form");
    form.setAttribute("novalidate", "");
    form.dataset.form = "intent";

    const skill = el("input", "field__input");
    skill.type = "text";
    skill.name = "skill";
    skill.maxLength = INTENT_SKILL_MAX;
    skill.placeholder = "例如：像素头像绘制、简单网页修改";
    skill.value = existing ? existing.skill : "";
    const availability = el("input", "field__input");
    availability.type = "text";
    availability.name = "availability";
    availability.maxLength = INTENT_TIME_MAX;
    availability.placeholder = "例如：今晚 2 小时 / 周末全天";
    availability.value = existing ? existing.availability : "近期可投入，具体可商量";
    const reward = el("input", "field__input");
    reward.type = "text";
    reward.name = "reward";
    reward.maxLength = INTENT_REWARD_MAX;
    reward.placeholder = "例如：一杯热可可 / 小额红包";
    reward.value = existing ? existing.reward : quest.rewardLabel;

    const attachField = (
      labelText: string,
      control: HTMLInputElement,
      fieldName: string,
      max: number,
      hint: string,
    ): void => {
      const field = el("label", "field field--counted");
      field.dataset.field = fieldName;
      field.appendChild(el("span", "field__label", labelText));
      field.appendChild(control);
      const count = el("span", "counter", control.value.length + "/" + max);
      field.appendChild(count);
      control.addEventListener("input", () => {
        count.textContent = control.value.length + "/" + max;
        const slot = form.querySelector('[data-err="' + fieldName + '"]');
        if (slot) slot.textContent = "";
      });
      form.appendChild(field);
      form.appendChild(el("p", "field__hint", hint));
      const err = el("p", "err");
      err.dataset.err = fieldName;
      form.appendChild(err);
    };

    attachField("技能 / 能做的工作", skill, "skill", INTENT_SKILL_MAX, "写清你会做什么，方便悬赏人判断。");
    attachField("可投入时间", availability, "availability", INTENT_TIME_MAX, "写清你能投入的时段和时长。");
    attachField("期望谢礼", reward, "reward", INTENT_REWARD_MAX, "写清你希望得到的谢礼（仅作展示，不由本工具担保）。");

    const formErr = el("p", "err");
    formErr.dataset.err = "form";
    form.appendChild(formErr);

    const submit = el("button", "primary", intentBusyState ? "正在发布…" : "生成求接名片并去发布");
    submit.type = "submit";
    submit.dataset.action = "intent-submit";
    submit.disabled = intentBusyState || intentBusy;
    form.appendChild(submit);

    const topicHint = el("p", "field__hint note-topic-hint", NOTE_TOPIC_HINT);
    topicHint.dataset.role = "note-topic-hint";
    form.appendChild(topicHint);

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      if (intentBusy || destroyed) return;
      const details: IntentNoteDetails = {
        skill: skill.value.trim(),
        availability: availability.value.trim(),
        reward: reward.value.trim(),
      };
      let hasErr = false;
      const setErr = (name: string, msg: string): void => {
        const slot = form.querySelector('[data-err="' + name + '"]');
        if (slot) slot.textContent = msg;
        if (msg) hasErr = true;
      };
      setErr("skill", details.skill ? (details.skill.length > INTENT_SKILL_MAX ? "技能说明太长了" : "") : "请填写技能 / 能做的工作");
      setErr("availability", details.availability ? "" : "请填写可投入时间");
      setErr("reward", details.reward ? "" : "请填写期望谢礼");
      if (hasErr) return;

      intentBusy = true;
      intentBusyState = true;
      submit.disabled = true;
      submit.textContent = "正在保存…";
      formErr.textContent = "";
      const createdAt = nowFn();
      void saveGeneratedIntent(store, {
        questId: quest.id,
        questTitle: quest.title,
        category: quest.category,
        skill: details.skill,
        availability: details.availability,
        reward: details.reward,
        createdAt,
      }).then(
        async (saved) => {
          if (destroyed) return;
          if (!saved.ok) {
            intentBusy = false;
            intentBusyState = false;
            submit.disabled = false;
            submit.textContent = "生成求接名片并去发布";
            formErr.textContent =
              saved.reason === "read-failed"
                ? "读取本机求接记录失败，未覆盖原记录；表单内容已保留，请稍后重试。"
                : saved.reason === "full"
                  ? "本机求接记录已满，请先整理后再试；表单内容已保留。"
                  : "本机求接记录没保存成功；表单内容已保留，请再试一次。";
            return;
          }
          intentRecords = saved.intents;
          const owner = cardOwner();
          const card = await intentCardGenerator({
            quest,
            owner,
            details,
            createdAt,
          });
          if (destroyed) return;
          if (!card.ok) {
            intentBusy = false;
            intentBusyState = false;
            submit.disabled = false;
            submit.textContent = "生成求接名片并去发布";
            formErr.textContent = "已保存本机待提交记录，但名片没能生成（当前环境不支持画布）；可稍后重试。";
            return;
          }
          if (!canPostNote()) {
            showIntentResult(
              quest.id,
              null,
              "已生成并保存本机待提交记录，但当前版本不支持唤起发布页；可在下方复制留言草稿，或稍后重试。",
            );
            return;
          }
          const tempPath = await writeTempImage(card.dataUrl);
          if (destroyed) return;
          const res = await postQuestNote({
            title: buildNoteTitle(quest, "accept-intent"),
            content: buildIntentNoteContent(quest, nickname, details),
            tags: NOTE_TOPIC,
            pageType: "photo_publish",
            mediaInfo: { image_resources: [{ url: tempPath || card.dataUrl }] },
          });
          if (destroyed) return;
          if (!res.ok) {
            const msg =
              res.reason === "cancelled"
                ? "已生成并保存本机待提交记录；已取消发布（取消不算成功），可重试，或在下方复制留言草稿。"
                : res.reason === "unavailable"
                  ? "已生成并保存本机待提交记录，但当前版本不支持唤起发布页；可在下方复制留言草稿。"
                  : "已生成并保存本机待提交记录，但没能提交到小红书发布页；可在下方复制留言草稿，或回详情重试。";
            showIntentResult(quest.id, null, msg);
            return;
          }
          const marked = await markIntentSubmitted(store, quest.id, nowFn());
          if (destroyed) return;
          if (marked.ok) intentRecords = marked.intents;
          void appendEvent(store, "quest_accept_intent_posted");
          showIntentResult(
            quest.id,
            (marked.ok
              ? "已提交到小红书发布页：笔记已提交但不代表审核通过，是否发布以小红书为准。"
              : "已提交到小红书发布页（不代表审核通过）；本机求接记录状态没保存成功，刷新后可能仍显示待提交。") +
              NOTE_TOPIC_HINT,
            null,
          );
        },
        () => {
          if (destroyed) return;
          intentBusy = false;
          intentBusyState = false;
          submit.disabled = false;
          submit.textContent = "生成求接名片并去发布";
          formErr.textContent = "保存失败，表单内容已保留，请再试一次。";
        },
      );
    });
    scroll.appendChild(form);
  }

  /** 确认删除一条本机委托并释放名额；读取失败不写。 */
  async function confirmDelete(id: string): Promise<void> {
    if (destroyed) return;
    deleteError = null;
    const res = await deleteStoredQuest(store, id);
    if (destroyed) return;
    if (!res.ok) {
      deleteError =
        res.reason === "read-failed"
          ? "读取本机委托失败，未删除任何记录；请稍后重试。"
          : res.reason === "write-failed"
            ? "删除没保存成功，本机记录仍在；请再试一次。"
            : "本机找不到这条委托，可能已被删除。";
      render();
      return;
    }
    localQuests = res.quests;
    merged = mergeQuests(SEED_QUESTS, localQuests);
    refreshQuests();
    confirmDeleteId = null;
    clearTransient();
    boardNotice = "已删除本机委托「" + res.quest.title + "」，释放 1 个名额；小红书已发布的笔记不会被删除。";
    lastList = { screen: "list", tab: "mine" };
    state = { screen: "list", tab: "mine" };
    wantFocus = true;
    render();
  }

  async function reloadLocal(): Promise<void> {
    const results = await Promise.all([loadStoredQuestsResult(store), loadIntentsResult(store)]);
    if (destroyed) return;
    const q = results[0];
    const i = results[1];
    questsReadFailed = q.state === "read-failed";
    if (!questsReadFailed) {
      localQuests = q.quests.filter(isQuest).filter((item) => item.publisher === "me");
      merged = mergeQuests(SEED_QUESTS, localQuests);
      refreshQuests();
    }
    if (i.state !== "read-failed") intentRecords = i.intents;
    if (state.screen !== "publish" && state.screen !== "intent") {
      pendingScroll = state.screen === "list" ? currentScroll() : null;
      render();
    }
  }

  /**
   * 发布到小红书（T-008 / T-022）：生成卡片 → postNote 唤起 → 成功记事件并 mark postedToNote。
   * source=publish 时由发布提交自动触发，结果写进列表顶部 publishedNotice；detail 为详情重试。
   */
  async function postToWall(id: string, source: "detail" | "publish" = "detail"): Promise<void> {
    if (postBusy || destroyed) return;
    const quest = findQuest(quests, id);
    if (!quest || quest.publisher !== "me") return;

    postNotice = null;
    postError = null;
    postFailFor = null;
    saveFallback = false;
    postBusy = true;
    const btn = main.querySelector('[data-action="post-note"]') as HTMLButtonElement | null;
    const err = main.querySelector('[data-err="post-note"]') as HTMLElement | null;
    if (btn) btn.disabled = true;
    if (err) err.textContent = "";
    // T-016b 兜底：详情重试时若容器支持相册，立即预生成卡片并显示「卡片准备中…」；
    // 自动发布流程（source=publish）不预生成、不调相册。
    if (source === "detail" && canSaveImage()) {
      saveFallback = true;
      prepareSaveCard(quest);
      render();
    }

    const fail = (reason: "unavailable" | "failed" | "cancelled", message: string): void => {
      if (destroyed) return;
      postBusy = false;
      postError = message;
      postFailFor = id;
      saveFallback = canSaveImage();
      if (reason === "cancelled") postNotice = { kind: "cancelled", text: message };
      if (source === "publish") {
        publishedNotice = (publishedNotice ? publishedNotice + " " : "") + message;
        render();
      } else {
        if (btn) btn.disabled = false;
        if (err) err.textContent = message;
        render();
      }
    };

    if (!canPostNote()) {
      fail(
        "unavailable",
        "没有提交到小红书：当前版本不支持唤起发布页；本机记录已保存，可保存卡片后手动发布。",
      );
      return;
    }

    const card = await cardGenerator(quest, nickname);
    if (destroyed) return;
    if (!card.ok) {
      fail("failed", "没有提交到小红书：卡片没能生成（当前环境不支持画布）；本机记录已保存，可换台设备再试。");
      return;
    }

    const tempPath = await writeTempImage(card.dataUrl);
    if (destroyed) return;
    const imageUrl = tempPath || card.dataUrl;
    const res = await postQuestNote({
      title: buildNoteTitle(quest),
      content: buildNoteContent(quest, nickname),
      tags: NOTE_TOPIC,
      pageType: "photo_publish",
      mediaInfo: { image_resources: [{ url: imageUrl }] },
    });
    if (destroyed) return;

    if (!res.ok) {
      if (res.reason === "cancelled") {
        fail("cancelled", "已取消发布：没有提交到小红书（取消不算成功）；本机记录已保存，可重试或保存卡片。");
      } else if (res.reason === "unavailable") {
        fail(
          "unavailable",
          "没有提交到小红书：当前版本不支持唤起发布页；本机记录已保存，可保存卡片后手动发布。",
        );
      } else {
        fail("failed", "没有提交到小红书：没能唤起发布页；本机记录已保存，可重试或保存卡片手动发布。");
      }
      return;
    }

    void appendEvent(store, "quest_posted_to_note");
    void syncRecentQuestToRanking(quest);
    const marked = await markPostedToNote(store, quest.id);
    if (destroyed) return;
    postBusy = false;
    const okText = "已提交到小红书发布页：笔记已提交但不代表审核通过，是否发布以小红书为准。" + NOTE_TOPIC_HINT;
    postNotice = { kind: "posted", text: okText };
    if (source === "publish") publishedNotice = (publishedNotice ? publishedNotice + " " : "") + okText;

    if (marked.ok) {
      saveFallback = false;
      localQuests = marked.quests;
      merged = mergeQuests(SEED_QUESTS, localQuests);
      refreshQuests();
      postError = null;
      render();
      return;
    }

    if (marked.reason === "write-failed") {
      postError = "发布页已唤起；本地「已提交发布页」标记没保存成功（不影响发布页，刷新后可能看不到标记）。";
      if (source === "publish") publishedNotice = (publishedNotice ? publishedNotice + " " : "") + postError;
      render();
      return;
    }
    if (marked.reason === "read-failed") {
      postError = "发布页已唤起；但读取本机记录失败，没能保存「已提交」标记（原记录未覆盖，刷新后可重试）。";
      if (source === "publish") publishedNotice = (publishedNotice ? publishedNotice + " " : "") + postError;
      render();
      return;
    }

    postError = "本地找不到这条任务了，标记没保存；返回列表刷新看看。";
    if (source === "publish") publishedNotice = (publishedNotice ? publishedNotice + " " : "") + postError;
    void loadStoredQuests(store).then((reloaded) => {
      if (destroyed) return;
      localQuests = reloaded.filter(isQuest).filter((q) => q.publisher === "me");
      merged = mergeQuests(SEED_QUESTS, localQuests);
      refreshQuests();
      render();
    });
  }

  /**
   * T-016：预生成「保存到相册」用的卡片 dataUrl（进入详情 / 兜底按钮出现时触发）。
   * 不触碰相册 API；完成后重绘详情按钮为可点。失败 / 超时（卡片内部 1500 ms + 占位降级）保留未就绪态，不抛。
   */
  function prepareSaveCard(quest: Quest): void {
    if (savedCardBusy) return;
    savedCardBusy = true;
    savedCardFor = quest.id;
    savedCardUrl = null;
    void cardGenerator(quest, nickname)
      .then((card) => {
        savedCardBusy = false;
        if (destroyed) return;
        if (savedCardFor === quest.id && card.ok) savedCardUrl = card.dataUrl;
        else if (savedCardFor === quest.id) savedCardFor = null;
        if (state.screen === "detail" && state.id === quest.id) render();
      })
      .catch(() => {
        savedCardBusy = false;
        if (destroyed) return;
        if (savedCardFor === quest.id) savedCardFor = null;
        if (state.screen === "detail" && state.id === quest.id) render();
      });
  }

  function buildPublish(scroll: HTMLElement): void {
    const backList = el("button", "secondary board__back", "← 返回列表");
    backList.type = "button";
    backList.dataset.action = "back-list";
    backList.addEventListener("click", () => goList({ ...lastList }));
    scroll.appendChild(backList);

    scroll.appendChild(buildPanelHead("发布委托"));

    const sheet = el("div", "board__sheet");
    scroll.appendChild(sheet);
    renderPublishForm({
      mount: sheet,
      store,
      existingIds: quests.map((q) => q.id),
      max: options.localMax,
      now: options.now,
      onManage: () => {
        pendingScroll = 0;
        goList({ screen: "list", tab: "mine" });
      },
      onPublished: (payload: PublishedPayload) => {
        if (destroyed) return;
        localQuests = payload.quests;
        merged = mergeQuests(SEED_QUESTS, localQuests);
        refreshQuests();
        questsReadFailed = false;
        clearTransient();
        const parts: string[] = [];
        if (payload.reset) parts.push("原记录已损坏，已重置为这条新委托。");
        parts.push(
          "已保存到本机：" +
            payload.quest.title +
            (payload.lostOnReload ? "（当前环境不支持本地保存，刷新后会丢失）" : "（排在列表最前；尚未提交到小红书）"),
        );
        publishedNotice = parts.join(" ");
        lastList = { screen: "list", tab: "mine" };
        pendingScroll = 0;
        state = { screen: "list", tab: "mine" };
        wantFocus = true;
        render();
        void appendEvent(store, "quest_published");
        void postToWall(payload.quest.id, "publish");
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

  // 面板 overlay：锁滚动 + Esc 关闭 + 焦点归还。
  const prevActive = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === "Escape" || ev.key === "Esc") {
      ev.preventDefault();
      options.onBack();
    }
  };
  if (typeof document !== "undefined") {
    document.addEventListener("keydown", onKeyDown);
    document.documentElement.classList.add("board-open");
    if (document.body) document.body.classList.add("board-open");
  }

  root.appendChild(main);
  render();

  // 加载最近委托轻量索引（无排行榜能力/版本不足时保持隐藏）。
  if (recentStatus !== "hidden") void loadRecentQuests(0, true);

  // 加载本机发布任务与求接记录（读取失败不当空数组，不写回，显示重试）。
  void Promise.all([loadStoredQuestsResult(store), loadIntentsResult(store)]).then(
    ([storedRes, intentsRes]) => {
      if (destroyed) return;
      questsReadFailed = storedRes.state === "read-failed";
      if (!questsReadFailed) {
        const kept = storedRes.quests.filter(isQuest);
        localQuests = kept;
        merged = mergeQuests(SEED_QUESTS, kept);
        refreshQuests();
      }
      if (intentsRes.state !== "read-failed") intentRecords = intentsRes.intents;
      // 正在发布/求接表单里时不重绘（免得顶掉输入）；列表 / 详情照常刷新。
      if (state.screen === "publish" || state.screen === "intent") return;
      pendingScroll = state.screen === "list" ? currentScroll() : null;
      render();
    },
    () => {
      if (destroyed) return;
      questsReadFailed = true;
      if (state.screen !== "publish" && state.screen !== "intent") render();
    },
  );

  return () => {
    destroyed = true;
    recentFetchSeq += 1;
    if (recentRetryTimer !== null) {
      clearTimeout(recentRetryTimer);
      recentRetryTimer = null;
    }
    if (typeof document !== "undefined") {
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.classList.remove("board-open");
      if (document.body) document.body.classList.remove("board-open");
      if (prevActive && typeof prevActive.focus === "function") {
        try {
          prevActive.focus({ preventScroll: true });
        } catch {
          // 忽略
        }
      }
    }
  };
}