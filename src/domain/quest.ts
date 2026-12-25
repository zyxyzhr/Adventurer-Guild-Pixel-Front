/**
 * 任务领域模型（S3 / T-005）：Quest 类型、8 条预置种子任务、校验、筛选与合并。
 *
 * 边界（docs/ARCHITECTURE.md「数据模型」）：
 * - 种子任务（publisher: "seed"）是代码常量，不落存储；guild:v1:quests 只放用户自己发布的任务（publisher: "me"，T-006 写入）。
 * - 字段与 docs/ARCHITECTURE.md 已登记的形状一致，不新增字段（新增须先改架构与决策）。
 * - 文案口径（T-005 Q8）：界面用「谢礼」「待接取 / 已接取」，不用「报酬 / 接单 / 其他用户」类措辞。
 * - 本文件对 T-005 的范围只做「读 + 展示」；发布（T-006）、接取状态机（T-007）、任务单卡片（T-008）不在这里。
 */

export const QUEST_TITLE_MAX = 20;
export const QUEST_DESC_MAX = 200;
/** 谢礼 / 交付说明上限（T-006 Q4）。 */
export const QUEST_REWARD_MAX = 20;
export const QUEST_NOTE_MAX = 100;
/** 本机最多保存多少条自发布任务（T-006 Q10）。 */
export const QUEST_LOCAL_MAX = 50;
/** 本机最多保存多少条接取记录（T-007 Q1 / Q17）。 */
export const QUESTS_ACCEPTED_MAX = 50;
/** 接取记录里任务 id 的最大长度（T-007 Q1）。 */
export const ACCEPTED_ID_MAX = 64;

export const QUEST_CATEGORIES = [
  { id: "code", label: "代码任务" },
  { id: "art", label: "美工任务" },
] as const;

export type QuestCategory = (typeof QUEST_CATEGORIES)[number]["id"];
export type QuestStatus = "open" | "accepted";
export type QuestPublisher = "me" | "seed";
export type QuestAcceptedBy = "me" | "seed";

export interface Quest {
  id: string;
  title: string;
  category: QuestCategory;
  description: string;
  rewardLabel: string;
  deliveryNote: string;
  publisher: QuestPublisher;
  status: QuestStatus;
  acceptedBy: QuestAcceptedBy | null;
  createdAt: number;
  postedToNote?: true;
}

/** 任务大厅筛选：全部 / 代码 / 美工 / 我发布的 / 我接取的（T-005 Q4 / T-007 Q8）。 */
export type QuestFilter = "all" | "code" | "art" | "mine" | "accepted";

export const QUEST_FILTERS = [
  { id: "all", label: "全部" },
  { id: "code", label: "代码" },
  { id: "art", label: "美工" },
  { id: "mine", label: "我发布的" },
  { id: "accepted", label: "我接取的" },
] as const;

/** 种子任务的固定时间基准：2026-12-24 12:00（UTC+08:00）——不取 Date.now()，保证测试与截图稳定（T-005 Q7 / Q11）。 */
export const SEED_TIME_BASE = 1798084800000;
const HOUR = 3600000;

