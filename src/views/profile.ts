/**
 * 个人面板视图（S5 / T-007 FR-006；T-028 / FR-013 P-12 重做）。
 *
 * 边界：
 * - 纯只读：加载 guild:v1:quests，不写任何存储；旧 guild:v1:accepted 记录不再展示。
 * - 入口只在大厅 HUD；返回回大厅。
 * - 头像用 drawRosterPortrait 绘制所选 profile.charId（jsdom 无 canvas 静默跳过）；sprite onReady 重绘当前 canvas。
 * - 成长反馈为确定性本地统计（T-007 Q11；T-028 增 EXP 行）；T-025 去静态说明与披露段落，保持简洁。
 * - P-12 素材经 src/render/p12.ts 解析；缺贴图走纯 CSS 深蓝金边兜底。
 */

import {
  genderLabel,
  hairLabel,
  jobLabel,
  outfitLabel,
  raceLabel,
  type CharacterProfile,
} from "../domain/profile";
import { adventureRank, categoryLabel, formatQuestDate, isQuest, statusLabel, type Quest } from "../domain/quest";
import type { KeyValueStore } from "../platform/storage";
import { p12Url } from "../render/p12";
import {
  createSpriteStore,
  dimsFromMeta,
  findRosterEntry,
  roster as defaultRoster,
  type RosterEntry,
  type SpriteStore,
} from "../render/roster";
import { drawRosterPortrait } from "../render/scene";
import { loadIntentsResult, type IntentRecord } from "../state/intentStore";
import { saveProfile } from "../state/profileStore";
import { loadStoredQuestsResult } from "../state/questStore";
import { el } from "./dom";

export interface ProfilePanelOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  store: KeyValueStore;
  onBack: () => void;
  /** 测试注入：角色名册 / 精灵加载器。 */
  rosterList?: readonly RosterEntry[];
  sprites?: SpriteStore;
  /** 入会后更换角色成功后通知上层刷新会话 profile。 */
  onProfileUpdated?: (profile: CharacterProfile) => void;
}

/** EXP 条进度的确定性计算：每级 2 分 = 100 EXP（现有 adventureRank 口径），满级 5 显示 100/100。 */
export function adventureExp(score: number, level: number): number {
  if (level >= 5) return 100;
  const s = isFinite(score) && score > 0 ? Math.floor(score) : 0;
  const lv = isFinite(level) && level > 0 ? Math.floor(level) : 1;
  const within = Math.max(0, s - (lv - 1) * 2);
  return Math.max(0, Math.min(100, within * 50));
}

function p12Image(id: string, className: string, alt = ""): HTMLImageElement | null {
  const url = p12Url(id);
  if (!url) return null;
  const img = document.createElement("img");
  img.className = className;
  img.alt = alt;
  if (!alt) img.setAttribute("aria-hidden", "true");
  img.decoding = "async";
  img.src = url;
  img.addEventListener("error", () => {
    img.classList.add("is-missing");
  });
  return img;
}

