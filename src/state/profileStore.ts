import type { KeyValueStore } from "../platform/storage";
import {
  PROFILE_SCHEMA_VERSION,
  upgradeProfile,
  type CharacterProfile,
} from "../domain/profile";

export const STORAGE_KEYS = {
  profile: "guild:v1:profile",
  quests: "guild:v1:quests",
  events: "guild:v1:events",
} as const;

/** 读取角色；旧 schemaVersion 会自动升级并写回（写回失败不影响本次使用）。 */
export async function loadProfile(store: KeyValueStore): Promise<CharacterProfile | null> {
  const raw = await store.get(STORAGE_KEYS.profile);
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const profile = upgradeProfile(parsed);
  if (!profile) return null;
  const version = (parsed as { schemaVersion?: unknown }).schemaVersion;
  if (version !== PROFILE_SCHEMA_VERSION) {
    await saveProfile(store, profile);
  }
  return profile;
}

export async function saveProfile(store: KeyValueStore, profile: CharacterProfile): Promise<boolean> {
  return store.set(STORAGE_KEYS.profile, JSON.stringify(profile));
}
