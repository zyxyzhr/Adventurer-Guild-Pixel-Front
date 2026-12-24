/**
 * 角色名册（T-017 / D-027）：零硬编码自动发现 src/assets/characters/roster/<id>/。
 * 每个角色目录：meta.json（id/name/标签）、front.png（80×112 待机前视）、sheet.png（240×336 3×3 行走帧）。
 * 用 Vite import.meta.glob 扫描：新增角色 = 加目录即自动出现在创建页与场景；按 meta.row/col 或 id 字典序稳定排序。
 * 缺失容错：有 sheet → 行走；只有 front → 静止；都缺 → 调用方回落 drawAvatarRect 占位。
 */

import { GENDERS, HAIRS, JOBS, OUTFITS, RACES, type CharacterProfile } from "../domain/profile";

export const ROSTER_ROOT_GLOB = "../assets/characters/roster";
export const DEFAULT_CHAR_ID = "standard-r1c1";
export const ROSTER_FRAME_W = 80;
export const ROSTER_FRAME_H = 112;

export interface RosterMeta {
  id: string;
  /** 显示名（旧写法）；P-02 v3 真素材 meta 用 displayName，二者兼容。 */
  name: string;
  /** P-02 v3 真素材字段（displayName；walk 仅行走角色有）。 */
  displayName?: string;
  walk?: unknown;
  row?: number;
  col?: number;
  gender?: string;
  race?: string;
  hair?: string;
  outfit?: string;
  job?: string;
  tags?: string[];
}

export interface RosterEntry {
  id: string;
  name: string;
  meta: RosterMeta;
  /** 待机前视 80×112 的 URL（无文件为 null）。 */
  frontUrl: string | null;
  /** 行走 3×3 帧 sheet 的 URL（无文件为 null）。 */
  sheetUrl: string | null;
  tags: readonly string[];
}

type MetaModule = { default: RosterMeta };