export function renderProfilePanel(options: ProfilePanelOptions): () => void {
  const { root, store } = options;
  let profile = options.profile;
  root.textContent = "";

  const main = el("main", "screen profile p12");
  main.dataset.view = "profile";

  let published: Quest[] = [];
  let intents: IntentRecord[] = [];
  let questsReadFailed = false;
  let intentsReadFailed = false;
  let destroyed = false;
  let currentCanvas: HTMLCanvasElement | null = null;

  const list = options.rosterList || defaultRoster();
  const entry = findRosterEntry(list, profile.charId);
  let sprites: SpriteStore | null = options.sprites || null;

  function render(): void {
    main.textContent = "";
    main.dataset.screen = "profile";

    const panel = el("section", "profile__panel p12-panel");
    panel.setAttribute("aria-label", "个人面板");

    // 页头：盾徽 + 冒险者公会 / 个人面板
    const head = el("header", "screen__head profile__head");
    const crest = p12Image("guild-crest", "profile__crest", "");
    if (crest) {
      head.appendChild(crest);
    } else {
      const fallback = el("span", "profile__crest profile__crest--fallback");
      fallback.setAttribute("aria-hidden", "true");
      head.appendChild(fallback);
    }
    const headText = el("div", "profile__headtext");
    headText.appendChild(el("p", "eyebrow", "冒险者公会"));
    headText.appendChild(el("h1", "screen__title profile__title", "个人面板"));
    head.appendChild(headText);
    panel.appendChild(head);

    // 角色资料：大金框头像 + 昵称 + 五维 + 加入日期
    const card = el("section", "profile-card");
    card.dataset.section = "character";

    const avatar = el("div", "profile-avatar");
    const canvas = document.createElement("canvas");
    canvas.className = "avatar__canvas";
    canvas.width = 80;
    canvas.height = 112;
    canvas.setAttribute("aria-label", "角色头像");
    avatar.appendChild(canvas);
    const frameOverlay = el("span", "profile-avatar__frame");
    frameOverlay.setAttribute("aria-hidden", "true");
    avatar.appendChild(frameOverlay);
    card.appendChild(avatar);
    currentCanvas = canvas;

    if (!sprites) {
      let created: SpriteStore | null = null;
      const store_ = createSpriteStore({
        onReady: () => {
          if (destroyed || !currentCanvas) return;
          drawRosterPortrait(currentCanvas, profile, entry, sprites || created);
        },
      });
      created = store_;
      sprites = store_;
      store_.preload(entry ? [entry.sheetUrl, entry.frontUrl] : []);
    }
    drawRosterPortrait(canvas, profile, entry, sprites);

    const info = el("div", "profile-card__info");
    info.appendChild(el("p", "profile-card__name", profile.nickname));
    info.appendChild(
      el(
        "p",
        "profile-card__meta",
        [
          raceLabel(profile.race),
          genderLabel(profile.gender),
          hairLabel(profile.hair),
          outfitLabel(profile.outfit),
          jobLabel(profile.job),
        ].join(" · "),
      ),
    );
    info.appendChild(el("p", "profile-card__meta profile-card__joined", "加入于 " + formatQuestDate(profile.createdAt)));
    card.appendChild(info);
    panel.appendChild(card);

    // 金色分隔线
    const divider = el("div", "profile__divider p12-divider");
    divider.setAttribute("role", "presentation");
    panel.appendChild(divider);

    // 冒险等级 + EXP 行：只统计本机已发布的委托与已提交的求接；generated（取消/失败）不算成功
    const acceptedCount = intents.filter((r) => r.status === "submitted").length;
    const rank = adventureRank(published.length, acceptedCount);
    const exp = adventureExp(rank.score, rank.level);
    const rankBox = el("section", "profile-rank");
    rankBox.dataset.rank = "adventurer";
    rankBox.dataset.exp = String(exp);
    const rankHead = el("div", "profile-rank__head");
    const shield = p12Image("icon-shield", "profile-rank__icon", "");
    if (shield) rankHead.appendChild(shield);
    rankHead.appendChild(el("p", "profile-rank__level", "冒险等级 Lv." + rank.level + " · " + rank.title));
    rankBox.appendChild(rankHead);

    const expRow = el("div", "profile-exp");
    expRow.appendChild(el("span", "profile-exp__label", "EXP"));
    const expBar = el("div", "p12-bar profile-exp__bar");
    expBar.setAttribute("role", "progressbar");
    expBar.setAttribute("aria-label", "冒险等级经验");
    expBar.setAttribute("aria-valuemin", "0");
    expBar.setAttribute("aria-valuemax", "100");
    expBar.setAttribute("aria-valuenow", String(exp));
    const expFrame = el("span", "p12-bar__frame");
    expFrame.setAttribute("aria-hidden", "true");
    const expFill = el("i", "p12-bar__fill profile-exp__fill");
    expFill.style.width = exp <= 0 ? "0" : exp + "%";
    expFill.style.minWidth = exp <= 0 ? "0" : "16px";
    expBar.appendChild(expFrame);
    expBar.appendChild(expFill);
    expRow.appendChild(expBar);
    expRow.appendChild(el("span", "profile-exp__value", exp + " / 100"));
    rankBox.appendChild(expRow);
    panel.appendChild(rankBox);

    // 我发布的 N 条
    const pubSection = el("section", "profile-section");
    pubSection.dataset.section = "published";
    const pubTitle = el("h2", "profile-section__title");
    const scrollIcon = p12Image("icon-scroll", "profile-section__icon", "");
    if (scrollIcon) pubTitle.appendChild(scrollIcon);
    pubTitle.appendChild(document.createTextNode("我发布的 " + published.length + " 条"));
    pubSection.appendChild(pubTitle);
    if (questsReadFailed) {
      pubSection.appendChild(
        el("p", "err profile-read__err", "本机委托暂时读取失败，未覆盖原记录；请稍后再打开个人面板重试。"),
      );
    } else if (published.length === 0) {
      pubSection.appendChild(el("p", "profile-empty", "还没有发布过委托"));
    } else {
      published.forEach((q) => {
        const row = el("div", "profile-row");
        row.dataset.questId = q.id;
        row.appendChild(el("span", "profile-row__title", q.title));
        row.appendChild(
          el(
            "span",
            "profile-row__meta",
            [categoryLabel(q.category), statusLabel(q.status), formatQuestDate(q.createdAt)].join(" · "),
          ),
        );
        pubSection.appendChild(row);
      });
    }
    panel.appendChild(pubSection);

    // 我的求接（本机真实记录：区分已提交 / 待提交；取消或失败不算提交）
    const accSection = el("section", "profile-section");
    accSection.dataset.section = "accepted";
    const accTitle = el("h2", "profile-section__title");
    const accIcon = p12Image("icon-scroll", "profile-section__icon", "");
    if (accIcon) accTitle.appendChild(accIcon);
    accTitle.appendChild(
      document.createTextNode("我的求接 " + intents.length + " 条（已提交 " + acceptedCount + "）"),
    );
    accSection.appendChild(accTitle);
    accSection.appendChild(
      el(
        "p",
        "profile-disclosure",
        "本机记录，不会同步给其他人；本工具只在本机生成与保存分享卡片，不提供交易、担保、支付或履约；请勿填写隐私及联系方式。想看别人的委托，请到小红书搜索 #冒险者公会任务单。",
      ),
    );
    if (intentsReadFailed) {
      accSection.appendChild(
        el("p", "err profile-read__err", "本机求接记录暂时读取失败，未覆盖原记录；请稍后再打开个人面板重试。"),
      );
    } else if (intents.length === 0) {
      accSection.appendChild(el("p", "profile-empty", "还没有发布过求接帖（发布求接帖后本机会保留记录）"));
    } else {
      intents.forEach((rec) => {
        const row = el("div", "profile-row profile-row--intent");
        row.dataset.intentQuest = rec.questId;
        row.dataset.status = rec.status;
        row.appendChild(el("span", "profile-row__title", rec.questTitle));
        row.appendChild(
          el(
            "span",
            "profile-row__meta",
            [
              rec.status === "submitted" ? "已提交到发布页（不代表审核通过）" : "已生成 · 待提交（取消或失败不算提交）",
              formatQuestDate(rec.createdAt),
            ].join(" · "),
          ),
        );
        accSection.appendChild(row);
      });
    }
    panel.appendChild(accSection);

    // 入会后可换角色（保留昵称与加入日期）
    const changeSection = el("section", "profile-section");
    changeSection.dataset.section = "change-character";
    changeSection.appendChild(el("h2", "profile-section__title", "更换角色（入会后可改）"));
    const grid = el("div", "roster profile-roster");
    list.forEach((item) => {
      const btn = el("button", "roster__card" + (item.id === profile.charId ? " is-on" : ""));
      btn.type = "button";
      btn.dataset.charId = item.id;
      btn.setAttribute("aria-pressed", item.id === profile.charId ? "true" : "false");
      btn.appendChild(el("span", "roster__name", item.name));
      const tags = item.tags.length > 0 ? item.tags.join(" · ") : "";
      if (tags) btn.appendChild(el("span", "roster__tags", tags));
      btn.addEventListener("click", () => {
        if (item.id === profile.charId) return;
        const next: CharacterProfile = {
          ...profile,
          charId: item.id,
          ...dimsFromMeta(item.meta),
        };
        void saveProfile(store, next).then(
          (saved) => {
            if (destroyed || !saved) return;
            profile = next;
            if (sprites) sprites.preload([item.sheetUrl, item.frontUrl]);
            if (options.onProfileUpdated) options.onProfileUpdated(next);
            render();
          },
          () => {
            // 保存失败保持原角色
          },
        );
      });
      grid.appendChild(btn);
    });
    changeSection.appendChild(grid);
    panel.appendChild(changeSection);

    // 返回公会场景
    const back = el("button", "secondary p12-btn profile__back", "返回公会场景");
    back.type = "button";
    back.dataset.action = "back";
    back.setAttribute("aria-label", "返回公会场景");
    back.addEventListener("click", () => options.onBack());
    panel.appendChild(back);

    main.appendChild(panel);
  }

  render();
  root.appendChild(main);

  // 加载本机发布任务与求接记录（只读，不写回）。
  void Promise.all([loadStoredQuestsResult(store), loadIntentsResult(store)]).then(
    ([storedRes, intentsRes]) => {
      if (destroyed) return;
      questsReadFailed = storedRes.state === "read-failed";
      intentsReadFailed = intentsRes.state === "read-failed";
      published = storedRes.quests.filter(isQuest).filter((q) => q.publisher === "me");
      intents = intentsRes.intents;
      render();
    },
    () => {
      // 极端情况下两个读取都抛错：明确展示读取失败，不误报为空。
      if (destroyed) return;
      questsReadFailed = true;
      intentsReadFailed = true;
      render();
    },
  );

  return () => {
    destroyed = true;
    currentCanvas = null;
  };
}
