/**
 * 素材加载（S2）：按 P 系列已登记的接口路径加载；素材未交付 / 加载失败时保持 null，
 * 由调用方回落代码占位，不抛错、不阻塞渲染。
 *
 * 路径写成页面相对路径字符串（./assets/...）：lib 模式 iife 下没有 import.meta.url，
 * 且 import 素材会被打上 hash，破坏"美工按同路径替换"的约定。
 * 角色分层素材（P-02）接口尚未冻结，这里不列角色文件；角色仍用 avatar.ts 代码绘制。
 */

export const ASSET_PATHS = {
  hall: "./assets/scenes/guild-hall.png",
  board: "./assets/scenes/board.png",
  chair: "./assets/scenes/chair.png",
  table: "./assets/scenes/table.png",
  rug: "./assets/scenes/rug.png",
} as const;

export type AssetKey = keyof typeof ASSET_PATHS;

export interface AssetStore {
  /** 已加载成功的图片；未交付 / 加载中 / 失败一律返回 null。 */
  get(key: AssetKey): HTMLImageElement | null;
  loaded(): AssetKey[];
}

export interface AssetStoreOptions {
  /** 任意一张图加载完成后回调（用于重绘）。 */
  onReady?: () => void;
  /** 测试注入用的 Image 构造器；默认取全局 Image。 */
  createImage?: () => HTMLImageElement | null;
}

export function createAssetStore(options: AssetStoreOptions = {}): AssetStore {
  const done: Partial<Record<AssetKey, HTMLImageElement>> = {};
  const keys = Object.keys(ASSET_PATHS) as AssetKey[];
  const makeImage = options.createImage || defaultImage;
  keys.forEach((key) => {
    try {
      const img = makeImage();
      if (!img) return;
      img.onload = () => {
        done[key] = img;
        if (options.onReady) options.onReady();
      };
      img.onerror = () => {
        // 素材缺失：保持 null，调用方继续用代码占位。
      };
      img.src = ASSET_PATHS[key];
    } catch {
      // 环境不支持图片加载（如极简测试环境）：直接跳过。
    }
  });
  return {
    get: (key) => done[key] || null,
    loaded: () => keys.filter((k) => Boolean(done[k])),
  };
}

function defaultImage(): HTMLImageElement | null {
  return typeof Image === "function" ? new Image() : null;
}
