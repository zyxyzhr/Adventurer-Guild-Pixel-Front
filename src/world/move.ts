/** 场景移动（T-017）：8 向自由向量 + 轴分离碰撞（BLOCKERS）+ 夹紧 PLAY_AREA，纯函数可测。 */

import { BLOCKERS, PLAY_AREA, SPAWN, inRect, type Rect } from "./scene";

export type Dir = "up" | "down" | "left" | "right";
export type DirOrNull = Dir | null;

/** 角色位置 = 脚底锚点（逻辑像素）。 */
export interface Walker {
  x: number;
  y: number;
}

/** 移动速度（逻辑像素 / 秒）：T-017 由 110 调为 96。 */
export const MOVE_SPEED = 96;

export function isDir(value: unknown): value is Dir {
  return value === "up" || value === "down" || value === "left" || value === "right";
}

export function spawn(): Walker {
  return { x: SPAWN.x, y: SPAWN.y };
}

/** 夹紧到可走范围。 */
export function clampToPlay(x: number, y: number): Walker {
  return {
    x: Math.min(PLAY_AREA.maxX, Math.max(PLAY_AREA.minX, x)),
    y: Math.min(PLAY_AREA.maxY, Math.max(PLAY_AREA.minY, y)),
  };
}

function hitsBlocker(x: number, y: number, blockers: readonly Rect[]): boolean {
  for (const rect of blockers) {
    if (inRect(rect, x, y)) return true;
  }
  return false;
}

function blocked(x: number, y: number, extra: readonly Rect[]): boolean {
  return hitsBlocker(x, y, BLOCKERS) || (extra.length > 0 && hitsBlocker(x, y, extra));
}

/** 方向 → 单位向量（单轴）。 */
export function dirVector(dir: Dir): { x: number; y: number } {
  if (dir === "left") return { x: -1, y: 0 };
  if (dir === "right") return { x: 1, y: 0 };
  if (dir === "up") return { x: 0, y: -1 };
  return { x: 0, y: 1 };
}

/**
 * 按方向向量移动 dtMs 毫秒。向量先归一化（斜向不加速），轴分离：先试 x（命中阻挡或夹紧后不变），
 * 再试 y；最后夹紧到 PLAY_AREA。零向量 / dt<=0 原地不动。
 */
export function stepVector(
  pos: Walker,
  vx: number,
  vy: number,
  dtMs: number,
  speed: number = MOVE_SPEED,
  extra: readonly Rect[] = [],
): Walker {
  if (!(dtMs > 0)) return { x: pos.x, y: pos.y };
  const len = Math.sqrt(vx * vx + vy * vy);
  if (!(len > 0)) return { x: pos.x, y: pos.y };
  const nx = vx / len;
  const ny = vy / len;
  const dist = (speed * dtMs) / 1000;
  let x = pos.x;
  let y = pos.y;

  // x 轴
  const tryX = clampToPlay(x + nx * dist, y);
  if (!blocked(tryX.x, y, extra)) x = tryX.x;
  // y 轴
  const tryY = clampToPlay(x, y + ny * dist);
  if (!blocked(x, tryY.y, extra)) y = tryY.y;

  const final = clampToPlay(x, y);
  return { x: final.x, y: final.y };
}

/** 单轴方向移动（键盘 4 向 / 旧测试用）；等价于 stepVector(单位向量)。 */
export function stepMove(pos: Walker, dir: DirOrNull, dtMs: number, speed: number = MOVE_SPEED): Walker {
  if (!dir) return { x: pos.x, y: pos.y };
  const v = dirVector(dir);
  return stepVector(pos, v.x, v.y, dtMs, speed);
}

/** 把多个方向键合成为向量（同时按支持斜向）。 */
export function keysToVector(keys: readonly Dir[]): { x: number; y: number } {
  let x = 0;
  let y = 0;
  keys.forEach((k) => {
    if (k === "left") x -= 1;
    else if (k === "right") x += 1;
    else if (k === "up") y -= 1;
    else if (k === "down") y += 1;
  });
  return { x, y };
}
