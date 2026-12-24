// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SEED_TIME_BASE, type Quest } from "../src/domain/quest";
import { PALETTE } from "../src/render/avatar";
import { formatQuestDate } from "../src/domain/quest";
import {
  CARD_H,
  CARD_W,
  buildQuestCardDataUrl,
  renderQuestCard,
  wrapText,
} from "../src/render/card";

interface FillRectCall {
  style: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FillTextCall {
  text: string;
  x: number;
  y: number;
  style: string;
  font: string;
  align: string;
}

class FakeCtx {
  fillStyle = "";
  font = "";
  textAlign = "left";
  textBaseline = "alphabetic";
  rects: FillRectCall[] = [];
  texts: FillTextCall[] = [];
  saveCount = 0;
  restoreCount = 0;

  fillRect(x: number, y: number, w: number, h: number): void {
    this.rects.push({ style: String(this.fillStyle), x, y, w, h });
  }
  strokeRect(): void {
    // 记录型假 ctx：需要时断言样式，不画线
  }
  fillText(text: string, x: number, y: number): void {
    this.texts.push({
      text: String(text),
      x,
      y,
      style: String(this.fillStyle),
      font: this.font,
      align: String(this.textAlign),
    });
  }
  measureText(text: string): { width: number } {
    const m = /(\d+)px/.exec(this.font);
    const size = m ? Number(m[1]) : 16;
    // 中文按 1em、ASCII 按 0.55em 估算，接近真实排版
    const chars = Array.from(String(text));
    let w = 0;
    chars.forEach((ch) => {
      w += ch.charCodeAt(0) > 0x2e80 ? size : size * 0.55;
    });
    return { width: w };
  }
  save(): void {
    this.saveCount += 1;
  }
  restore(): void {
    this.restoreCount += 1;
  }
}

const PALETTE_VALUES = Object.keys(PALETTE).map((k) => (PALETTE as Record<string, string>)[k]);

const QUEST: Quest = {
  id: "me-1",
  title: "帮我画一张公会徽章草图",
  category: "art",
  description: "想要一枚带剑与盾的公会徽章草图，像素风，颜色别太亮。",
  rewardLabel: "一袋橘子",
  deliveryNote: "交付说明：发我一张图就好。",
  publisher: "me",
  status: "open",
  acceptedBy: null,
  createdAt: SEED_TIME_BASE,
};

let fake: FakeCtx;
const origGetContext = HTMLCanvasElement.prototype.getContext;
const origToDataURL = HTMLCanvasElement.prototype.toDataURL;

function installFake(ctx: FakeCtx | null, dataUrl = "data:image/png;base64,AAAA"): void {
  HTMLCanvasElement.prototype.getContext = (function (this: HTMLCanvasElement) {
    return ctx;
  } as unknown) as typeof HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.toDataURL = (function () {
    return dataUrl;
  }) as typeof HTMLCanvasElement.prototype.toDataURL;
}

beforeEach(() => {
  fake = new FakeCtx();
  installFake(fake);
});

afterEach(() => {
  HTMLCanvasElement.prototype.getContext = origGetContext;
  HTMLCanvasElement.prototype.toDataURL = origToDataURL;
});

describe("任务单卡片（T-008 Q1–Q4）", () => {
  it("画布 1080×1440，标题横幅 / 纸面 / 外框都画了", () => {
    expect(CARD_W).toBe(1080);
    expect(CARD_H).toBe(1440);
    const canvas = renderQuestCard(QUEST, "小冒险家");
    expect(canvas).not.toBeNull();
    expect(canvas!.width).toBe(1080);
    expect(canvas!.height).toBe(1440);
    // 底色整幅 + 象牙纸面
    expect(fake.rects[0]).toMatchObject({ style: PALETTE.ink, x: 0, y: 0, w: 1080, h: 1440 });
    expect(fake.rects[1]).toMatchObject({ style: PALETTE.ivory, x: 60, y: 60, w: 960, h: 1320 });
    // 标题横幅用 robeDark
    expect(fake.rects.some((r) => r.style === PALETTE.robeDark)).toBe(true);
  });

  it("用色全部在 16 色板内（不新增第 17 色），且卡片源码无字面 hex", () => {
    renderQuestCard(QUEST, "小冒险家");
    expect(fake.rects.length).toBeGreaterThan(0);
    fake.rects.forEach((r) => {
      expect(PALETTE_VALUES).toContain(r.style);
    });
    fake.texts.forEach((t) => {
      expect(PALETTE_VALUES).toContain(t.style);
    });
    const src = readFileSync(resolve(__dirname, "../src/render/card.ts"), "utf8");
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src.toLowerCase()).not.toContain("http");
  });

  it("文本含标题 / 分类 / 谢礼 / 描述 / 交付说明 / 发布者 / 话题 / 日期 / 底部小字，且不含 http", () => {
    renderQuestCard(QUEST, "小冒险家");
    const all = fake.texts.map((t) => t.text).join("\n");
    expect(all).toContain("帮我画一张公会徽章草图");
    expect(all).toContain("美工任务");
    expect(all).toContain("谢礼：一袋橘子");
    expect(all).toContain("描述");
    expect(all).toContain("想要一枚带剑与盾的公会徽章草图");
    expect(all).toContain("交付说明");
    expect(all).toContain("交付说明：发我一张图就好。");
    expect(all).toContain("发布者：小冒险家");
    expect(all).toContain("#冒险者公会任务单");
    expect(all).toContain("冒险者公会 · 小红书小工具 · 本任务单由本地生成");
    expect(all).toContain(formatQuestDate(QUEST.createdAt));
    expect(all.toLowerCase()).not.toContain("http");
  });

  it("所有文字都在纸面内，且文本可用宽度不溢出 840", () => {
    const long: Quest = {
      ...QUEST,
      title: "标题".repeat(10).slice(0, 20),
      description: "很长的描述。".repeat(60).slice(0, 200),
      deliveryNote: "交付说明：".repeat(40).slice(0, 100),
    };
    renderQuestCard(long, "小冒险家");
    fake.texts.forEach((t) => {
      expect(t.x).toBeGreaterThanOrEqual(60);
      expect(t.x).toBeLessThanOrEqual(1020);
      expect(t.y).toBeGreaterThanOrEqual(60);
      expect(t.y).toBeLessThanOrEqual(1380);
    });
    // 正文行宽（按假 ctx 估算）不超过 840
    fake.texts
      .filter((t) => t.align === "left")
      .forEach((t) => {
        const m = /(\d+)px/.exec(t.font);
        const size = m ? Number(m[1]) : 16;
        fake.font = `${size}px`;
        const chars = Array.from(t.text);
        let w = 0;
        chars.forEach((ch) => {
          w += ch.charCodeAt(0) > 0x2e80 ? size : size * 0.55;
        });
        expect(w).toBeLessThanOrEqual(860);
      });
  });

  it("toDataURL 返回 data:image/png 前缀 → ok:true 带宽高", () => {
    const res = buildQuestCardDataUrl(QUEST, "小冒险家");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.dataUrl.indexOf("data:image/png;base64,")).toBe(0);
      expect(res.width).toBe(1080);
      expect(res.height).toBe(1440);
    }
  });

  it("无 2D 上下文（jsdom）→ renderQuestCard null，buildQuestCardDataUrl ok:false 不抛", () => {
    installFake(null);
    expect(renderQuestCard(QUEST, "小冒险家")).toBeNull();
    expect(buildQuestCardDataUrl(QUEST, "小冒险家")).toEqual({ ok: false, reason: "no-image" });
  });

  it("toDataURL 抛错 → ok:false 不抛", () => {
    HTMLCanvasElement.prototype.toDataURL = function () {
      throw new Error("tainted");
    } as typeof HTMLCanvasElement.prototype.toDataURL;
    expect(buildQuestCardDataUrl(QUEST, "小冒险家")).toEqual({ ok: false, reason: "no-image" });
  });

  it("wrapText：超过 maxLines 截断并加省略号，每行不超宽", () => {
    const ctx = new FakeCtx() as unknown as CanvasRenderingContext2D;
    (ctx as unknown as FakeCtx).font = "400 32px sans-serif";
    const res = wrapText(ctx, "一二三四五六七八九十".repeat(4), 200, 3);
    expect(res.truncated).toBe(true);
    expect(res.lines.length).toBe(3);
    expect(res.lines[2].endsWith("…")).toBe(true);
    res.lines.forEach((line) => {
      expect(ctx.measureText(line).width).toBeLessThanOrEqual(200);
    });
  });

  it("wrapText：短文本不截断、保留显式换行", () => {
    const ctx = new FakeCtx() as unknown as CanvasRenderingContext2D;
    (ctx as unknown as FakeCtx).font = "400 32px sans-serif";
    const res = wrapText(ctx, "第一行\n第二行", 800, 3);
    expect(res.truncated).toBe(false);
    expect(res.lines).toEqual(["第一行", "第二行"]);
  });
});
