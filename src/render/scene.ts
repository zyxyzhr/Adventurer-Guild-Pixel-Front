/**
 * 公会场景渲染（S2 / T-017 坐标 v2）：背景与四物件用已入库素材（2× 直贴），缺图 / 抛错回落代码占位。
 * 角色：有 roster sheet → 3 视角行走帧动画；只有 front → 静止；都缺 / 无名册 → drawAvatarRect 占位。
 * 叠放顺序：背景 → 地毯 → 公告板 → y-sort(椅 396 / 桌 396 / 看板娘 389 / 桌 396 / 角色 pos.y；同 y 角色后画在上)。
 */

import type { CharacterProfile } from "../domain/profile";
import { PALETTE, drawAvatarRect } from "./avatar";
import type { AssetStore } from "./assets";
import { drawNpc, type NpcStore } from "./npc";
import type { RosterEntry, SpriteStore } from "./roster";
import { FRAME_H, FRAME_W, frameSource, idleAnim, type AnimState } from "../world/anim";
import {
  AVATAR_ANCHOR_X,
  AVATAR_ANCHOR_Y,
  AVATAR_H,
  AVATAR_W,
  NPC_FOOT,
  PROP_RECTS,
  SCENE_H,
  SCENE_SCALE,
  SCENE_W,
  type Rect,
} from "../world/scene";

// 场景占位配色（T-013）：全部取 P-01 的 16 色色板，经 PALETTE token 引用。
const WALL = PALETTE.robeDark;
const WALL_TRIM = PALETTE.chestnut;
const FLOOR = PALETTE.leatherDark;
const FLOOR_LINE = PALETTE.ink;
const RUG = PALETTE.plateDark;
const RUG_TRIM = PALETTE.gold;
const WOOD = PALETTE.tan;
const WOOD_DARK = PALETTE.leather;
const BOARD = PALETTE.silver;
const BOARD_INNER = PALETTE.tunicDark;
const PAPER = PALETTE.ivory;

/** 墙高（T-017 坐标 v2）：y < 176 是墙，≥ 176 是地板；墙裙 176–184。 */
export const WALL_H = 176;

/**
 * P-09 场景套件 v2 已落盘（T-019）：src/assets/scenes/guild-hall.png 为 720×1280（440×620 逻辑 ×2），
 * 直贴新坐标。仍保留尺寸守卫：尺寸不符（旧 v1 图）或绘制抛错时回退代码占位背景，不抛错。
 */
export const HALL_V2_READY = true;

export interface ScenePoint {
  x: number;
  y: number;
}

export interface SceneActor {
  roster?: RosterEntry | null;
  sprites?: SpriteStore | null;
  anim?: AnimState;
  /** 看板娘素材（T-023）；缺省不绘制，由 DOM CSS 占位。 */
  npc?: NpcStore | null;
  /** 看板娘待机帧号（0/1，T-023）。 */
  npcFrame?: number;
}

function fill(ctx: CanvasRenderingContext2D, rect: Rect, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  fill(ctx, { x: 0, y: 0, w: SCENE_W, h: WALL_H }, WALL);
  fill(ctx, { x: 0, y: WALL_H, w: SCENE_W, h: 8 }, WALL_TRIM);
  fill(ctx, { x: 0, y: WALL_H + 8, w: SCENE_W, h: SCENE_H - WALL_H - 8 }, FLOOR);
  // 木纹地板线（占位）
  for (let y = WALL_H + 48; y < SCENE_H; y += 56) {
    fill(ctx, { x: 0, y, w: SCENE_W, h: 2 }, FLOOR_LINE);
  }
  for (let x = 44; x < SCENE_W; x += 88) {
    fill(ctx, { x, y: WALL_H + 8, w: 2, h: SCENE_H - WALL_H - 8 }, FLOOR_LINE);
  }
}

function drawRug(ctx: CanvasRenderingContext2D, rect: Rect): void {
  fill(ctx, rect, RUG);
  fill(ctx, { x: rect.x + 6, y: rect.y + 6, w: rect.w - 12, h: 4 }, RUG_TRIM);
  fill(ctx, { x: rect.x + 6, y: rect.y + rect.h - 10, w: rect.w - 12, h: 4 }, RUG_TRIM);
}

