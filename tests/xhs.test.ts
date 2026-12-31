// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  canFetchRankList,
  canOpenComment,
  canSaveImage,
  canShare,
  canSubmitRankScore,
  fetchRankList,
  isMiniToolOk,
  openCommentDraft,
  postQuestNote,
  shareMiniTool,
  submitRankScore,
  RANKING_MIN_CLIENT_VERSION,
  writeTempImage,
} from "../src/platform/xhs";

const OPTIONS = {
  title: "标题",
  content: "正文",
  pageType: "photo_publish",
  mediaInfo: { image_resources: [{ url: "data:image/png;base64,AAAA" }] },
};

function setMiniTool(mt: unknown): void {
  (window as unknown as { xhs?: unknown }).xhs = mt === undefined ? undefined : { miniTool: mt };
}

afterEach(() => {
  delete (window as unknown as { xhs?: unknown }).xhs;
});

describe("xhs 任务墙封装（T-008 Q3）", () => {
  it("无 window.xhs / 无 miniTool → postQuestNote unavailable / writeTempImage null / canSaveImage false", async () => {
    expect(await postQuestNote(OPTIONS)).toEqual({ ok: false, reason: "unavailable" });
    expect(await writeTempImage("data:image/png;base64,AAAA")).toBeNull();
    expect(canSaveImage()).toBe(false);
  });

  it("postQuestNote：errMsg 以 :ok 结尾或无 errMsg → ok；传递完整参数", async () => {
    const calls: unknown[] = [];
    setMiniTool({
      async postNote(opts: unknown) {
        calls.push(opts);
        return { errMsg: "postNote:ok" };
      },
    });
    expect(await postQuestNote(OPTIONS)).toEqual({ ok: true });
    expect(calls).toEqual([OPTIONS]);

    setMiniTool({
      async postNote() {
        return undefined;
      },
    });
    expect(await postQuestNote(OPTIONS)).toEqual({ ok: true });
  });

  it("postQuestNote：errMsg 非 :ok / 抛错 → failed", async () => {
    setMiniTool({
      async postNote() {
        return { errMsg: "postNote:fail permission denied" };
      },
    });
    expect(await postQuestNote(OPTIONS)).toEqual({ ok: false, reason: "failed" });

    setMiniTool({
      async postNote(): Promise<unknown> {
        throw new Error("boom");
      },
    });
    expect(await postQuestNote(OPTIONS)).toEqual({ ok: false, reason: "failed" });
  });

  it("writeTempImage：返回 filePath；空 / 缺字段 / 抛错 / 无方法 → null", async () => {
    const datas: string[] = [];
    setMiniTool({
      async writeTempFile(opts: { data: string }) {
        datas.push(opts.data);
        return { filePath: "wxfile://tmp/card.png" };
      },
    });
    expect(await writeTempImage("data:image/png;base64,AAAA")).toBe("wxfile://tmp/card.png");
    expect(datas).toEqual(["data:image/png;base64,AAAA"]);

    setMiniTool({ async writeTempFile() { return {}; } });
    expect(await writeTempImage("data:x")).toBeNull();

    setMiniTool({ async writeTempFile() { throw new Error("boom"); } });
    expect(await writeTempImage("data:x")).toBeNull();

    setMiniTool({});
    expect(await writeTempImage("data:x")).toBeNull();
  });

  it("canSaveImage：容器有相册方法才显示兜底（T-016 起不再有异步 saveImage 封装，调用点在 board click）", () => {
    setMiniTool({ async saveImageToPhotosAlbum() { return { errMsg: "saveImageToPhotosAlbum:ok" }; } });
    expect(canSaveImage()).toBe(true);
    setMiniTool({ async saveImageToPhotosAlbum() { return { errMsg: "fail" }; } });
    expect(canSaveImage()).toBe(true);
    setMiniTool({ postNote() { return undefined; } });
    expect(canSaveImage()).toBe(false);
    setMiniTool({ saveImageToPhotosAlbum: "nope" });
    expect(canSaveImage()).toBe(false);
  });

  it("xhs share 封装（T-022）：无方法 / 版本 < 9530 → 不可用；成功与失败原因区分", async () => {
    // 无容器
    expect((await shareMiniTool()).ok).toBe(false);
    // 方法存在但同步版本 < 9.53 → 不可用
    (window as unknown as { xhs?: unknown }).xhs = {
      miniTool: { share() { return { errMsg: "share:ok" }; } },
      launchOptions: { miniToolEnv: { buildVersion: 9520000 } },
    };
    expect(canShare()).toBe(false);
    expect(await shareMiniTool()).toEqual({ ok: false, reason: "unavailable" });
    // 9.53+ 或不可读 → 可用
    const calls: unknown[] = [];
    setMiniTool({
      async share(o: unknown) {
        calls.push(o);
        return { errMsg: "share:ok" };
      },
    });
    expect(canShare()).toBe(true);
    expect(await shareMiniTool()).toEqual({ ok: true });
    expect(calls).toEqual([{ type: "card" }]);
    // 失败原因
    setMiniTool({ async share() { return { errMsg: "fail rate limit" }; } });
    expect(await shareMiniTool()).toEqual({ ok: false, reason: "rate-limited" });
    setMiniTool({ async share() { return { errCode: 15503, errMsg: "fail" }; } });
    expect(await shareMiniTool()).toEqual({ ok: false, reason: "rate-limited" });
    setMiniTool({ async share() { return { errMsg: "fail not full screen" }; } });
    expect(await shareMiniTool()).toEqual({ ok: false, reason: "blocked" });
    setMiniTool({ async share() { return { errMsg: "share:fail" }; } });
    expect(await shareMiniTool()).toEqual({ ok: false, reason: "failed" });
    setMiniTool({ async share(): Promise<unknown> { throw new Error("boom"); } });
    expect(await shareMiniTool()).toEqual({ ok: false, reason: "failed" });
  });

  it("isMiniToolOk：:ok / 无 errMsg / 非对象为真；false / 失败 errMsg 为假", () => {
    expect(isMiniToolOk({ errMsg: "saveImageToPhotosAlbum:ok" })).toBe(true);
    expect(isMiniToolOk(undefined)).toBe(true);
    expect(isMiniToolOk({})).toBe(true);
    expect(isMiniToolOk(false)).toBe(false);
    expect(isMiniToolOk({ errMsg: "fail auth" })).toBe(false);
  });
});


