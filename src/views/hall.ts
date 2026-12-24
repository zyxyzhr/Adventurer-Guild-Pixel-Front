/**
 * S2 公会场景视图 v2（T-017）：全屏舞台 + 元气骑士式虚拟摇杆 / 情境交互键 / 3 视角行走动画 / HUD chip。
 * 挂载返回 cleanup（清定时器与窗口监听），切视图时由 app 调用。
 */

import type { CharacterProfile } from "../domain/profile";
import { jobLabel, raceLabel } from "../domain/profile";
import { createAssetStore } from "../render/assets";
import {
  createSpriteStore,
  findRosterEntry,
  roster as defaultRoster,
  type RosterEntry,
  type SpriteStore,
} from "../render/roster";
import { drawRosterPortrait, drawScene } from "../render/scene";
import { advanceAnim, frameOf, idleAnim, type AnimState } from "../world/anim";
import { keysToVector, spawn, stepVector, type Dir, type Walker } from "../world/move";
import {
  HOTSPOTS,
  SCENE_H,
  SCENE_SCALE,
  SCENE_W,
  nearBoard,
  rectToPercent,
  type Hotspot,
} from "../world/scene";
import { JOY_RADIUS, clampThumb, inJoystickZone, joystickVector } from "../world/touch";
import { el } from "./dom";

/** 移动循环节拍（毫秒）：摇杆/键盘推动期间用 setInterval 推进，松开即停。 */
export const TICK_MS = 50;

export interface HallSceneOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  onOpenBoard: () => void;
  /** 个人面板入口（T-007 Q9）。 */
  onOpenProfile: () => void;
  /** 测试注入：角色名册（默认自动发现）。 */
  rosterList?: readonly RosterEntry[];
  /** 测试注入：精灵图片加载器。 */
  sprites?: SpriteStore;
}

function arrowDir(key: string): Dir | null {
  if (key === "ArrowUp") return "up";
  if (key === "ArrowDown") return "down";
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowRight") return "right";
  return null;
}

