/** 场景移动：纯函数，无 DOM 依赖，便于单测边界。 */

import { PLAY_AREA, SPAWN } from "./scene";

export type Dir = "up" | "down" | "left" | "right";
export type DirOrNull = Dir | null;

/** 角色位置 = 脚底锚点（逻辑像素）。 */
export interface Walker {
  x: number;
  y: number;
}

/** 移动速度（逻辑像素 / 秒）。 */
export const MOVE_SPEED = 110;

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

/** 按方向移动 dtMs 毫秒并夹紧；没有方向或 dt<=0 时原地不动。 */
export function stepMove(pos: Walker, dir: DirOrNull, dtMs: number, speed: number = MOVE_SPEED): Walker {
  if (!dir || !(dtMs > 0)) return { x: pos.x, y: pos.y };
  const dist = (speed * dtMs) / 1000;
  let x = pos.x;
  let y = pos.y;
  if (dir === "left") x -= dist;
  else if (dir === "right") x += dist;
  else if (dir === "up") y -= dist;
  else y += dist;
  return clampToPlay(x, y);
}
