/**
 * 个人面板视图（S5 / T-007 FR-006）：角色资料 + 我发布的 + 我接取的 + 基础成长反馈。
 *
 * 边界：
 * - 纯只读：加载 guild:v1:quests 与 guild:v1:accepted，不写任何存储。
 * - 入口只在大厅 HUD（T-007 Q9）；返回回大厅。
 * - 头像复用 drawAvatar（jsdom 无 canvas 静默跳过，T-007 Q10）。
 * - 成长反馈为确定性本地统计（T-007 Q11），不代表真实信用或交易。
 * - 底部静态披露块（T-010 Q6）：本地演示 / 平台能力取决于容器版本 / 不上报不采集；纯静态无事件无存储。
 */

import {
  genderLabel,
  hairLabel,
  jobLabel,
  outfitLabel,
  raceLabel,
  type CharacterProfile,
} from "../domain/profile";
import {
  SEED_QUESTS,
  adventureRank,
  applyAccepted,
  categoryLabel,
  formatQuestDate,
  isQuest,
  mergeQuests,
  statusLabel,
  type AcceptedRecord,
  type Quest,
} from "../domain/quest";
import type { KeyValueStore } from "../platform/storage";
import {
  createSpriteStore,
  findRosterEntry,
  roster as defaultRoster,
  type RosterEntry,
  type SpriteStore,
} from "../render/roster";
import { drawRosterPortrait } from "../render/scene";
import { loadAccepted } from "../state/acceptedStore";
import { loadStoredQuests } from "../state/questStore";
import { el } from "./dom";

export interface ProfilePanelOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  store: KeyValueStore;
  onBack: () => void;
  /** 测试注入：角色名册 / 精灵加载器。 */
  rosterList?: readonly RosterEntry[];
  sprites?: SpriteStore;
}

interface AcceptedRow {
  quest: Quest;
  at: number;
}

export function renderProfilePanel(options: ProfilePanelOptions): () => void {
  const { root, profile, store } = options;
  root.textContent = "";

  const main = el("main", "screen profile");
  main.dataset.view = "profile";

  let published: Quest[] = [];
  let accepted: AcceptedRecord[] = [];
  let destroyed = false;

  const list = options.rosterList || defaultRoster();
  const entry = findRosterEntry(list, profile.charId);
  let sprites: SpriteStore | null = options.sprites || null;

  function acceptedRows(): AcceptedRow[] {
    const pool = applyAccepted(mergeQuests(SEED_QUESTS, published), accepted);
    const rows: AcceptedRow[] = [];
    accepted.forEach((rec) => {
      const hit = pool.filter((q) => q.id === rec.id && q.acceptedBy === "me")[0];
      if (hit) rows.push({ quest: hit, at: rec.at });
    });
    rows.sort((a, b) => b.at - a.at);
    return rows;
  }

  function render(): void {
    main.textContent = "";
    main.dataset.screen = "profile";

    // 顶部标题
    const head = el("header", "screen__head");
    head.appendChild(el("p", "eyebrow", "冒险者公会"));
    head.appendChild(el("h1", "screen__title", "个人面板"));
    head.appendChild(
      el("p", "screen__sub", "角色资料 · 发布与接取记录 · 基础成长反馈（仅本机）"),
    );
    main.appendChild(head);

    // 角色资料卡
    const card = el("section", "profile-card");
    card.dataset.section = "character";
    const avatar = el("div", "avatar");
    const canvas = document.createElement("canvas");
    canvas.className = "avatar__canvas";
    canvas.width = 80;
    canvas.height = 112;
    canvas.setAttribute("aria-label", "角色头像");
    avatar.appendChild(canvas);
    card.appendChild(avatar);
    if (!sprites) {
      const store_ = createSpriteStore({
        onReady: () => drawRosterPortrait(canvas, profile, entry, sprites),
      });
      store_.preload(entry ? [entry.sheetUrl, entry.frontUrl] : []);
      sprites = store_;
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
    info.appendChild(el("p", "profile-card__meta", "加入于 " + formatQuestDate(profile.createdAt)));
    card.appendChild(info);
    main.appendChild(card);

    // 基础成长反馈
    const rows = acceptedRows();
    const rank = adventureRank(published.length, rows.length);
    const rankBox = el("section", "profile-rank");
    rankBox.dataset.rank = "adventurer";
    rankBox.appendChild(
      el("p", "profile-rank__level", "冒险等级 Lv." + rank.level + " · " + rank.title),
    );
    rankBox.appendChild(
      el("p", "profile-rank__counts", "已发布 " + published.length + " 条 · 已接取 " + rows.length + " 条"),
    );
    rankBox.appendChild(
      el("p", "profile-rank__note", "本地统计，仅作成长反馈，不代表真实信用或交易。"),
    );
    main.appendChild(rankBox);

    // 我发布的
    const pubSection = el("section", "profile-section");
    pubSection.dataset.section = "published";
    pubSection.appendChild(el("h2", "profile-section__title", "我发布的"));
    if (published.length === 0) {
      pubSection.appendChild(
        el("p", "profile-empty", "还没发布过任务，去任务大厅点「发布任务」试试。"),
      );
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
    main.appendChild(pubSection);

    // 我接取的
    const accSection = el("section", "profile-section");
    accSection.dataset.section = "accepted";
    accSection.appendChild(el("h2", "profile-section__title", "我接取的"));
    if (rows.length === 0) {
      accSection.appendChild(
        el("p", "profile-empty", "还没接取过任务，去任务大厅看看公会委托吧。"),
      );
    } else {
      rows.forEach(({ quest, at }) => {
        const row = el("div", "profile-row");
        row.dataset.questId = quest.id;
        row.appendChild(el("span", "profile-row__title", quest.title));
        row.appendChild(
          el(
            "span",
            "profile-row__meta",
            [categoryLabel(quest.category), statusLabel(quest.status), "接取 " + formatQuestDate(at)].join(" · "),
          ),
        );
        accSection.appendChild(row);
      });
    }
    main.appendChild(accSection);

    // 披露块（T-010 Q6）：三条短句，静态展示；「交易」只出现在否定句。
    const disclosure = el("section", "profile__disclosure");
    disclosure.dataset.role = "disclosure";
    disclosure.appendChild(el("h2", "profile__disclosure-title", "关于本工具"));
    disclosure.appendChild(
      el(
        "p",
        "profile__disclosure-line",
        "本工具为本地演示：任务只存在本机，不提供跨用户同步或真实交易。",
      ),
    );
    disclosure.appendChild(
      el(
        "p",
        "profile__disclosure-line",
        "唤起发布页、评论区草稿、保存相册等平台能力取决于容器版本；不可用时给出可选中文本或手动指引。",
      ),
    );
    disclosure.appendChild(
      el("p", "profile__disclosure-line", "不上报数据，不采集不必要的个人信息。"),
    );
    main.appendChild(disclosure);

    const back = el("button", "secondary", "返回公会场景");
    back.type = "button";
    back.dataset.action = "back";
    back.addEventListener("click", () => options.onBack());
    main.appendChild(back);
  }

  render();
  root.appendChild(main);

  // 加载本机发布任务与接取记录，到达后重绘（只读，不写回）。
  void Promise.all([loadStoredQuests(store), loadAccepted(store)]).then(
    ([stored, acceptedRecords]) => {
      if (destroyed) return;
      published = stored.filter(isQuest).filter((q) => q.publisher === "me");
      accepted = acceptedRecords;
      render();
    },
    () => {
      // 读取失败保持空态，不弹错。
    },
  );

  return () => {
    destroyed = true;
  };
}
