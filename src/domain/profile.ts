/** 角色领域模型：五维自由组合（性别 / 种族 / 发型 / 服饰 / 职业）、校验与旧版本升级。 */

export const NICKNAME_MIN = 1;
export const NICKNAME_MAX = 12;
export const PROFILE_SCHEMA_VERSION = 2;
export const CHAR_ID_MAX = 64;
/** 旧存档没有 charId 时运行时映射到默认角色（T-017）。 */
export const DEFAULT_CHAR_ID = "standard-r1c1";

export const GENDERS = [
  { id: "male", label: "男", hint: "宽肩身形" },
  { id: "female", label: "女", hint: "纤细身形" },
] as const;

export const RACES = [
  { id: "human", label: "人类", hint: "均衡" },
  { id: "elf", label: "精灵", hint: "尖耳" },
  { id: "dwarf", label: "矮人", hint: "胡须" },
  { id: "orc", label: "兽人", hint: "獠牙" },
] as const;

export const HAIRS = [
  { id: "short", label: "短发", hint: "棕色" },
  { id: "long", label: "长发", hint: "黑色" },
  { id: "ponytail", label: "马尾", hint: "银色" },
  { id: "buzz", label: "圆寸", hint: "金色" },
] as const;

export const OUTFITS = [
  { id: "tunic", label: "布衣", hint: "轻便" },
  { id: "leather", label: "皮甲", hint: "结实" },
  { id: "robe", label: "法袍", hint: "神秘" },
  { id: "plate", label: "轻铠", hint: "闪亮" },
] as const;

export const JOBS = [
  { id: "swordsman", label: "剑士", hint: "近战 · 可靠" },
  { id: "mage", label: "法师", hint: "远程 · 好奇" },
  { id: "ranger", label: "游侠", hint: "灵巧 · 探索" },
] as const;

type IdOf<T extends readonly { id: string }[]> = T[number]["id"];

export type GenderId = IdOf<typeof GENDERS>;
export type RaceId = IdOf<typeof RACES>;
export type HairId = IdOf<typeof HAIRS>;
export type OutfitId = IdOf<typeof OUTFITS>;
export type JobId = IdOf<typeof JOBS>;

export interface CharacterProfile {
  schemaVersion: 2;
  /** 预设角色 id（T-017）；旧存档运行时映射到 DEFAULT_CHAR_ID。 */
  charId?: string;
  nickname: string;
  gender: GenderId;
  race: RaceId;
  hair: HairId;
  outfit: OutfitId;
  job: JobId;
  createdAt: number;
}

export interface ProfileInput {
  nickname: string;
  charId: string;
  gender: string;
  race: string;
  hair: string;
  outfit: string;
  job: string;
}

export interface ProfileErrors {
  nickname?: string;
  charId?: string;
  gender?: string;
  race?: string;
  hair?: string;
  outfit?: string;
  job?: string;
}