function drawTable(ctx: CanvasRenderingContext2D, rect: Rect): void {
  const topH = Math.round(rect.h * 0.42);
  fill(ctx, { x: rect.x, y: rect.y, w: rect.w, h: topH }, WOOD);
  fill(ctx, { x: rect.x + 3, y: rect.y + topH, w: rect.w - 6, h: 4 }, WOOD_DARK);
  fill(ctx, { x: rect.x + 6, y: rect.y + topH + 4, w: 5, h: Math.max(1, rect.h - topH - 4) }, WOOD_DARK);
  fill(ctx, { x: rect.x + rect.w - 11, y: rect.y + topH + 4, w: 5, h: Math.max(1, rect.h - topH - 4) }, WOOD_DARK);
}

function drawChair(ctx: CanvasRenderingContext2D, rect: Rect): void {
  fill(ctx, { x: rect.x + 3, y: rect.y, w: rect.w - 6, h: rect.h - 16 }, WOOD);
  fill(ctx, { x: rect.x, y: rect.y + rect.h - 16, w: rect.w, h: 8 }, WOOD_DARK);
  fill(ctx, { x: rect.x + 2, y: rect.y + rect.h - 8, w: 4, h: 8 }, WOOD_DARK);
  fill(ctx, { x: rect.x + rect.w - 6, y: rect.y + rect.h - 8, w: 4, h: 8 }, WOOD_DARK);
}

function drawBoard(ctx: CanvasRenderingContext2D, rect: Rect): void {
  fill(ctx, rect, BOARD);
  fill(ctx, { x: rect.x + 4, y: rect.y + 4, w: rect.w - 8, h: rect.h - 8 }, BOARD_INNER);
  fill(ctx, { x: rect.x + 8, y: rect.y + 10, w: 20, h: 16 }, PAPER);
  fill(ctx, { x: rect.x + 32, y: rect.y + 10, w: 20, h: 20 }, PAPER);
  fill(ctx, { x: rect.x + 56, y: rect.y + 12, w: 12, h: 14 }, PAPER);
  fill(ctx, { x: rect.x + 10, y: rect.y + 44, w: 16, h: 18 }, PAPER);
  fill(ctx, { x: rect.x + 30, y: rect.y + 42, w: 22, h: 20 }, PAPER);
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  assets: AssetStore,
  key: "board" | "chair" | "table" | "rug",
  rect: Rect,
): void {
  const img = assets.get(key);
  // 尺寸守卫（T-017）：只接受 2× 接口尺寸的 v2 素材（旧 v1 素材尺寸不符 → 用新 rect 占位，避免拉伸错位）。
  const dimsOk =
    !img ||
    !(img.naturalWidth > 0) ||
    (img.naturalWidth === rect.w * SCENE_SCALE && img.naturalHeight === rect.h * SCENE_SCALE);
  if (img && dimsOk) {
    try {
      ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h);
      return;
    } catch {
      // 画图失败也回落占位，不抛错。
    }
  }
  if (key === "rug") drawRug(ctx, rect);
  else if (key === "table") drawTable(ctx, rect);
  else if (key === "chair") drawChair(ctx, rect);
  else drawBoard(ctx, rect);
}