export function renderHallScene(options: HallSceneOptions): () => void {
  const { root, profile } = options;
  root.textContent = "";

  const list = options.rosterList || defaultRoster();
  const entry: RosterEntry | null = findRosterEntry(list, profile.charId);
  let sprites: SpriteStore | null = options.sprites || null;
  if (!sprites) {
    const store = createSpriteStore({ onReady: () => draw() });
    store.preload(entry ? [entry.sheetUrl, entry.frontUrl] : []);
    sprites = store;
  }

  const main = el("main", "scene");
  main.dataset.view = "hall";

  // ---------- HUD：左上 chip（头像 + 昵称 + 职衔）+ 右上个人面板按钮 ----------
  const hud = el("div", "scene__hud");
  const chip = el("button", "scene__chip");
  chip.type = "button";
  chip.dataset.action = "open-profile";
  chip.setAttribute("aria-label", "打开个人面板");
  const chipCanvas = document.createElement("canvas");
  chipCanvas.className = "scene__chipavatar";
  chipCanvas.width = 80;
  chipCanvas.height = 112;
  chipCanvas.setAttribute("aria-label", "角色头像");
  chip.appendChild(chipCanvas);
  const chipText = el("span", "scene__chiptext");
  chipText.appendChild(el("span", "scene__chipname", profile.nickname));
  chipText.appendChild(
    el("span", "scene__chiprank", jobLabel(profile.job) + " · " + raceLabel(profile.race)),
  );
  chip.appendChild(chipText);
  chip.addEventListener("click", () => options.onOpenProfile());
  hud.appendChild(chip);

  const profileBtn = el("button", "scene__profile", "个人面板");
  profileBtn.type = "button";
  profileBtn.dataset.action = "open-profile";
  profileBtn.addEventListener("click", () => options.onOpenProfile());
  hud.appendChild(profileBtn);
  main.appendChild(hud);

  // ---------- 舞台 ----------
  const frame = el("div", "scene__frame");
  frame.dataset.pos = SPAWN_TEXT();
  frame.dataset.facing = "down";
  frame.dataset.frame = "0";

  const canvas = document.createElement("canvas");
  canvas.className = "scene__canvas";
  canvas.width = SCENE_W * SCENE_SCALE;
  canvas.height = SCENE_H * SCENE_SCALE;
  canvas.setAttribute("aria-label", "公会大厅场景");
  frame.appendChild(canvas);

  HOTSPOTS.forEach((spot) => {
    frame.appendChild(buildHotspotButton(spot, options.onOpenBoard));
  });
  main.appendChild(frame);

  // 靠近公告板的提示胶囊
  const hint = el("div", "scene__hint", "公告板");
  hint.hidden = true;
  main.appendChild(hint);

  // 情境交互键（右下圆键）：仅靠近公告板时出现/可点
  const actionBtn = el("button", "scene__action", "公告板");
  actionBtn.type = "button";
  actionBtn.dataset.action = "open-board";
  actionBtn.setAttribute("aria-label", "查看公告板");
  actionBtn.disabled = true;
  actionBtn.setAttribute("aria-hidden", "true");
  actionBtn.addEventListener("click", () => {
    if (!nearBoard(pos)) return;
    anim = advanceAnim(anim, 0, -1, 0);
    draw();
    options.onOpenBoard();
  });
  main.appendChild(actionBtn);

  // 虚拟摇杆（左下悬浮；左半屏任意落点即圆心）
  const joystick = el("div", "joystick is-idle");
  joystick.setAttribute("aria-hidden", "true");
  const base = el("div", "joystick__base");
  const thumb = el("div", "joystick__thumb");
  base.appendChild(thumb);
  joystick.appendChild(base);
  main.appendChild(joystick);

  // ---------- 状态 ----------
  let pos: Walker = spawn();
  let anim: AnimState = idleAnim("down");
  let joyVec = { x: 0, y: 0 };
  let keyVector = { x: 0, y: 0 };
  let joyId: number | null = null;
  let joyOrigin = { x: 0, y: 0 };
  const keys: Dir[] = [];
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastTick = 0;

  const assets = createAssetStore({ onReady: () => draw() });

  function currentVector(): { x: number; y: number } {
    if (joyVec.x !== 0 || joyVec.y !== 0) return joyVec;
    return keyVector;
  }

  function draw(): void {
    frame.dataset.pos = Math.round(pos.x) + "," + Math.round(pos.y);
    frame.dataset.facing = anim.facing;
    frame.dataset.frame = String(frameOf(anim));
    frame.dataset.flip = anim.flip ? "1" : "0";
    syncAction();
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    drawScene(ctx, profile, pos, assets, { roster: entry, sprites, anim });
  }

  function syncAction(): void {
    const near = nearBoard(pos);
    actionBtn.disabled = !near;
    actionBtn.setAttribute("aria-hidden", near ? "false" : "true");
    if (near) actionBtn.dataset.near = "1";
    else delete actionBtn.dataset.near;
    actionBtn.classList.toggle("is-near", near);
    hint.hidden = !near;
    hint.classList.toggle("is-on", near);
  }

  function tick(): void {
    const now = Date.now();
    const dt = lastTick > 0 ? now - lastTick : TICK_MS;
    lastTick = now;
    const vec = currentVector();
    if (vec.x === 0 && vec.y === 0) return;
    pos = stepVector(pos, vec.x, vec.y, dt);
    anim = advanceAnim(anim, vec.x, vec.y, dt);
    draw();
  }

  function syncLoop(): void {
    const vec = currentVector();
    const active = vec.x !== 0 || vec.y !== 0;
    if (active && timer === null) {
      lastTick = 0;
      timer = setInterval(tick, TICK_MS);
    } else if (!active && timer !== null) {
      clearInterval(timer);
      timer = null;
      anim = advanceAnim(anim, 0, 0, 0);
      draw();
    }
  }

  // ---------- 虚拟摇杆（pointer 事件 + pointerId 追踪 + setPointerCapture） ----------
  function moveThumb(dx: number, dy: number): void {
    const clamped = clampThumb(dx, dy, JOY_RADIUS);
    thumb.style.transform = "translate(" + Math.round(clamped.x) + "px," + Math.round(clamped.y) + "px)";
  }

  function onPointerDown(ev: Event): void {
    const pe = ev as MouseEvent & { pointerId?: number };
    const target = ev.target as HTMLElement | null;
    if (target && target.closest && target.closest("button")) return;
    const vw = window.innerWidth || 390;
    const vh = window.innerHeight || 844;
    if (!inJoystickZone(pe.clientX, pe.clientY, vw, vh)) return;
    ev.preventDefault();
    joyId = typeof pe.pointerId === "number" ? pe.pointerId : 1;
    const rect = main.getBoundingClientRect();
    joyOrigin = { x: pe.clientX, y: pe.clientY };
    joystick.style.left = pe.clientX - rect.left + "px";
    joystick.style.top = pe.clientY - rect.top + "px";
    joystick.classList.remove("is-idle");
    joystick.classList.add("is-active");
    joystick.setAttribute("aria-hidden", "false");
    try {
      if (typeof main.setPointerCapture === "function" && typeof pe.pointerId === "number") {
        main.setPointerCapture(pe.pointerId);
      }
    } catch {
      // jsdom / 旧容器无 pointer capture：忽略。
    }
    joyVec = { x: 0, y: 0 };
    moveThumb(0, 0);
  }

  function onPointerMove(ev: Event): void {
    if (joyId === null) return;
    const pe = ev as MouseEvent & { pointerId?: number };
    if (typeof pe.pointerId === "number" && pe.pointerId !== joyId) return;
    const dx = pe.clientX - joyOrigin.x;
    const dy = pe.clientY - joyOrigin.y;
    moveThumb(dx, dy);
    joyVec = joystickVector(dx, dy, JOY_RADIUS);
    syncLoop();
  }

  function onPointerUp(ev: Event): void {
    if (joyId === null) return;
    const pe = ev as MouseEvent & { pointerId?: number };
    if (typeof pe.pointerId === "number" && pe.pointerId !== joyId) return;
    joyId = null;
    joyVec = { x: 0, y: 0 };
    joystick.classList.remove("is-active");
    joystick.classList.add("is-idle");
    joystick.style.left = "";
    joystick.style.top = "";
    joystick.setAttribute("aria-hidden", "true");
    moveThumb(0, 0);
    syncLoop();
  }

  main.addEventListener("pointerdown", onPointerDown);
  main.addEventListener("pointermove", onPointerMove);
  main.addEventListener("pointerup", onPointerUp);
  main.addEventListener("pointercancel", onPointerUp);

  // ---------- 键盘方向键（桌面 / e2e；多键同时按支持斜向） ----------
  function refreshKeys(): void {
    keyVector = keysToVector(keys);
    syncLoop();
  }
  function onKeyDown(ev: KeyboardEvent): void {
    const dir = arrowDir(ev.key);
    if (!dir) return;
    if (keys.indexOf(dir) < 0) keys.push(dir);
    refreshKeys();
  }
  function onKeyUp(ev: KeyboardEvent): void {
    const dir = arrowDir(ev.key);
    if (!dir) return;
    const idx = keys.indexOf(dir);
    if (idx >= 0) keys.splice(idx, 1);
    refreshKeys();
  }
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);

  // ---------- 舞台：等比适配 + 阻止滚动 ----------
  function fit(): void {
    const vw = main.clientWidth || window.innerWidth || SCENE_W;
    const vh = main.clientHeight || window.innerHeight || SCENE_H;
    if (!vw || !vh) return;
    const scale = Math.min(vw / SCENE_W, vh / SCENE_H);
    frame.style.width = Math.max(1, Math.floor(SCENE_W * scale)) + "px";
    frame.style.height = Math.max(1, Math.floor(SCENE_H * scale)) + "px";
  }

  const blockTouchMove = (ev: Event): void => {
    ev.preventDefault();
  };
  main.addEventListener("touchmove", blockTouchMove, { passive: false });

  root.appendChild(main);
  fit();
  draw();
  drawRosterPortrait(chipCanvas, profile, entry, sprites);

  let raf: number | null = null;
  const scheduleFit = (): void => {
    if (raf !== null) return;
    if (typeof requestAnimationFrame === "function") {
      raf = requestAnimationFrame(() => {
        raf = null;
        fit();
      });
    } else {
      raf = setTimeout(() => {
        raf = null;
        fit();
      }, 16) as unknown as number;
    }
  };
  window.addEventListener("resize", scheduleFit);

  return () => {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    window.removeEventListener("resize", scheduleFit);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    main.removeEventListener("pointerdown", onPointerDown);
    main.removeEventListener("pointermove", onPointerMove);
    main.removeEventListener("pointerup", onPointerUp);
    main.removeEventListener("pointercancel", onPointerUp);
    main.removeEventListener("touchmove", blockTouchMove);
    if (raf !== null) {
      if (typeof cancelAnimationFrame === "function") cancelAnimationFrame(raf);
      else clearTimeout(raf);
      raf = null;
    }
  };
}

function buildHotspotButton(spot: Hotspot, onOpenBoard: () => void): HTMLButtonElement {
  const btn = el("button", "scene__hotspot", spot.label);
  btn.type = "button";
  btn.dataset.hotspot = spot.id;
  btn.setAttribute("aria-label", spot.label + "（打开任务大厅）");
  const pct = rectToPercent(spot.rect);
  btn.style.left = pct.left;
  btn.style.top = pct.top;
  btn.style.width = pct.width;
  btn.style.height = pct.height;
  btn.addEventListener("click", () => onOpenBoard());
  return btn;
}

function SPAWN_TEXT(): string {
  const p = spawn();
  return p.x + "," + p.y;
}
