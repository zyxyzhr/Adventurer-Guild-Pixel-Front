import { afterEach, describe, expect, it, vi } from "vitest";
import {
  StorageReadError,
  createMemoryStore,
  createStore,
  createXhsStore,
} from "../src/platform/storage";
import { getBuildVersion, getClientVersion, isClientVersionAtLeast } from "../src/platform/xhs";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("容器版本", () => {
  it("buildVersion 末三位是编译序号，比较时忽略", () => {
    expect(getClientVersion(9462004)).toBe(9462);
    expect(isClientVersionAtLeast(9462004, 9460)).toBe(true);
    expect(isClientVersionAtLeast(9400000, 9460)).toBe(false);
  });

  it("getBuildVersion 同步值优先，其次 getLaunchOptions，失败返回 0", async () => {
    vi.stubGlobal("window", { xhs: { launchOptions: { miniToolEnv: { buildVersion: 9462004 } } } });
    expect(await getBuildVersion()).toBe(9462004);

    vi.stubGlobal("window", {
      xhs: { miniTool: { getLaunchOptions: async () => ({ miniToolEnv: { buildVersion: 9490001 } }) } },
    });
    expect(await getBuildVersion()).toBe(9490001);

    vi.stubGlobal("window", {
      xhs: { miniTool: { getLaunchOptions: async () => { throw new Error("boom"); } } },
    });
    expect(await getBuildVersion()).toBe(0);

    vi.stubGlobal("window", {});
    expect(await getBuildVersion()).toBe(0);
  });
});

describe("createXhsStore", () => {
  it("读不到数据（null / undefined / 空串）一律返回 null", async () => {
    for (const data of [null, undefined, ""]) {
      const store = createXhsStore({ getStorage: async () => ({ data }) });
      expect(await store.get("k")).toBeNull();
    }
    const store = createXhsStore({ getStorage: async () => ({ data: "{\"a\":1}" }) });
    expect(await store.get("k")).toBe("{\"a\":1}");
  });

  it("写入以 errMsg === setStorage:ok 判成功；异常与缺失方法返回 false", async () => {
    const ok = createXhsStore({ setStorage: async () => ({ errMsg: "setStorage:ok" }) });
    expect(await ok.set("k", "v")).toBe(true);

    const bad = createXhsStore({ setStorage: async () => ({ errMsg: "setStorage:fail" }) });
    expect(await bad.set("k", "v")).toBe(false);

    const boom = createXhsStore({ setStorage: async () => { throw new Error("x"); } });
    expect(await boom.set("k", "v")).toBe(false);

    const empty = createXhsStore({});
    expect(await empty.set("k", "v")).toBe(false);
    expect(await empty.get("k")).toBeNull();
  });

  it("getStorage 抛错 → 抛 StorageReadError（调用方不得当空数据覆盖）；缺失方法仍返回 null", async () => {
    const store = createXhsStore({
      getStorage: async () => {
        throw new Error("getStorage:fail");
      },
    });
    await expect(store.get("guild:v1:quests")).rejects.toBeInstanceOf(StorageReadError);
    const empty = createXhsStore({});
    expect(await empty.get("guild:v1:quests")).toBeNull();
  });

  it("读写往返", async () => {
    const bag = new Map<string, string>();
    const store = createXhsStore({
      setStorage: async ({ key, data }) => {
        bag.set(key, data);
        return { errMsg: "setStorage:ok" };
      },
      getStorage: async ({ key }) => ({ data: bag.has(key) ? bag.get(key) : null }),
    });
    expect(await store.set("guild:v1:profile", "{\"x\":1}")).toBe(true);
    expect(await store.get("guild:v1:profile")).toBe("{\"x\":1}");
  });
});

describe("createMemoryStore", () => {
  it("会话内可读写", async () => {
    const store = createMemoryStore();
    expect(store.kind).toBe("memory");
    expect(await store.get("k")).toBeNull();
    expect(await store.set("k", "v")).toBe(true);
    expect(await store.get("k")).toBe("v");
  });
});

describe("createStore", () => {
  const mt = {
    setStorage: async () => ({ errMsg: "setStorage:ok" }),
    getStorage: async () => ({ data: null }),
  };

  it("容器 9.46+ 且有 Storage 方法时走 xhs", async () => {
    vi.stubGlobal("window", {
      xhs: { miniTool: mt, launchOptions: { miniToolEnv: { buildVersion: 9462004 } } },
    });
    const store = await createStore();
    expect(store.kind).toBe("xhs");
  });

  it("版本过低时不用 xhs Storage", async () => {
    vi.stubGlobal("window", {
      xhs: { miniTool: mt, launchOptions: { miniToolEnv: { buildVersion: 9400000 } } },
    });
    const store = await createStore();
    expect(store.kind).not.toBe("xhs");
  });

  it("没有容器也不在浏览器环境时退化为内存", async () => {
    vi.stubGlobal("window", {});
    const store = await createStore();
    expect(store.kind).not.toBe("xhs");
  });
});
