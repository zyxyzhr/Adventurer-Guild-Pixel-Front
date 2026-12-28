/**
 * 待机/入场界面（T-028 / FR-013，P-12 素材）。
 *
 * - 全屏深海军蓝 + loading-bg.png 主视觉；顶部预留 env(safe-area-inset-top) + 56px。
 * - 本地模拟进度（默认 950ms），prefers-reduced-motion 直接 100%；不联网、不写存储、不预加载图片对象。
 * - 进度完成后隐藏状态文字（保留高度）、启用「进入公会」按钮并点亮闪烁提示；点非按钮区域也可进入；完成前点击不跳过；防重复触发。
 */

import { p12Url } from "../render/p12";
import { el } from "./dom";

export const WAITING_DURATION_MS = 950;
const TICK_MS = 16;

export interface WaitingOptions {
  root: HTMLElement;
  onEnter: () => void;
  /** 测试可调；生产用默认 950ms。 */
  durationMs?: number;
}

function reducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function renderWaiting(options: WaitingOptions): () => void {
  const { root } = options;
  root.textContent = "";

  const main = el("main", "waiting");
  main.dataset.view = "waiting";
  main.dataset.ready = "false";
  main.dataset.progress = "0";

  const frame = el("div", "waiting__frame");
  const art = document.createElement("img");
  art.className = "waiting__art";
  art.alt = "冒险者公会";
  art.decoding = "async";
  const artUrl = p12Url("loading-bg");
  if (artUrl) {
    art.src = artUrl;
    art.addEventListener("error", () => {
      art.classList.add("is-missing");
      frame.classList.add("is-missing");
    });
  } else {
    art.classList.add("is-missing");
    frame.classList.add("is-missing");
  }
  frame.appendChild(art);

  const ui = el("div", "waiting__ui");
  const status = el("p", "waiting__status", "正在连接公会…");
  status.setAttribute("aria-live", "polite");

  const bar = el("div", "p12-bar waiting__bar");
  bar.setAttribute("role", "progressbar");
  bar.setAttribute("aria-label", "进入公会进度");
  bar.setAttribute("aria-valuemin", "0");
  bar.setAttribute("aria-valuemax", "100");
  bar.setAttribute("aria-valuenow", "0");
  const barFrame = el("span", "p12-bar__frame");
  barFrame.setAttribute("aria-hidden", "true");
  const barFill = el("i", "p12-bar__fill waiting__barfill");
  bar.appendChild(barFrame);
  bar.appendChild(barFill);

  const enterBtn = el("button", "p12-btn waiting__enter", "进入公会");
  enterBtn.type = "button";
  enterBtn.dataset.action = "enter-guild";
  enterBtn.disabled = true;
  enterBtn.setAttribute("aria-label", "进入公会");

  const hint = el("p", "waiting__hint", "点击任意位置继续");
  hint.setAttribute("aria-hidden", "true");

  ui.append(status, bar, enterBtn, hint);
  frame.appendChild(ui);
  main.appendChild(frame);
  root.appendChild(main);

  let progress = 0;
  let ready = false;
  let entered = false;
  let timer: ReturnType<typeof setInterval> | null = null;

  function setProgress(value: number): void {
    progress = Math.max(0, Math.min(100, Math.round(value)));
    main.dataset.progress = String(progress);
    bar.setAttribute("aria-valuenow", String(progress));
    bar.setAttribute("aria-valuetext", progress + "%");
    if (progress <= 0) {
      barFill.style.width = "0";
      barFill.style.minWidth = "0";
    } else {
      barFill.style.width = progress + "%";
      barFill.style.minWidth = "16px";
    }
  }

  setProgress(0);

  function clearTimer(): void {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  function finish(): void {
    if (ready) return;
    clearTimer();
    setProgress(100);
    ready = true;
    main.dataset.ready = "true";
    main.classList.add("is-ready");
    status.textContent = "";
    status.setAttribute("aria-label", "公会已就绪");
    hint.setAttribute("aria-hidden", "false");
    enterBtn.disabled = false;
  }

  function cleanup(): void {
    clearTimer();
    main.removeEventListener("click", onMainClick);
    enterBtn.removeEventListener("click", onEnterClick);
  }

  function enter(): void {
    if (entered || !ready) return;
    entered = true;
    cleanup();
    options.onEnter();
  }

  function onEnterClick(ev: Event): void {
    ev.stopPropagation();
    enter();
  }

  function onMainClick(ev: Event): void {
    if (!ready || entered) return;
    const target = ev.target as Element | null;
    if (target && typeof target.closest === "function" && target.closest("button")) return;
    enter();
  }

  enterBtn.addEventListener("click", onEnterClick);
  main.addEventListener("click", onMainClick);

  if (reducedMotion()) {
    finish();
  } else {
    const duration = options.durationMs === undefined ? WAITING_DURATION_MS : options.durationMs;
    if (!(duration > 0)) {
      finish();
    } else {
      let elapsed = 0;
      timer = setInterval(() => {
        elapsed += TICK_MS;
        setProgress(Math.min(100, (elapsed / duration) * 100));
        if (elapsed >= duration) finish();
      }, TICK_MS);
    }
  }

  return cleanup;
}