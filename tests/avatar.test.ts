import { describe, expect, it } from "vitest";
import { AVATAR_H, AVATAR_W, computeAvatar, type AvatarLook } from "../src/render/avatar";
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
    expect(computeAvatar(look({ race: "orc" })).some((p) => p.color === "#9cbb72")).toBe(true);
    expect(computeAvatar(look({ race: "elf" })).some((p) => p.x === 5 && p.y === 7 && p.w === 1 && p.h === 2)).toBe(true);
    expect(computeAvatar(look({ race: "dwarf" })).some((p) => p.x === 6 && p.y === 9 && p.w === 7 && p.h === 2)).toBe(true);
  });

  it("服饰改变躯干配色", () => {
    const mainColor = (l: AvatarLook) => {
      const torso = computeAvatar(l).filter((p) => p.y === 12 && p.h === 8)[0];
      return torso ? torso.color : "";
    };
    expect(mainColor(look({ outfit: "tunic" }))).not.toBe(mainColor(look({ outfit: "plate" })));
    expect(mainColor(look({ outfit: "robe" }))).toBe("#6a58a0");
  });

  it("职业改变武器", () => {
    const has = (job: AvatarLook["job"], color: string) => computeAvatar(look({ job })).some((p) => p.color === color);
    expect(has("swordsman", "#d7dee8")).toBe(true);
    expect(has("mage", "#7fd6ff")).toBe(true);
    expect(has("ranger", "#e8e2d0")).toBe(true);
    expect(has("mage", "#d7dee8")).toBe(false);
  });
});
