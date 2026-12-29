/**
 * 任务单卡片（T-008 / FR-009；T-015 换 P-06 模板）。
 *
 * 模板通道（D-021）：
 * - 异步加载 `./assets/cards/quest-card-frame.png`（1080×1440，P-06 底图，静态标签全部烘焙）；
 *   加载失败或 1500 ms 超时 → 降级旧占位版式（仍返回 { ok:true }，不影响 postNote 流程）。
 * - 模板上只画 T1–T8 八个动态区（docs/art/p06-spec.md §3 / §4.4），不重画任何静态字/线。
 * - 颜色只用 PALETTE.ink / ivory / robeDark（= 01 / 02 / 14），不写字面 hex。
 *
 * 通用边界：
 * - 不画二维码 / 外链 / logo；文本不含任何网址。
 * - 画布不挂 DOM；点击时生成 dataUrl（canvas.toDataURL("image/png")）。
 * - 拿不到 2D 上下文（如 jsdom）或 toDataURL 抛错 → ok:false, reason:"no-image"，不抛异常。
 */

import type { CharacterProfile } from "../domain/profile";
import { jobLabel, raceLabel } from "../domain/profile";
import {
  NOTE_TOPIC,
  categoryLabel,
  formatFullDate,
  publisherLabel,
  type IntentNoteDetails,
  type Quest,
} from "../domain/quest";
import { PALETTE, computeAvatar } from "./avatar";

export const CARD_W = 1080;
export const CARD_H = 1440;

/** P-06 模板底图路径（vite 递归复制 src/assets/ → dist/assets/）。 */
export const FRAME_PATH = "./assets/cards/quest-card-frame.png";
/** 模板加载超时（ms）：超时按失败处理，走占位版式。 */
export const FRAME_TIMEOUT_MS = 1500;

export type CardDataResult =
  | { ok: true; dataUrl: string; width: number; height: number }
  | { ok: false; reason: "no-image" };

export type FrameLoader = () => Promise<HTMLImageElement | null>;

/** 卡片上的冒险者身份（像素角色 / 昵称 / 职业等级 / 公会徽章）。 */
export interface CardOwner {
  profile: CharacterProfile;
  level: number;
  title?: string;
}

export interface IntentCardInput {
  quest: Quest;
  owner: CardOwner;
  details: IntentNoteDetails;
  /** 求接名片生成时间（真实日期）。 */
  createdAt: number;
}

// p06-spec §4.2 字体栈（双引号写法照规范）
const FONT_STACK = '"PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
const ELLIPSIS = "…";

// 模板通道只用三色（01 / 02 / 14）
const T = {
  ink: PALETTE.ink,
  ivory: PALETTE.ivory,
  robeDark: PALETTE.robeDark,
};

// 占位通道沿用的旧取色表（T-008 版式）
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

/** p06-spec §3 动态文字区（冻结坐标，不得改动；改先找美术师 + 总调度）。 */
export const ZONES = {
  title: { x: 112, y: 248, w: 856, h: 128 },
  category: { x: 124, y: 428, w: 204, h: 68 },
  reward: { x: 464, y: 428, w: 488, h: 68 },
  description: { x: 112, y: 562, w: 856, h: 372 },
  deliveryNote: { x: 112, y: 1000, w: 856, h: 196 },
  publisher: { x: 204, y: 1220, w: 444, h: 52 },
  date: { x: 740, y: 1220, w: 228, h: 52 },
  topic: { x: 112, y: 1280, w: 856, h: 40 },
} as const;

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

/** 在卡片上画所选像素角色（19×31 逻辑像素 × scale，纯色板）。 */
function drawCardAvatar(ctx: CanvasRenderingContext2D, owner: CardOwner, x: number, y: number, scale: number): void {
  const pixels = computeAvatar(owner.profile);
  pixels.forEach((p) => {
    ctx.fillStyle = p.color;
    ctx.fillRect(x + p.x * scale, y + p.y * scale, p.w * scale, p.h * scale);
  });
}

/** 公会徽章（盾形 + 麦金边 + 中心星）。 */
function drawGuildBadge(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = C.gold;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = C.robeDark;
  ctx.fillRect(x + w * 0.1, y + h * 0.08, w * 0.8, h * 0.84);
  ctx.fillStyle = C.gold;
  const s = Math.max(2, Math.round(w * 0.12));
  ctx.fillRect(x + w / 2 - s / 2, y + h * 0.3, s, h * 0.4);
  ctx.fillRect(x + w * 0.3, y + h / 2 - s / 2, w * 0.4, s);
}

function ownerLine(owner: CardOwner | undefined, nickname: string): string {
  if (!owner) return nickname;
  const title = owner.title ? " · " + owner.title : "";
  return nickname + " · Lv." + owner.level + " " + jobLabel(owner.profile.job) + title;
}