export const SEED_QUESTS: readonly Quest[] = [
  {
    id: "seed-01",
    title: "公告板列表加分类筛选",
    category: "code",
    description:
      "任务多起来后翻起来费劲。想在公告板列表上方加一行分类筛选：全部 / 代码 / 美工，点一下只看这一类，选中态要看得出当前选的是哪一项。",
    rewardLabel: "一杯热可可",
    deliveryNote: "改好的页面截图 + 一段改动说明，告诉我在哪里改的。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 1,
  },
  {
    id: "seed-02",
    title: "整理场景里的尺寸常量",
    category: "code",
    description:
      "场景的逻辑宽高、可走范围和出生点现在散在各个文件里。想收拢到一处集中写清楚，并补注释说明每个数字的来历，方便以后调场景布局。",
    rewardLabel: "两份手写便签",
    deliveryNote: "改动清单 + 关键常量的取值说明。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 2,
  },
  {
    id: "seed-03",
    title: "窄屏下按钮被挤成一排",
    category: "code",
    description:
      "在小屏手机上，创建页的五个选项组横向排列会溢出屏幕右边。希望改成窄屏自动换行，且不会出现横向滚动条。",
    rewardLabel: "一张公会感谢签",
    deliveryNote: "说明在哪些宽度下换行，并给出窄屏截图。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 3,
  },
  {
    id: "seed-04",
    title: "公告板点击区域对齐背景",
    category: "code",
    description:
      "换上新的公告板背景图之后，可点区域和画面对不上。想把点击矩形对齐到画面里的木框上，并补一条测试固定住这组坐标。",
    rewardLabel: "一套便签本",
    deliveryNote: "改后的坐标 + 测试结果截图。",
    publisher: "seed",
    status: "accepted",
    acceptedBy: "seed",
    createdAt: SEED_TIME_BASE - HOUR * 4,
  },
  {
    id: "seed-05",
    title: "画一枚公会徽章 16 色像素",
    category: "art",
    description:
      "想给公告板顶部配一枚能一眼认出的公会徽章：盾形或卷轴形都行，轮廓要硬边，颜色只用 16 色色板，别用渐变色和半透明。",
    rewardLabel: "公会纪念贴纸一套",
    deliveryNote: "32×32 透明底 PNG，附一份配色说明。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 5,
  },
  {
    id: "seed-06",
    title: "大厅墙角想加一盆绿植",
    category: "art",
    description:
      "大厅右上角空了一块，想放一盆像素绿植（花盆 + 三四片叶子），大小别超过桌子，颜色从色板里的绿色系里挑。",
    rewardLabel: "一袋手作饼干",
    deliveryNote: "透明底 PNG，标注计划摆放的位置与像素尺寸。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 6,
  },
  {
    id: "seed-07",
    title: "重画公告板上的三张贴纸",
    category: "art",
    description:
      "公告板上的三张纸现在只是三个方块。想重画成三张有卷边、图钉和笔迹线条的小贴纸，仍然要在 16 色以内，边缘不要模糊。",
    rewardLabel: "三张手绘小卡片",
    deliveryNote: "三张合计一张 PNG 或三张单独 PNG，附色板自检。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 7,
  },
  {
    id: "seed-08",
    title: "做一套像素风状态图标",
    category: "art",
    description:
      "想给任务卡片配四个小状态图标：待接取、已接取、我发布的、已发出。统一 16×16，颜色取色板，轮廓要统一，不要混用不同粗细的边。",
    rewardLabel: "公会感谢信一封",
    deliveryNote: "四个图标放一张 PNG 里并标清顺序。",
    publisher: "seed",
    status: "open",
    acceptedBy: null,
    createdAt: SEED_TIME_BASE - HOUR * 8,
  },
];

export function isQuestCategory(v: string): v is QuestCategory {
  return v === "code" || v === "art";
}

/* ---------- T-022 置顶虚拟任务（不落存储、不占本地 id、不进 accepted） ---------- */

export const PINNED_QUEST_ID = "pinned-recruit";
/** 仅虚拟置顶任务用的分类标识：不进 QUEST_CATEGORIES，不写存储，只让卡片/详情显示「公会征集」。 */
const PINNED_CATEGORY = "guild-collect";

export const PINNED_QUEST: Quest = {
  id: PINNED_QUEST_ID,
  title: "征集悬赏人和冒险者",
  category: PINNED_CATEGORY as QuestCategory,
  description:
    "悬赏人：把任务发布到公告板并发布到小红书；冒险者：选一条任务点接取任务，发布求接帖，在评论区联系。",
  rewardLabel: "一份好心意",
  deliveryNote: "在笔记评论区商量细节，按约定交付。",
  publisher: "seed",
  status: "open",
  acceptedBy: null,
  createdAt: SEED_TIME_BASE,
};

export function isPinnedQuestId(id: string): boolean {
  return id === PINNED_QUEST_ID;
}

