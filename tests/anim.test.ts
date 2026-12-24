import { describe, expect, it } from "vitest";
import {
  FACING_ROW,
  FRAME_H,
  FRAME_MS,
  FRAME_SEQ,
  FRAME_W,
  advanceAnim,
  facingFor,
  frameOf,
  frameSource,
  idleAnim,
} from "../src/world/anim";

describe("角色行走动画（T-017 / D-027）", () => {
  it("朝向规则：主导轴；水平优先 side；朝左 flip；零向量不改朝向", () => {
    expect(facingFor(0, 0)).toBeNull();
    expect(facingFor(0, 1)).toEqual({ facing: "down", flip: false });
    expect(facingFor(0, -1)).toEqual({ facing: "up", flip: false });
    expect(facingFor(1, 0)).toEqual({ facing: "side", flip: false });
    expect(facingFor(-1, 0)).toEqual({ facing: "side", flip: true });
    // |vx| >= |vy| → side
    expect(facingFor(1, -1)).toEqual({ facing: "side", flip: false });
    expect(facingFor(-2, 1)).toEqual({ facing: "side", flip: true });
    // 竖直占优
    expect(facingFor(0.5, 1)).toEqual({ facing: "down", flip: false });
    expect(facingFor(-0.5, -1)).toEqual({ facing: "up", flip: false });
  });

  it("初始状态：朝下、不镜像、不移动、帧 0", () => {
    const s = idleAnim();
    expect(s).toEqual({ facing: "down", flip: false, moving: false, clockMs: 0 });
    expect(frameOf(s)).toBe(0);
    expect(FRAME_W).toBe(80);
    expect(FRAME_H).toBe(112);
    expect(FACING_ROW).toEqual({ down: 0, up: 1, side: 2 });
  });

  it("移动时帧序列 [1,0,2,0]，每帧 125 ms，循环；停止立即回帧 0 并保留朝向", () => {
    expect(FRAME_SEQ).toEqual([1, 0, 2, 0]);
    expect(FRAME_MS).toBe(125);
    let s = idleAnim();
    s = advanceAnim(s, 1, 0, 0);
    expect(s.moving).toBe(true);
    expect(s.facing).toBe("side");
    expect(frameOf(s)).toBe(1);
    s = advanceAnim(s, 1, 0, 125);
    expect(frameOf(s)).toBe(0);
    s = advanceAnim(s, 1, 0, 125);
    expect(frameOf(s)).toBe(2);
    s = advanceAnim(s, 1, 0, 125);
    expect(frameOf(s)).toBe(0);
    s = advanceAnim(s, 1, 0, 125);
    expect(frameOf(s)).toBe(1); // 500ms 循环回第一帧

    // 停止：回帧 0，朝向/镜像保留
    s = advanceAnim(s, 1, 0, 60);
    const stop = advanceAnim(s, 0, 0, 50);
    expect(stop).toEqual({ facing: "side", flip: false, moving: false, clockMs: 0 });
    expect(frameOf(stop)).toBe(0);

    // 停止后改朝向（不可达路径防御）：零向量绝不动朝向
    const up = advanceAnim(idleAnim(), 0, -1, 100);
    expect(up.facing).toBe("up");
    expect(advanceAnim(up, 0, 0, 0).facing).toBe("up");
  });

  it("帧源矩形：80×112，列 = 帧号，行由朝向决定；朝左镜像由渲染层处理", () => {
    const down = idleAnim("down");
    expect(frameSource(down)).toEqual({ sx: 0, sy: 0, sw: 80, sh: 112 });
    const upIdle = idleAnim("up");
    expect(frameSource(upIdle)).toEqual({ sx: 0, sy: 112, sw: 80, sh: 112 });
    let left = idleAnim();
    left = advanceAnim(left, -1, 0, 125);
    expect(left.flip).toBe(true);
    // clock 125 → seq[1]=0 → sx=0
    expect(frameSource(left)).toEqual({ sx: 0, sy: 224, sw: 80, sh: 112 });
    left = advanceAnim(left, -1, 0, 250);
    // clock 375 → seq[3]=0；再推 0
    expect(left.clockMs).toBe(375);
  });
});
