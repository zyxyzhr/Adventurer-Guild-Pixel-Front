// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  canSaveImage,
  postQuestNote,
  saveImage,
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
    expect(await saveImage("wxfile://tmp/card.png")).toBe(false);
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

  it("canSaveImage / saveImage：有方法才显示兜底；errMsg 非 :ok 或抛错 → false", async () => {
    setMiniTool({ async saveImageToPhotosAlbum() { return { errMsg: "saveImageToPhotosAlbum:ok" }; } });
    expect(canSaveImage()).toBe(true);
    expect(await saveImage("data:image/png;base64,AAAA")).toBe(true);

    setMiniTool({ async saveImageToPhotosAlbum() { return { errMsg: "saveImageToPhotosAlbum:fail auth" }; } });
    expect(await saveImage("x")).toBe(false);

    setMiniTool({ async saveImageToPhotosAlbum() { throw new Error("boom"); } });
    expect(await saveImage("x")).toBe(false);

    setMiniTool({ postNote() { return undefined; } });
    expect(canSaveImage()).toBe(false);
  });
});
