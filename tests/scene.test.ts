import { describe, expect, it } from "vitest";
import {
  MOVE_SPEED,
  clampToPlay,
  isDir,
  keysToVector,
  spawn,
  stepMove,
  stepVector,
  type Walker,
} from "../src/world/move";
import {
  AVATAR_ANCHOR_X,
  AVATAR_ANCHOR_Y,
  AVATAR_H,
  AVATAR_W,
  BLOCKERS,
  HOTSPOTS,
  INTERACT_ZONE,
  NPC_BLOCKER,
  NPC_FOOT,
  NPC_HOTSPOT_RECT,
  NPC_INTERACT_ZONE,
  NPC_RECT,
  PLAY_AREA,
  PROP_RECTS,
  SCENE_H,
  SCENE_SCALE,
  SCENE_W,
  SPAWN,
  hotspotAt,
  inRect,
  nearBoard,
  nearNpc,
  rectToPercent,
  sceneActionTarget,
} from "../src/world/scene";
import { JOY_DEADZONE, JOY_RADIUS, clampThumb, inJoystickZone, joystickVector } from "../src/world/touch";

describe("场景坐标 v2（T-017）", () => {
  it("坐标常量与派单口径逐项相等", () => {
    expect(SCENE_W).toBe(360);
    expect(SCENE_H).toBe(640);
    expect(SCENE_SCALE).toBe(2);
    expect(PLAY_AREA).toEqual({ minX: 20, maxX: 340, minY: 240, maxY: 600 });
    expect(SPAWN).toEqual({ x: 180, y: 470 });
    expect(PROP_RECTS.board).toEqual({ x: 142, y: 94, w: 76, h: 96 });
    expect(PROP_RECTS.table).toEqual({ x: 24, y: 368, w: 64, h: 28 });
    expect(PROP_RECTS.chair).toEqual({ x: 296, y: 360, w: 24, h: 36 });
    expect(PROP_RECTS.rug).toEqual({ x: 124, y: 424, w: 112, h: 64 });
    expect(HOTSPOTS[0].rect).toEqual(PROP_RECTS.board);
    expect(INTERACT_ZONE).toEqual({ x: 122, y: 84, w: 116, h: 172 });
    expect(BLOCKERS).toEqual([
      { x: 28, y: 384, w: 56, h: 12 },
      { x: 300, y: 384, w: 16, h: 12 },
      { x: 40, y: 390, w: 32, h: 14 },
    ]);
    expect(NPC_FOOT).toEqual({ x: 56, y: 404 });
    expect(NPC_RECT).toEqual({ x: 36, y: 349, w: 40, h: 56 });
    expect(NPC_HOTSPOT_RECT).toEqual({ x: 32, y: 346, w: 48, h: 60 });
    expect(NPC_BLOCKER).toEqual({ x: 40, y: 390, w: 32, h: 14 });
    expect(NPC_INTERACT_ZONE).toEqual({ x: 24, y: 356, w: 72, h: 72 });
    // 角色 40×56，脚底中心 (20,55)
    expect(AVATAR_W).toBe(40);
    expect(AVATAR_H).toBe(56);
    expect(AVATAR_ANCHOR_X).toBe(20);
    expect(AVATAR_ANCHOR_Y).toBe(55);
    // 脚底/边界关系
    expect(PROP_RECTS.board.y + PROP_RECTS.board.h).toBe(190);
    expect(PROP_RECTS.table.y + PROP_RECTS.table.h).toBe(396);
    expect(PROP_RECTS.chair.y + PROP_RECTS.chair.h).toBe(396);
    // 2× 素材尺寸 = rect × 2
    expect(PROP_RECTS.board.w * SCENE_SCALE).toBe(152);
    expect(PROP_RECTS.board.h * SCENE_SCALE).toBe(192);
    expect(PROP_RECTS.table.w * SCENE_SCALE).toBe(128);
    expect(PROP_RECTS.table.h * SCENE_SCALE).toBe(56);
    expect(PROP_RECTS.chair.w * SCENE_SCALE).toBe(48);
    expect(PROP_RECTS.chair.h * SCENE_SCALE).toBe(72);
    expect(PROP_RECTS.rug.w * SCENE_SCALE).toBe(224);
    expect(PROP_RECTS.rug.h * SCENE_SCALE).toBe(128);
  });

  it("出生点在可走范围内；热点命中与百分比换算正常", () => {
    expect(SPAWN.x).toBeGreaterThanOrEqual(PLAY_AREA.minX);
    expect(SPAWN.x).toBeLessThanOrEqual(PLAY_AREA.maxX);
    expect(SPAWN.y).toBeGreaterThanOrEqual(PLAY_AREA.minY);
    expect(SPAWN.y).toBeLessThanOrEqual(PLAY_AREA.maxY);
    expect(nearBoard(SPAWN)).toBe(false);
    const board = HOTSPOTS[0];
    expect(board.id).toBe("board");
    expect(hotspotAt(board.rect.x, board.rect.y)).toBe(board);
    expect(hotspotAt(board.rect.x + board.rect.w, board.rect.y + board.rect.h)).toBe(board);
    expect(hotspotAt(board.rect.x - 1, board.rect.y)).toBeNull();
    expect(hotspotAt(board.rect.x + board.rect.w + 1, board.rect.y)).toBeNull();
    const pct = rectToPercent({ x: 90, y: 64, w: 180, h: 320 });
    expect(pct).toEqual({ left: "25.000%", top: "10.000%", width: "50.000%", height: "50.000%" });
  });

  it("公告板可交互区：脚点落入 INTERACT_ZONE 才可交互", () => {
    expect(nearBoard({ x: 122, y: 84 })).toBe(true);
    expect(nearBoard({ x: 238, y: 256 })).toBe(true);
    expect(nearBoard({ x: 180, y: 200 })).toBe(true);
    expect(nearBoard({ x: 121, y: 200 })).toBe(false);
    expect(nearBoard({ x: 180, y: 257 })).toBe(false);
    expect(nearBoard({ x: 300, y: 300 })).toBe(false);
  });

  it("看板娘坐标与可交互区（T-023）：脚底 (56,404)、阻挡不挡出生点/公告板、公告板优先", () => {
    expect(NPC_FOOT.x).toBe(56);
    expect(NPC_FOOT.y).toBe(404);
    // 看板娘在桌脚底 396 之后绘制（y-sort 压在桌布前）
    expect(NPC_FOOT.y).toBeGreaterThan(PROP_RECTS.table.y + PROP_RECTS.table.h);
    expect(NPC_FOOT.x - AVATAR_ANCHOR_X).toBe(NPC_RECT.x);
    expect(NPC_FOOT.y - AVATAR_ANCHOR_Y).toBe(NPC_RECT.y);
    expect(inRect(NPC_HOTSPOT_RECT, NPC_RECT.x, NPC_RECT.y)).toBe(true);
    expect(inRect(NPC_BLOCKER, SPAWN.x, SPAWN.y)).toBe(false);
    expect(inRect(NPC_BLOCKER, PROP_RECTS.board.x + 4, PROP_RECTS.board.y + 4)).toBe(false);
    expect(inRect(INTERACT_ZONE, NPC_INTERACT_ZONE.x, NPC_INTERACT_ZONE.y)).toBe(false);

    expect(nearNpc({ x: 24, y: 356 })).toBe(true);
    expect(nearNpc({ x: 96, y: 428 })).toBe(true);
    expect(nearNpc({ x: 56, y: 404 })).toBe(true);
    expect(nearNpc({ x: 23, y: 400 })).toBe(false);
    expect(nearNpc({ x: 97, y: 400 })).toBe(false);
    expect(nearNpc({ x: 56, y: 355 })).toBe(false);
    expect(nearNpc({ x: 56, y: 429 })).toBe(false);
    expect(nearNpc(SPAWN)).toBe(false);

    expect(sceneActionTarget(SPAWN)).toBeNull();
    expect(sceneActionTarget({ x: 60, y: 410 })).toBe("npc");
    expect(sceneActionTarget({ x: 180, y: 200 })).toBe("board");
    expect(sceneActionTarget({ x: 180, y: 256 })).toBe("board");
    expect(nearNpc({ x: 180, y: 256 })).toBe(false);
  });
});