/** 绘制角色（T-017）：sheet 行走帧 → front 静止 → drawAvatarRect 占位；脚底锚点 (pos.x, pos.y)。 */
export function drawActor(
  ctx: CanvasRenderingContext2D,
  profile: CharacterProfile,
  pos: ScenePoint,
  actor?: SceneActor,
): void {
  const dx = Math.round(pos.x) - AVATAR_ANCHOR_X;
  const dy = Math.round(pos.y) - AVATAR_ANCHOR_Y;
  const anim = actor && actor.anim ? actor.anim : idleAnim();
  const entry = actor && actor.roster ? actor.roster : null;
  const sprites = actor && actor.sprites ? actor.sprites : null;

  const sheet = entry && sprites ? sprites.get(entry.sheetUrl) : null;
  if (sheet) {
    const src = frameSource(anim);
    const canFlip =
      anim.flip &&
      typeof ctx.save === "function" &&
      typeof ctx.translate === "function" &&
      typeof ctx.scale === "function" &&
      typeof ctx.restore === "function";
    try {
      if (canFlip) {
        ctx.save();
        ctx.translate(dx + AVATAR_W, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(sheet, src.sx, src.sy, src.sw, src.sh, 0, 0, AVATAR_W, AVATAR_H);
        ctx.restore();
      } else {
        ctx.drawImage(sheet, src.sx, src.sy, src.sw, src.sh, dx, dy, AVATAR_W, AVATAR_H);
      }
      return;
    } catch {
      // 画图失败回落占位。
    }
  }

  const front = entry && sprites ? sprites.get(entry.frontUrl) : null;
  if (front) {
    try {
      ctx.drawImage(front, dx, dy, AVATAR_W, AVATAR_H);
      return;
    } catch {
      // 画图失败回落占位。
    }
  }

  drawAvatarRect(ctx, profile, Math.round(pos.x) - 9, Math.round(pos.y) - 30, 1);
}

/**
 * 画完整一帧场景（T-017 坐标 v2）。
 * - 每帧重设 2× 变换与 imageSmoothingEnabled=false，全部绘制写 LP。
 * - 背景（缺 hall 用代码占位：墙 y<176、地板 ≥176、木纹线）→ 地毯 → 公告板 → y-sort(椅/桌/看板娘/角色)。
 * - T-025：看板娘脚底 389 在桌脚 396 之前，桌子后画压住看板娘下半身（柜台接待）。
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  profile: CharacterProfile,
  pos: ScenePoint,
  assets: AssetStore,
  actor?: SceneActor,
): void {
  if (typeof ctx.setTransform === "function") {
    ctx.setTransform(SCENE_SCALE, 0, 0, SCENE_SCALE, 0, 0);
  }
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);

  const hall = HALL_V2_READY ? assets.get("hall") : null;
  const hallDimsOk =
    !!hall &&
    (!hall.naturalWidth ||
      !hall.naturalHeight ||
      (hall.naturalWidth === SCENE_W * SCENE_SCALE && hall.naturalHeight === SCENE_H * SCENE_SCALE));
  let paintedHall = false;
  if (hall && hallDimsOk) {
    try {
      ctx.drawImage(hall, 0, 0, SCENE_W, SCENE_H);
      paintedHall = true;
    } catch {
      paintedHall = false;
    }
  }
  if (!paintedHall) drawBackground(ctx);

  drawProp(ctx, assets, "rug", PROP_RECTS.rug);
  drawProp(ctx, assets, "board", PROP_RECTS.board);

  const layer = [
    { foot: PROP_RECTS.chair.y + PROP_RECTS.chair.h, order: 0, key: "chair" as const },
    { foot: PROP_RECTS.table.y + PROP_RECTS.table.h, order: 0, key: "table" as const },
    // NPC_FOOT.y = 389 < 桌脚 396：桌子后画，桌面遮住看板娘下半身。
    { foot: NPC_FOOT.y, order: 0, key: "npc" as const },
    { foot: Math.round(pos.y), order: 1, key: "avatar" as const },
  ];
  layer.sort((a, b) => a.foot - b.foot || a.order - b.order);
  layer.forEach((item) => {
    if (item.key === "avatar") drawActor(ctx, profile, pos, actor);
    else if (item.key === "npc") drawNpc(ctx, actor && actor.npc, actor && actor.npcFrame ? actor.npcFrame : 0);
    else drawProp(ctx, assets, item.key, PROP_RECTS[item.key]);
  });
}

/** 单帧角色头像（创建页 / 个人面板）：优先 sheet 帧 0（或 front），缺图回落 drawAvatarRect。 */
export function drawRosterPortrait(
  canvas: HTMLCanvasElement,
  profile: CharacterProfile,
  entry: RosterEntry | null,
  sprites: SpriteStore | null,
): void {
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const sheet = entry && sprites ? sprites.get(entry.sheetUrl) : null;
  const front = entry && sprites ? sprites.get(entry.frontUrl) : null;
  try {
    if (sheet) {
      ctx.drawImage(sheet, 0, 0, FRAME_W, FRAME_H, 0, 0, w, h);
      return;
    }
    if (front) {
      ctx.drawImage(front, 0, 0, w, h);
      return;
    }
  } catch {
    // 回落占位。
  }
  // 旧五维代码头像：居中铺在画布里（19×31 → 至少 3×）。
  const scale = Math.max(1, Math.floor(Math.min(w / 19, h / 31)));
  const ox = Math.floor((w - 19 * scale) / 2);
  const oy = Math.floor((h - 31 * scale) / 2);
  drawAvatarRect(ctx, profile, ox, oy, scale);
}