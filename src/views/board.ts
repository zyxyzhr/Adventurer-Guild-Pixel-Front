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
  NOTE_TOPIC,
  QUEST_FILTERS,
  SEED_QUESTS,
  applyAccepted,
  buildCommentDraft,
  buildNoteContent,
  buildNoteTitle,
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
import {
  canOpenComment,
  canSaveImage,
  getMiniTool,
  isMiniToolOk,
  openCommentDraft,
  postQuestNote,
  writeTempImage,
} from "../platform/xhs";
import { buildQuestCardDataUrl, type CardDataResult } from "../render/card";
import { appendAccepted, loadAccepted } from "../state/acceptedStore";
import { loadStoredQuests, markPostedToNote } from "../state/questStore";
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
  /** 任务墙提示（T-008）：data-notice="posted" / "saved-card"（只活到下一次导航）。 */
  let postNotice: { kind: "posted" | "saved-card"; text: string } | null = null;
  /** 任务墙错误提示（[data-err="post-note"]），写失败不静默（D-005）。 */
  let postError: string | null = null;
  /** 是否显示「保存卡片到相册」兜底按钮（postNote 不可用 / 失败且容器有相册能力）。 */
  let saveFallback = false;
  /** 任务墙请求进行中（防连点）。 */
  let postBusy = false;
  /**
   * T-016（JS-MEDIA-001）：保存到相册的卡片 dataUrl 预生成缓存。相册 API 的调用必须在点击回调
   * 同步栈内完成（调用前不得 await），所以卡片提前生成、按钮就绪后才可点。
   */
  let savedCardUrl: string | null = null;
  let savedCardFor: string | null = null;
  let savedCardBusy = false;
  const cardGenerator = options.cardBuilder ?? buildQuestCardDataUrl;
  /** 评论区接单唤起进行中（T-009 防连点）。 */
  let commentBusy = false;
  /** 评论区接单唤起失败提示（[data-err="comment-guide"]，T-009）。 */
  let commentError: string | null = null;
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
    postNotice = null;
    postError = null;
    saveFallback = false;
    commentBusy = false;
    commentError = null;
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
        postNotice = null;
        postError = null;
        saveFallback = false;
        commentBusy = false;
        commentError = null;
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

    const topic = el("section", "topic-guide");
    topic.dataset.role = "topic-guide";
    topic.appendChild(el("h2", "topic-guide__title", "去小红书逛逛任务墙"));
    const topicTag = el("p", "topic-guide__topic", NOTE_TOPIC);
    topicTag.dataset.role = "topic-tag";
    topic.appendChild(topicTag);
    topic.appendChild(
      el(
        "p",
        "topic-guide__hint",
        "在小红书搜索这个话题，能看到别人公开出来的任务单；这里列出的是你本机上的任务。",
      ),
    );
    main.appendChild(topic);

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
      if (quest.postedToNote === true) {
        tags.appendChild(el("span", "quest-badge quest-badge--posted", "已发任务墙"));
      }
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
    if (postNotice) {
      const notice = el("p", "publish__notice", postNotice.text);
      notice.dataset.notice = postNotice.kind;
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

      const post = el(
        "button",
        "primary",
        quest.postedToNote === true ? "再次发布到任务墙" : "发布到任务墙",
      );
      post.type = "button";
      post.dataset.action = "post-note";
      post.disabled = postBusy;
      post.addEventListener("click", () => void postToWall(quest.id));
      actions.appendChild(post);

      if (quest.postedToNote === true) {
        actions.appendChild(
          el("p", "quest-actions__hint quest-actions__hint--posted", "已发过任务墙 · 以小红书实际发布结果为准"),
        );
      }

      const err = el("p", "err");
      err.dataset.err = "post-note";
      err.textContent = postError || "";
      actions.appendChild(err);

      if (saveFallback && canSaveImage()) {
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
          const err = main.querySelector('[data-err="post-note"]') as HTMLElement | null;
          const url = savedCardFor === quest.id ? savedCardUrl : null;
          if (!url) {
            postError = "卡片还在准备，请稍等一下再点。";
            if (err) err.textContent = postError;
            return;
          }
          const mt = getMiniTool();
          if (!mt || !canSaveImage()) {
            postError = "没能保存到相册，可稍后再试";
            if (err) err.textContent = postError;
            return;
          }
          postBusy = true;
          postError = null;
          postNotice = null;
          saveBtn.disabled = true;
          if (err) err.textContent = "";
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
              } else {
                postError = "没能保存到相册，可稍后再试";
              }
              render();
            },
            () => {
              if (destroyed) return;
              postBusy = false;
              postError = "没能保存到相册，可稍后再试";
              render();
            },
          );
        };
        actions.appendChild(saveBtn);
      }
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
    actions.appendChild(buildCommentGuide(quest));
    return actions;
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
    const quest = findQuest(quests, id);
    if (!quest || quest.publisher === "me") return;
    if (!canAcceptQuest(quest, accepted.map((r) => r.id))) return;

    commentError = null;
    commentBusy = true;
    const btn = main.querySelector('[data-action="comment-guide"]') as HTMLButtonElement | null;
    const err = main.querySelector('[data-err="comment-guide"]') as HTMLElement | null;
    if (btn) btn.disabled = true;
    if (err) err.textContent = "";

    let media: { media_type: "image"; cover_image_url: string }[] | undefined;
    const card = await buildQuestCardDataUrl(quest, nickname);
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

  /** 发布到任务墙（T-008）：生成卡片 → postNote 唤起 → 成功即记事件并 mark postedToNote。不承诺审核结果。 */
  async function postToWall(id: string): Promise<void> {
    if (postBusy || destroyed) return;
    const quest = findQuest(quests, id);
    if (!quest || quest.publisher !== "me") return;

    postNotice = null;
    postError = null;
    saveFallback = false;
    postBusy = true;
    const btn = main.querySelector('[data-action="post-note"]') as HTMLButtonElement | null;
    const err = main.querySelector('[data-err="post-note"]') as HTMLElement | null;
    if (btn) btn.disabled = true;
    if (err) err.textContent = "";

    const card = await buildQuestCardDataUrl(quest, nickname);
    if (!card.ok) {
      postBusy = false;
      postError = "这张卡片没能生成（当前环境不支持画布），换台设备再试。";
      if (btn) btn.disabled = false;
      if (err) err.textContent = postError;
      return;
    }

    const tempPath = await writeTempImage(card.dataUrl);
    if (destroyed) return;
    const imageUrl = tempPath || card.dataUrl;
    const res = await postQuestNote({
      title: buildNoteTitle(quest),
      content: buildNoteContent(quest, nickname),
      pageType: "photo_publish",
      mediaInfo: { image_resources: [{ url: imageUrl }] },
    });
    if (destroyed) return;

    if (!res.ok) {
      postBusy = false;
      postError =
        res.reason === "unavailable"
          ? "当前版本不支持唤起笔记发布页；可以先保存卡片图片，再在小红书里手动发布笔记。"
          : "没能唤起笔记发布页，请再试一次；也可以先保存卡片图片再手动发布。";
      saveFallback = canSaveImage();
      render();
      return;
    }

    void appendEvent(store, "quest_posted_to_note");
    const marked = await markPostedToNote(store, quest.id);
    if (destroyed) return;
    postBusy = false;
    postNotice = { kind: "posted", text: "已唤起发布页，发布结果以小红书为准。" };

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
      postError = "发布页已唤起；本地「已发任务墙」标记没保存成功（不影响发布页，刷新后可能看不到标记）。";
      render();
      return;
    }

    postError = "本地找不到这条任务了，标记没保存；返回列表刷新看看。";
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