describe("场景移动（T-017：8 向向量 + 轴分离碰撞 + 夹紧）", () => {
  it("MOVE_SPEED = 96；spawn 回出生点；isDir 判定", () => {
    expect(MOVE_SPEED).toBe(96);
    expect(spawn()).toEqual({ x: 180, y: 470 });
    expect(isDir("up")).toBe(true);
    expect(isDir("north")).toBe(false);
    expect(isDir(null)).toBe(false);
  });

  it("四向移动按速度推进，无方向或 dt<=0 原地不动", () => {
    const start: Walker = { x: 180, y: 470 };
    expect(stepMove(start, null, 100)).toEqual(start);
    expect(stepMove(start, "left", 0)).toEqual(start);
    expect(stepMove(start, "right", -50)).toEqual(start);
    const d = (MOVE_SPEED * 100) / 1000;
    expect(stepMove(start, "right", 100)).toEqual({ x: 180 + d, y: 470 });
    expect(stepMove(start, "left", 100)).toEqual({ x: 180 - d, y: 470 });
    expect(stepMove(start, "up", 100)).toEqual({ x: 180, y: 470 - d });
    expect(stepMove(start, "down", 100)).toEqual({ x: 180, y: 470 + d });
  });

  it("斜向归一化：速度不因斜向变快，且两轴等量", () => {
    const start: Walker = { x: 180, y: 300 };
    const diag = stepVector(start, 1, 1, 1000);
    const straight = stepMove(start, "right", 1000);
    const moved = Math.hypot(diag.x - start.x, diag.y - start.y);
    expect(moved).toBeCloseTo(MOVE_SPEED, 5);
    expect(diag.x - start.x).toBeCloseTo((straight.x - start.x) / Math.SQRT2, 5);
    expect(diag.x - start.x).toBeCloseTo(diag.y - start.y, 5);
  });

  it("边界夹紧：四条边都不会越出可走范围", () => {
    expect(clampToPlay(-999, -999)).toEqual({ x: PLAY_AREA.minX, y: PLAY_AREA.minY });
    expect(clampToPlay(9999, 9999)).toEqual({ x: PLAY_AREA.maxX, y: PLAY_AREA.maxY });
    let p: Walker = { x: SPAWN.x, y: 300 };
    for (let i = 0; i < 200; i += 1) p = stepMove(p, "left", 100);
    expect(p.x).toBe(PLAY_AREA.minX);
    for (let i = 0; i < 400; i += 1) p = stepMove(p, "right", 100);
    expect(p.x).toBe(PLAY_AREA.maxX);
    let q: Walker = { x: 180, y: 300 };
    for (let i = 0; i < 400; i += 1) q = stepMove(q, "up", 100);
    expect(q.y).toBe(PLAY_AREA.minY);
    for (let i = 0; i < 400; i += 1) q = stepMove(q, "down", 100);
    expect(q.y).toBe(PLAY_AREA.maxY);
  });

  it("轴分离碰撞：撞上桌椅阻挡该轴不前进，另一轴仍可滑动", () => {
    // 桌子阻挡 {x:28,y:384,w:56,h:12}：从上方 (50,380) 往下走 100ms → y 轴被挡不变
    const down = stepVector({ x: 50, y: 380 }, 0, 1, 100);
    expect(down.y).toBe(380);
    expect(down.x).toBe(50);

    // 斜向 (50,380) 右下：x 轴先走（y=380 不在阻挡内），y 轴被挡 → 沿阻挡边缘滑动
    const slide = stepVector({ x: 50, y: 380 }, 1, 1, 100);
    expect(slide.x).toBeGreaterThan(50);
    expect(slide.y).toBe(380);

    // 从下方往上走到阻挡底边（396）：只走到 396 以上（不会进入 384–396）
    let p: Walker = { x: 50, y: 420 };
    for (let i = 0; i < 20; i += 1) p = stepVector(p, 0, -1, 50);
    expect(p.y).toBeGreaterThanOrEqual(396);
    expect(inRect(BLOCKERS[0], p.x, p.y)).toBe(false);

    // 椅子阻挡 {x:300,y:384,w:16,h:12}：从 (308,380) 往下被挡
    const chair = stepVector({ x: 308, y: 380 }, 0, 1, 100);
    expect(chair.y).toBe(380);

    // 无阻挡位置可穿过同一 y
    const free = stepVector({ x: 180, y: 380 }, 0, 1, 100);
    expect(free.y).toBeGreaterThan(380);
  });

  it("键盘多键合成向量：单键 / 斜向 / 抵消", () => {
    expect(keysToVector(["right"])).toEqual({ x: 1, y: 0 });
    expect(keysToVector(["up", "right"])).toEqual({ x: 1, y: -1 });
    expect(keysToVector(["left", "right"])).toEqual({ x: 0, y: 0 });
    expect(keysToVector([])).toEqual({ x: 0, y: 0 });
  });
});

