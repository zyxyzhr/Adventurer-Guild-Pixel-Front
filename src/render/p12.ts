/**
 * P-12 待机/入场 + 个人面板素材接线（T-028 / D-038）。
 *
 * 素材已由 P-12 交付到 src/assets/ui/{waiting,profile}/，kit 元数据在 waiting/kit.json。
 * 这里只读 kit 与运行时相对路径（./assets/ui/...，由 T-014 的资产拷贝步骤落 dist）：
 * - 不把 PNG 用 ?url 内联（避免 base64 进 app.js）；
 * - 优先 @2x（devicePixelRatio >= 2 时换 @2x 文件与双倍 slice），显示尺寸仍按 kit.display 逻辑像素；
 * - 缺 kit / 非法 JSON / 缺素材 → 返回 null 或不写变量，CSS 以 :root 默认 none 回落纯 CSS 深蓝金边兜底。
 */

export const P12_KIT_GLOB = "../assets/ui/waiting/kit.json";

export interface P12At2x {
  file?: string;
  w?: number;
  h?: number;
  slice?: number | null;
}

export interface P12AssetDef {
  id: string;
  group?: string;
  title?: string;
  file: string;
  w?: number;
  h?: number;
  slice?: number | null;
  stretch?: boolean | string;
  repeat?: string | null;
  at2x?: P12At2x | null;
  display?: { w?: number; h?: number; minW?: number; minH?: number; fit?: string; position?: string; alt?: number[] };
  borderImage?: { slice1x?: number; slice2x?: number; width?: string; fill?: boolean; repeat?: string };
}

export interface P12Kit {
  schemaVersion?: number;
  kit?: string;
  version?: string;
  basePath?: string;
  scale2xSuffix?: string;
  assets?: P12AssetDef[];
}

export interface P12Resolved {
  id: string;
  file: string;
  url: string;
  /** 当前 DPR 采用的九宫格 slice（源图像素；@2x 时已 ×2）。 */
  slice: number | null;
  /** 是否采用 @2x 文件。 */
  hiDpi: boolean;
}

export interface P12SkinResult {
  vars: Record<string, string>;
  applied: string[];
  missing: string[];
  hiDpi: boolean;
}

const kitModules = import.meta.glob("../assets/ui/waiting/kit.json", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

/** 默认 kit 文本（构建期扫描目录取第一份；缺失返回空串）。 */
export function defaultP12KitRaw(): string {
  const key = Object.keys(kitModules)[0];
  return key && typeof kitModules[key] === "string" ? kitModules[key] : "";
}

export function parseP12Kit(raw: string): P12Kit | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed = JSON.parse(raw) as P12Kit;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.assets)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** 默认 kit 元数据（导入失败返回 null，调用方走兜底）。 */
export function defaultP12Kit(): P12Kit | null {
  return parseP12Kit(defaultP12KitRaw());
}

function baseUrl(kit: P12Kit): string {
  const basePath = typeof kit.basePath === "string" ? kit.basePath : "src/assets/ui/";
  // kit 的 basePath 是源码路径（src/assets/ui/）；运行时由 Vite 资产拷贝到 ./assets/ui/。
  const relative = basePath.replace(/^\/+/, "").replace(/^src\//, "");
  return "./" + (relative.endsWith("/") ? relative : relative + "/");
}

export function p12Asset(kit: P12Kit | null, id: string): P12AssetDef | null {
  if (!kit || !Array.isArray(kit.assets)) return null;
  return kit.assets.find((a) => a && a.id === id) || null;
}

/** 解析单个素材（kit 元数据 + 运行时相对 URL；hiDpi 时优先 @2x）。 */
export function resolveP12Asset(
  kit: P12Kit | null,
  id: string,
  opts: { hiDpi?: boolean } = {},
): P12Resolved | null {
  if (!kit) return null;
  const asset = p12Asset(kit, id);
  if (!asset || !asset.file) return null;
  const wantHi = opts.hiDpi === true;
  const at2x = wantHi && asset.at2x && asset.at2x.file ? asset.at2x : null;
  const file = at2x ? (at2x.file as string) : asset.file;
  const hiDpi = Boolean(at2x);
  let slice: number | null = null;
  const baseSlice = typeof asset.slice === "number" ? asset.slice : null;
  if (baseSlice !== null) {
    if (hiDpi && typeof at2x?.slice === "number") slice = at2x.slice;
    else slice = hiDpi ? baseSlice * 2 : baseSlice;
  }
  return {
    id,
    file,
    url: baseUrl(kit) + file,
    slice,
    hiDpi,
  };
}

export function p12Url(
  id: string,
  opts: { hiDpi?: boolean; kit?: P12Kit | null } = {},
): string | null {
  const kit = opts.kit === undefined ? defaultP12Kit() : opts.kit;
  const resolved = resolveP12Asset(kit, id, { hiDpi: opts.hiDpi });
  return resolved ? resolved.url : null;
}

export function prefersHiDpi(): boolean {
  return typeof window !== "undefined" && typeof window.devicePixelRatio === "number" && window.devicePixelRatio >= 2;
}

function cssUrl(value: string): string {
  return 'url("' + value.replace(/"/g, "%22") + '")';
}

/** kit + DPR → `--p12-*` CSS 变量（只写解析到的素材，缺图不写 → CSS 兜底）。 */
export function resolveP12Skin(kit: P12Kit | null, opts: { hiDpi?: boolean } = {}): P12SkinResult {
  const vars: Record<string, string> = {};
  const applied: string[] = [];
  const missing: string[] = [];
  const hiDpi = opts.hiDpi === true;
  if (kit && Array.isArray(kit.assets)) {
    kit.assets.forEach((asset) => {
      if (!asset || !asset.id) return;
      const resolved = resolveP12Asset(kit, asset.id, { hiDpi });
      if (!resolved) {
        missing.push(asset.id);
        return;
      }
      vars["--p12-" + asset.id] = cssUrl(resolved.url);
      if (resolved.slice !== null) vars["--p12-slice-" + asset.id] = String(resolved.slice);
      applied.push(asset.id);
    });
  }
  return { vars, applied, missing, hiDpi };
}

/** 把 P-12 素材变量写到目标元素（默认 :root），并加 has-p12 类；kit 无效时清掉类走兜底。 */
export function applyP12Skin(
  target?: HTMLElement | null,
  opts: { hiDpi?: boolean; kit?: P12Kit | null } = {},
): P12SkinResult {
  const root =
    target ||
    (typeof document !== "undefined" ? (document.documentElement as HTMLElement | null) : null);
  const kit = opts.kit === undefined ? defaultP12Kit() : opts.kit;
  const hiDpi = opts.hiDpi === undefined ? prefersHiDpi() : opts.hiDpi;
  const result = resolveP12Skin(kit, { hiDpi });
  if (!root) return result;
  if (result.applied.length === 0) {
    root.classList.remove("has-p12");
    return result;
  }
  Object.keys(result.vars).forEach((name) => {
    root.style.setProperty(name, result.vars[name]);
  });
  root.classList.add("has-p12");
  return result;
}
