// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  NOTE_TOPIC,
  PINNED_QUEST,
  SEED_TIME_BASE,
  formatFullDate,
  formatQuestDate,
  type Quest,
} from "../src/domain/quest";
import { createProfile } from "../src/domain/profile";
import { PALETTE } from "../src/render/avatar";
import {
  CARD_H,
  CARD_W,
  FRAME_PATH,
  ZONES,
  buildIntentCardDataUrl,
  buildQuestCardDataUrl,
  drawIntentCard,
  renderQuestCard,
  wrapText,
  type CardOwner,
  type FrameLoader,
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
  baseline: string;
}

interface DrawImageCall {
  image: unknown;
  x: number;
  y: number;
  w: number;
  h: number;
}

class FakeCtx {
  fillStyle = "";
  font = "";
  textAlign = "left";
  textBaseline = "alphabetic";
  rects: FillRectCall[] = [];
  texts: FillTextCall[] = [];
  images: DrawImageCall[] = [];
  saveCount = 0;
  restoreCount = 0;

  fillRect(x: number, y: number, w: number, h: number): void {
    this.rects.push({ style: String(this.fillStyle), x, y, w, h });
  }
  strokeRect(): void {
    // 记录型假 ctx：需要时断言样式，不画线
  }
  drawImage(image: unknown, x: number, y: number, w: number, h: number): void {
    this.images.push({ image, x, y, w, h });
  }
  fillText(text: string, x: number, y: number): void {
    this.texts.push({
      text: String(text),
      x,
      y,
      style: String(this.fillStyle),
      font: this.font,
      align: String(this.textAlign),
      baseline: String(this.textBaseline),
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
const FONT_STACK = '"PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei", sans-serif';
const fontOf = (weight: number, px: number): string => weight + " " + px + "px " + FONT_STACK;

const FRAME = ({ naturalWidth: 1080, naturalHeight: 1440 } as unknown) as HTMLImageElement;
const WITH_FRAME: FrameLoader = () => Promise.resolve(FRAME);
const NO_FRAME: FrameLoader = () => Promise.resolve(null);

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
  HTMLCanvasElement.prototype.getContext = (function () {
    return ctx;
  } as unknown) as typeof HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.toDataURL = (function () {
    return dataUrl;
  }) as typeof HTMLCanvasElement.prototype.toDataURL;
}

function textWidth(t: FillTextCall): number {
  const probe = new FakeCtx();
  probe.font = t.font;
  return probe.measureText(t.text).width;
}

beforeEach(() => {
  fake = new FakeCtx();
  installFake(fake);
});

afterEach(() => {
  HTMLCanvasElement.prototype.getContext = origGetContext;
  HTMLCanvasElement.prototype.toDataURL = origToDataURL;
});

describe("任务单卡片 · 模板通道（T-015 B-Q3–B-Q6）", () => {
  it("画布 1080×1440；首调用 drawImage(frame, 0, 0, 1080, 1440)；模板通道不画整幅底色/边框", async () => {
    expect(CARD_W).toBe(1080);
    expect(CARD_H).toBe(1440);
    expect(FRAME_PATH).toBe("./assets/cards/quest-card-frame.png");
    const res = await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME);
    expect(res.ok).toBe(true);
    expect(fake.images.length).toBe(1);
    expect(fake.images[0]).toEqual({ image: FRAME, x: 0, y: 0, w: 1080, h: 1440 });
    expect(fake.rects.length).toBe(0);
  });

  it("用色只取 PALETTE.ink / ivory / robeDark（⊆ 16 色板），卡片源码无字面 hex、无 http", async () => {
    await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME);
    expect(fake.texts.length).toBeGreaterThan(0);
    fake.texts.forEach((t) => {
      expect(PALETTE_VALUES).toContain(t.style);
    });
    const used = fake.texts.map((t) => t.style);
    expect(used).toContain(PALETTE.ink);
    expect(used).toContain(PALETTE.ivory);
    expect(used).toContain(PALETTE.robeDark);
    const src = readFileSync(resolve(__dirname, "../src/render/card.ts"), "utf8");
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src.toLowerCase()).not.toContain("http");
  });

  it("八区动态字段全部出现；不出现旧静态标签/前缀/底部小字（避免与底图双影）", async () => {
    await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME);
    const texts = fake.texts.map((t) => t.text);
    const all = texts.join("\n");
    expect(all).toContain("帮我画一张公会徽章草图");
    expect(all).toContain("美工任务");
    expect(all).toContain("一袋橘子");
    expect(all).toContain("想要一枚带剑与盾的公会徽章草图，像素风，颜色别太亮。");
    expect(all).toContain("交付说明：发我一张图就好。");
    expect(all).toContain("小冒险家");
    expect(all).toContain(formatQuestDate(QUEST.createdAt));
    expect(all).toContain(NOTE_TOPIC);
    expect(texts.some((t) => t.startsWith("谢礼："))).toBe(false);
    expect(texts.some((t) => t === "描述" || t === "交付说明")).toBe(false);
    expect(texts.some((t) => t.startsWith("发布者："))).toBe(false);
    expect(all).not.toContain("本任务单由本地生成");
    expect(all).not.toContain("小红书小工具");
    expect(all.toLowerCase()).not.toContain("http");
  });

