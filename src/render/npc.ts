/**
 * 看板娘素材（T-023 / P-11）：运行时相对路径加载，不 import PNG、不内联进 app.js。
 * 目录约定：./assets/npc/receptionist/{idle,front,portrait}.png + meta.json（可选）。
 * 缺图 / 旧包 / 解析失败一律静默回落，由调用方使用纯 CSS 占位，不抛错。
 */

import {
  AVATAR_ANCHOR_X,
  AVATAR_ANCHOR_Y,
  AVATAR_H,
  AVATAR_W,
  NPC_FOOT,
} from "../world/scene";

export const NPC_NAME = "看板娘·艾琳";
export const NPC_FALLBACK_NAME = "看板娘";
export const NPC_DIR = "./assets/npc/receptionist/";
export const NPC_ASSET_PATHS = {
  idle: NPC_DIR + "idle.png",
  front: NPC_DIR + "front.png",
  portrait: NPC_DIR + "portrait.png",
} as const;

/** 待机 2 帧循环：每帧 300ms，总周期 600ms。 */
export const NPC_FRAME_MS = 300;
export const NPC_IDLE_CYCLE_MS = NPC_FRAME_MS * 2;

export type NpcAssetKind = keyof typeof NPC_ASSET_PATHS;

export interface NpcMeta {
  displayName?: string;
  name?: string;
}

export interface NpcStore {
  /** 已成功加载的图片；未加载 / 加载中 / 失败返回 null。 */
  get(kind: NpcAssetKind): HTMLImageElement | null;
  /** 名字条：meta.displayName / meta.name，缺省「看板娘·艾琳」。 */
  name(): string;
  meta(): NpcMeta | null;
}

export interface NpcStoreOptions {
  /** 测试注入：固定 meta；缺省从 meta.json 自动解析。 */
  meta?: NpcMeta | null;
  /** 任意一张图加载完成 / 失败后回调（用于重绘与刷新立绘）。 */
  onReady?: () => void;
  /** 测试注入：Image 构造器。 */
  createImage?: () => HTMLImageElement | null;
}

type MetaModule = string | { default?: unknown; [key: string]: unknown };

// Vite：构建期静态扫描单个 meta.json（?raw，不打包图片）；文件未落盘时返回 {}。
const metaModules = import.meta.glob("../assets/npc/receptionist/meta.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, MetaModule>;

function cleanName(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function parseNpcMeta(input: unknown): NpcMeta | null {
  let raw: unknown = input;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (raw && typeof raw === "object" && !Array.isArray(raw) && "default" in raw) {
    raw = (raw as { default?: unknown }).default;
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const displayName = cleanName(obj.displayName);
  const name = cleanName(obj.name);
  if (!displayName && !name) return null;
  const meta: NpcMeta = {};
  if (displayName) meta.displayName = displayName;
  if (name) meta.name = name;
  return meta;
}

/** 从 glob 表解析 meta；空表 / 坏 JSON 返回 null（默认名生效）。 */
export function discoverNpcMeta(modules: Record<string, MetaModule> = metaModules): NpcMeta | null {
  const keys = Object.keys(modules);
  if (keys.length === 0) return null;
  return parseNpcMeta(modules[keys[0]]);
}

export function npcNameOf(meta: NpcMeta | null | undefined): string {
  if (meta && meta.displayName) return meta.displayName;
  if (meta && meta.name) return meta.name;
  return NPC_NAME;
}

function defaultImage(): HTMLImageElement | null {
  return typeof Image === "function" ? new Image() : null;
}

/** 加载三张运行时图片；onerror 保持缺省，调用方走 CSS 占位。 */
export function createNpcStore(options: NpcStoreOptions = {}): NpcStore {
  const done: Partial<Record<NpcAssetKind, HTMLImageElement>> = {};
  const makeImage = options.createImage || defaultImage;
  const kinds = Object.keys(NPC_ASSET_PATHS) as NpcAssetKind[];
  const resolvedMeta = options.meta !== undefined ? options.meta : discoverNpcMeta();

  const notify = (): void => {
    if (!options.onReady) return;
    try {
      options.onReady();
    } catch {
      // 回调异常不影响加载流程。
    }
  };

  kinds.forEach((kind) => {
    try {
      const img = makeImage();
      if (!img) return;
      img.onload = () => {
        done[kind] = img;
        notify();
      };
      img.onerror = () => {
        // 素材缺失：保持 null，不抛错、不阻塞。
        notify();
      };
      img.src = NPC_ASSET_PATHS[kind];
    } catch {
      // 环境不支持图片加载：跳过。
    }
  });

  return {
    get: (kind) => done[kind] || null,
    name: () => npcNameOf(resolvedMeta),
    meta: () => resolvedMeta,
  };
}

/**
 * 绘制站立看板娘：优先 idle（宽为 2 帧时按 frame 取左/右帧，600ms 循环），缺 idle 回落 front。
 * 缺图 / 尺寸异常 / drawImage 抛错返回 false，调用方显示 CSS 占位。
 */
export function drawNpc(
  ctx: CanvasRenderingContext2D,
  store: NpcStore | null | undefined,
  frame = 0,
): boolean {
  if (!store) return false;
  const idle = store.get("idle");
  const front = store.get("front");
  const img = idle || front;
  if (!img) return false;
  const w = img.naturalWidth || 0;
  const h = img.naturalHeight || 0;
  if (w <= 0 || h <= 0) return false;
  let sx = 0;
  let sy = 0;
  let sw = w;
  let sh = h;
  if (idle && w >= h * 1.2) {
    sw = Math.floor(w / 2);
    sx = (Math.abs(Math.floor(frame)) % 2) * sw;
  }
  const dx = Math.round(NPC_FOOT.x) - AVATAR_ANCHOR_X;
  const dy = Math.round(NPC_FOOT.y) - AVATAR_ANCHOR_Y;
  try {
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, AVATAR_W, AVATAR_H);
    return true;
  } catch {
    return false;
  }
}
