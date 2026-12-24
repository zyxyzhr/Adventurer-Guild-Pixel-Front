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

/** 角色逻辑尺寸（D-008 / P-01 基线：19×31，含 1px 描边）。 */
export const AVATAR_W = 19;
export const AVATAR_H = 31;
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
 * 用「像素矩形列表」描述一个 19×31 的角色；纯函数，无 DOM 依赖。
 * 坐标以 19×31 逻辑画布左上为原点（x 0..18 / y 0..30），脚底在 y=30。
 * 绘制顺序即数组顺序：腿 → 鞋 → 躯干 → 腰带 → 手 → 脖子/头 → 种族特征 → 发型 → 眼睛 → 武器。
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

  // 腿与鞋（腿 y 20..27，鞋 y 28..29）
  add(6, 20, 3, 8, dark);
  add(10, 20, 3, 8, dark);
  add(6, 28, 3, 2, INK);
  add(10, 28, 3, 2, INK);

  // 躯干（服饰）+ 腰带
  if (wide) {
    add(5, 12, 9, 8, main);
    add(5, 18, 9, 1, dark);
  } else {
    add(6, 12, 7, 8, main);
    add(6, 18, 7, 1, dark);
  }

  // 手
  if (wide) {
    add(4, 16, 1, 3, skin);
    add(14, 16, 1, 3, skin);
  } else {
    add(5, 16, 1, 3, skin);
    add(13, 16, 1, 3, skin);
  }

  // 脖子与头（头：x 6..12，y 4..10）
  add(8, 11, 3, 1, skin);
  add(6, 4, 7, 7, skin);

  // 种族特征
  if (look.race === "elf") {
    add(5, 7, 1, 2, skin);
    add(13, 7, 1, 2, skin);
  }
  if (look.race === "dwarf") {
    add(6, 9, 7, 2, hairColor);
    add(7, 11, 5, 1, hairColor);
  }
  if (look.race === "orc") {
    add(7, 10, 1, 1, TUSK);
    add(11, 10, 1, 1, TUSK);
  }

  // 发型
  if (look.hair === "short") {
    add(6, 3, 7, 2, hairColor);
    add(6, 5, 1, 2, hairColor);
    add(12, 5, 1, 2, hairColor);
  }
  if (look.hair === "long") {
    add(6, 3, 7, 2, hairColor);
    add(5, 5, 1, 5, hairColor);
    add(13, 5, 1, 5, hairColor);
  }
  if (look.hair === "ponytail") {
    add(6, 3, 7, 2, hairColor);
    add(13, 4, 1, 4, hairColor);
  }
  if (look.hair === "buzz") {
    add(6, 4, 7, 1, hairColor);
  }

  // 眼睛
  add(7, 7, 1, 1, INK);
  add(11, 7, 1, 1, INK);

  // 武器（职业，握在右侧 y 16..18；剑尖 / 法球在上）
  if (look.job === "swordsman") {
    add(15, 8, 1, 8, BLADE);
    add(14, 16, 3, 1, GOLD);
    add(15, 17, 1, 3, WOOD);
  }
  if (look.job === "mage") {
    add(15, 8, 1, 12, WOOD);
    add(15, 6, 1, 2, ORB);
  }
  if (look.job === "ranger") {
    add(15, 9, 1, 8, WOOD);
    add(14, 8, 1, 1, WOOD);
    add(14, 17, 1, 1, WOOD);
    add(14, 10, 1, 7, STRING);
  }

  return px;
}

/** 在任意 2D 上下文上按 scale 把角色画到 (dx, dy)；创建页与场景复用。 */
export function drawAvatarRect(
  ctx: CanvasRenderingContext2D,
  look: AvatarLook,
  dx: number,
  dy: number,
  scale: number,
): void {
  const pixels = computeAvatar(look);
  for (const p of pixels) {
    ctx.fillStyle = p.color;
    ctx.fillRect(dx + p.x * scale, dy + p.y * scale, p.w * scale, p.h * scale);
  }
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
  drawAvatarRect(ctx, look, 0, 0, AVATAR_SCALE);
}
