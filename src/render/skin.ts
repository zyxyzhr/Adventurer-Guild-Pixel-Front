/**
 * P-10 UI 套件皮肤接线（T-021 / D-031）：读取 src/assets/ui/v2/ui-kit.json + 贴图，
 * 优先 @2x（scale2xSuffix），把 13 个槽位写入 :root 的 --skin-* CSS 变量。
 * 缺 manifest / 缺图 / 任何异常 → 不写该变量（保留 CSS 里默认的 none，自动回落纯 CSS 兜底皮肤）。
 * 路径不硬编码字面：用 Vite import.meta.glob 扫描目录（新增素材/改名由 manifest 驱动）。
 */

export const UI_KIT_GLOB = "../assets/ui/v2";

const SLOT_VARS: Record<string, string> = {
  "panel-frame": "--skin-panel-frame",
  "card-paper": "--skin-card-paper",
  "btn-gold": "--skin-btn-gold",
  "btn-blue": "--skin-btn-blue",
  "tab-on": "--skin-tab-on",
  "tab-off": "--skin-tab-off",
  "chip-on": "--skin-chip-on",
  "chip-off": "--skin-chip-off",
  "close-x": "--skin-close-x",
  crest: "--skin-crest",
  "cat-code": "--skin-cat-code",
  "cat-art": "--skin-cat-art",
  "icon-quill": "--skin-icon-quill",
};

export const SKIN_SLOTS: readonly string[] = Object.keys(SLOT_VARS);

export interface UiKitAsset {
  file: string;
  w?: number;
  h?: number;
  slice?: number | null;
  stretch?: string | boolean;
}

export interface UiKitManifest {
  version?: string;
  scale2xSuffix?: string;
  assets?: UiKitAsset[];
}

export interface UiSkin {
  /** CSS 变量名 → `url("...")`（仅包含解析到素材的槽位）。 */
  vars: Record<string, string>;
  applied: string[];
  missing: string[];
}

const manifestModules = import.meta.glob("../assets/ui/v2/ui-kit.json", {
  eager: true,
  import: "default",
}) as Record<string, UiKitManifest>;
const assetModules = import.meta.glob("../assets/ui/v2/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

/** 默认 manifest（构建期扫描目录取第一份；缺失返回 null）。 */
export function defaultUiManifest(): UiKitManifest | null {
  const key = Object.keys(manifestModules)[0];
  if (!key) return null;
  const m = manifestModules[key];
  return m && typeof m === "object" ? m : null;
}

/** 默认贴图 URL 表（key 形如 `../assets/ui/v2/panel-frame@2x.png`）。 */
export function defaultUiAssetUrls(): Record<string, string> {
  return assetModules;
}

function cssUrl(value: string): string {
  return 'url("' + value.replace(/"/g, "%22") + '")';
}

/**
 * manifest + URL 表 → --skin-* 变量表。纯函数，便于测试注入。
 * 规则：manifest.assets[].file 决定槽位；优先 `<base><scale2xSuffix>.png`，其次 `<base>.png`；
 * 都没解析到 → 记入 missing（不写变量 → CSS 默认 none 兜底）。
 */
export function resolveSkin(
  manifest: UiKitManifest | null,
  urls: Record<string, string>,
): UiSkin {
  const vars: Record<string, string> = {};
  const applied: string[] = [];
  const missing: string[] = [];
  if (!manifest || !Array.isArray(manifest.assets)) return { vars, applied, missing };
  const suffix = typeof manifest.scale2xSuffix === "string" ? manifest.scale2xSuffix : "@2x";
  manifest.assets.forEach((asset) => {
    if (!asset || typeof asset.file !== "string") return;
    const base = asset.file.replace(/\.png$/i, "");
    const varName = SLOT_VARS[base];
    if (!varName) return;
    const two = urls[UI_KIT_GLOB + "/" + base + suffix + ".png"];
    const one = urls[UI_KIT_GLOB + "/" + base + ".png"];
    const url = two || one;
    if (!url || typeof url !== "string") {
      missing.push(base);
      return;
    }
    vars[varName] = cssUrl(url);
    applied.push(base);
  });
  return { vars, applied, missing };
}

/** 默认皮肤：真实 manifest + 真实素材表；任何一步失败返回空 vars（全 CSS 兜底）。 */
export function defaultUiSkin(): UiSkin {
  try {
    return resolveSkin(defaultUiManifest(), defaultUiAssetUrls());
  } catch {
    return { vars: {}, applied: [], missing: [] };
  }
}

/** 把皮肤变量写到目标根元素（默认 document.documentElement）；只写解析成功的槽位。 */
export function applyUiSkin(skin: UiSkin = defaultUiSkin(), target?: HTMLElement | null): UiSkin {
  let root: HTMLElement | null = target || null;
  if (!root && typeof document !== "undefined") root = document.documentElement;
  if (!root || !root.style) return skin;
  Object.keys(skin.vars).forEach((name) => {
    try {
      root.style.setProperty(name, skin.vars[name]);
    } catch {
      // 环境不支持 setProperty：忽略，CSS 默认兜底。
    }
  });
  // 皮肤生效标记：CSS 用它隐藏纯 CSS 占位像素画（缺图时不加，占位照常显示）。
  try {
    const has = Object.keys(skin.vars).length > 0;
    if (root.classList) root.classList.toggle("has-ui-skin", has);
  } catch {
    // 非 DOM 元素目标：忽略。
  }
  return skin;
}
