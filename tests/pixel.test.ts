// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const CSS = readFileSync(resolve(__dirname, "../src/style.css"), "utf8");
const T026_START = CSS.indexOf("T-026 / D-036");
const T026 = T026_START >= 0 ? CSS.slice(T026_START) : "";

describe("T-026 全站像素 8bit 视觉统一（D-036）", () => {
  it("样式层有 T-026 段、全局直角兜底与 focus-visible 像素描边", () => {
    expect(T026_START).toBeGreaterThan(0);
    expect(T026).toContain("border-radius: 0 !important");
    expect(T026).toContain("outline: 2px solid var(--pixel-gold-bright)");
    expect(T026).toContain("outline-offset: 2px");
    expect(T026).toContain("button:focus-visible");
    expect(T026).toContain("input:focus-visible");
    expect(T026).toContain("textarea:focus-visible");
  });

  it("按钮触控 >=44px、输入框 16px 防 iOS 缩放、等宽仅用系统字体栈", () => {
    expect(T026).toContain("min-height: 44px");
    expect(T026).toContain("min-height: 48px");
    expect(T026).toContain("font-size: 16px");
    expect(T026).toContain("--font-pixel: ui-monospace");
    expect(T026).not.toContain("@font-face");
    expect(T026).not.toContain("fonts.googleapis");
  });

  it("不新增 hex，distinct hex 保持 7 处", () => {
    const all = CSS.match(/#[0-9a-fA-F]{3,8}/g) || [];
    const distinct = Array.from(new Set(all.map((x) => x.toLowerCase())));
    expect(distinct.length).toBe(7);
    expect(all.length).toBe(8);
    expect(T026.match(/#[0-9a-fA-F]{3,8}/g)).toBeNull();
  });

  it("大厅背景改为硬边像素色带，去掉平滑渐变与模糊投影", () => {
    expect(CSS).toContain("repeating-linear-gradient(0deg, hsl(16 26% 15%) 0 8px");
    expect(CSS).not.toContain("linear-gradient(180deg, hsl(16 26% 15%)");
    expect(T026).toContain(".scene__frame {");
    expect(T026).toContain("box-shadow: 0 4px 0 hsl(15 30% 20%), 0 8px 0 hsl(15 28% 14%);");
    expect(T026).toContain("transition: opacity 0.08s steps(2, end)");
  });

  it("公告栏单卡收尾、木纹像素格与清晰像素页头", () => {
    expect(T026).toContain(".board__list::after");
    expect(T026).toContain("width: 72px");
    expect(T026).toContain("image-rendering: pixelated");
    expect(T026).toContain(".board__head {");
    expect(T026).toContain("margin: 6px 0 12px");
    expect(T026).toContain("padding: 10px 12px");
    expect(T026).toContain("border: 2px solid var(--pixel-gold)");
    expect(T026).toContain(".board .quest-card__meta {");
    expect(T026).toContain("color: hsl(28 34% 24%)");
  });

  it("个人面板资料卡/等级框/列表行/空态/返回按钮一律像素框", () => {
    for (const sel of [
      ".profile-card {",
      ".profile-rank {",
      ".profile-section__title {",
      ".profile-row {",
      ".profile-empty {",
      ".profile .secondary {",
    ]) {
      expect(T026).toContain(sel);
    }
    expect(T026).toContain("border: 3px solid var(--pixel-gold)");
    expect(T026).toContain("border-left: 4px solid var(--pixel-gold)");
    expect(T026).toContain("border: 2px solid var(--pixel-blue-dark)");
  });

  it("看板娘对话去掉渐变/柔光：深蓝硬阶底、2px 金边、内 1px 深色间隔、方角", () => {
    expect(T026).toContain(".npc-dialog__card {");
    expect(T026).toContain("background-image: none");
    expect(T026).toContain("border: 2px solid var(--npc-gold)");
    expect(T026).toContain("box-shadow: inset 0 0 0 1px var(--npc-blue-deep)");
    expect(T026).toContain(".npc-dialog__option:active");
    expect(T026).toContain("transform: translate(2px, 2px)");
    expect(T026).toContain("filter: drop-shadow(3px 3px 0 var(--npc-shadow))");
    expect(T026).not.toContain("radial-gradient");
    // 旧段里的柔光被 T-026 覆盖；新段不得出现非零模糊阴影。
    expect(T026).not.toMatch(/box-shadow:[^;]*0 \d+px \d{2,}px/);
  });

  it("动效降级：prefers-reduced-motion 关闭平滑过渡，保留 P-10 has-ui-skin 机制", () => {
    expect(T026).toContain("@media (prefers-reduced-motion: reduce)");
    expect(T026).toContain("transition-duration: 0.01ms !important");
    expect(CSS).toContain(".has-ui-skin .board__close");
    expect(CSS).toContain(".has-ui-skin .board__crest::before");
  });

  it("T-029：待机 UI 正常流纵向排布且状态/提示无边框；对话暗幕半透明、头像头肩裁切、主次选项分层、▼ 指示与多色图标", () => {
    const css = readFileSync(resolve(__dirname, "../src/style.css"), "utf8");
    const T029 = css.slice(css.indexOf("T-029 / D-039"));
    expect(T029).toContain(".waiting__ui");
    expect(T029).toMatch(/\.waiting__ui\s*\{[^}]*display:\s*flex/);
    expect(T029).toMatch(/\.waiting__ui\s*\{[^}]*flex-direction:\s*column/);
    expect(T029).toMatch(/\.waiting__status\s*\{[^}]*border:\s*0/);
    expect(T029).toMatch(/\.waiting__hint\s*\{[^}]*border:\s*0/);
    expect(T029).toContain("@keyframes waiting-blink");
    expect(T029).toContain("prefers-reduced-motion: reduce");
    expect(T029).toMatch(/\.npc-dialog\s*\{[^}]*background-color:\s*rgba\(/);
    expect(T029).toContain(".npc-dialog__option--main");
    expect(T029).toContain(".npc-dialog__option--minor");
    expect(T029).toContain(".npc-dialog__more");
    expect(T029).toContain(".npc-dialog__px--gold");
    expect(T029).toMatch(/\.npc-dialog__avatar-img\s*\{[^}]*width:\s*218%/);
    expect(T029).toMatch(/\.npc-dialog__avatar-img\s*\{[^}]*left:\s*-59%/);
    expect(T029).toMatch(/\.npc-dialog__avatar-img\s*\{[^}]*top:\s*-8%/);
    expect(T029).toMatch(/\.npc-dialog__avatar-img\s*\{[^}]*max-width:\s*none/);
  });
});
describe("T-031 启动加载页 / 创建预览比例 / 看板娘左移", () => {
  it("创建页大头像画布保持 80:112 比例，不再纵向拉长", () => {
    const m = CSS.match(/\.avatar__canvas\s*\{[^}]*width:\s*95px;[^}]*height:\s*(\d+)px;/);
    expect(m).toBeTruthy();
    const h = Number(m?.[1]);
    expect(h).toBe(133);
    expect(Math.abs(95 / h - 80 / 112)).toBeLessThan(0.001);
  });

  it("T-029 看板娘立绘左移到 -13%，给右侧选项按钮让位；旧品牌入口样式已移除", () => {
    const css = readFileSync(resolve(__dirname, "../src/style.css"), "utf8");
    const T029 = css.slice(css.indexOf("T-029 / D-039"));
    expect(T029).toMatch(/\.npc-dialog__portrait\s*\{[^}]*left:\s*-13%;/);
    expect(css).not.toContain(".brand__panel");
    // T-030 的 inset 兼容块不得再把 T-029 底部锚定的 .waiting__ui 复位成四边 0
    expect(css).not.toMatch(/\.waiting__ui,\s*\.profile-avatar__frame/);
  });
});
