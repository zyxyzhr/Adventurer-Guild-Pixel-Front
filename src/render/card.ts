/**
 * 任务单卡片（T-008 / FR-009）：Canvas 1080×1440 程序化绘制（占位版式，P-06 模板未交付）。
 *
 * 边界：
 * - 颜色全部取 PALETTE.*（16 色板内），不写字面 hex；不引图片 / 字体 / 依赖。
 * - 不画二维码 / 外链 / 小红书 logo；文本不含任何网址。
 * - 画布不挂 DOM；点击时生成 dataUrl（canvas.toDataURL("image/png")）。
 * - 拿不到 2D 上下文（如 jsdom）或 toDataURL 抛错 → ok:false，不抛异常。
 */

import { categoryLabel, formatQuestDate, type Quest } from "../domain/quest";
import { PALETTE } from "./avatar";

export const CARD_W = 1080;
export const CARD_H = 1440;

export type CardDataResult =
  | { ok: true; dataUrl: string; width: number; height: number }
  | { ok: false; reason: "no-image" };

const FONT_STACK = "'PingFang SC', 'Noto Sans CJK SC', 'Microsoft YaHei', sans-serif";
const ELLIPSIS = "…";

const C = {
  ink: PALETTE.ink,
  ivory: PALETTE.ivory,
  sand: PALETTE.sand,
  tan: PALETTE.tan,
  chestnut: PALETTE.chestnut,
  silver: PALETTE.silver,
  gold: PALETTE.gold,
  tunicDark: PALETTE.tunicDark,
  robe: PALETTE.robe,
  robeDark: PALETTE.robeDark,
  spark: PALETTE.spark,
};

interface WrapResult {
  lines: string[];
  truncated: boolean;
}

/**
 * 按字符贪心折行（CJK 友好）：先按 \n 分段，每段逐字累加直到超过 maxWidth；
 * 超过 maxLines 行时截断并给最后一行加省略号。
 */
export function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): WrapResult {
  const chars = Array.from(String(text || ""));
  const rawLines: string[] = [];
  let current = "";
  const pushCurrent = (): void => {
    if (current !== "") {
      rawLines.push(current);
      current = "";
    }
  };
  chars.forEach((ch) => {
    if (ch === "\n") {
      rawLines.push(current);
      current = "";
      return;
    }
    const probe = current + ch;
    if (current !== "" && ctx.measureText(probe).width > maxWidth) {
      rawLines.push(current);
      current = ch;
    } else {
      current = probe;
    }
  });
  pushCurrent();

  const lines = rawLines.slice();
  while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
  if (lines.length <= maxLines) return { lines, truncated: false };

  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last.length > 0 && ctx.measureText(last + ELLIPSIS).width > maxWidth) {
    last = last.slice(0, -1);
  }
  kept[maxLines - 1] = last + ELLIPSIS;
  return { lines: kept, truncated: true };
}

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number): void {
  ctx.font = weight + " " + size + "px " + FONT_STACK;
}

