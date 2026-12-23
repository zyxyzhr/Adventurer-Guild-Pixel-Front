import type { GenderId, HairId, JobId, OutfitId, RaceId } from "../domain/profile";

/** 角色外观的五维组合（CharacterProfile 可直接传入）。 */
export interface AvatarLook {
  gender: GenderId;
  race: RaceId;
  hair: HairId;
  outfit: OutfitId;
  job: JobId;
}

export interface Pixel {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

export const AVATAR_W = 16;
export const AVATAR_H = 24;
export const AVATAR_SCALE = 3;

const SKIN: Record<RaceId, string> = {
  human: "#f0c08a",
  elf: "#f6d7b4",
  dwarf: "#e2a675",
  orc: "#9cbb72",
};

const OUT_MAIN: Record<OutfitId, string> = {
  tunic: "#5b7f4a",
  leather: "#96603a",
  robe: "#6a58a0",
  plate: "#9aa4b2",
};

const OUT_DARK: Record<OutfitId, string> = {
  tunic: "#3f5c34",
  leather: "#6d4426",
  robe: "#463a70",
  plate: "#69727e",
};

const HAIR_COLOR: Record<HairId, string> = {
  short: "#7a4a24",
  long: "#26232e",
  ponytail: "#cfd3dc",
  buzz: "#e0c04a",
};

const INK = "#1a1520";
const BLADE = "#d7dee8";
const WOOD = "#8a6a3a";
const GOLD = "#b9862f";
const ORB = "#7fd6ff";
const TUSK = "#f4f1e4";
const STRING = "#e8e2d0";

/**
 * 用「像素矩形列表」描述一个 16×24 的角色；纯函数，无 DOM 依赖。
 * 绘制顺序即数组顺序：腿 → 躯干 → 手 → 脖子/头 → 种族特征 → 发型 → 眼睛 → 武器。
 */
export function computeAvatar(look: AvatarLook): Pixel[] {
  const px: Pixel[] = [];
  const add = (x: number, y: number, w: number, h: number, color: string): void => {
    px.push({ x, y, w, h, color });
  };

  const skin = SKIN[look.race];
  const hairColor = HAIR_COLOR[look.hair];
  const main = OUT_MAIN[look.outfit];
  const dark = OUT_DARK[look.outfit];
  const wide = look.gender === "male";

  // 腿与鞋
  if (wide) {
    add(5, 17, 2, 4, dark);
    add(9, 17, 2, 4, dark);
    add(5, 21, 2, 1, INK);
    add(9, 21, 2, 1, INK);
  } else {
    add(5, 17, 2, 3, dark);
    add(9, 17, 2, 3, dark);
    add(5, 20, 2, 1, INK);
    add(9, 20, 2, 1, INK);
  }

  // 躯干（服饰）+ 腰带
  if (wide) {
    add(4, 11, 8, 6, main);
    add(4, 15, 8, 1, dark);
  } else {
    add(5, 11, 6, 6, main);
    add(5, 15, 6, 1, dark);
  }

  // 手
  if (wide) {
    add(3, 15, 1, 2, skin);
    add(12, 15, 1, 2, skin);
  } else {
    add(4, 15, 1, 2, skin);
    add(11, 15, 1, 2, skin);
  }

  // 脖子与头
  add(7, 10, 2, 1, skin);
  add(5, 4, 6, 6, skin);

  // 种族特征
  if (look.race === "elf") {
    add(4, 6, 1, 2, skin);
    add(11, 6, 1, 2, skin);
  }
  if (look.race === "dwarf") {
    add(5, 8, 6, 2, hairColor);
    add(6, 10, 4, 1, hairColor);
  }
  if (look.race === "orc") {
    add(6, 9, 1, 1, TUSK);
    add(9, 9, 1, 1, TUSK);
  }

  // 发型
  if (look.hair === "short") {
    add(5, 3, 6, 2, hairColor);
    add(5, 5, 1, 2, hairColor);
    add(10, 5, 1, 2, hairColor);
  }
  if (look.hair === "long") {
    add(5, 3, 6, 2, hairColor);
    add(4, 5, 1, 4, hairColor);
    add(11, 5, 1, 4, hairColor);
  }
  if (look.hair === "ponytail") {
    add(5, 3, 6, 2, hairColor);
    add(12, 4, 1, 3, hairColor);
  }
  if (look.hair === "buzz") {
    add(5, 4, 6, 1, hairColor);
  }

  // 眼睛
  add(6, 6, 1, 1, INK);
  add(9, 6, 1, 1, INK);

  // 武器（职业）
  if (look.job === "swordsman") {
    add(13, 8, 1, 7, BLADE);
    add(12, 15, 3, 1, GOLD);
    add(13, 16, 1, 2, WOOD);
  }
  if (look.job === "mage") {
    add(13, 8, 1, 10, WOOD);
    add(13, 6, 1, 2, ORB);
  }
  if (look.job === "ranger") {
    add(13, 9, 1, 7, WOOD);
    add(12, 8, 1, 1, WOOD);
    add(12, 16, 1, 1, WOOD);
    add(12, 10, 1, 5, STRING);
  }

  return px;
}

/** 把像素列表画到 canvas；无 2D 上下文（如 jsdom）时静默跳过。 */
export function drawAvatar(canvas: HTMLCanvasElement, look: AvatarLook): void {
  canvas.width = AVATAR_W * AVATAR_SCALE;
  canvas.height = AVATAR_H * AVATAR_SCALE;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext("2d");
  } catch {
    ctx = null;
  }
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const pixels = computeAvatar(look);
  for (const p of pixels) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x * AVATAR_SCALE, p.y * AVATAR_SCALE, p.w * AVATAR_SCALE, p.h * AVATAR_SCALE);
  }
}
