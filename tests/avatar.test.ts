import { describe, expect, it } from "vitest";
import { AVATAR_H, AVATAR_W, PALETTE, computeAvatar, type AvatarLook } from "../src/render/avatar";
import { GENDERS, HAIRS, JOBS, OUTFITS, RACES } from "../src/domain/profile";

const base: AvatarLook = { gender: "male", race: "human", hair: "short", outfit: "tunic", job: "swordsman" };
const look = (over: Partial<AvatarLook>): AvatarLook => ({ ...base, ...over });

describe("computeAvatar", () => {
  it("尺寸常量对齐 D-008：19×31，且全部 384 种组合的像素都在 19×31 边界内", () => {
    expect(AVATAR_W).toBe(19);
    expect(AVATAR_H).toBe(31);
    let n = 0;
    for (const g of GENDERS) {
      for (const r of RACES) {
        for (const h of HAIRS) {
          for (const o of OUTFITS) {
            for (const j of JOBS) {
              const px = computeAvatar({ gender: g.id, race: r.id, hair: h.id, outfit: o.id, job: j.id });
              expect(px.length).toBeGreaterThan(10);
              for (const p of px) {
                expect(p.x).toBeGreaterThanOrEqual(0);
                expect(p.y).toBeGreaterThanOrEqual(0);
                expect(p.w).toBeGreaterThan(0);
                expect(p.h).toBeGreaterThan(0);
                expect(p.x + p.w).toBeLessThanOrEqual(AVATAR_W);
                expect(p.y + p.h).toBeLessThanOrEqual(AVATAR_H);
              }
              n += 1;
            }
          }
        }
      }
    }
    expect(n).toBe(384);
  });

  it("同一输入结果稳定", () => {
    expect(JSON.stringify(computeAvatar(base))).toBe(JSON.stringify(computeAvatar(look({}))));
  });

  it("性别改变躯干宽度", () => {
    const torso = (l: AvatarLook) => computeAvatar(l).filter((p) => p.y === 12 && p.h === 8);
    expect(torso(base)[0] && torso(base)[0].w).toBe(9);
    expect(torso(look({ gender: "female" }))[0] && torso(look({ gender: "female" }))[0].w).toBe(7);
  });

  it("发型改变头发像素", () => {
    const topRow = (l: AvatarLook) => computeAvatar(l).filter((p) => p.y === 3);
    expect(topRow(base).length).toBeGreaterThan(0);
    expect(topRow(look({ hair: "buzz" })).length).toBe(0);
    expect(computeAvatar(look({ hair: "long" })).some((p) => p.x === 5 && p.y === 5 && p.h === 5)).toBe(true);
  });

  it("种族改变肤色与特征", () => {
    expect(computeAvatar(look({ race: "orc" })).some((p) => p.color === "#9CBB72")).toBe(true);
    expect(computeAvatar(look({ race: "elf" })).some((p) => p.x === 5 && p.y === 7 && p.w === 1 && p.h === 2)).toBe(true);
    expect(computeAvatar(look({ race: "dwarf" })).some((p) => p.x === 6 && p.y === 9 && p.w === 7 && p.h === 2)).toBe(true);
  });

  it("服饰改变躯干配色", () => {
    const mainColor = (l: AvatarLook) => {
      const torso = computeAvatar(l).filter((p) => p.y === 12 && p.h === 8)[0];
      return torso ? torso.color : "";
    };
    expect(mainColor(look({ outfit: "tunic" }))).not.toBe(mainColor(look({ outfit: "plate" })));
    expect(mainColor(look({ outfit: "robe" }))).toBe("#6A58A0");
  });

  it("职业改变武器", () => {
    const has = (job: AvatarLook["job"], color: string) => computeAvatar(look({ job })).some((p) => p.color === color);
    expect(has("swordsman", "#CFD3DC")).toBe(true);
    expect(has("mage", "#7FD6FF")).toBe(true);
    expect(has("ranger", "#F4E0C8")).toBe(true);
    expect(has("mage", "#CFD3DC")).toBe(false);
  });

  it("占位色板对齐 P-01 §1 的 16 色：色板 16 槽唯一，384 组合只用色板内颜色", () => {
    const palette = Object.values(PALETTE);
    expect(palette.length).toBe(16);
    expect(new Set(palette).size).toBe(16);
    for (const hex of palette) expect(hex).toMatch(/^#[0-9A-F]{6}$/);

    const used = new Set<string>();
    for (const g of GENDERS) {
      for (const r of RACES) {
        for (const h of HAIRS) {
          for (const o of OUTFITS) {
            for (const j of JOBS) {
              for (const p of computeAvatar({ gender: g.id, race: r.id, hair: h.id, outfit: o.id, job: j.id })) {
                expect(palette).toContain(p.color);
                used.add(p.color);
              }
            }
          }
        }
      }
    }
    expect(used.size).toBeLessThanOrEqual(16);
  });

  it("§1.2 的 9 处微调/复用落到对应槽位", () => {
    const colors = (over: Partial<AvatarLook>) => new Set(computeAvatar(look(over)).map((p) => p.color));
    // 肤色
    expect(colors({ race: "human" }).has(PALETTE.sand)).toBe(true);
    expect(colors({ race: "elf" }).has(PALETTE.ivory)).toBe(true);
    expect(colors({ race: "dwarf" }).has(PALETTE.tan)).toBe(true);
    expect(colors({ race: "orc" }).has(PALETTE.moss)).toBe(true);
    // 轻铠主色并入 07 银灰（原 #9aa4b2）
    expect(colors({ outfit: "plate" }).has(PALETTE.silver)).toBe(true);
    expect(colors({ outfit: "plate" }).has(PALETTE.plateDark)).toBe(true);
    expect(colors({ outfit: "plate" }).has("#9AA4B2")).toBe(false);
    // 长发并入 01 墨黑（原 #26232e）；描边/眼睛同一槽
    const longHair = colors({ hair: "long" });
    expect(longHair.has(PALETTE.ink)).toBe(true);
    expect(longHair.has("#26232E")).toBe(false);
    // 獠牙与弓弦并入 02 象牙（原 #f4f1e4 / #e8e2d0）
    expect(colors({ race: "orc" }).has("#F4F1E4")).toBe(false);
    expect(colors({ job: "ranger" }).has("#E8E2D0")).toBe(false);
    expect(colors({ job: "ranger" }).has(PALETTE.ivory)).toBe(true);
    // 剑刃并入 07 银灰（原 #d7dee8）；法杖/剑柄用 06 栗棕（原 #8a6a3a）；剑格用 08 麦金（原 #b9862f）；法珠 16
    expect(colors({ job: "swordsman" }).has("#D7DEE8")).toBe(false);
    expect(colors({ job: "swordsman" }).has("#B9862F")).toBe(false);
    expect(colors({ job: "swordsman" }).has(PALETTE.chestnut)).toBe(true);
    expect(colors({ job: "mage" }).has("#8A6A3A")).toBe(false);
    expect(colors({ job: "mage" }).has(PALETTE.spark)).toBe(true);
    // 描边/眼睛不再是旧墨黑 #1a1520
    expect(colors({}).has("#1A1520")).toBe(false);
    expect(colors({}).has(PALETTE.ink)).toBe(true);
  });
});