  it("T1–T8 坐标 / 字号 / 字重 / 对齐 / 基线 / 颜色逐项符合 p06-spec §3", async () => {
    await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME);
    const find = (text: string): FillTextCall => {
      const hit = fake.texts.filter((t) => t.text === text);
      expect(hit.length, "text " + text).toBeGreaterThan(0);
      return hit[0];
    };
    const date = formatFullDate(QUEST.createdAt);

    // T1 标题：112,248 856×128，54px（1 行），top，center，ink；首行 y = 248 + (128 − 62)/2 = 281
    const t1 = find("帮我画一张公会徽章草图");
    expect(t1).toMatchObject({
      x: ZONES.title.x + ZONES.title.w / 2,
      y: ZONES.title.y + (ZONES.title.h - 62) / 2,
      align: "center",
      baseline: "top",
      style: PALETTE.ink,
      font: fontOf(700, 54),
    });
    expect(t1.x).toBe(540);
    expect(t1.y).toBe(281);
    // T2 分类：124,428 204×68，36px，middle，center，ivory
    const t2 = find("美工任务");
    expect(t2).toMatchObject({
      x: ZONES.category.x + ZONES.category.w / 2,
      y: ZONES.category.y + ZONES.category.h / 2,
      align: "center",
      baseline: "middle",
      style: PALETTE.ivory,
      font: fontOf(700, 36),
    });
    expect(t2.x).toBe(226);
    expect(t2.y).toBe(462);
    // T3 谢礼：464,428 488×68，32px，middle，left，ink
    const t3 = find("一袋橘子");
    expect(t3).toMatchObject({
      x: ZONES.reward.x,
      y: ZONES.reward.y + ZONES.reward.h / 2,
      align: "left",
      baseline: "middle",
      style: PALETTE.ink,
      font: fontOf(700, 32),
    });
    expect(t3.y).toBe(462);
    // T4 描述：112,562 856×372，30px 400，top，left，ink
    const t4 = find("想要一枚带剑与盾的公会徽章草图，像素风，颜色别太亮。");
    expect(t4).toMatchObject({
      x: ZONES.description.x,
      y: ZONES.description.y,
      align: "left",
      baseline: "top",
      style: PALETTE.ink,
      font: fontOf(400, 30),
    });
    // T5 交付说明：112,1000 856×196，30px 400，top，left，ink
    const t5 = find("交付说明：发我一张图就好。");
    expect(t5).toMatchObject({
      x: ZONES.deliveryNote.x,
      y: ZONES.deliveryNote.y,
      align: "left",
      baseline: "top",
      style: PALETTE.ink,
      font: fontOf(400, 30),
    });
    // T6 发布者：204,1220 444×52，30px，middle，left
    const t6 = find("小冒险家");
    expect(t6).toMatchObject({
      x: ZONES.publisher.x,
      y: ZONES.publisher.y + ZONES.publisher.h / 2,
      align: "left",
      baseline: "middle",
      style: PALETTE.ink,
      font: fontOf(700, 30),
    });
    expect(t6.y).toBe(1246);
    // T7 日期：740,1220 228×52，right 贴右缘 968，middle
    const t7 = find(date);
    expect(t7).toMatchObject({
      x: ZONES.date.x + ZONES.date.w,
      y: ZONES.date.y + ZONES.date.h / 2,
      align: "right",
      baseline: "middle",
      style: PALETTE.ink,
      font: fontOf(700, 30),
    });
    expect(t7.x).toBe(968);
    // T8 话题：112,1280 856×40，robeDark，middle，left
    const t8 = find(NOTE_TOPIC);
    expect(t8).toMatchObject({
      x: ZONES.topic.x,
      y: ZONES.topic.y + ZONES.topic.h / 2,
      align: "left",
      baseline: "middle",
      style: PALETTE.robeDark,
      font: fontOf(700, 30),
    });
    expect(t8.y).toBe(1300);
    // 恰好 8 条文本（每区 1 条，示例全部单行）
    expect(fake.texts.length).toBe(8);
  });

  it("最坏填充（20/20/200/100/12 字）：T1 2 行 54px、T3 24px、T4 8 行、T5 4 行，全部落框不截断", async () => {
    const worst: Quest = {
      ...QUEST,
      title: "标".repeat(20),
      rewardLabel: "礼".repeat(20),
      description: "描".repeat(200),
      deliveryNote: "交".repeat(100),
    };
    await buildQuestCardDataUrl(worst, "名".repeat(12), WITH_FRAME);

    // T1：20 字 ×54 = 1080 > 856 → 15 字/行 → 2 行，54px 不缩；竖向居中块首行 y = 248 + (128 − 124)/2 = 250
    const titleLines = fake.texts.filter((t) => /^标+$/.test(t.text));
    expect(titleLines.length).toBe(2);
    expect(titleLines[0].text.length).toBe(15);
    expect(titleLines[1].text.length).toBe(5);
    expect(titleLines[0].font).toBe(fontOf(700, 54));
    expect(titleLines.map((t) => t.y)).toEqual([250, 312]);
    expect(titleLines.every((t) => t.align === "center" && t.baseline === "top")).toBe(true);
    expect(titleLines.some((t) => t.text.endsWith("…"))).toBe(false);

    // T3：20 字缩到 24px（20×24=480 ≤ 488）
    const reward = fake.texts.filter((t) => /^礼+$/.test(t.text));
    expect(reward.length).toBe(1);
    expect(reward[0].font).toBe(fontOf(700, 24));
    expect(textWidth(reward[0])).toBeLessThanOrEqual(ZONES.reward.w);

    // T4：200 字 30px 28 字/行 → 8 行，y = 562 + i×46
    const desc = fake.texts.filter((t) => /^描+$/.test(t.text));
    expect(desc.length).toBe(8);
    expect(desc[0].text.length).toBe(28);
    expect(desc[7].text.length).toBe(4);
    expect(desc.map((t) => t.y)).toEqual([0, 1, 2, 3, 4, 5, 6, 7].map((i) => 562 + i * 46));
    expect(desc.every((t) => t.font === fontOf(400, 30))).toBe(true);

    // T5：100 字 → 4 行，y = 1000 + i×46
    const note = fake.texts.filter((t) => /^交+$/.test(t.text));
    expect(note.length).toBe(4);
    expect(note[0].text.length).toBe(28);
    expect(note[3].text.length).toBe(16);
    expect(note.map((t) => t.y)).toEqual([0, 1, 2, 3].map((i) => 1000 + i * 46));

    // T6：12 字 ×30 = 360 ≤ 444 → 30px 1 行
    const pub = fake.texts.filter((t) => /^名+$/.test(t.text));
    expect(pub.length).toBe(1);
    expect(pub[0].font).toBe(fontOf(700, 30));

    // 所有行都不超各自区宽，且无截断省略号
    expect(fake.texts.some((t) => t.text.endsWith("…"))).toBe(false);
    fake.texts.forEach((t) => {
      let limit = 0;
      if (t.style === PALETTE.robeDark) limit = ZONES.topic.w;
      else if (t.baseline === "top") limit = t.x === ZONES.title.x + ZONES.title.w / 2 ? ZONES.title.w : ZONES.description.w;
      else if (t.x === ZONES.category.x + ZONES.category.w / 2) limit = ZONES.category.w;
      else if (t.x === ZONES.publisher.x) limit = ZONES.publisher.w;
      else if (t.x === ZONES.reward.x) limit = ZONES.reward.w;
      else if (t.align === "right") limit = ZONES.date.w;
      expect(textWidth(t), t.text).toBeLessThanOrEqual(limit);
    });
  });

  it("单行区超长截断：T6 30 字昵称缩到 20px 仍超 → 末尾 …；T1 40 字 → 44px 2 行第 2 行 …", async () => {
    const long: Quest = { ...QUEST, title: "长".repeat(40) };
    await buildQuestCardDataUrl(long, "名".repeat(30), WITH_FRAME);
    const titleLines = fake.texts.filter((t) => t.align === "center" && t.baseline === "top" && t.font === fontOf(700, 44));
    expect(titleLines.length).toBe(2);
    expect(titleLines[1].text.endsWith("…")).toBe(true);
    titleLines.forEach((t) => expect(textWidth(t)).toBeLessThanOrEqual(ZONES.title.w));

    const pub = fake.texts.filter((t) => t.baseline === "middle" && t.x === ZONES.publisher.x);
    expect(pub.length).toBe(1);
    expect(pub[0].font).toBe(fontOf(700, 20));
    expect(pub[0].text.endsWith("…")).toBe(true);
    expect(textWidth(pub[0])).toBeLessThanOrEqual(ZONES.publisher.w);
  });

  it("换行符策略：单行区 \\n → 空格；T4 保留 \\n 断行；空字段跳过不抛", async () => {
    const quest: Quest = {
      ...QUEST,
      title: "",
      rewardLabel: "一袋\n橘子",
      description: "第一段\n第二段",
      deliveryNote: "",
      publisher: "me",
    };
    const res = await buildQuestCardDataUrl(quest, "小冒险家", WITH_FRAME);
    expect(res.ok).toBe(true);
    const reward = fake.texts.filter((t) => t.x === ZONES.reward.x);
    expect(reward.length).toBe(1);
    expect(reward[0].text).toBe("一袋 橘子");
    const desc = fake.texts.filter((t) => t.baseline === "top" && t.x === ZONES.description.x);
    expect(desc.map((t) => t.text)).toEqual(["第一段", "第二段"]);
    expect(desc.map((t) => t.y)).toEqual([562, 608]);
    // 空标题 / 空交付说明：不画（保留框位）
    expect(fake.texts.some((t) => t.align === "center" && t.baseline === "top")).toBe(false);
    expect(fake.texts.some((t) => t.baseline === "top" && t.x === ZONES.deliveryNote.x && t.y >= ZONES.deliveryNote.y)).toBe(false);
  });
});

