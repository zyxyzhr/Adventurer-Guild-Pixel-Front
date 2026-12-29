/**
 * S2 公会场景视图 v2（T-017）：全屏舞台 + 元气骑士式虚拟摇杆 / 情境交互键 / 3 视角行走动画 / HUD chip。
 * 挂载返回 cleanup（清定时器与窗口监听），切视图时由 app 调用。
 */

import type { CharacterProfile } from "../domain/profile";
import { jobLabel, raceLabel } from "../domain/profile";
import { createAssetStore } from "../render/assets";
import { createNpcStore, NPC_FRAME_MS, type NpcStore } from "../render/npc";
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
  NPC_HOTSPOT_RECT,
  NPC_RECT,
  PROP_RECTS,
  SCENE_H,
  SCENE_SCALE,
  SCENE_W,
  rectToPercent,
  sceneActionTarget,
  type Hotspot,
} from "../world/scene";
import { JOY_RADIUS, clampThumb, inJoystickZone, joystickVector } from "../world/touch";
import { el } from "./dom";
import { openNpcDialog, type NpcDialogHandle } from "./npcDialog";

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
  /** 测试注入：看板娘素材加载器（默认运行时相对路径加载）。 */
  npcStore?: NpcStore;
  /** 首次打开看板娘对话（app 写 npc_talked 一次）。 */
  onNpcTalked?: () => void;
  /** 读取最新状态（app 异步刷新 events / quests）；缺省用下面两个初始值。 */
  getNpcStatus?: () => { talked: boolean; hasPublished: boolean };
  npcTalked?: boolean;
  hasPublished?: boolean;
}

function arrowDir(key: string): Dir | null {
  if (key === "ArrowUp") return "up";
  if (key === "ArrowDown") return "down";
  if (key === "ArrowLeft") return "left";
  if (key === "ArrowRight") return "right";
  return null;
}

const HINT_GAP = 4;

/** 提示胶囊锚点（相对 360×640 舞台的百分比）：位于目标头顶上方 HINT_GAP 逻辑像素处。 */
const NPC_HINT_POS = {
  left: (((NPC_RECT.x + NPC_RECT.w / 2) / SCENE_W) * 100).toFixed(3) + "%",
  top: (((NPC_RECT.y - HINT_GAP) / SCENE_H) * 100).toFixed(3) + "%",
};
const BOARD_HINT_POS = {
  left: (((PROP_RECTS.board.x + PROP_RECTS.board.w / 2) / SCENE_W) * 100).toFixed(3) + "%",
  top: (((PROP_RECTS.board.y - HINT_GAP) / SCENE_H) * 100).toFixed(3) + "%",
};

