import { describe, expect, it } from "vitest";
import {
  GENDERS,
  HAIRS,
  JOBS,
  OUTFITS,
  RACES,
  createProfile,
  hasErrors,
  isCharacterProfile,
  normalizeNickname,
  upgradeProfile,
  validateProfileInput,
} from "../src/domain/profile";

const valid = {
  nickname: "小明",
  charId: "standard-r1c1",
  gender: "female",
  race: "elf",
  hair: "ponytail",
  outfit: "robe",
  job: "mage",
};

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

  it("charId 必带且长度 ≤64（T-017）", () => {
    expect(validateProfileInput({ ...valid, charId: "" }).charId).toBe("请选择角色");
    expect(validateProfileInput({ ...valid, charId: "a".repeat(65) }).charId).toBe("请选择角色");
    expect(validateProfileInput({ ...valid, charId: "a".repeat(64) }).charId).toBeUndefined();
  });

  it("空昵称报错", () => {
    expect(validateProfileInput({ ...valid, nickname: "   " }).nickname).toBe("请输入昵称");
  });

  it("12 字合法，13 字报错", () => {
    expect(validateProfileInput({ ...valid, nickname: "a".repeat(12) }).nickname).toBeUndefined();
    expect(validateProfileInput({ ...valid, nickname: "a".repeat(13) }).nickname).toBe("昵称最多 12 个字");
  });

  it("五个维度缺失各有提示", () => {
    const e = validateProfileInput({
      nickname: "小明",
      charId: "standard-r1c1",
      gender: "x",
      race: "x",
      hair: "x",
      outfit: "x",
      job: "x",
    });
    expect(e.gender).toBe("请选择性别");
    expect(e.race).toBe("请选择种族");
    expect(e.hair).toBe("请选择发型");
    expect(e.outfit).toBe("请选择服饰");
    expect(e.job).toBe("请选择职业");
  });

  it("五张选项表至少 2 项、id 唯一、label 非空", () => {
    for (const list of [GENDERS, RACES, HAIRS, OUTFITS, JOBS]) {
      expect(list.length).toBeGreaterThanOrEqual(2);
      expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
      for (const o of list) expect(o.label.length).toBeGreaterThan(0);
    }
  });
});

describe("createProfile / isCharacterProfile", () => {
  it("生成 schemaVersion 2 的五维角色", () => {
    expect(createProfile(valid, 123)).toEqual({
      schemaVersion: 2,
      charId: "standard-r1c1",
      nickname: "小明",
      gender: "female",
      race: "elf",
      hair: "ponytail",
      outfit: "robe",
      job: "mage",
      createdAt: 123,
    });
  });

  it("任一维度非法返回 null", () => {
    expect(createProfile({ ...valid, nickname: "" })).toBeNull();
    expect(createProfile({ ...valid, gender: "" })).toBeNull();
    expect(createProfile({ ...valid, race: "nope" })).toBeNull();
    expect(createProfile({ ...valid, hair: "nope" })).toBeNull();
    expect(createProfile({ ...valid, outfit: "nope" })).toBeNull();
    expect(createProfile({ ...valid, job: "nope" })).toBeNull();
  });

  it("类型守卫拒绝脏数据", () => {
    const p = createProfile(valid, 1);
    expect(isCharacterProfile(p)).toBe(true);
    expect(isCharacterProfile(null)).toBe(false);
    expect(isCharacterProfile({ ...(p as object), schemaVersion: 1 })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), hair: "nope" })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), nickname: "" })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), createdAt: "1" })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), charId: "" })).toBe(false);
    expect(isCharacterProfile({ ...(p as object), charId: "a".repeat(65) })).toBe(false);
  });
});

describe("upgradeProfile（v1 → v2）", () => {
  it("brown → 男 / 人类 / 短发 / 布衣，保留 job 与 createdAt", () => {
    const v1 = { schemaVersion: 1, nickname: "老角色", appearance: "brown", job: "mage", createdAt: 7 };
    expect(upgradeProfile(v1)).toEqual({
      schemaVersion: 2,
      charId: "standard-r1c1",
      nickname: "老角色",
      gender: "male",
      race: "human",
      hair: "short",
      outfit: "tunic",
      job: "mage",
      createdAt: 7,
    });
  });

  it("silver / indigo 也各有确定性映射", () => {
    const silver = upgradeProfile({ schemaVersion: 1, nickname: "a", appearance: "silver", job: "ranger", createdAt: 1 });
    expect(silver && silver.race).toBe("elf");
    expect(silver && silver.gender).toBe("female");
    expect(silver && silver.outfit).toBe("robe");

    const indigo = upgradeProfile({ schemaVersion: 1, nickname: "b", appearance: "indigo", job: "swordsman", createdAt: 1 });
    expect(indigo && indigo.hair).toBe("long");
    expect(indigo && indigo.outfit).toBe("robe");
  });

  it("v2 带 charId 原样返回（同一引用）；旧 v2 缺 charId 运行时映射默认角色且不改写旧字段", () => {
    const p = createProfile(valid, 1);
    expect(upgradeProfile(p)).toBe(p);

    const legacy = {
      schemaVersion: 2,
      nickname: "旧档",
      gender: "male",
      race: "human",
      hair: "short",
      outfit: "tunic",
      job: "swordsman",
      createdAt: 3,
    };
    const mapped = upgradeProfile(legacy);
    expect(mapped).toEqual({ ...legacy, charId: "standard-r1c1" });
    expect(isCharacterProfile(legacy)).toBe(true);
  });

  it("未知外观 / 未知职业 / 未知版本 / 非对象返回 null", () => {
    expect(upgradeProfile({ schemaVersion: 1, nickname: "x", appearance: "nope", job: "mage", createdAt: 1 })).toBeNull();
    expect(upgradeProfile({ schemaVersion: 1, nickname: "x", appearance: "brown", job: "nope", createdAt: 1 })).toBeNull();
    expect(upgradeProfile({ schemaVersion: 3 })).toBeNull();
    expect(upgradeProfile("oops")).toBeNull();
  });
});