export function isQuestStatus(v: string): v is QuestStatus {
  return v === "open" || v === "accepted";
}

export function isQuestPublisher(v: string): v is QuestPublisher {
  return v === "me" || v === "seed";
}

export function isQuestAcceptedBy(v: string): v is QuestAcceptedBy {
  return v === "me" || v === "seed";
}

function isNonEmptyString(v: unknown, max: number): v is string {
  return typeof v === "string" && v.length > 0 && v.length <= max;
}

/** 字段 + 枚举 + 字数 + 状态一致性校验（T-005 Q2 的容错入口：不合格的存储项直接丢弃）。 */
export function isQuest(v: unknown): v is Quest {
  if (!v || typeof v !== "object") return false;
  const q = v as Record<string, unknown>;
  if (!isNonEmptyString(q.id, 64)) return false;
  if (!isNonEmptyString(q.title, QUEST_TITLE_MAX)) return false;
  if (typeof q.category !== "string" || !isQuestCategory(q.category)) return false;
  if (typeof q.description !== "string" || q.description.length > QUEST_DESC_MAX) return false;
  if (typeof q.rewardLabel !== "string" || q.rewardLabel.length > QUEST_REWARD_MAX) return false;
  if (typeof q.deliveryNote !== "string" || q.deliveryNote.length > QUEST_NOTE_MAX) return false;
  if (typeof q.publisher !== "string" || !isQuestPublisher(q.publisher)) return false;
  if (typeof q.status !== "string" || !isQuestStatus(q.status)) return false;
  const acceptedBy = q.acceptedBy;
  if (acceptedBy !== null) {
    if (typeof acceptedBy !== "string" || !isQuestAcceptedBy(acceptedBy)) return false;
  }
  if (q.status === "accepted" && acceptedBy === null) return false;
  if (q.status === "open" && acceptedBy !== null) return false;
  if (typeof q.createdAt !== "number" || !isFinite(q.createdAt)) return false;
  if (q.postedToNote !== undefined && q.postedToNote !== true) return false;
  return true;
}

export function categoryLabel(id: QuestCategory): string {
  if (id === (PINNED_CATEGORY as QuestCategory)) return "公会征集";
  const hit = QUEST_CATEGORIES.filter((c) => c.id === id)[0];
  return hit ? hit.label : id;
}

/** 状态文案（Q8）：待接取 / 已接取。 */
export function statusLabel(status: QuestStatus): string {
  return status === "open" ? "待接取" : "已接取";
}

/** 发布者文案：种子 = 公会委托，自己的 = 昵称（我）。 */
export function publisherLabel(quest: Quest, nickname: string): string {
  return quest.publisher === "me" ? nickname + "（我）" : "公会委托";
}

