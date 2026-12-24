/** 触控输入（T-017）：虚拟摇杆几何（左半屏落点圆心、半径 32 CSS px、死区 20%、归一化向量）。 */

export const JOY_RADIUS = 32;
export const JOY_DEADZONE = 0.2;

export interface Vector2 {
  x: number;
  y: number;
}

/** 摇杆落点是否有效：左半屏（x < 50% 视口宽）且 y > 30% 视口高。 */
export function inJoystickZone(x: number, y: number, viewW: number, viewH: number): boolean {
  return x < viewW * 0.5 && y > viewH * 0.3;
}

/** 摇杆偏移 → 归一化移动向量；死区内或零偏移返回 (0,0)。 */
export function joystickVector(dx: number, dy: number, radius: number = JOY_RADIUS): Vector2 {
  const len = Math.sqrt(dx * dx + dy * dy);
  if (!(len > 0)) return { x: 0, y: 0 };
  if (len < radius * JOY_DEADZONE) return { x: 0, y: 0 };
  return { x: dx / len, y: dy / len };
}

/** 把摇杆拇指夹在半径圆内（返回相对圆心的偏移）。 */
export function clampThumb(dx: number, dy: number, radius: number = JOY_RADIUS): Vector2 {
  const len = Math.sqrt(dx * dx + dy * dy);
  if (!(len > radius) || !(len > 0)) return { x: dx, y: dy };
  return { x: (dx / len) * radius, y: (dy / len) * radius };
}
