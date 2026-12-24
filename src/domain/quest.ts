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

/** 任务大厅筛选：全部 / 代码 / 美工 / 我发布的（T-005 Q4）。 */
export type QuestFilter = "all" | "code" | "art" | "mine";

export const QUEST_FILTERS = [
  { id: "all", label: "全部" },
  { id: "code", label: "代码" },
  { id: "art", label: "美工" },
  { id: "mine", label: "我发布的" },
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
  if (typeof q.rewardLabel !== "string") return false;
  if (typeof q.deliveryNote !== "string") return false;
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

/** 列表筛选（Q4）：全部 / 代码 / 美工 / 我发布的。 */
export function filterQuests(list: readonly Quest[], filter: QuestFilter): Quest[] {
  if (filter === "all") return list.slice();
  if (filter === "mine") return list.filter((q) => q.publisher === "me");
  return list.filter((q) => q.category === filter);
}

export function findQuest(list: readonly Quest[], id: string): Quest | null {
  const hit = list.filter((q) => q.id === id)[0];
  return hit || null;
}
