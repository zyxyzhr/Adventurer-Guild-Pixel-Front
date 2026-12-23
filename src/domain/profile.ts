/** 角色领域模型：选项、校验、构造与类型守卫。 */

export const NICKNAME_MIN = 1;
export const NICKNAME_MAX = 12;

export const APPEARANCES = [
  { id: "brown", label: "棕发旅人", hint: "经典冒险者配色" },
  { id: "silver", label: "银发学徒", hint: "低调的银白色" },
  { id: "indigo", label: "夜蓝斗篷", hint: "深蓝斗篷与兜帽" },
] as const;

export const JOBS = [
  { id: "swordsman", label: "剑士", hint: "近战 · 可靠" },
  { id: "mage", label: "法师", hint: "远程 · 好奇" },
  { id: "ranger", label: "游侠", hint: "灵巧 · 探索" },
] as const;

export type AppearanceId = (typeof APPEARANCES)[number]["id"];
export type JobId = (typeof JOBS)[number]["id"];

export interface CharacterProfile {
  schemaVersion: 1;
  nickname: string;
  appearance: AppearanceId;
  job: JobId;
  createdAt: number;
}

export interface ProfileInput {
  nickname: string;
  appearance: string;
  job: string;
}

export interface ProfileErrors {
  nickname?: string;
  appearance?: string;
  job?: string;
}

export function normalizeNickname(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

export function isAppearanceId(v: string): v is AppearanceId {
  return APPEARANCES.some((a) => a.id === v);
}

export function isJobId(v: string): v is JobId {
  return JOBS.some((j) => j.id === v);
}

export function appearanceLabel(id: AppearanceId): string {
  const found = APPEARANCES.filter((a) => a.id === id)[0];
  return found ? found.label : id;
}

export function jobLabel(id: JobId): string {
  const found = JOBS.filter((j) => j.id === id)[0];
  return found ? found.label : id;
}

export function validateProfileInput(input: ProfileInput): ProfileErrors {
  const errors: ProfileErrors = {};
  const nick = normalizeNickname(input.nickname);
  if (nick.length < NICKNAME_MIN) {
    errors.nickname = "请输入昵称";
  } else if (nick.length > NICKNAME_MAX) {
    errors.nickname = "昵称最多 " + NICKNAME_MAX + " 个字";
  }
  if (!isAppearanceId(input.appearance)) errors.appearance = "请选择外观";
  if (!isJobId(input.job)) errors.job = "请选择职业";
  return errors;
}

export function hasErrors(errors: ProfileErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function createProfile(input: ProfileInput, now: number = Date.now()): CharacterProfile | null {
  if (hasErrors(validateProfileInput(input))) return null;
  return {
    schemaVersion: 1,
    nickname: normalizeNickname(input.nickname),
    appearance: input.appearance as AppearanceId,
    job: input.job as JobId,
    createdAt: now,
  };
}

export function isCharacterProfile(v: unknown): v is CharacterProfile {
  if (!v || typeof v !== "object") return false;
  const p = v as Record<string, unknown>;
  return (
    p.schemaVersion === 1 &&
    typeof p.nickname === "string" &&
    p.nickname.length >= NICKNAME_MIN &&
    p.nickname.length <= NICKNAME_MAX &&
    typeof p.appearance === "string" &&
    isAppearanceId(p.appearance) &&
    typeof p.job === "string" &&
    isJobId(p.job) &&
    typeof p.createdAt === "number"
  );
}
