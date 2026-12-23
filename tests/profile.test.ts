import { describe, expect, it } from "vitest";
import {
  APPEARANCES,
  JOBS,
  createProfile,
  hasErrors,
  isCharacterProfile,
  normalizeNickname,
  validateProfileInput,
} from "../src/domain/profile";

const valid = { nickname: "小明", appearance: "brown", job: "mage" };

describe("normalizeNickname", () => {
  it("折叠空白并去掉首尾", () => {
    expect(normalizeNickname("  小  明  ")).toBe("小 明");
    expect(normalizeNickname("\t阿\t明\n")).toBe("阿 明");
  });
});

describe("validateProfileInput", () => {
  it("合法输入没有错误", () => {
    expect(hasErrors(validateProfileInput(valid))).toBe(false);
  });

  it("空昵称报错", () => {
    const e = validateProfileInput({ ...valid, nickname: "   " });
    expect(e.nickname).toBe("请输入昵称");
  });

  it("12 字合法，13 字报错", () => {
    expect(validateProfileInput({ ...valid, nickname: "a".repeat(12) }).nickname).toBeUndefined();
    expect(validateProfileInput({ ...valid, nickname: "a".repeat(13) }).nickname).toBe("昵称最多 12 个字");
  });

  it("外观与职业必须在选项内", () => {
    const e = validateProfileInput({ ...valid, appearance: "nope", job: "nope" });
    expect(e.appearance).toBe("请选择外观");
    expect(e.job).toBe("请选择职业");
  });

  it("选项表至少 2 项且 id 唯一", () => {
    for (const list of [APPEARANCES, JOBS]) {
      expect(list.length).toBeGreaterThanOrEqual(2);
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
    }
  });
});

describe("createProfile / isCharacterProfile", () => {
  it("合法输入生成 schemaVersion 1 的角色", () => {
    const p = createProfile(valid, 123);
    expect(p).toEqual({
      schemaVersion: 1,
      nickname: "小明",
      appearance: "brown",
      job: "mage",
      createdAt: 123,
    });
  });

  it("非法输入返回 null", () => {
    expect(createProfile({ ...valid, nickname: "" })).toBeNull();
    expect(createProfile({ ...valid, job: "nope" })).toBeNull();
  });

  it("类型守卫拒绝脏数据", () => {
    const p = createProfile(valid, 1);
    expect(isCharacterProfile(p)).toBe(true);
    expect(isCharacterProfile(null)).toBe(false);
    expect(isCharacterProfile({ ...(p as object), schemaVersion: 2 })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), appearance: "nope" })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), nickname: "" })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), createdAt: "1" })).toBe(false);
  });
});