/** 委托单上的发布者：本机委托用当前冒险者身份；置顶/公会征集不能误写成当前用户。 */
function publisherLine(quest: Quest, nickname: string, owner?: CardOwner): string {
  if (quest.publisher !== "me") return publisherLabel(quest, nickname);
  return ownerLine(owner, nickname);
}

/* ---------- 模板加载（D-021 方案 A） ---------- */

let framePromise: Promise<HTMLImageElement | null> | null = null;

/**
 * 加载 P-06 模板底图：成功缓存（整个会话复用一张图）；
 * onerror / 1500 ms 超时 / 无 Image 环境 → resolve null（不缓存失败，下次可重试）。
 */
export function loadCardFrame(): Promise<HTMLImageElement | null> {
  if (framePromise) return framePromise;
  framePromise = new Promise<HTMLImageElement | null>((resolve) => {
    if (typeof Image !== "function") {
      framePromise = null;
      resolve(null);
      return;
    }
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const done = (img: HTMLImageElement | null): void => {
      if (settled) return;
      settled = true;
      if (timer !== null) clearTimeout(timer);
      if (!img) framePromise = null;
      resolve(img);
    };
    let img: HTMLImageElement;
    try {
      img = new Image();
    } catch {
      done(null);
      return;
    }
    img.onload = () => done(img);
    img.onerror = () => done(null);
    timer = setTimeout(() => done(null), FRAME_TIMEOUT_MS);
    try {
      img.src = FRAME_PATH;
    } catch {
      done(null);
    }
  });
  return framePromise;
}

/* ---------- 模板通道：T1–T8（p06-spec §3 / §4.2） ---------- */

/** 单行区换行符策略（D-021）：\r?\n → 空格。 */
function singleLineText(text: string): string {
  return String(text == null ? "" : text).replace(/\r?\n/g, " ");
}

/**
 * 单行区排版：先按步长 2 缩字号（maxPx → minPx），仍超宽则从尾部逐字删到
 * measureText(s + "…") ≤ w 再加省略号。空串返回 null（跳过绘制）。
 */
function fitSingleLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  maxPx: number,
  minPx: number,
  maxWidth: number,
): { text: string; px: number } | null {
  const line = singleLineText(text);
  if (line === "") return null;
  let px = maxPx;
  setFont(ctx, weight, px);
  while (px > minPx && ctx.measureText(line).width > maxWidth) {
    px -= 2;
    setFont(ctx, weight, px);
  }
  if (ctx.measureText(line).width <= maxWidth) return { text: line, px };
  const chars = Array.from(line);
  while (chars.length > 0 && ctx.measureText(chars.join("") + ELLIPSIS).width > maxWidth) {
    chars.pop();
  }
  return { text: chars.join("") + ELLIPSIS, px };
}

interface SingleZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

function drawSingleZone(
  ctx: CanvasRenderingContext2D,
  text: string,
  zone: SingleZone,
  weight: number,
  maxPx: number,
  minPx: number,
  align: "left" | "center" | "right",
  color: string,
): void {
  const fit = fitSingleLine(ctx, text, weight, maxPx, minPx, zone.w);
  if (!fit) return;
  ctx.textBaseline = "middle";
  ctx.textAlign = align;
  ctx.fillStyle = color;
  const x = align === "left" ? zone.x : align === "right" ? zone.x + zone.w : zone.x + zone.w / 2;
  const y = zone.y + zone.h / 2;
  ctx.fillText(fit.text, x, y);
}

/** T1 标题：54→44（步长 2）找首个 ≤2 行未截断；到 44 仍超 → 第 2 行截断加「…」；竖向居中块。 */
function drawTitle(ctx: CanvasRenderingContext2D, text: string): void {
  const raw = String(text == null ? "" : text).replace(/\r\n/g, "\n");
  if (raw === "") return;
  const zone = ZONES.title;
  let px = 54;
  let wrap = { lines: [] as string[], truncated: false };
  for (; px >= 44; px -= 2) {
    setFont(ctx, 700, px);
    wrap = wrapText(ctx, raw, zone.w, 2);
    if (!wrap.truncated) break;
  }
  if (px < 44) px = 44;
  setFont(ctx, 700, px);
  const n = wrap.lines.length;
  if (n === 0) return;
  const lineH = 62;
  const firstY = zone.y + (zone.h - n * lineH) / 2;
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  ctx.fillStyle = T.ink;
  wrap.lines.forEach((line, i) => {
    ctx.fillText(line, zone.x + zone.w / 2, firstY + i * lineH);
  });
}