function fillText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** 在给定 2D 上下文中绘制任务单卡片；返回是否完整画完（无异常）。 */
export function drawQuestCard(
  ctx: CanvasRenderingContext2D,
  quest: Quest,
  nickname: string,
): void {
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";

  // 底 01 墨黑 + 纸面 02 象牙（60..1020 × 60..1380）
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = C.ivory;
  ctx.fillRect(60, 60, 960, 1320);

  // 08 麦金内描边（84..996 × 84..1356，8px 边框）
  ctx.fillStyle = C.gold;
  ctx.fillRect(84, 84, 912, 8);
  ctx.fillRect(84, 1348, 912, 8);
  ctx.fillRect(84, 84, 8, 1272);
  ctx.fillRect(988, 84, 8, 1272);

  // 14 暗紫标题横幅（120..960 × 120..300）
  ctx.fillStyle = C.robeDark;
  ctx.fillRect(120, 120, 840, 180);
  // 16 魔法青点缀（≤1% 面积）：右上角小十字星
  ctx.fillStyle = C.spark;
  ctx.fillRect(906, 128, 26, 6);
  ctx.fillRect(916, 118, 6, 26);

  // 标题（≤2 行；64 → 56 → 48 缩字号，仍超则截断加 …；不得溢出纸面）
  let titleSize = 64;
  let titleWrap = wrapText(ctx, quest.title, 760, 2);
  for (const size of [64, 56, 48]) {
    setFont(ctx, 700, size);
    const w = wrapText(ctx, quest.title, 760, 2);
    titleSize = size;
    titleWrap = w;
    if (w.lines.length <= 2 && !w.truncated) break;
  }
  setFont(ctx, 700, titleSize);
  ctx.textAlign = "center";
  ctx.fillStyle = C.gold;
  const titleLineH = Math.round(titleSize * 1.25);
  const titleTop = 210 - ((titleWrap.lines.length - 1) * titleLineH) / 2;
  titleWrap.lines.forEach((line, i) => {
    ctx.fillText(line, 540, Math.round(titleTop + i * titleLineH));
  });
  ctx.textAlign = "left";

  // 分类徽章（左）+ 日期（右）
  setFont(ctx, 700, 32);
  const catText = categoryLabel(quest.category);
  const badgeW = Math.max(140, Math.round(ctx.measureText(catText).width) + 44);
  ctx.fillStyle = C.robe;
  ctx.fillRect(120, 334, badgeW, 54);
  ctx.textAlign = "center";
  ctx.fillStyle = C.ivory;
  ctx.fillText(catText, 120 + badgeW / 2, 371);
  ctx.textAlign = "right";
  setFont(ctx, 400, 30);
  ctx.fillStyle = C.silver;
  ctx.fillText(formatQuestDate(quest.createdAt), 960, 370);
  ctx.textAlign = "left";

  // 谢礼（08 麦金，≤2 行）
  setFont(ctx, 700, 38);
  ctx.fillStyle = C.gold;
  const rewardWrap = wrapText(ctx, "谢礼：" + quest.rewardLabel, 840, 2);
  rewardWrap.lines.forEach((line, i) => {
    ctx.fillText(line, 120, 452 + i * 48);
  });

  // 描述（最多 8 行）
  let y = 452 + (rewardWrap.lines.length - 1) * 48 + 82;
  setFont(ctx, 700, 30);
  fillText(ctx, "描述", 120, y, C.chestnut);
  y += 52;
  setFont(ctx, 400, 32);
  const descWrap = wrapText(ctx, quest.description, 840, 8);
  descWrap.lines.forEach((line) => {
    fillText(ctx, line, 120, y, C.ink);
    y += 46;
  });

  // 交付说明（最多 3 行）
  y += 22;
  setFont(ctx, 700, 30);
  fillText(ctx, "交付说明", 120, y, C.chestnut);
  y += 52;
  setFont(ctx, 400, 32);
  const noteWrap = wrapText(ctx, quest.deliveryNote, 840, 3);
  noteWrap.lines.forEach((line) => {
    fillText(ctx, line, 120, y, C.ink);
    y += 46;
  });

  // 底部：发布者 / 话题 / 小字（固定贴底，不随正文浮动）
  setFont(ctx, 700, 34);
  fillText(ctx, "发布者：" + nickname, 120, 1262, C.ink);
  setFont(ctx, 700, 34);
  fillText(ctx, "#冒险者公会任务单", 120, 1306, C.tunicDark);
  ctx.textAlign = "center";
  setFont(ctx, 400, 24);
  ctx.fillStyle = C.silver;
  ctx.fillText("冒险者公会 · 小红书小工具 · 本任务单由本地生成", 540, 1340);
  ctx.textAlign = "left";
}

/** 生成任务单卡片 canvas；无 2D 上下文（jsdom / 不支持）→ null。 */
export function renderQuestCard(quest: Quest, nickname: string): HTMLCanvasElement | null {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return null;
  try {
    drawQuestCard(ctx, quest, nickname);
  } catch {
    return null;
  }
  return canvas;
}

/** 生成卡片 PNG data URL；失败（无 canvas / toDataURL 抛错）→ { ok:false, reason:"no-image" }。 */
export function buildQuestCardDataUrl(quest: Quest, nickname: string): CardDataResult {
  const canvas = renderQuestCard(quest, nickname);
  if (!canvas || typeof canvas.toDataURL !== "function") return { ok: false, reason: "no-image" };
  try {
    const dataUrl = canvas.toDataURL("image/png");
    if (typeof dataUrl !== "string" || dataUrl.indexOf("data:image/png") !== 0) {
      return { ok: false, reason: "no-image" };
    }
    return { ok: true, dataUrl, width: CARD_W, height: CARD_H };
  } catch {
    return { ok: false, reason: "no-image" };
  }
}
