import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const read = (rel: string) =>
  readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");

const manifest = JSON.parse(read("../public/manifest.json"));
const html = read("../public/index.html");

describe("manifest.json", () => {
  it("有平台要求的必填字段", () => {
    for (const key of ["name", "title", "description", "version", "entry", "type"]) {
      expect(typeof manifest[key], key).toBe("string");
      expect(manifest[key].length, key).toBeGreaterThan(0);
    }
    expect(manifest.entry).toBe("index.html");
    expect(manifest.type).toBe("game");
    expect(manifest.offline).toBe(true);
    expect(manifest.version).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("名称、标题、简介不超过 14 字", () => {
    for (const key of ["name", "title", "description"]) {
      expect([...manifest[key]].length, key).toBeLessThanOrEqual(14);
    }
  });
});

describe("index.html", () => {
  it("是唯一入口且使用经典脚本", () => {
    expect(html.trimStart().toLowerCase().startsWith("<!doctype html>")).toBe(true);
    expect(html).toContain('lang="zh-CN"');
    expect(html).toMatch(/charset="UTF-8"/i);
    expect(html).toContain("width=device-width");
    expect(html).toContain("viewport-fit=cover");
    expect(html).toContain('<script src="./app.js"></script>');
    expect(html).not.toContain('type="module"');
    expect(html).not.toContain("<base");
  });

  it("资源用相对路径且无内联脚本", () => {
    expect(html).toContain('href="./style.css"');
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toMatch(/<script(?![^>]*\bsrc\s*=)/);
    expect(html).not.toMatch(/\son[a-z]+\s*=\s*["']/);
  });
});