/** 多行固定 30px 区（T4 / T5）：textBaseline = top，第 i 行 y = 框 y + i × 46；超行末行截断。 */
function drawBlockZone(
  ctx: CanvasRenderingContext2D,
  text: string,
  zone: SingleZone,
  maxLines: number,
): void {
  const raw = String(text == null ? "" : text).replace(/\r\n/g, "\n");
  if (raw === "") return;
  setFont(ctx, 400, 30);
  const wrap = wrapText(ctx, raw, zone.w, maxLines);
  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.fillStyle = T.ink;
  wrap.lines.forEach((line, i) => {
    ctx.fillText(line, zone.x, zone.y + i * 46);
  });
}

/** 在模板上画 T1–T8（不画任何静态字/线；模板底图已烘焙）。 */
function drawTemplate(
  ctx: CanvasRenderingContext2D,
  quest: Quest,
  nickname: string,
  frame: HTMLImageElement,
  owner?: CardOwner,
): void {
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.drawImage(frame, 0, 0, CARD_W, CARD_H);

  drawTitle(ctx, quest.title);
  if (owner) {
    drawCardAvatar(ctx, owner, 228, 130, 2);
    drawGuildBadge(ctx, 272, 152, 16, 19);
  }
  drawSingleZone(ctx, categoryLabel(quest.category), ZONES.category, 700, 36, 26, "center", T.ivory);
  drawSingleZone(ctx, quest.rewardLabel, ZONES.reward, 700, 32, 22, "left", T.ink);
  drawBlockZone(ctx, quest.description, ZONES.description, 8);
  drawBlockZone(ctx, quest.deliveryNote, ZONES.deliveryNote, 4);
  drawSingleZone(ctx, publisherLine(quest, nickname, owner), ZONES.publisher, 700, 30, 20, "left", T.ink);
  drawSingleZone(ctx, formatFullDate(quest.createdAt), ZONES.date, 700, 30, 20, "right", T.ink);
  drawSingleZone(ctx, NOTE_TOPIC, ZONES.topic, 700, 30, 22, "left", T.robeDark);
}

/* ---------- 占位通道（降级版式，T-008 保留） ---------- */

function drawPlaceholderCard(
  ctx: CanvasRenderingContext2D,
  quest: Quest,
  nickname: string,
  owner?: CardOwner,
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
  if (owner) {
    drawCardAvatar(ctx, owner, 130, 132, 2);
    drawGuildBadge(ctx, 174, 134, 18, 22);
  }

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
  setFont(ctx, 400, 28);
  ctx.fillStyle = C.silver;
  ctx.fillText(formatFullDate(quest.createdAt), 960, 370);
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
  setFont(ctx, 700, 32);
  fillText(ctx, "发布者：" + publisherLine(quest, nickname, owner), 120, 1262, C.ink);
  setFont(ctx, 700, 34);
  fillText(ctx, "#冒险者公会任务单", 120, 1306, C.tunicDark);
  ctx.textAlign = "center";
  setFont(ctx, 400, 24);
  ctx.fillStyle = C.silver;
  ctx.fillText("冒险者公会 · 小红书小工具 · 本任务单由本地生成", 540, 1340);
  ctx.textAlign = "left";
}

/**
 * 在给定 2D 上下文中绘制任务单卡片：传入模板图走 P-06 模板通道（T1–T8），
 * 未传 / null 走占位版式。
 */
export function drawQuestCard(
  ctx: CanvasRenderingContext2D,
  quest: Quest,
  nickname: string,
  frame?: HTMLImageElement | null,
  owner?: CardOwner,
): void {
  if (frame) {
    try {
      drawTemplate(ctx, quest, nickname, frame, owner);
      return;
    } catch {
      // 模板绘制抛错（异常图片等）→ 回落占位版式
    }
  }
  drawPlaceholderCard(ctx, quest, nickname, owner);
}

/** 生成任务单卡片 canvas；无 2D 上下文（jsdom / 不支持）→ null。frame 未传走占位版式。 */
export function renderQuestCard(
  quest: Quest,
  nickname: string,
  frame?: HTMLImageElement | null,
  owner?: CardOwner,
): HTMLCanvasElement | null {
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
    drawQuestCard(ctx, quest, nickname, frame, owner);
  } catch {
    return null;
  }
  return canvas;
}

/**
 * 生成卡片 PNG data URL（D-021 方案 A，异步）。
 * 先加载模板（可注入 loadFrame，默认 loadCardFrame；失败 / 超时 → null → 占位版式）；
 * 失败仅当无 canvas / toDataURL 抛错 → { ok:false, reason:"no-image" }。
 */