describe("xhs 评论区封装（T-009 Q3）", () => {
  const OPTS = {
    payload: {
      action: "post_comment" as const,
      content: "话术",
      miniToolSnapshotInfo: JSON.stringify({ v: 1, q: "seed-01" }),
    },
    saveToAlbum: false,
  };

  it("无 window.xhs / 无 interactionOpenApi → canOpenComment false、openCommentDraft unavailable", async () => {
    expect(canOpenComment()).toBe(false);
    expect(await openCommentDraft(OPTS)).toEqual({ ok: false, reason: "unavailable" });
    setMiniTool({ postNote() { return undefined; } });
    expect(canOpenComment()).toBe(false);
    expect(await openCommentDraft(OPTS)).toEqual({ ok: false, reason: "unavailable" });
  });

  it("同步 buildVersion：< 9490 不可用；≥ 9490 或不可读 → 可用", () => {
    const w = window as unknown as { xhs?: unknown };
    w.xhs = {
      miniTool: { interactionOpenApi() { return undefined; } },
      launchOptions: { miniToolEnv: { buildVersion: 9480000 } },
    };
    expect(canOpenComment()).toBe(false);
    w.xhs = {
      miniTool: { interactionOpenApi() { return undefined; } },
      launchOptions: { miniToolEnv: { buildVersion: 9490000 } },
    };
    expect(canOpenComment()).toBe(true);
    w.xhs = { miniTool: { interactionOpenApi() { return undefined; } } };
    expect(canOpenComment()).toBe(true);
  });

  it("openCommentDraft：参数原样传递；成功判定与 routed:false / 失败分支", async () => {
    const calls: unknown[] = [];
    setMiniTool({
      async interactionOpenApi(o: unknown) {
        calls.push(o);
        return { routed: true, savedToAlbum: false };
      },
    });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: true });
    expect(calls).toEqual([OPTS]);

    setMiniTool({ async interactionOpenApi() { return { routed: false }; } });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: false, reason: "not-routed" });

    setMiniTool({ async interactionOpenApi() { return { errMsg: "interactionOpenApi:fail bad" }; } });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: false, reason: "failed" });

    setMiniTool({ async interactionOpenApi() { return false; } });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: false, reason: "failed" });

    setMiniTool({ async interactionOpenApi(): Promise<unknown> { throw new Error("boom"); } });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: false, reason: "failed" });

    setMiniTool({ async interactionOpenApi() { return { errMsg: "interactionOpenApi:ok" }; } });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: true });

    setMiniTool({ async interactionOpenApi() { return undefined; } });
    expect(await openCommentDraft(OPTS)).toEqual({ ok: true });
  });
});


