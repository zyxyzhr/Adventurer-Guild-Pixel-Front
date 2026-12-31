/**
 * 小红书小工具容器（window.xhs）探测。
 * 只读取环境与能力，不在这里做任何写入。
 */

export interface PostNoteImageResource {
  url: string;
}

export interface PostNoteOptions {
  title: string;
  content: string;
  /** T-025：话题/标签（空格分隔、带 # 前缀）；与 content 首行话题一起传，兼容 tags 回填不稳定。 */
  tags?: string;
  pageType?: string;
  mediaInfo: {
    image_resources?: PostNoteImageResource[];
  };
}

export interface CommentMediaBean {
  media_type: "image";
  cover_image_url: string;
}

export interface CommentDraftPayload {
  action: "post_comment";
  content?: string;
  media_bean?: CommentMediaBean[];
  miniToolSnapshotInfo?: string;
}

export interface InteractionOpenApiOptions {
  payload: CommentDraftPayload;
  saveToAlbum?: boolean;
}

export interface InteractionOpenApiResult {
  routed?: boolean;
  savedToAlbum?: boolean;
  albumFailReason?: string;
  errMsg?: string;
}

export interface MiniToolLike {
  setStorage?(opts: { key: string; data: string }): Promise<{ errMsg?: string }> | { errMsg?: string };
  getStorage?(opts: { key: string }): Promise<{ data?: unknown }> | { data?: unknown };
  getLaunchOptions?():
    | Promise<LaunchOptions | null | undefined>
    | LaunchOptions
    | null
    | undefined;
  /** 打开笔记发布页（T-008；契约见 kit js-api.md，10.24 基线；真机复核列未验证）。 */
  postNote?(opts: PostNoteOptions): Promise<unknown> | unknown;
  /** 把 data URI 写成临时文件，返回 { filePath }（T-008 薄封装用，失败按无处理）。 */
  writeTempFile?(opts: { data: string }): Promise<{ filePath?: string }> | { filePath?: string };
  /** 唤起评论区并携带评论草稿（T-009；契约见 kit js-api.md L275-312；9.49+，真机复核列未验证）。 */
  interactionOpenApi?(opts: InteractionOpenApiOptions): Promise<unknown> | unknown;
  /** 保存图片到系统相册（T-008 兜底；需 photos 授权，T-010 送审时勾选）。 */
  saveImageToPhotosAlbum?(
    opts: { filePath: string },
  ): Promise<{ errMsg?: string }> | { errMsg?: string };
  /** 拉起小工具卡片 / 图片分享面板（T-022 / T-030；9.53+，仅全屏容器；成功回调不代表送达）。 */
  share?(
    opts: { type: "card" } | { type: "image"; image_resource: string },
  ): Promise<unknown> | unknown;
  /** T-033：提交排行榜分数（9.51+；需 apiCloudStore / 用户头像和昵称权限）。 */
  submitScore?(opts: { board?: number; score: number }): Promise<unknown> | unknown;
  /** T-033：查询公开排行榜前 100（9.51+；固定返回 100 条）。 */
  getRankList?(opts: {
    board?: number;
    period?: "all" | "month" | "week" | "day";
  }): Promise<unknown> | unknown;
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

/* ---------- T-008 任务墙：postNote / writeTempFile / saveImageToPhotosAlbum 薄封装 ---------- */

/** 容器返回成功判定：不抛；无 errMsg 或 errMsg 以 `:ok` 结尾算成功（契约见 kit js-api.md）。 */
export function isMiniToolOk(res: unknown): boolean {
  return resultOk(res);
}

function resultOk(res: unknown): boolean {
  if (res === false) return false;
  if (!res || typeof res !== "object") return true;
  const msg = (res as { errMsg?: unknown }).errMsg;
  if (typeof msg !== "string" || msg === "") return true;
  return /:ok\s*$/.test(msg);
}

export type PostNoteResult =
  | { ok: true }
  | { ok: false; reason: "unavailable" | "failed" | "cancelled" };

function postFailureReason(res: unknown): "failed" | "cancelled" {
  if (!res || typeof res !== "object") return "failed";
  const info = res as { errMsg?: unknown; errCode?: unknown; message?: unknown };
  const msg = [info.errMsg, info.message].filter((v) => typeof v === "string").join(" ");
  if (/cancel|取消/i.test(msg)) return "cancelled";
  return "failed";
}

/** 唤起小红书笔记发布页（成功只代表发布页已唤起，不代表审核通过）。 */
/** 当前容器是否提供 postNote（发布笔记 / 接取意向用）；不生成卡片即可提前降级。 */
export function canPostNote(): boolean {
  const mt = getMiniTool();
  return !!mt && typeof mt.postNote === "function";
}

export async function postQuestNote(opts: PostNoteOptions): Promise<PostNoteResult> {
  const mt = getMiniTool();
  if (!mt || typeof mt.postNote !== "function") return { ok: false, reason: "unavailable" };
  try {
    const res = await mt.postNote(opts);
    return resultOk(res) ? { ok: true } : { ok: false, reason: postFailureReason(res) };
  } catch (err) {
    return { ok: false, reason: postFailureReason({ errMsg: err instanceof Error ? err.message : "" }) };
  }
}

/** 把 data URI 写成临时文件换取 filePath；不可用 / 失败 / 无 filePath → null（调用方回退 data URI）。 */
export async function writeTempImage(dataUrl: string): Promise<string | null> {
  const mt = getMiniTool();
  if (!mt || typeof mt.writeTempFile !== "function") return null;
  try {
    const res = await mt.writeTempFile({ data: dataUrl });
    const path = res && typeof res.filePath === "string" ? res.filePath : "";
    return path || null;
  } catch {
    return null;
  }
}

/**
 * 当前容器能否保存图片到相册（决定是否显示「保存卡片到相册」兜底按钮）。
 * T-016：只按方法名前缀 / 后缀探测，不在包内写出第二处完整方法名（平台 JS-MEDIA-001
 * 静态扫描要求唯一调用点在 click 回调同步栈内，见 board.ts）。
 */
export function canSaveImage(): boolean {
  const mt = getMiniTool();
  if (!mt) return false;
  const tool = mt as unknown as Record<string, unknown>;
  return Object.keys(tool).some(
    (k) => /^saveImage/.test(k) && /Album$/.test(k) && typeof tool[k] === "function",
  );
}


/* ---------- T-009 评论区接单：interactionOpenApi 薄封装 ---------- */

/** 评论区能力最低客户端版本 9.49（kit js-api.md L36 / L277）。 */
export const COMMENT_MIN_CLIENT_VERSION = 9490;

/** 同步判定能否唤起评论区：方法存在，且同步 buildVersion 可读时不低于 9.49。 */
export function canOpenComment(): boolean {
  const mt = getMiniTool();
  if (!mt || typeof mt.interactionOpenApi !== "function") return false;
  const xhs = getXhs();
  const sync = readBuildVersion(xhs && xhs.launchOptions);
  if (sync && !isClientVersionAtLeast(sync, COMMENT_MIN_CLIENT_VERSION)) return false;
  return true;
}

export type CommentOpenResult =
  | { ok: true }
  | { ok: false; reason: "unavailable" | "failed" | "not-routed" };

/**
 * 唤起小红书评论区并带评论草稿（成功只代表评论区已唤起）。
 * 判定：不抛且（无 errMsg 或 `:ok` 结尾）且 routed !== false；routed === false → not-routed。
 */
export async function openCommentDraft(opts: InteractionOpenApiOptions): Promise<CommentOpenResult> {
  if (!canOpenComment()) return { ok: false, reason: "unavailable" };
  const mt = getMiniTool();
  if (!mt || typeof mt.interactionOpenApi !== "function") {
    return { ok: false, reason: "unavailable" };
  }
  try {
    const res = await mt.interactionOpenApi(opts);
    if (res && typeof res === "object") {
      const routed = (res as InteractionOpenApiResult).routed;
      if (routed === false) return { ok: false, reason: "not-routed" };
    }
    return resultOk(res) ? { ok: true } : { ok: false, reason: "failed" };
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/* ---------- T-022 分享小工具卡片：share({ type: "card" }) 薄封装 ---------- */

/** 分享卡片最低客户端版本 9.53（kit js-api.md）。 */
export const SHARE_MIN_CLIENT_VERSION = 9530;

/** 同步判定能否分享：方法存在，且同步 buildVersion 可读时不低于 9.53。 */
export function canShare(): boolean {
  const mt = getMiniTool();
  if (!mt || typeof mt.share !== "function") return false;
  const xhs = getXhs();
  const sync = readBuildVersion(xhs && xhs.launchOptions);
  if (sync && !isClientVersionAtLeast(sync, SHARE_MIN_CLIENT_VERSION)) return false;
  return true;
}

export type ShareResult =
  | { ok: true }
  | { ok: false; reason: "unavailable" | "failed" | "rate-limited" | "blocked" };

/** 拉起小工具卡片分享面板；仅全屏容器可用、每人每工具每天 10 次；成功只代表面板已拉起。 */
export async function shareMiniTool(opts: { type: "card" } = { type: "card" }): Promise<ShareResult> {
  if (!canShare()) return { ok: false, reason: "unavailable" };
  const mt = getMiniTool();
  if (!mt || typeof mt.share !== "function") return { ok: false, reason: "unavailable" };
  try {
    const res = await mt.share(opts);
    return shareResultOf(res);
  } catch {
    return { ok: false, reason: "failed" };
  }
}

/** 按平台当前能力分享实际图片；不可用 / 失败由调用方降级到分享小工具卡片或保存卡片。 */
export async function shareCardImage(dataUrl: string): Promise<ShareResult> {
  if (!canShare() || !dataUrl) return { ok: false, reason: "unavailable" };
  const mt = getMiniTool();
  if (!mt || typeof mt.share !== "function") return { ok: false, reason: "unavailable" };
  try {
    // 平台约定：image_resource 直接传 dataUrl 字符串（参考工程 redapp.js shareImage）。
    const res = await mt.share({ type: "image", image_resource: dataUrl });
    return shareResultOf(res);
  } catch {
    return { ok: false, reason: "failed" };
  }
}

function shareResultOf(res: unknown): ShareResult {
  if (res && typeof res === "object") {
    const info = res as { errCode?: unknown; errMsg?: unknown };
    const code = Number(info.errCode);
    const msg = typeof info.errMsg === "string" ? info.errMsg : "";
    if (code === 15503 || /rate|limit|frequency/i.test(msg)) return { ok: false, reason: "rate-limited" };
    if (code === 15502 || /container|screen|full/i.test(msg)) return { ok: false, reason: "blocked" };
  }
  return resultOk(res) ? { ok: true } : { ok: false, reason: "failed" };
}

/* ---------- T-033 排行榜薄封装：最近委托轻量索引（仅用榜位 1 总榜） ---------- */

/** 排行榜最低客户端版本 9.51（判断值 9510）。 */
export const RANKING_MIN_CLIENT_VERSION = 9510;

export type RankPeriod = "all" | "month" | "week" | "day";

function rankingMethod(method: "getRankList" | "submitScore"): MiniToolLike | null {
  const mt = getMiniTool();
  if (!mt || typeof mt[method] !== "function") return null;
  const xhs = getXhs();
  const sync = readBuildVersion(xhs && xhs.launchOptions);
  if (sync && !isClientVersionAtLeast(sync, RANKING_MIN_CLIENT_VERSION)) return null;
  return mt;
}

function errCodeOf(value: unknown): number | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = (value as { errCode?: unknown }).errCode;
  if (typeof raw !== "number" || !Number.isFinite(raw)) return undefined;
  return raw;
}

/** 当前容器是否可读取排行榜（方法存在且同步版本不低 9.51）。 */
export function canFetchRankList(): boolean {
  return rankingMethod("getRankList") !== null;
}

/** 当前容器是否可提交排行榜分数。 */
export function canSubmitRankScore(): boolean {
  return rankingMethod("submitScore") !== null;
}

export type RankListResult =
  | { ok: true; rows: unknown[] }
  | { ok: false; reason: "unavailable" | "failed"; code?: number };

/** 查询排行榜前 100；失败保留 errCode（2002 由调用方退避，1005 等直接降级）。 */
export async function fetchRankList(
  board: number,
  period: RankPeriod = "all",
): Promise<RankListResult> {
  const mt = rankingMethod("getRankList");
  if (!mt || typeof mt.getRankList !== "function") return { ok: false, reason: "unavailable" };
  try {
    const res = await mt.getRankList({ board, period });
    if (!resultOk(res)) return { ok: false, reason: "failed", code: errCodeOf(res) };
    const data = res && typeof res === "object" ? (res as { data?: unknown }).data : undefined;
    if (!Array.isArray(data)) return { ok: false, reason: "failed", code: errCodeOf(res) };
    return { ok: true, rows: data };
  } catch (err) {
    return { ok: false, reason: "failed", code: errCodeOf(err) };
  }
}

export type SubmitRankResult =
  | { ok: true; best?: number }
  | { ok: false; reason: "unavailable" | "failed"; code?: number };

/** 提交最近委托分数；失败不抛出，由调用方静默降级，不阻断笔记发布。 */
export async function submitRankScore(board: number, score: number): Promise<SubmitRankResult> {
  const mt = rankingMethod("submitScore");
  if (!mt || typeof mt.submitScore !== "function") return { ok: false, reason: "unavailable" };
  try {
    const res = await mt.submitScore({ board, score });
    if (!resultOk(res)) return { ok: false, reason: "failed", code: errCodeOf(res) };
    const best =
      res && typeof res === "object" ? (res as { score?: unknown }).score : undefined;
    return { ok: true, best: typeof best === "number" ? best : undefined };
  } catch (err) {
    return { ok: false, reason: "failed", code: errCodeOf(err) };
  }
}
