/**
 * 小红书小工具容器（window.xhs）探测。
 * 只读取环境与能力，不在这里做任何写入。
 */

export interface MiniToolLike {
  setStorage?(opts: { key: string; data: string }): Promise<{ errMsg?: string }> | { errMsg?: string };
  getStorage?(opts: { key: string }): Promise<{ data?: unknown }> | { data?: unknown };
  getLaunchOptions?():
    | Promise<LaunchOptions | null | undefined>
    | LaunchOptions
    | null
    | undefined;
}

export interface LaunchOptions {
  miniToolEnv?: { buildVersion?: number | string };
}

export interface XhsGlobal {
  miniTool?: MiniToolLike;
  launchOptions?: LaunchOptions;
}

/** 客户端 9.46+ 才提供 Storage API */
export const STORAGE_MIN_CLIENT_VERSION = 9460;

export function getXhs(): XhsGlobal | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { xhs?: XhsGlobal };
  return w.xhs ?? null;
}

export function getMiniTool(): MiniToolLike | null {
  const xhs = getXhs();
  return xhs && xhs.miniTool ? xhs.miniTool : null;
}

/** buildVersion 末三位是编译序号（9462004 -> 9462），比较前先除以 1000 */
export function readBuildVersion(launchOptions?: LaunchOptions | null): number {
  const env = launchOptions && launchOptions.miniToolEnv;
  return Number(env && env.buildVersion) || 0;
}

export function getClientVersion(buildVersion: number): number {
  return Math.floor((Number(buildVersion) || 0) / 1000);
}

export function isClientVersionAtLeast(buildVersion: number, minimum: number): boolean {
  return getClientVersion(buildVersion) >= minimum;
}

/** 同步值优先（launchOptions.miniToolEnv.buildVersion），否则异步向容器要 */
export async function getBuildVersion(): Promise<number> {
  const xhs = getXhs();
  const sync = readBuildVersion(xhs && xhs.launchOptions);
  if (sync) return sync;
  const mt = getMiniTool();
  if (!mt || typeof mt.getLaunchOptions !== "function") return 0;
  try {
    return readBuildVersion(await mt.getLaunchOptions());
  } catch {
    return 0;
  }
}