export async function buildQuestCardDataUrl(
  quest: Quest,
  nickname: string,
  loadFrame: FrameLoader = loadCardFrame,
  owner?: CardOwner,
): Promise<CardDataResult> {
  let frame: HTMLImageElement | null = null;
  try {
    frame = await loadFrame();
  } catch {
    frame = null;
  }
  const canvas = renderQuestCard(quest, nickname, frame, owner);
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

/* ---------- 求接名片（T-030：与委托单分离的独立模板） ---------- */

function drawIntentSection(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  y: number,
  maxLines: number,
): number {
  setFont(ctx, 700, 28);
  fillText(ctx, label, 120, y, C.chestnut);
  setFont(ctx, 400, 29);
  const wrap = wrapText(ctx, value, 840, maxLines);
  wrap.lines.forEach((line, i) => {
    fillText(ctx, line, 140, y + 39 + i * 36, C.ink);
  });
  return y + 39 + Math.max(1, wrap.lines.length) * 36 + 12;
}

/** 求接名片：突出技能 / 可投入时间 / 期望谢礼，身份为申请人（不是委托发布者）。 */
export function drawIntentCard(ctx: CanvasRenderingContext2D, input: IntentCardInput): void {
  const { quest, owner, details, createdAt } = input;
  const profile = owner.profile;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = C.ivory;
  ctx.fillRect(48, 48, 984, 1344);
  ctx.fillStyle = C.gold;
  ctx.fillRect(70, 70, 940, 8);
  ctx.fillRect(70, 1362, 940, 8);
  ctx.fillRect(70, 70, 8, 1300);
  ctx.fillRect(1002, 70, 8, 1300);

  ctx.fillStyle = C.robeDark;
  ctx.fillRect(96, 92, 888, 156);
  drawGuildBadge(ctx, 120, 118, 54, 68);
  setFont(ctx, 700, 52);
  ctx.textAlign = "center";
  fillText(ctx, "冒险者公会 · 求接名片", 580, 176, C.gold);
  setFont(ctx, 400, 24);
  fillText(ctx, "申请人声明 · 由本机生成，不代表公会或悬赏人确认", 580, 224, C.ivory);
  ctx.textAlign = "left";

  // 所选像素角色 + 申请人身份
  ctx.fillStyle = C.robe;
  ctx.fillRect(110, 286, 232, 382);
  ctx.fillStyle = C.ink;
  ctx.fillRect(122, 298, 208, 358);
  drawCardAvatar(ctx, owner, 132, 330, 10);
  ctx.fillStyle = C.gold;
  ctx.fillRect(122, 656, 208, 8);

  setFont(ctx, 700, 44);
  fillText(ctx, "申请人：" + profile.nickname, 374, 344, C.ink);
  setFont(ctx, 700, 34);
  fillText(ctx, "职业等级：" + jobLabel(profile.job) + " Lv." + owner.level + (owner.title ? " · " + owner.title : ""), 374, 402, C.chestnut);
  setFont(ctx, 400, 30);
  fillText(ctx, "种族：" + raceLabel(profile.race) + " · 公会的冒险者", 374, 452, C.ink);
  fillText(ctx, "公会徽章：冒险者公会认证", 374, 502, C.ink);
  setFont(ctx, 400, 26);
  const tipWrap = wrapText(ctx, "这是我的求接名片：说明我能做什么、何时有空和期望谢礼，不是悬赏人发布的委托单。", 640, 2);
  tipWrap.lines.forEach((line, i) => {
    fillText(ctx, line, 374, 556 + i * 36, C.chestnut);
  });

  let y = 700;
  y = drawIntentSection(ctx, "技能 / 能做的工作", details.skill, y, 2);
  y = drawIntentSection(ctx, "可投入时间", details.availability, y, 2);
  y = drawIntentSection(ctx, "期望谢礼", details.reward, y, 2);
  y = drawIntentSection(
    ctx,
    "想接的委托",
    quest.title + "\n悬赏人：" + (quest.publisher === "me" ? profile.nickname + "（我）" : "公会征集 / 悬赏人"),
    y,
    2,
  );

  ctx.fillStyle = C.gold;
  ctx.fillRect(112, 1250, 856, 4);
  setFont(ctx, 700, 28);
  fillText(ctx, "生成日期：" + formatFullDate(createdAt), 120, 1294, C.ink);
  fillText(ctx, NOTE_TOPIC, 560, 1294, C.tunicDark);
  setFont(ctx, 400, 22);
  ctx.textAlign = "center";
  fillText(ctx, "仅作分享，不提供交易、担保、支付或履约 · 请勿填写隐私及联系方式", 540, 1340, C.chestnut);
  ctx.textAlign = "left";
}

export function renderIntentCard(input: IntentCardInput): HTMLCanvasElement | null {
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
    drawIntentCard(ctx, input);
  } catch {
    return null;
  }
  return canvas;
}

export async function buildIntentCardDataUrl(input: IntentCardInput): Promise<CardDataResult> {
  const canvas = renderIntentCard(input);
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
