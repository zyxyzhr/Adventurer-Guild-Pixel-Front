import { describe, expect, it } from "vitest";
import { clampToPlay, isDir, spawn, stepMove, MOVE_SPEED, type Walker } from "../src/world/move";
import { HOTSPOTS, PLAY_AREA, PROP_RECTS, SCENE_H, SCENE_SCALE, SCENE_W, SPAWN, hotspotAt, inRect, rectToPercent } from "../src/world/scene";
import { PAD_BUTTONS, dirOfButton } from "../src/world/touch";

describe("场景移动（S2）", () => {
  it("出生点在可走范围内", () => {
    const p = spawn();
    expect(p.x).toBe(SPAWN.x);
    expect(p.y).toBe(SPAWN.y);
    expect(p.x).toBeGreaterThanOrEqual(PLAY_AREA.minX);
    expect(p.x).toBeLessThanOrEqual(PLAY_AREA.maxX);
    expect(p.y).toBeGreaterThanOrEqual(PLAY_AREA.minY);
    expect(p.y).toBeLessThanOrEqual(PLAY_AREA.maxY);
  });

  it("四向移动按速度推进，无方向或 dt<=0 原地不动", () => {
    const start: Walker = { x: 180, y: 520 };
    expect(stepMove(start, null, 100)).toEqual(start);
    expect(stepMove(start, "left", 0)).toEqual(start);
    expect(stepMove(start, "right", -50)).toEqual(start);

    const half = (MOVE_SPEED * 100) / 1000;
    expect(stepMove(start, "right", 100)).toEqual({ x: 180 + half, y: 520 });
    expect(stepMove(start, "left", 100)).toEqual({ x: 180 - half, y: 520 });
    expect(stepMove(start, "up", 100)).toEqual({ x: 180, y: 520 - half });
    expect(stepMove(start, "down", 100)).toEqual({ x: 180, y: 520 + half });
  });

  it("边界夹紧：四条边都不会越出可走范围", () => {
    expect(clampToPlay(-999, -999)).toEqual({ x: PLAY_AREA.minX, y: PLAY_AREA.minY });
    expect(clampToPlay(9999, 9999)).toEqual({ x: PLAY_AREA.maxX, y: PLAY_AREA.maxY });

    // 持续向左 / 向右走很久，最终停在边界
    let p: Walker = { x: SPAWN.x, y: SPAWN.y };
    for (let i = 0; i < 200; i += 1) p = stepMove(p, "left", 100);
    expect(p.x).toBe(PLAY_AREA.minX);
    for (let i = 0; i < 400; i += 1) p = stepMove(p, "right", 100);
    expect(p.x).toBe(PLAY_AREA.maxX);
    for (let i = 0; i < 400; i += 1) p = stepMove(p, "up", 100);
    expect(p.y).toBe(PLAY_AREA.minY);
    for (let i = 0; i < 400; i += 1) p = stepMove(p, "down", 100);
    expect(p.y).toBe(PLAY_AREA.maxY);
  });

  it("可走范围落在 360×640 逻辑画布内", () => {
    expect(PLAY_AREA.minX).toBeGreaterThanOrEqual(0);
    expect(PLAY_AREA.minY).toBeGreaterThanOrEqual(0);
    expect(PLAY_AREA.maxX).toBeLessThanOrEqual(SCENE_W);
    expect(PLAY_AREA.maxY).toBeLessThanOrEqual(SCENE_H);
  });

  it("触控输入映射：四个方向键 → 方向，未知值 → null", () => {
    expect(PAD_BUTTONS.map((b) => b.dir)).toEqual(["up", "left", "down", "right"]);
    expect(dirOfButton("up")).toBe("up");
    expect(dirOfButton("left")).toBe("left");
    expect(dirOfButton("down")).toBe("down");
    expect(dirOfButton("right")).toBe("right");
    expect(dirOfButton("up-left")).toBeNull();
    expect(dirOfButton("")).toBeNull();
    expect(dirOfButton(null)).toBeNull();
    expect(dirOfButton(undefined)).toBeNull();
    expect(isDir("up")).toBe(true);
    expect(isDir("north")).toBe(false);
  });

  it("公告板热点命中：矩形内命中，矩形外落空", () => {
    const board = HOTSPOTS[0];
    expect(board.id).toBe("board");
    expect(hotspotAt(board.rect.x, board.rect.y)).toBe(board);
    expect(hotspotAt(board.rect.x + board.rect.w, board.rect.y + board.rect.h)).toBe(board);
    expect(hotspotAt(board.rect.x - 1, board.rect.y)).toBeNull();
    expect(hotspotAt(board.rect.x + board.rect.w + 1, board.rect.y + 1)).toBeNull();
    expect(hotspotAt(board.rect.x + 10, board.rect.y + board.rect.h + 1)).toBeNull();
    expect(hotspotAt(SPAWN.x, SPAWN.y)).toBeNull();
  });

  it("热点与物件矩形在场景内，百分比定位换算正确", () => {
    Object.values(PROP_RECTS).forEach((rect) => {
      expect(inRect({ x: 0, y: 0, w: SCENE_W, h: SCENE_H }, rect.x + rect.w, rect.y + rect.h)).toBe(true);
      expect(rect.w).toBeGreaterThan(0);
      expect(rect.h).toBeGreaterThan(0);
    });
    const pct = rectToPercent({ x: 90, y: 64, w: 180, h: 320 });
    expect(pct.left).toBe("25.000%");
    expect(pct.top).toBe("10.000%");
    expect(pct.width).toBe("50.000%");
    expect(pct.height).toBe("50.000%");
  });

  it("冻结坐标守卫（T-014 / p04-spec §5）：四件 rect、锚点与 2× 画布倍率不变", () => {
    expect(SCENE_SCALE).toBe(2);
    expect(PROP_RECTS.board).toEqual({ x: 110, y: 96, w: 140, h: 118 });
    expect(PROP_RECTS.table).toEqual({ x: 28, y: 332, w: 112, h: 58 });
    expect(PROP_RECTS.chair).toEqual({ x: 250, y: 322, w: 44, h: 62 });
    expect(PROP_RECTS.rug).toEqual({ x: 96, y: 432, w: 168, h: 108 });
    expect(HOTSPOTS[0].rect).toEqual(PROP_RECTS.board);
    // 脚底锚点：毯中心、桌底、椅底、板底（p04-spec §5）
    expect(SPAWN).toEqual({ x: 180, y: 520 });
    expect(PROP_RECTS.rug.x + PROP_RECTS.rug.w / 2).toBe(180);
    expect(PROP_RECTS.rug.y + PROP_RECTS.rug.h / 2).toBe(486);
    expect(PROP_RECTS.table.y + PROP_RECTS.table.h).toBe(390);
    expect(PROP_RECTS.chair.y + PROP_RECTS.chair.h).toBe(384);
    expect(PROP_RECTS.board.y + PROP_RECTS.board.h).toBe(214);
    // 2× 素材尺寸 = rect × SCENE_SCALE
    expect(PROP_RECTS.board.w * SCENE_SCALE).toBe(280);
    expect(PROP_RECTS.board.h * SCENE_SCALE).toBe(236);
    expect(PROP_RECTS.table.w * SCENE_SCALE).toBe(224);
    expect(PROP_RECTS.chair.h * SCENE_SCALE).toBe(124);
    expect(PROP_RECTS.rug.w * SCENE_SCALE).toBe(336);
  });
});
