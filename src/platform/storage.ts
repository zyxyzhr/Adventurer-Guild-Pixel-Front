import {
  STORAGE_MIN_CLIENT_VERSION,
  getBuildVersion,
  getMiniTool,
  isClientVersionAtLeast,
  type MiniToolLike,
} from "./xhs";

export type StoreKind = "xhs" | "dev-browser" | "memory";

export interface KeyValueStore {
  readonly kind: StoreKind;
  /** 缺失 / 空串返回 null；读取失败必须抛错（调用方不得当成空数据覆盖）。 */
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<boolean>;
}

export class StorageReadError extends Error {
  constructor(message = "storage-read-failed") {
    super(message);
    this.name = "StorageReadError";
  }
}

/** 容器 Storage：window.xhs.miniTool.setStorage / getStorage（客户端 9.46+） */
export function createXhsStore(mt: MiniToolLike): KeyValueStore {
  const setFn = typeof mt.setStorage === "function" ? mt.setStorage.bind(mt) : null;
  const getFn = typeof mt.getStorage === "function" ? mt.getStorage.bind(mt) : null;
  return {
    kind: "xhs",
    async get(key: string): Promise<string | null> {
      if (!getFn) return null;
      try {
        const res = await getFn({ key });
        const data = res && res.data;
        // iOS 上不存在的 key 返回 ""，与 null / undefined 一样按无数据处理
        if (data === null || data === undefined || data === "") return null;
        return String(data);
      } catch {
        throw new StorageReadError();
      }
    },
    async set(key: string, value: string): Promise<boolean> {
      if (!setFn) return false;
      try {
        const res = await setFn({ key, data: value });
        return !!res && res.errMsg === "setStorage:ok";
      } catch {
        return false;
      }
    },
  };
}

/** 无任何持久化后端时的内存兜底：数据只在本次会话有效 */
export function createMemoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    kind: "memory",
    async get(key: string): Promise<string | null> {
      return map.has(key) ? (map.get(key) as string) : null;
    },
    async set(key: string, value: string): Promise<boolean> {
      map.set(key, value);
      return true;
    },
  };
}

/** 仅本地开发 / 测试（import.meta.env.DEV）使用；生产构建会把这一分支整体移除 */
export function createDevBrowserStore(ls: Storage): KeyValueStore {
  return {
    kind: "dev-browser",
    async get(key: string): Promise<string | null> {
      try {
        return ls.getItem(key);
      } catch {
        throw new StorageReadError();
      }
    },
    async set(key: string, value: string): Promise<boolean> {
      try {
        ls.setItem(key, value);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export async function createStore(): Promise<KeyValueStore> {
  const mt = getMiniTool();
  if (mt && typeof mt.setStorage === "function" && typeof mt.getStorage === "function") {
    const buildVersion = await getBuildVersion();
    if (isClientVersionAtLeast(buildVersion, STORAGE_MIN_CLIENT_VERSION)) {
      return createXhsStore(mt);
    }
  }
  if (import.meta.env.DEV && typeof localStorage !== "undefined") {
    return createDevBrowserStore(localStorage);
  }
  return createMemoryStore();
}