export function normalizeNickname(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function isGenderId(v: string): v is GenderId {
  return GENDERS.some((o) => o.id === v);
}

export function isRaceId(v: string): v is RaceId {
  return RACES.some((o) => o.id === v);
}

export function isHairId(v: string): v is HairId {
  return HAIRS.some((o) => o.id === v);
}

export function isOutfitId(v: string): v is OutfitId {
  return OUTFITS.some((o) => o.id === v);
}

export function isJobId(v: string): v is JobId {
  return JOBS.some((o) => o.id === v);
}

function pickLabel(table: readonly { id: string; label: string }[], id: string): string {
  const hit = table.filter((o) => o.id === id)[0];
  return hit ? hit.label : id;
}

export function genderLabel(id: GenderId): string {
  return pickLabel(GENDERS, id);
}

export function raceLabel(id: RaceId): string {
  return pickLabel(RACES, id);
}

export function hairLabel(id: HairId): string {
  return pickLabel(HAIRS, id);
}

export function outfitLabel(id: OutfitId): string {
  return pickLabel(OUTFITS, id);
}

export function jobLabel(id: JobId): string {
  return pickLabel(JOBS, id);
}

export function isValidCharId(v: unknown): v is string {
  return typeof v === "string" && v.length >= 1 && v.length <= CHAR_ID_MAX;
}

export function validateProfileInput(input: ProfileInput): ProfileErrors {
  const errors: ProfileErrors = {};
  if (!isValidCharId(input.charId)) errors.charId = "请选择角色";
  const nick = normalizeNickname(input.nickname);
  if (nick.length < NICKNAME_MIN) {
    errors.nickname = "请输入昵称";
  } else if (nick.length > NICKNAME_MAX) {
    errors.nickname = "昵称最多 " + NICKNAME_MAX + " 个字";
  }
  if (!isGenderId(input.gender)) errors.gender = "请选择性别";
  if (!isRaceId(input.race)) errors.race = "请选择种族";
  if (!isHairId(input.hair)) errors.hair = "请选择发型";
  if (!isOutfitId(input.outfit)) errors.outfit = "请选择服饰";
  if (!isJobId(input.job)) errors.job = "请选择职业";
  return errors;
}

export function hasErrors(errors: ProfileErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function createProfile(input: ProfileInput, now: number = Date.now()): CharacterProfile | null {
  if (hasErrors(validateProfileInput(input))) return null;
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    charId: input.charId,
    nickname: normalizeNickname(input.nickname),
    gender: input.gender as GenderId,
    race: input.race as RaceId,
    hair: input.hair as HairId,
    outfit: input.outfit as OutfitId,
    job: input.job as JobId,
    createdAt: now,
  };
}

export function isCharacterProfile(v: unknown): v is CharacterProfile {
  if (!v || typeof v !== "object") return false;
  const p = v as Record<string, unknown>;
  return (
    p.schemaVersion === PROFILE_SCHEMA_VERSION &&
    (p.charId === undefined || isValidCharId(p.charId)) &&
    typeof p.nickname === "string" &&
    p.nickname.length >= NICKNAME_MIN &&
    p.nickname.length <= NICKNAME_MAX &&
    typeof p.gender === "string" &&
    isGenderId(p.gender) &&
    typeof p.race === "string" &&
    isRaceId(p.race) &&
    typeof p.hair === "string" &&
    isHairId(p.hair) &&
    typeof p.outfit === "string" &&
    isOutfitId(p.outfit) &&
    typeof p.job === "string" &&
    isJobId(p.job) &&
    typeof p.createdAt === "number"
  );
}

/** v1（appearance + job）→ v2 的确定性映射，见 D-007 */
const V1_APPEARANCE_PRESETS: Record<
  string,
  { gender: GenderId; race: RaceId; hair: HairId; outfit: OutfitId }
> = {
  brown: { gender: "male", race: "human", hair: "short", outfit: "tunic" },
  silver: { gender: "female", race: "elf", hair: "ponytail", outfit: "robe" },
  indigo: { gender: "male", race: "human", hair: "long", outfit: "robe" },
};

/** 接受 v2（直接返回）或 v1（升级为 v2）；其他一律 null。 */
export function upgradeProfile(v: unknown): CharacterProfile | null {
  if (isCharacterProfile(v)) {
    // v2 旧存档缺 charId：运行时映射默认角色（不改写其它字段）。
    if (v.charId === undefined) return { ...v, charId: DEFAULT_CHAR_ID };
    return v;
  }
  if (!v || typeof v !== "object") return null;
  const raw = v as Record<string, unknown>;
  if (raw.schemaVersion !== 1) return null;
  if (
    typeof raw.nickname !== "string" ||
    raw.nickname.length < NICKNAME_MIN ||
    raw.nickname.length > NICKNAME_MAX
  ) {
    return null;
  }
  if (typeof raw.job !== "string" || !isJobId(raw.job)) return null;
  if (typeof raw.appearance !== "string") return null;
  const preset = V1_APPEARANCE_PRESETS[raw.appearance];
  if (!preset) return null;
  if (typeof raw.createdAt !== "number") return null;
  return {
    schemaVersion: PROFILE_SCHEMA_VERSION,
    charId: DEFAULT_CHAR_ID,
    nickname: raw.nickname,
    gender: preset.gender,
    race: preset.race,
    hair: preset.hair,
    outfit: preset.outfit,
    job: raw.job,
    createdAt: raw.createdAt,
  };
}