describe("xhs 排行榜封装（T-033）", () => {
  it("无方法 → 不可读/不可提交；同步版本 < 9.51 不可用，≥ 9.51 或不可读可用", async () => {
    expect(canFetchRankList()).toBe(false);
    expect(canSubmitRankScore()).toBe(false);
    expect(await fetchRankList(1)).toEqual({ ok: false, reason: "unavailable" });
    expect(await submitRankScore(1, 123)).toEqual({ ok: false, reason: "unavailable" });

    const w = window as unknown as { xhs?: unknown };
    const mt = { getRankList() { return { data: [] }; }, submitScore() { return { score: 0 }; } };
    w.xhs = { miniTool: mt, launchOptions: { miniToolEnv: { buildVersion: 9509000 } } };
    expect(RANKING_MIN_CLIENT_VERSION).toBe(9510);
    expect(canFetchRankList()).toBe(false);
    expect(canSubmitRankScore()).toBe(false);

    w.xhs = { miniTool: mt, launchOptions: { miniToolEnv: { buildVersion: 9510000 } } };
    expect(canFetchRankList()).toBe(true);
    expect(canSubmitRankScore()).toBe(true);

    w.xhs = { miniTool: mt };
    expect(canFetchRankList()).toBe(true);
    expect(canSubmitRankScore()).toBe(true);
  });

  it("fetchRankList：传 board/period 并返回 rows；空数组是真实空榜", async () => {
    const calls: unknown[] = [];
    setMiniTool({
      async getRankList(opts: unknown) {
        calls.push(opts);
        return { data: [{ rank: 1, score: 100, nickname: "A" }] };
      },
    });
    expect(await fetchRankList(1, "all")).toEqual({
      ok: true,
      rows: [{ rank: 1, score: 100, nickname: "A" }],
    });
    expect(calls).toEqual([{ board: 1, period: "all" }]);

    setMiniTool({ getRankList: async () => ({ data: [] }) });
    expect(await fetchRankList(1, "all")).toEqual({ ok: true, rows: [] });
  });

  it("fetchRankList：保留 errCode（2002/1005）；缺 data / 失败 / 抛错降级 failed", async () => {
    setMiniTool({ getRankList: async () => ({ errCode: 2002, errMsg: "not ready" }) });
    expect(await fetchRankList(1)).toEqual({ ok: false, reason: "failed", code: 2002 });

    setMiniTool({ getRankList: async () => ({ errCode: 1005, errMsg: "unauthorized" }) });
    expect(await fetchRankList(1)).toEqual({ ok: false, reason: "failed", code: 1005 });

    setMiniTool({ getRankList: async () => ({ errMsg: "getRankList:fail" }) });
    expect(await fetchRankList(1)).toEqual({ ok: false, reason: "failed", code: undefined });

    setMiniTool({
      getRankList: async () => {
        throw { errCode: 2002 };
      },
    });
    expect(await fetchRankList(1)).toEqual({ ok: false, reason: "failed", code: 2002 });
  });

  it("submitRankScore：传 board/score 返回历史最高分；失败/抛错不抛异常", async () => {
    const calls: unknown[] = [];
    setMiniTool({
      async submitScore(opts: unknown) {
        calls.push(opts);
        return { score: 210240 };
      },
    });
    expect(await submitRankScore(1, 210240)).toEqual({ ok: true, best: 210240 });
    expect(calls).toEqual([{ board: 1, score: 210240 }]);

    setMiniTool({ submitScore: async () => ({ errCode: 1004, errMsg: "score invalid" }) });
    expect(await submitRankScore(1, 9999999)).toEqual({ ok: false, reason: "failed", code: 1004 });

    setMiniTool({
      submitScore: async () => {
        throw { errCode: 1005 };
      },
    });
    expect(await submitRankScore(1, 100)).toEqual({ ok: false, reason: "failed", code: 1005 });
  });
});
