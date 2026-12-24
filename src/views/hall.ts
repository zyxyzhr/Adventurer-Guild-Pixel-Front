/**
 * S2 公会场景视图：全屏场景（360×640 逻辑坐标）+ 4 向虚拟方向键 + 公告板热点。
 * 挂载返回 cleanup（清定时器与窗口监听），切视图时由 app 调用。
 */

import type { CharacterProfile } from "../domain/profile";
import { genderLabel, hairLabel, jobLabel, outfitLabel, raceLabel } from "../domain/profile";
import { createAssetStore } from "../render/assets";
import { drawScene } from "../render/scene";
import { spawn, stepMove, type Dir, type Walker } from "../world/move";
import { HOTSPOTS, SCENE_H, SCENE_SCALE, SCENE_W, rectToPercent, type Hotspot } from "../world/scene";
import { PAD_BUTTONS, dirOfButton } from "../world/touch";
import { el } from "./dom";

/** 移动循环节拍（毫秒）：按方向键期间用 setInterval 推进，松开即停。 */
export const TICK_MS = 50;

export interface HallSceneOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  onOpenBoard: () => void;
  /** 个人面板入口（T-007 Q9）。 */
  onOpenProfile: () => void;
}

export function renderHallScene(options: HallSceneOptions): () => void {
  const { root, profile } = options;
  root.textContent = "";

  const main = el("main", "scene");
  main.dataset.view = "hall";

  const hud = el("header", "scene__hud");
  const hudRow = el("div", "scene__hudrow");
  hudRow.appendChild(el("p", "eyebrow", "冒险者公会"));
  const profileBtn = el("button", "scene__profile", "个人面板");
  profileBtn.type = "button";
  profileBtn.dataset.action = "open-profile";
  profileBtn.addEventListener("click", () => options.onOpenProfile());
  hudRow.appendChild(profileBtn);
  hud.appendChild(hudRow);
  hud.appendChild(el("h1", "scene__title", "欢迎，" + profile.nickname));
  hud.appendChild(
    el(
      "p",
      "scene__sub",
      [
        raceLabel(profile.race),
        genderLabel(profile.gender),
        hairLabel(profile.hair),
        outfitLabel(profile.outfit),
        jobLabel(profile.job),
      ].join(" · "),
    ),
  );
  main.appendChild(hud);

  const body = el("div", "scene__body");
  const frame = el("div", "scene__frame");
  frame.dataset.pos = SPAWN_TEXT();

  // T-014：backing store 用 2×（720×1280），drawScene 每帧 setTransform(2) 后仍按 LP 绘制，素材 1:1 直贴。
  const canvas = document.createElement("canvas");
  canvas.className = "scene__canvas";
  canvas.width = SCENE_W * SCENE_SCALE;
  canvas.height = SCENE_H * SCENE_SCALE;
  canvas.setAttribute("aria-label", "公会大厅场景");
  frame.appendChild(canvas);

  HOTSPOTS.forEach((spot) => {
    frame.appendChild(buildHotspotButton(spot, options.onOpenBoard));
  });
  body.appendChild(frame);
  main.appendChild(body);

  const pad = el("div", "dpad");
  pad.setAttribute("role", "group");
  pad.setAttribute("aria-label", "移动方向");
  main.appendChild(pad);

  // ---------- 状态 ----------
  let pos: Walker = spawn();
  let dir: Dir | null = null;
  let timer: ReturnType<typeof setInterval> | null = null;
  let lastTick = 0;

  const assets = createAssetStore({ onReady: () => draw() });

  function draw(): void {
    frame.dataset.pos = Math.round(pos.x) + "," + Math.round(pos.y);
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      ctx = null;
    }
    if (!ctx) return;
    drawScene(ctx, profile, pos, assets);
  }

  function tick(): void {
    const now = Date.now();
    const dt = lastTick > 0 ? now - lastTick : TICK_MS;
    lastTick = now;
    if (!dir) return;
    pos = stepMove(pos, dir, dt);
    draw();
  }

  function setDir(next: Dir | null): void {
    if (next === dir) return;
    dir = next;
    lastTick = 0;
    if (dir !== null && timer === null) {
      timer = setInterval(tick, TICK_MS);
    } else if (dir === null && timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  // ---------- 方向键（touch + pointer 双写，去重由 setDir 幂等保证） ----------
  PAD_BUTTONS.forEach((spec) => {
    const btn = el("button", "dpad__btn dpad__btn--" + spec.modifier, spec.glyph);
    btn.type = "button";
    btn.dataset.dir = spec.dir;
    btn.setAttribute("aria-label", spec.label);
    btn.setAttribute("aria-pressed", "false");

    const press = (ev: Event): void => {
      ev.preventDefault();
      setDir(dirOfButton(btn.dataset.dir));
      btn.classList.add("is-on");
      btn.setAttribute("aria-pressed", "true");
    };
    const release = (): void => {
      setDir(null);
      btn.classList.remove("is-on");
      btn.setAttribute("aria-pressed", "false");
    };

    btn.addEventListener("pointerdown", press);
    btn.addEventListener("pointerup", release);
    btn.addEventListener("pointercancel", release);
    btn.addEventListener("pointerleave", release);
    btn.addEventListener("touchstart", press, { passive: false });
    btn.addEventListener("touchend", release);
    btn.addEventListener("touchcancel", release);
    pad.appendChild(btn);
  });

  // ---------- 舞台：等比适配 + 阻止滚动 ----------
  function fit(): void {
    const bw = body.clientWidth;
    const bh = body.clientHeight;
    if (!bw || !bh) return;
    const scale = Math.min(bw / SCENE_W, bh / SCENE_H);
    frame.style.width = Math.max(1, Math.floor(SCENE_W * scale)) + "px";
    frame.style.height = Math.max(1, Math.floor(SCENE_H * scale)) + "px";
  }

  const blockTouchMove = (ev: Event): void => {
    ev.preventDefault();
  };
  frame.addEventListener("touchmove", blockTouchMove, { passive: false });
  pad.addEventListener("touchmove", blockTouchMove, { passive: false });

  root.appendChild(main);
  fit();
  draw();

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
    setDir(null);
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
    window.removeEventListener("resize", scheduleFit);
    frame.removeEventListener("touchmove", blockTouchMove);
    pad.removeEventListener("touchmove", blockTouchMove);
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
