/**
 * 公会场景（S2）逻辑坐标描述：固定 360×640 单屏、原点左上、单位=逻辑像素。
 * 坐标与尺寸取自 P-01（场景 360×640）与 P-03（背景 720×1280 = 逻辑 2×）的已登记口径；
 * 物件矩形是代码占位布局，P-04 定稿坐标后按新坐标替换，不改本文件的坐标约定。
 */

export const SCENE_W = 360;
export const SCENE_H = 640;

/**
 * 画布倍率（T-014）：1 逻辑像素（LP）= 2 个素材/画布像素，与 P-03 背景 720×1280、P-04 四物件 2× 文件一致。
 * backing store 用 SCENE_W*2 × SCENE_H*2，经 setTransform(SCENE_SCALE,0,0,SCENE_SCALE,0,0) 后所有绘制仍写 LP，
 * 素材 1:1 直贴不重采样。
 */
export const SCENE_SCALE = 2;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 角色脚底（锚点）可走范围：上方是墙与家具，左右下各留 14 逻辑像素边距。 */
export const PLAY_AREA = { minX: 14, maxX: 346, minY: 220, maxY: 616 } as const;

/** 出生点（逻辑像素，脚底中心）：每次进场景回这里，不持久化。 */
export const SPAWN = { x: 180, y: 520 } as const;

export type HotspotId = "board";

export interface Hotspot {
  id: HotspotId;
  label: string;
  rect: Rect;
}

/** 公告板热点：矩形与占位公告板一致，点击打开任务大厅入口。 */
export const HOTSPOTS: readonly Hotspot[] = [
  { id: "board", label: "公告板", rect: { x: 110, y: 96, w: 140, h: 118 } },
];

/** 场景物件占位布局（逻辑像素）。T-014 核实：四组 rect 与 docs/art/p04-spec.md §5 冻结表逐项相等（0 偏差）。 */
export const PROP_RECTS = {
  board: HOTSPOTS[0].rect,
  table: { x: 28, y: 332, w: 112, h: 58 },
  chair: { x: 250, y: 322, w: 44, h: 62 },
  rug: { x: 96, y: 432, w: 168, h: 108 },
} as const;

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

/** 把逻辑矩形换算成相对 360×640 的百分比，供 DOM 覆盖层定位。 */
export function rectToPercent(rect: Rect): { left: string; top: string; width: string; height: string } {
  return {
    left: ((rect.x / SCENE_W) * 100).toFixed(3) + "%",
    top: ((rect.y / SCENE_H) * 100).toFixed(3) + "%",
    width: ((rect.w / SCENE_W) * 100).toFixed(3) + "%",
    height: ((rect.h / SCENE_H) * 100).toFixed(3) + "%",
  };
}
