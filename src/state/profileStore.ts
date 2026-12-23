import type { KeyValueStore } from "../platform/storage";
import { isCharacterProfile, type CharacterProfile } from "../domain/profile";

export const STORAGE_KEYS = {
  profile: "guild:v1:profile",
  quests: "guild:v1:quests",
  events: "guild:v1:events",
} as const;

export async function loadProfile(store: KeyValueStore): Promise<CharacterProfile | null> {
  const raw = await store.get(STORAGE_KEYS.profile);
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isCharacterProfile(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export async function saveProfile(store: KeyValueStore, profile: CharacterProfile): Promise<boolean> {
  return store.set(STORAGE_KEYS.profile, JSON.stringify(profile));
}