describe("虚拟摇杆几何（T-017）", () => {
  it("落点区域：左半屏且 y > 30% 视口高", () => {
    expect(inJoystickZone(0, 300, 390, 844)).toBe(true);
    expect(inJoystickZone(194, 254, 390, 844)).toBe(true);
    expect(inJoystickZone(196, 300, 390, 844)).toBe(false);
    expect(inJoystickZone(100, 253, 390, 844)).toBe(false);
    expect(inJoystickZone(194, 300, 390, 844)).toBe(true);
  });

  it("死区 20%（< 6.4px 视为不动），超出后归一化", () => {
    expect(JOY_RADIUS).toBe(32);
    expect(JOY_DEADZONE).toBe(0.2);
    expect(joystickVector(0, 0)).toEqual({ x: 0, y: 0 });
    expect(joystickVector(5, 0)).toEqual({ x: 0, y: 0 });
    expect(joystickVector(3, 4)).toEqual({ x: 0, y: 0 }); // len 5 < 6.4
    expect(joystickVector(6, 8)).toEqual({ x: 0.6, y: 0.8 });
    const diag = joystickVector(20, 20);
    expect(Math.hypot(diag.x, diag.y)).toBeCloseTo(1, 6);
    expect(diag.x).toBeCloseTo(diag.y, 6);
    expect(joystickVector(-32, 0)).toEqual({ x: -1, y: 0 });
  });

  it("拇指夹紧在半径圆内", () => {
    expect(clampThumb(10, 0)).toEqual({ x: 10, y: 0 });
    const out = clampThumb(64, 0);
    expect(out.x).toBe(32);
    expect(out.y).toBe(0);
    const diag = clampThumb(100, 100);
    expect(Math.hypot(diag.x, diag.y)).toBeCloseTo(32, 6);
  });
});
