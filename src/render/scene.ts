/** 公会场景渲染（S2）：用代码占位画背景与物件；素材到位时按接口路径换成图片。 */

import type { CharacterProfile } from "../domain/profile";
import { PALETTE, drawAvatarRect } from "./avatar";
import type { AssetStore } from "./assets";
import { PROP_RECTS, SCENE_H, SCENE_W, type Rect } from "../world/scene";

// 场景占位配色（T-013）：全部取 P-01 的 16 色色板，经 PALETTE token 引用；11 层两两不同色。
// 暖木色大厅方向：暗紫墙 + 栗棕墙裙 + 深褐地板 + 墨黑砖缝；地毯用铁灰配麦金边（避开角色服饰主色，
// 角色出生点就在地毯上，地毯不能与法袍/布衣/皮甲同色），公告板银灰框 + 深林绿底 + 象牙纸。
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

export interface ScenePoint {
  x: number;
  y: number;
}

function fill(ctx: CanvasRenderingContext2D, rect: Rect, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
}

function drawBackground(ctx: CanvasRenderingContext2D): void {
  fill(ctx, { x: 0, y: 0, w: SCENE_W, h: 216 }, WALL);
  fill(ctx, { x: 0, y: 216, w: SCENE_W, h: 8 }, WALL_TRIM);
  fill(ctx, { x: 0, y: 224, w: SCENE_W, h: SCENE_H - 224 }, FLOOR);
  // 地板砖缝（占位）
  for (let y = 264; y < SCENE_H; y += 56) {
    fill(ctx, { x: 0, y, w: SCENE_W, h: 2 }, FLOOR_LINE);
  }
  for (let x = 44; x < SCENE_W; x += 88) {
    fill(ctx, { x, y: 224, w: 2, h: SCENE_H - 224 }, FLOOR_LINE);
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
  fill(ctx, { x: rect.x + 4, y: rect.y + topH, w: rect.w - 8, h: 6 }, WOOD_DARK);
  fill(ctx, { x: rect.x + 8, y: rect.y + topH + 6, w: 8, h: rect.h - topH - 6 }, WOOD_DARK);
  fill(ctx, { x: rect.x + rect.w - 16, y: rect.y + topH + 6, w: 8, h: rect.h - topH - 6 }, WOOD_DARK);
}

function drawChair(ctx: CanvasRenderingContext2D, rect: Rect): void {
  fill(ctx, { x: rect.x + 6, y: rect.y, w: rect.w - 12, h: rect.h - 26 }, WOOD);
  fill(ctx, { x: rect.x, y: rect.y + rect.h - 26, w: rect.w, h: 12 }, WOOD_DARK);
  fill(ctx, { x: rect.x + 4, y: rect.y + rect.h - 14, w: 6, h: 14 }, WOOD_DARK);
  fill(ctx, { x: rect.x + rect.w - 10, y: rect.y + rect.h - 14, w: 6, h: 14 }, WOOD_DARK);
}

function drawBoard(ctx: CanvasRenderingContext2D, rect: Rect): void {
  fill(ctx, rect, BOARD);
  fill(ctx, { x: rect.x + 6, y: rect.y + 6, w: rect.w - 12, h: rect.h - 12 }, BOARD_INNER);
  fill(ctx, { x: rect.x + 16, y: rect.y + 18, w: 38, h: 28 }, PAPER);
  fill(ctx, { x: rect.x + 62, y: rect.y + 18, w: 38, h: 34 }, PAPER);
  fill(ctx, { x: rect.x + 108, y: rect.y + 22, w: 20, h: 26 }, PAPER);
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  assets: AssetStore,
  key: "board" | "chair" | "table" | "rug",
  rect: Rect,
): void {
  const img = assets.get(key);
  if (img) {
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

/**
 * 画完整一帧场景：背景（素材或占位）→ 地毯 → 桌子 → 椅子 → 公告板 → 角色（最后画，站在最上层）。
 * 角色脚底锚点对齐 (pos.x, pos.y)：19×31 逻辑像素，左上 = (x - 9, y - 30)。
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  profile: CharacterProfile,
  pos: ScenePoint,
  assets: AssetStore,
): void {
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  const hall = assets.get("hall");
  let paintedHall = false;
  if (hall) {
    try {
      ctx.drawImage(hall, 0, 0, SCENE_W, SCENE_H);
      paintedHall = true;
    } catch {
      paintedHall = false;
    }
  }
  if (!paintedHall) drawBackground(ctx);

  drawProp(ctx, assets, "rug", PROP_RECTS.rug);
  drawProp(ctx, assets, "table", PROP_RECTS.table);
  drawProp(ctx, assets, "chair", PROP_RECTS.chair);
  drawProp(ctx, assets, "board", PROP_RECTS.board);

  drawAvatarRect(ctx, profile, Math.round(pos.x) - 9, Math.round(pos.y) - 30, 1);
}
