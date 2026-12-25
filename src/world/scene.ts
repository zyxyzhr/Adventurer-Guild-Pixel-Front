/**
 * 公会场景（S2 / T-017 坐标 v2）逻辑坐标：360×640 单屏、原点左上、单位=逻辑像素。
 * 坐标取自 T-017 派单口径（元气骑士式竖屏重做）：角色 40×56、公告板 76×96、桌椅脚底 396。
 */

export const SCENE_W = 360;
export const SCENE_H = 640;

/**
 * 画布倍率（T-014）：1 逻辑像素（LP）= 2 个素材/画布像素，与场景素材 720×1280、四物件 2× 文件一致。
 * backing store 用 SCENE_W*2 × SCENE_H*2，经 setTransform(SCENE_SCALE,0,0,SCENE_SCALE,0,0) 后所有绘制仍写 LP。
 */
export const SCENE_SCALE = 2;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 角色脚底（锚点）可走范围（T-017 坐标 v2）。 */
export const PLAY_AREA = { minX: 20, maxX: 340, minY: 240, maxY: 600 } as const;

/** 出生点（逻辑像素，脚底中心）：每次进场景回这里，不持久化。 */
export const SPAWN = { x: 180, y: 470 } as const;

/** 角色逻辑尺寸与脚底锚点（T-017）：40×56，脚底中心 (20,55)。 */
export const AVATAR_W = 40;
export const AVATAR_H = 56;
export const AVATAR_ANCHOR_X = 20;
export const AVATAR_ANCHOR_Y = 55;

export type HotspotId = "board";

export interface Hotspot {
  id: HotspotId;
  label: string;
  rect: Rect;
}

const BOARD_RECT: Rect = { x: 142, y: 94, w: 76, h: 96 };

/** 公告板热点：矩形与公告板一致，点击打开任务大厅入口。 */
export const HOTSPOTS: readonly Hotspot[] = [{ id: "board", label: "公告板", rect: BOARD_RECT }];

/** 场景物件矩形（T-017 坐标 v2；2× 素材尺寸 = rect × SCENE_SCALE）。 */
export const PROP_RECTS = {
  board: BOARD_RECT,
  table: { x: 24, y: 368, w: 64, h: 28 },
  chair: { x: 296, y: 360, w: 24, h: 36 },
  rug: { x: 124, y: 424, w: 112, h: 64 },
} as const;

/** 公告板可交互区（脚点落入其中 = 可交互）；覆盖公告板本体与前方一小段地面。 */
export const INTERACT_ZONE: Rect = { x: 122, y: 84, w: 116, h: 172 };

/** 看板娘站位（T-023）：脚底锚点 (56,404)，站桌子前，y-sort 在桌脚底 396 之后。 */
export const NPC_FOOT = { x: 56, y: 404 } as const;
/** 看板娘绘制矩形（40×56，脚底中心锚点，与主角同尺寸）。 */
export const NPC_RECT: Rect = { x: 36, y: 349, w: 40, h: 56 };
/** 看板娘可点击热点（略放大便于触控，覆盖立绘本体）。 */
export const NPC_HOTSPOT_RECT: Rect = { x: 32, y: 346, w: 48, h: 60 };
/** 看板娘脚边小阻挡（不挡公告板/出生点）。 */
export const NPC_BLOCKER: Rect = { x: 40, y: 390, w: 32, h: 14 };
/** 看板娘可交互区（脚点进入即可交互）。 */
export const NPC_INTERACT_ZONE: Rect = { x: 24, y: 356, w: 72, h: 72 };

/** 静态阻挡矩形（桌椅脚边占比 + 看板娘脚边小阻挡）：脚点不能进入，轴分离移动用。 */
export const BLOCKERS: readonly Rect[] = [
  { x: 28, y: 384, w: 56, h: 12 },
  { x: 300, y: 384, w: 16, h: 12 },
  NPC_BLOCKER,
];

export function inRect(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** 逻辑坐标 (x, y) 落在哪个热点内；没有则 null。 */
export function hotspotAt(x: number, y: number): Hotspot | null {
  for (const spot of HOTSPOTS) {
    if (inRect(spot.rect, x, y)) return spot;
  }
  return null;
}

/** 脚点是否在公告板可交互区（靠近判定）。 */
export function nearBoard(pos: { x: number; y: number }): boolean {
  return inRect(INTERACT_ZONE, pos.x, pos.y);
}

/** 脚点是否在看板娘可交互区（靠近判定）。 */
export function nearNpc(pos: { x: number; y: number }): boolean {
  return inRect(NPC_INTERACT_ZONE, pos.x, pos.y);
}

export type SceneActionTarget = "board" | "npc";

/** 单键情境交互目标：公告板优先，其次看板娘；都不靠近返回 null。 */
export function sceneActionTarget(pos: { x: number; y: number }): SceneActionTarget | null {
  if (nearBoard(pos)) return "board";
  if (nearNpc(pos)) return "npc";
  return null;
}

/** 把逻辑矩形换算成相对 360×640 的百分比，供 DOM 覆盖层定位。 */
export function rectToPercent(rect: Rect): { left: string; top: string; width: string; height: string } {
  return {
    left: ((rect.x / SCENE_W) * 100).toFixed(3) + "%",
    top: ((rect.y / SCENE_H) * 100).toFixed(3) + "%",
    width: ((rect.w / SCENE_W) * 100).toFixed(3) + "%",
    height: ((rect.h / SCENE_H) * 100).toFixed(3) + "%",
  };
}