export function renderHallScene(options: HallSceneOptions): () => void {
  const { root, profile } = options;
  root.textContent = "";

  const list = options.rosterList || defaultRoster();
  const entry: RosterEntry | null = findRosterEntry(list, profile.charId);
  let sprites: SpriteStore | null = options.sprites || null;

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
  chip.dataset.charId = entry ? entry.id : "";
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
  const npcBtn = buildNpcHotspotButton(() => openNpcDialogFor(npcBtn));
  frame.appendChild(npcBtn);
  const npcAlert = el("span", "scene__alert", "!");
  npcAlert.dataset.role = "npc-alert";
  npcBtn.appendChild(npcAlert);
  main.appendChild(frame);

  // 靠近公告板 / 看板娘的提示胶囊（同一时刻只显示一个目标；T-027 锚定到目标上方，随舞台缩放）
  const hint = el("div", "scene__hint", "公告板");
  hint.hidden = true;
  frame.appendChild(hint);
  const boardTip = el("div", "scene__boardtip", "公告板：发布委托 / 发布求接帖");
  boardTip.dataset.role = "board-tip";
  main.appendChild(boardTip);

  // 情境交互键（右下圆键）：公告板优先，其次「与看板娘交谈」
  const actionBtn = el("button", "scene__action", "公告板");
  actionBtn.type = "button";
  actionBtn.dataset.action = "open-board";
  actionBtn.setAttribute("aria-label", "查看公告板");
  actionBtn.disabled = true;
  actionBtn.setAttribute("aria-hidden", "true");
  actionBtn.addEventListener("click", triggerAction);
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
  let npcTimer: ReturnType<typeof setInterval> | null = null;
  let dialog: NpcDialogHandle | null = null;
  let talkedLocal = false;

  const assets = createAssetStore({ onReady: () => draw() });
  let npcStore: NpcStore | null = options.npcStore || null;
  if (!npcStore) {
    npcStore = createNpcStore({
      onReady: () => {
        syncNpcDom();
        draw();
        startNpcAnim();
        if (dialog) dialog.refreshPortrait();
      },
    });
  }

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
    syncNpcDom();
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    drawScene(ctx, profile, pos, assets, {
      roster: entry,
      sprites,
      anim,
      npc: npcStore,
      npcFrame: npcFrame(),
    });
  }

  function drawChip(): void {
    drawRosterPortrait(chipCanvas, profile, entry, sprites);
  }

  function npcFrame(): number {
    return Math.floor(Date.now() / NPC_FRAME_MS) % 2;
  }

  function syncNpcDom(): void {
    const hasSprite = Boolean(npcStore && (npcStore.get("idle") || npcStore.get("front")));
    npcBtn.classList.toggle("has-sprite", hasSprite);
  }

  function startNpcAnim(): void {
    if (npcTimer !== null) return;
    if (!npcStore || !npcStore.get("idle")) return;
    npcTimer = setInterval(() => {
      draw();
    }, NPC_FRAME_MS);
  }

  function openNpcDialogFor(opener: HTMLElement): void {
    if (dialog) return;
    const status = options.getNpcStatus
      ? options.getNpcStatus()
      : { talked: options.npcTalked === true, hasPublished: options.hasPublished === true };
    const firstTime = !status.talked && !talkedLocal;
    if (firstTime) {
      talkedLocal = true;
      if (options.onNpcTalked) options.onNpcTalked();
    }
    npcAlert.hidden = true;
    boardTip.hidden = true;
    main.classList.add("npc-open");
    dialog = openNpcDialog({
      root: main,
      npcName: npcStore ? npcStore.name() : undefined,
      portrait: () => (npcStore ? npcStore.get("portrait") : null),
      firstTime,
      hasPublished: status.hasPublished,
      opener,
      onClose: () => {
        dialog = null;
        main.classList.remove("npc-open");
      },
      onOpenBoard: () => {
        if (options.onOpenBoard) options.onOpenBoard();
      },
    });
  }

  function triggerAction(): void {
    const target = sceneActionTarget(pos);
    if (target === "board") {
      anim = advanceAnim(anim, 0, -1, 0);
      draw();
      options.onOpenBoard();
    } else if (target === "npc") {
      openNpcDialogFor(actionBtn);
    }
  }

  function placeHint(target: "board" | "npc", pos: { left: string; top: string }): void {
    hint.dataset.target = target;
    hint.classList.toggle("scene__hint--board", target === "board");
    hint.classList.toggle("scene__hint--npc", target === "npc");
    hint.style.left = pos.left;
    hint.style.top = pos.top;
  }

  function syncAction(): void {
    const target = sceneActionTarget(pos);
    const near = target !== null;
    actionBtn.disabled = !near;
    actionBtn.setAttribute("aria-hidden", near ? "false" : "true");
    if (target === "board") {
      actionBtn.dataset.near = "1";
      actionBtn.dataset.target = "board";
      actionBtn.dataset.action = "open-board";
      actionBtn.textContent = "公告板";
      actionBtn.setAttribute("aria-label", "查看公告板");
      hint.textContent = "公告板";
      placeHint("board", BOARD_HINT_POS);
    } else if (target === "npc") {
      actionBtn.dataset.near = "1";
      actionBtn.dataset.target = "npc";
      actionBtn.dataset.action = "talk-npc";
      actionBtn.textContent = "与看板娘交谈";
      actionBtn.setAttribute("aria-label", "与看板娘交谈");
      hint.textContent = "看板娘";
      placeHint("npc", NPC_HINT_POS);
    } else {
      delete actionBtn.dataset.near;
      delete actionBtn.dataset.target;
      delete hint.dataset.target;
      hint.classList.remove("scene__hint--board", "scene__hint--npc");
    }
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
    // T-027：超出半径的位移让底盘整体跟随手指，拇指绝对位置 = 手指；半径内底盘不动。
    const excessX = Math.round(dx - clamped.x);
    const excessY = Math.round(dy - clamped.y);
    base.style.transform =
      excessX !== 0 || excessY !== 0 ? "translate(" + excessX + "px," + excessY + "px)" : "";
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
    base.style.transform = "";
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
    if (dialog) return;
    if (ev.key === "e" || ev.key === "E") {
      if (ev.repeat) return;
      const target = ev.target as HTMLElement | null;
      const tag = target && target.tagName ? target.tagName : "";
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      triggerAction();
      return;
    }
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
    // T-025：clientHeight 含 padding（顶部 xhs 顶栏预留），可用高度须扣除上下 padding。
    let padTop = 0;
    let padBottom = 0;
    try {
      const cs = getComputedStyle(main);
      padTop = parseFloat(cs.paddingTop) || 0;
      padBottom = parseFloat(cs.paddingBottom) || 0;
    } catch {
      // 极简环境无 getComputedStyle 时按无 padding 处理
    }
    const availH = Math.max(0, (main.clientHeight || window.innerHeight || SCENE_H) - padTop - padBottom);
    const vh = availH || window.innerHeight || SCENE_H;
    if (!vw || !vh) return;
    const scale = Math.min(vw / SCENE_W, vh / SCENE_H);
    frame.style.width = Math.max(1, Math.floor(SCENE_W * scale)) + "px";
    frame.style.height = Math.max(1, Math.floor(SCENE_H * scale)) + "px";
  }

  const blockTouchMove = (ev: Event): void => {
    ev.preventDefault();
  };
  main.addEventListener("touchmove", blockTouchMove, { passive: false });

  if (!sprites) {
    const store = createSpriteStore({
      onReady: () => {
        draw();
        drawChip();
      },
    });
    sprites = store;
    store.preload(entry ? [entry.sheetUrl, entry.frontUrl] : []);
  }

  root.appendChild(main);
  fit();
  draw();
  startNpcAnim();
  drawChip();
  const initialTalked = options.getNpcStatus
    ? options.getNpcStatus().talked
    : options.npcTalked === true;
  if (initialTalked) {
    npcAlert.hidden = true;
    boardTip.hidden = true;
  }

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
    if (npcTimer !== null) {
      clearInterval(npcTimer);
      npcTimer = null;
    }
    if (dialog) {
      const d = dialog;
      dialog = null;
      d.close();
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

function buildNpcHotspotButton(onTalk: () => void): HTMLButtonElement {
  const btn = el("button", "scene__hotspot scene__hotspot--npc");
  btn.type = "button";
  btn.dataset.hotspot = "npc";
  btn.setAttribute("aria-label", "看板娘（交谈）");
  const pct = rectToPercent(NPC_HOTSPOT_RECT);
  btn.style.left = pct.left;
  btn.style.top = pct.top;
  btn.style.width = pct.width;
  btn.style.height = pct.height;
  const placeholder = el("span", "scene__npc-placeholder");
  placeholder.setAttribute("aria-hidden", "true");
  placeholder.appendChild(el("span", "scene__npc-figure"));
  placeholder.appendChild(el("span", "scene__npc-label", "看板娘"));
  btn.appendChild(placeholder);
  btn.addEventListener("click", () => onTalk());
  return btn;
}

function SPAWN_TEXT(): string {
  const p = spawn();
  return p.x + "," + p.y;
}