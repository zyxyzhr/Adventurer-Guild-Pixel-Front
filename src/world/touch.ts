/** 4 向虚拟方向键（S2 v1）：按钮 → 方向映射与按钮清单。 */

import type { Dir } from "./move";

export interface PadButton {
  dir: Dir;
  label: string;
  glyph: string;
  modifier: string;
}

export const PAD_BUTTONS: readonly PadButton[] = [
  { dir: "up", label: "向上", glyph: "↑", modifier: "up" },
  { dir: "left", label: "向左", glyph: "←", modifier: "left" },
  { dir: "down", label: "向下", glyph: "↓", modifier: "down" },
  { dir: "right", label: "向右", glyph: "→", modifier: "right" },
];

/** 按钮的 data-dir → 方向；未知值返回 null。 */
export function dirOfButton(raw: string | null | undefined): Dir | null {
  if (raw === "up" || raw === "down" || raw === "left" || raw === "right") return raw;
  return null;
}