// Vite：构建期静态展开目录（eager，无动态 import）；目录为空时返回 {}。
const metaModules = import.meta.glob("../assets/characters/roster/*/meta.json", {
  eager: true,
}) as Record<string, MetaModule>;
const frontModules = import.meta.glob("../assets/characters/roster/*/front.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const sheetModules = import.meta.glob("../assets/characters/roster/*/sheet.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

function idFromPath(path: string): string {
  const parts = path.split("/");
  return parts.length >= 2 ? parts[parts.length - 2] : "";
}

function isMeta(v: unknown): v is RosterMeta {
  if (!v || typeof v !== "object") return false;
  const m = v as Record<string, unknown>;
  return typeof m.id === "string" && m.id.length > 0 && displayNameOf(m).length > 0;
}

function displayNameOf(m: Record<string, unknown>): string {
  if (typeof m.name === "string" && m.name.length > 0) return m.name;
  if (typeof m.displayName === "string" && m.displayName.length > 0) return m.displayName;
  return "";
}

function labelOf(table: readonly { id: string; label: string }[], value: unknown): string {
  if (typeof value !== "string") return "";
  const hit = table.filter((o) => o.id === value)[0];
  return hit ? hit.label : "";
}

/** 真素材 meta 没有 tags 时，从 race/outfit/hair/job 派生短标签（只取合法枚举）；旧 meta 的 tags 优先。 */
function tagsOf(raw: RosterMeta): string[] {
  if (Array.isArray(raw.tags)) return raw.tags.filter((t) => typeof t === "string");
  const derived: string[] = [];
  [labelOf(RACES, raw.race), labelOf(OUTFITS, raw.outfit), labelOf(HAIRS, raw.hair), labelOf(JOBS, raw.job)].forEach((t) => {
    if (t && derived.indexOf(t) < 0) derived.push(t);
  });
  return derived;
}

/** 从 glob 模块表组装名册；纯函数便于测试注入。 */
export function discoverRoster(
  meta: Record<string, MetaModule | RosterMeta> = metaModules,
  fronts: Record<string, string> = frontModules,
  sheets: Record<string, string> = sheetModules,
): RosterEntry[] {
  const frontById: Record<string, string> = {};
  Object.keys(fronts).forEach((path) => {
    frontById[idFromPath(path)] = fronts[path];
  });
  const sheetById: Record<string, string> = {};
  Object.keys(sheets).forEach((path) => {
    sheetById[idFromPath(path)] = sheets[path];
  });

  const entries: RosterEntry[] = [];
  Object.keys(meta).forEach((path) => {
    const mod = meta[path];
    const raw = mod && typeof mod === "object" && "default" in mod ? (mod as MetaModule).default : mod;
    if (!isMeta(raw)) return;
    const dirId = idFromPath(path) || raw.id;
    entries.push({
      id: raw.id,
      name: displayNameOf(raw as unknown as Record<string, unknown>) || raw.id,
      meta: raw,
      frontUrl: frontById[dirId] || null,
      sheetUrl: sheetById[dirId] || null,
      tags: tagsOf(raw),
    });
  });

  entries.sort((a, b) => {
    const ra = typeof a.meta.row === "number" ? a.meta.row : 999;
    const rb = typeof b.meta.row === "number" ? b.meta.row : 999;
    if (ra !== rb) return ra - rb;
    const ca = typeof a.meta.col === "number" ? a.meta.col : 999;
    const cb = typeof b.meta.col === "number" ? b.meta.col : 999;
    if (ca !== cb) return ca - cb;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return entries;
}

let cache: RosterEntry[] | null = null;

/** 默认名册（自动发现结果，进程内缓存）。 */
export function roster(): RosterEntry[] {
  if (!cache) cache = discoverRoster();
  return cache;
}

/** 找名册条目；找不到回落默认 id，再回落第一个；空名册返回 null。 */
export function findRosterEntry(list: readonly RosterEntry[], id: string | undefined): RosterEntry | null {
  if (list.length === 0) return null;
  if (id) {
    const hit = list.filter((e) => e.id === id)[0];
    if (hit) return hit;
  }
  const def = list.filter((e) => e.id === DEFAULT_CHAR_ID)[0];
  return def || list[0];
}

function validFrom(table: readonly { id: string }[], value: unknown): string | null {
  if (typeof value !== "string") return null;
  return table.some((o) => o.id === value) ? value : null;
}

/** 从 meta 派生五维标签（旧字段兼容）；缺失/非法用默认值。 */
export function dimsFromMeta(meta: RosterMeta): Pick<CharacterProfile, "gender" | "race" | "hair" | "outfit" | "job"> {
  return {
    gender: (validFrom(GENDERS, meta.gender) || GENDERS[0].id) as CharacterProfile["gender"],
    race: (validFrom(RACES, meta.race) || RACES[0].id) as CharacterProfile["race"],
    hair: (validFrom(HAIRS, meta.hair) || HAIRS[0].id) as CharacterProfile["hair"],
    outfit: (validFrom(OUTFITS, meta.outfit) || OUTFITS[0].id) as CharacterProfile["outfit"],
    job: (validFrom(JOBS, meta.job) || JOBS[0].id) as CharacterProfile["job"],
  };
}

// ---------- 精灵图片加载（类似 AssetStore：失败保持 null，不抛错） ----------

export interface SpriteStore {
  get(url: string | null | undefined): HTMLImageElement | null;
  preload(urls: Array<string | null | undefined>): void;
}

export interface SpriteStoreOptions {
  onReady?: () => void;
  createImage?: () => HTMLImageElement | null;
}

function defaultImage(): HTMLImageElement | null {
  return typeof Image === "function" ? new Image() : null;
}

export function createSpriteStore(options: SpriteStoreOptions = {}): SpriteStore {
  const done: Record<string, HTMLImageElement> = {};
  const started: Record<string, boolean> = {};
  const makeImage = options.createImage || defaultImage;
  const preload = (urls: Array<string | null | undefined>): void => {
    urls.forEach((url) => {
      if (!url || started[url]) return;
      started[url] = true;
      try {
        const img = makeImage();
        if (!img) return;
        img.onload = () => {
          done[url] = img;
          if (options.onReady) options.onReady();
        };
        img.onerror = () => {
          // 素材缺失：保持 null，调用方回落占位。
        };
        img.src = url;
      } catch {
        // 环境不支持图片加载：跳过。
      }
    });
  };
  return {
    get: (url) => (url && done[url]) || null,
    preload,
  };
}