/** 绝对日期 mm-dd（Q11）：种子时间固定，截图稳定。 */
export function formatQuestDate(createdAt: number): string {
  const d = new Date(createdAt);
  const pad = (n: number): string => (n < 10 ? "0" + n : "" + n);
  return pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

/**
 * 合并种子与本地任务（Q2）：
 * - 本地任务（publisher "me"）在前，按 createdAt 倒序；
 * - 种子按 SEED_QUESTS 固定顺序在后；
 * - id 重复（含与种子撞 id）只保留一条（先到先得，本地优先）；非法项丢弃。
 */
export function mergeQuests(seeds: readonly Quest[], mine: readonly unknown[]): Quest[] {
  const out: Quest[] = [];
  const seen: Record<string, true> = {};
  const take = (q: Quest): void => {
    if (seen[q.id]) return;
    seen[q.id] = true;
    out.push(q);
  };

  const localMine = mine
    .filter(isQuest)
    .filter((q) => q.publisher === "me")
    .slice()
    .sort((a, b) => b.createdAt - a.createdAt);
  localMine.forEach(take);
  seeds.filter(isQuest).forEach(take);
  return out;
}

/** 列表筛选（Q4 / T-007 Q8）：全部 / 代码 / 美工 / 我发布的 / 我接取的。 */
export function filterQuests(list: readonly Quest[], filter: QuestFilter): Quest[] {
  if (filter === "all") return list.slice();
  if (filter === "mine") return list.filter((q) => q.publisher === "me");
  if (filter === "accepted") return list.filter((q) => q.acceptedBy === "me");
  return list.filter((q) => q.category === filter);
}

export function findQuest(list: readonly Quest[], id: string): Quest | null {
  const hit = list.filter((q) => q.id === id)[0];
  return hit || null;
}

/* ---------- 发布表单：归一化 / 校验 / 组装（T-006） ---------- */

export interface QuestFormInput {
  title: string;
  category: string;
  description: string;
  rewardLabel: string;
  deliveryNote: string;
}

export interface QuestFormErrors {
  title?: string;
  category?: string;
  description?: string;
  rewardLabel?: string;
  deliveryNote?: string;
  form?: string;
}

export function hasQuestErrors(errors: QuestFormErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** 单行字段：换行折成空格、多空格收敛、去首尾空白。 */
function normalizeLine(raw: unknown): string {
  return String(raw === null || raw === undefined ? "" : raw)
    .replace(/\r\n?/g, "\n")
    .replace(/[\n\t]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** 多行字段：保留换行、行尾空白去掉、连续空行收敛为最多 1 个空行、去首尾空白（Q5）。 */
function normalizeBlock(raw: unknown): string {
  const text = String(raw === null || raw === undefined ? "" : raw).replace(/\r\n?/g, "\n");
  const out: string[] = [];
  let blanks = 0;
  text.split("\n").forEach((line) => {
    const clean = line.replace(/[ \t]+$/g, "");
    if (clean.trim() === "") {
      blanks += 1;
      if (blanks <= 1 && out.length > 0) out.push("");
      return;
    }
    blanks = 0;
    out.push(clean);
  });
  return out.join("\n").trim();
}

/** 表单输入归一化（Q5 / Q6：字数按 .length 计）。 */
export function normalizeQuestInput(raw: Partial<QuestFormInput> | Record<string, unknown>): QuestFormInput {
  const src = raw as Record<string, unknown>;
  return {
    title: normalizeLine(src.title),
    category: String(src.category === null || src.category === undefined ? "" : src.category).trim(),
    description: normalizeBlock(src.description),
    rewardLabel: normalizeLine(src.rewardLabel),
    deliveryNote: normalizeBlock(src.deliveryNote),
  };
}

/** 归一化后的必填 / 超长校验（Q3–Q5）；上限用 .length 兜底（jsdom 不执行 maxLength）。 */
export function validateQuestInput(input: QuestFormInput): QuestFormErrors {
  const errors: QuestFormErrors = {};

  if (!input.title) errors.title = "请输入标题";
  else if (input.title.length > QUEST_TITLE_MAX)
    errors.title = "标题最多 " + QUEST_TITLE_MAX + " 个字";

  if (!isQuestCategory(input.category)) errors.category = "请选择任务分类";

  if (!input.description) errors.description = "请写一句任务描述";
  else if (input.description.length > QUEST_DESC_MAX)
    errors.description = "描述最多 " + QUEST_DESC_MAX + " 个字";

  if (!input.rewardLabel) errors.rewardLabel = "请写一句谢礼（展示用，不用写真实金额）";
  else if (input.rewardLabel.length > QUEST_REWARD_MAX)
    errors.rewardLabel = "谢礼最多 " + QUEST_REWARD_MAX + " 个字";

  if (!input.deliveryNote) errors.deliveryNote = "请写一下希望对方怎么交付";
  else if (input.deliveryNote.length > QUEST_NOTE_MAX)
    errors.deliveryNote = "交付说明最多 " + QUEST_NOTE_MAX + " 个字";

  return errors;
}

/**
 * 组装本机任务（Q7）：id = me-<createdAt>，撞 id 追加 -2、-3…；
 * publisher "me" / status "open" / acceptedBy null；不写 postedToNote（T-008 才写）。
 * 输入不合法（归一化后仍有错误）返回 null。
 */
export function buildLocalQuest(
  input: QuestFormInput,
  createdAt: number,
  existingIds: readonly string[],
): Quest | null {
  const clean = normalizeQuestInput(input);
  if (hasQuestErrors(validateQuestInput(clean)) || !isQuestCategory(clean.category)) return null;
  const taken = existingIds.slice();
  let id = "me-" + createdAt;
  let n = 2;
  while (taken.indexOf(id) !== -1) {
    id = "me-" + createdAt + "-" + n;
    n += 1;
  }
  const quest: Quest = {
    id,
    title: clean.title,
    category: clean.category,
    description: clean.description,
    rewardLabel: clean.rewardLabel,
    deliveryNote: clean.deliveryNote,
    publisher: "me",
    status: "open",
    acceptedBy: null,
    createdAt,
  };
  return isQuest(quest) ? quest : null;
}

/* ---------- 接取记录与成长反馈（T-007） ---------- */

/** 一条本地接取记录：只存任务 id 与接取时间，不拷贝任务快照（T-007 Q1）。 */
export interface AcceptedRecord {
  id: string;
  at: number;
}

export function isAcceptedRecord(v: unknown): v is AcceptedRecord {
  if (!v || typeof v !== "object") return false;
  const r = v as Record<string, unknown>;
  if (typeof r.id !== "string") return false;
  const id = r.id.trim();
  if (id.length === 0 || id.length > ACCEPTED_ID_MAX) return false;
  if (typeof r.at !== "number" || !isFinite(r.at)) return false;
  return true;
}

/**
 * 归一化接取记录数组（T-007 Q1）：只留合法项；同 id 去重并保留最早一条（at 最小）。
 */
export function normalizeAcceptedList(raw: readonly unknown[]): AcceptedRecord[] {
  const out: AcceptedRecord[] = [];
  const index: Record<string, number> = {};
  raw.forEach((item) => {
    if (!isAcceptedRecord(item)) return;
    const rec: AcceptedRecord = { id: item.id.trim(), at: item.at };
    const at = Object.prototype.hasOwnProperty.call(index, rec.id) ? index[rec.id] : -1;
    if (at === -1) {
      index[rec.id] = out.length;
      out.push(rec);
    } else if (rec.at < out[at].at) {
      out[at] = rec;
    }
  });
  return out;
}

/**
 * 运行时把接取记录合成到任务列表（T-007 Q2）：返回新数组 / 新对象，不改入参或种子常量。
 * 只对 publisher "seed" 且 open 且 acceptedBy null 的项应用为 { status:"accepted", acceptedBy:"me" }；
 * 未知 id 忽略；已 accepted 的项（含 seed-04）不覆盖。
 */
export function applyAccepted(quests: readonly Quest[], accepted: readonly AcceptedRecord[]): Quest[] {
  const ids: Record<string, true> = {};
  accepted.forEach((rec) => {
    if (isAcceptedRecord(rec)) ids[rec.id] = true;
  });
  return quests.map((q) => {
    if (!ids[q.id]) return q;
    if (q.publisher !== "seed") return q;
    if (q.status !== "open" || q.acceptedBy !== null) return q;
    return { ...q, status: "accepted", acceptedBy: "me" };
  });
}

/** 当前能否接取这条任务（T-007 口径）：只接种子 open 且未被接取、且未在我接取记录里的任务。 */
export function canAcceptQuest(quest: Quest, acceptedIds: readonly string[]): boolean {
  if (quest.publisher !== "seed") return false;
  if (quest.status !== "open" || quest.acceptedBy !== null) return false;
  return acceptedIds.indexOf(quest.id) === -1;
}

/* ---------- 基础成长反馈（T-007 Q11） ---------- */

export const RANK_TITLES = ["见习", "正式", "资深", "精锐", "传说"] as const;

export interface AdventureRank {
  score: number;
  level: number;
  title: string;
}

/** 确定性成长规则：score = 发布数×2 + 接取数；level = 1 + min(4, floor(score/2))；local 展示，不涉真实信用/交易。 */
export function adventureRank(publishedCount: number, acceptedCount: number): AdventureRank {
  const p = isFinite(publishedCount) && publishedCount > 0 ? Math.floor(publishedCount) : 0;
  const a = isFinite(acceptedCount) && acceptedCount > 0 ? Math.floor(acceptedCount) : 0;
  const score = p * 2 + a;
  const level = 1 + Math.min(4, Math.floor(score / 2));
  return { score, level, title: RANK_TITLES[level - 1] };
}

/* ---------- 任务墙笔记模板（T-008 Q4 / Q5） ---------- */

export const NOTE_CONTENT_MAX = 1000;

/** 小红书笔记话题标签（D-003 A 层）。 */
export const NOTE_TOPIC = "#冒险者公会任务单";

/** 笔记变体：任务单（发布）/ 接取意向（T-022：想接 + 评论区联系）。 */
export type NoteVariant = "quest" | "accept-intent";

/**
 * 笔记标题（T-022 扩 variant）：任务单直接用任务标题；接取意向用「想接：」+ 任务标题，均卡 ≤ QUEST_TITLE_MAX。
 */
export function buildNoteTitle(quest: Quest, variant: NoteVariant = "quest"): string {
  if (variant === "accept-intent") return ("想接：" + quest.title).slice(0, QUEST_TITLE_MAX);
  return quest.title.slice(0, QUEST_TITLE_MAX);
}

/**
 * 笔记正文模板（≤ NOTE_CONTENT_MAX）：
 * - quest：话题首行 + 【任务】【分类】【谢礼】【描述】【交付说明】 + 发布者 / 发布日期 + 末句。
 * - accept-intent：话题首行 + 【想接的任务】【分类】【谢礼】【发布者】 + 接取意向句 + 评论区联系提示。
 * 红线：不含「报酬 / 接单 / 其他用户 / 信用评级」、不含外链。
 */
export function buildNoteContent(quest: Quest, nickname: string, variant: NoteVariant = "quest"): string {
  if (variant === "accept-intent") {
    const intentLines = [
      NOTE_TOPIC,
      "",
      "【想接的任务】" + quest.title,
      "【分类】" + categoryLabel(quest.category),
      "【谢礼】" + quest.rewardLabel,
      "【发布者】" + publisherLabel(quest, nickname),
      "",
      "我想接这条委托，会按交付说明来做～ 具体可以在评论区商量。",
      "想接的冒险者可以在小红书笔记评论区联系悬赏人，商量细节。",
    ];
    return intentLines.join("\n").slice(0, NOTE_CONTENT_MAX);
  }
  const lines = [
    NOTE_TOPIC,
    "",
    "【任务】" + quest.title,
    "【分类】" + categoryLabel(quest.category),
    "【谢礼】" + quest.rewardLabel,
    "",
    "【描述】",
    quest.description,
    "",
    "【交付说明】",
    quest.deliveryNote,
    "",
    "发布者：" + nickname,
    "发布日期：" + formatQuestDate(quest.createdAt),
    "",
    "这是我在「冒险者公会」小工具里发布的任务单；想接的话，欢迎在评论区留言。",
  ];
  return lines.join("\n").slice(0, NOTE_CONTENT_MAX);
}


/* ---------- 评论区接单话术模板（T-009 Q5，D-017） ---------- */

export const COMMENT_DRAFT_MAX = 120;

/**
 * 评论区接单草稿（≤ COMMENT_DRAFT_MAX）：含昵称与任务标题。
 * 红线：不含「报酬 / 接单 / 其他用户 / 信用评级 / 交易 / 已发布成功 / 已通过审核」、不含外链、不写「一定 / 保证」。
 */
export function buildCommentDraft(quest: Quest, nickname: string): string {
  return ("嗨，我是" + nickname + "。这条「" + quest.title + "」我想接！会按交付说明来做～").slice(
    0,
    COMMENT_DRAFT_MAX,
  );
}