describe("任务单卡片 · 降级与失败（T-008 契约保留）", () => {
  it("frame=null（模板不可用）→ 旧占位版式：整幅墨黑 + 象牙纸 + 旧标签文案，不调 drawImage", async () => {
    const res = await buildQuestCardDataUrl(QUEST, "小冒险家", NO_FRAME);
    expect(res.ok).toBe(true);
    expect(fake.images.length).toBe(0);
    expect(fake.rects[0]).toMatchObject({ style: PALETTE.ink, x: 0, y: 0, w: 1080, h: 1440 });
    expect(fake.rects[1]).toMatchObject({ style: PALETTE.ivory, x: 60, y: 60, w: 960, h: 1320 });
    expect(fake.rects.some((r) => r.style === PALETTE.robeDark)).toBe(true);
    const all = fake.texts.map((t) => t.text).join("\n");
    expect(all).toContain("谢礼：一袋橘子");
    expect(all).toContain("发布者：小冒险家");
    expect(all).toContain("冒险者公会 · 小红书小工具 · 本任务单由本地生成");
    fake.rects.forEach((r) => expect(PALETTE_VALUES).toContain(r.style));
    fake.texts.forEach((t) => expect(PALETTE_VALUES).toContain(t.style));
  });

  it("loader 抛错 → 视为模板不可用，仍 ok:true（占位版式）", async () => {
    const rejecting: FrameLoader = () => Promise.reject(new Error("boom"));
    const res = await buildQuestCardDataUrl(QUEST, "小冒险家", rejecting);
    expect(res.ok).toBe(true);
    expect(fake.images.length).toBe(0);
    expect(fake.rects.length).toBeGreaterThan(0);
  });

  it("模板通道下 renderQuestCard 不再返回 null；toDataURL 前缀 data:image/png → ok:true 带宽高", async () => {
    const res = await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.dataUrl.indexOf("data:image/png;base64,")).toBe(0);
      expect(res.width).toBe(1080);
      expect(res.height).toBe(1440);
    }
    expect(renderQuestCard(QUEST, "小冒险家", FRAME)).not.toBeNull();
  });

  it("无 2D 上下文（jsdom）→ renderQuestCard null，buildQuestCardDataUrl ok:false 不抛", async () => {
    installFake(null);
    expect(renderQuestCard(QUEST, "小冒险家", FRAME)).toBeNull();
    expect(await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME)).toEqual({ ok: false, reason: "no-image" });
    expect(await buildQuestCardDataUrl(QUEST, "小冒险家", NO_FRAME)).toEqual({ ok: false, reason: "no-image" });
  });

  it("toDataURL 抛错 → ok:false 不抛", async () => {
    HTMLCanvasElement.prototype.toDataURL = function () {
      throw new Error("tainted");
    } as typeof HTMLCanvasElement.prototype.toDataURL;
    expect(await buildQuestCardDataUrl(QUEST, "小冒险家", WITH_FRAME)).toEqual({ ok: false, reason: "no-image" });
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

describe("求接名片（T-030：与委托单分模板）", () => {
  const PROFILE = createProfile(
    {
      nickname: "小冒险家",
      charId: "standard-r1c1",
      gender: "male",
      race: "human",
      hair: "short",
      outfit: "tunic",
      job: "swordsman",
    },
    1798425600000,
  )!;
  const OWNER: CardOwner = { profile: PROFILE, level: 3, title: "正式" };
  const DETAILS = {
    skill: "像素头像绘制、简单网页修改",
    availability: "今晚 2 小时，周末可约",
    reward: "一杯热可可",
  };
  const CREATED_AT = new Date(2026, 11, 29, 12, 0, 0).getTime();

  it("身份是申请人而非发布者；真实生成日期；含角色/昵称/职业等级/徽章/话题/三要素", () => {
    drawIntentCard(fake as unknown as CanvasRenderingContext2D, {
      quest: PINNED_QUEST,
      owner: OWNER,
      details: DETAILS,
      createdAt: CREATED_AT,
    });
    const all = fake.texts.map((t) => t.text).join("\n");
    expect(all).toContain("冒险者公会 · 求接名片");
    expect(all).toContain("申请人：小冒险家");
    expect(all).toContain("职业等级：剑士 Lv.3 · 正式");
    expect(all).toContain("公会徽章：冒险者公会认证");
    expect(all).toContain("技能 / 能做的工作");
    expect(all).toContain("可投入时间");
    expect(all).toContain("期望谢礼");
    expect(all).toContain(DETAILS.skill);
    expect(all).toContain(DETAILS.availability);
    expect(all).toContain(DETAILS.reward);
    expect(all).toContain("生成日期：" + formatFullDate(CREATED_AT));
    expect(all).toContain(NOTE_TOPIC);
    expect(fake.texts.some((t) => t.text.startsWith("发布者："))).toBe(false);
    expect(all).not.toContain("发布者：小冒险家");
    expect(all).not.toContain("12-24");
    expect(formatFullDate(CREATED_AT)).toBe("2026-12-29");
    // 画出所选像素角色与徽章（有填充像素块）
    expect(fake.rects.length).toBeGreaterThan(20);
  });

  it("最坏长度：技能/时间/委托各 2 行时仍不压到底部日期与声明区", () => {
    drawIntentCard(fake as unknown as CanvasRenderingContext2D, {
      quest: { ...PINNED_QUEST, title: "委".repeat(40) },
      owner: OWNER,
      details: {
        skill: "技".repeat(60),
        availability: "时".repeat(40),
        reward: "礼".repeat(30),
      },
      createdAt: CREATED_AT,
    });
    const dateLine = fake.texts.filter((t) => t.text.startsWith("生成日期："))[0];
    expect(dateLine).toBeTruthy();
    expect(dateLine.y).toBe(1294);
    const sectionTexts = fake.texts.filter(
      (t) =>
        t.text.includes("技") ||
        t.text.includes("时") ||
        t.text.includes("礼") ||
        t.text.includes("委") ||
        t.text === "技能 / 能做的工作" ||
        t.text === "可投入时间" ||
        t.text === "期望谢礼" ||
        t.text === "想接的委托",
    );
    expect(sectionTexts.length).toBeGreaterThan(8);
    sectionTexts.forEach((t) => {
      expect(t.y).toBeLessThan(1250);
    });
    fake.texts.forEach((t) => {
      expect(textWidth(t)).toBeLessThanOrEqual(840);
    });
  });

  it("buildIntentCardDataUrl 走 canvas 并返回 PNG dataUrl；无上下文返回 no-image 不抛", async () => {
    const res = await buildIntentCardDataUrl({
      quest: PINNED_QUEST,
      owner: OWNER,
      details: DETAILS,
      createdAt: CREATED_AT,
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.dataUrl.indexOf("data:image/png;base64,")).toBe(0);
      expect(res.width).toBe(CARD_W);
      expect(res.height).toBe(CARD_H);
    }
    installFake(null);
    expect(
      await buildIntentCardDataUrl({
        quest: PINNED_QUEST,
        owner: OWNER,
        details: DETAILS,
        createdAt: CREATED_AT,
      }),
    ).toEqual({ ok: false, reason: "no-image" });
  });

  it("委托单模板的发布者区：置顶公会征集写「公会委托」，不误写成当前用户昵称", async () => {
    await buildQuestCardDataUrl(PINNED_QUEST, "小冒险家", WITH_FRAME, OWNER);
    const pub = fake.texts.filter((t) => t.x === ZONES.publisher.x);
    expect(pub.length).toBe(1);
    expect(pub[0].text).toBe("公会委托");
    expect(pub[0].text).not.toContain("小冒险家");
  });
});
