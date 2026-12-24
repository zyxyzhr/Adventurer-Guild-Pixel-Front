/**
 * 角色行走动画（T-017 / D-027）：3 视角（正面朝下 / 背面朝上 / 右侧朝右，朝左由引擎水平镜像）。
 * sheet.png = 240×336，3×3 帧（每帧 80×112）：列 0 待机 / 1 迈步A / 2 迈步B；行 0 down / 1 up / 2 side。
 * 帧序列 [1,0,2,0]，8 fps（每帧 125 ms）；停止立即回帧 0 并保留朝向。全部纯函数可测。
 */

export type Facing = "down" | "up" | "side";

export interface AnimState {
  facing: Facing;
  /** 朝左镜像（仅 side 时有意义）。 */
  flip: boolean;
  moving: boolean;
  /** 动画时钟（毫秒），移动时累加；停止归零。 */
  clockMs: number;
}

export const FRAME_W = 80;
export const FRAME_H = 112;
export const SHEET_COLS = 3;
export const SHEET_ROWS = 3;
export const FRAME_MS = 125;
export const FRAME_SEQ: readonly number[] = [1, 0, 2, 0];

export const FACING_ROW: Record<Facing, number> = { down: 0, up: 1, side: 2 };

export function idleAnim(facing: Facing = "down", flip = false): AnimState {
  return { facing, flip, moving: false, clockMs: 0 };
}

/**
 * 输入向量 → 朝向：先归一化；|vx| >= |vy| && |vx| > 0 → side（flip = vx<0），
 * 否则 vy<0 → up，vy>0 → down。零向量返回 null（不改朝向）。
 */
export function facingFor(vx: number, vy: number): { facing: Facing; flip: boolean } | null {
  const alx = Math.abs(vx);
  const aly = Math.abs(vy);
  if (alx === 0 && aly === 0) return null;
  if (alx >= aly && alx > 0) return { facing: "side", flip: vx < 0 };
  return { facing: vy < 0 ? "up" : "down", flip: false };
}

/** 推进动画状态 dtMs 毫秒；零向量 → 停止（回帧 0、时钟归零、保留朝向）。 */
export function advanceAnim(state: AnimState, vx: number, vy: number, dtMs: number): AnimState {
  const dir = facingFor(vx, vy);
  if (!dir) {
    if (!state.moving && state.clockMs === 0) return state;
    return { facing: state.facing, flip: state.flip, moving: false, clockMs: 0 };
  }
  const dt = dtMs > 0 ? dtMs : 0;
  return {
    facing: dir.facing,
    flip: dir.flip,
    moving: true,
    clockMs: (state.clockMs + dt) % (FRAME_MS * FRAME_SEQ.length),
  };
}

/** 当前帧列号：移动中按 [1,0,2,0] 每 125 ms 循环；停止恒为 0。 */
export function frameOf(state: AnimState): number {
  if (!state.moving) return 0;
  const idx = Math.floor(state.clockMs / FRAME_MS) % FRAME_SEQ.length;
  return FRAME_SEQ[idx];
}

/** 当前帧在 sheet 中的源矩形（80×112）。 */
export function frameSource(state: AnimState): { sx: number; sy: number; sw: number; sh: number } {
  return {
    sx: frameOf(state) * FRAME_W,
    sy: FACING_ROW[state.facing] * FRAME_H,
    sw: FRAME_W,
    sh: FRAME_H,
  };
}
