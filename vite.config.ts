import { cpSync, existsSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { defineConfig, type Plugin } from "vite";

// 小红书小工具要求：经典脚本（iife）、ES2017、单 index.html、无外链。
// 素材约定：美工交付放 src/assets/（P 系列接口路径），构建时原样复制到 dist/assets/，
// 运行期由 src/render/assets.ts 用 ./assets/... 相对路径加载；所以不内联 base64、不加 hash。

function copySrcAssets(): Plugin {
  const from = fileURLToPath(new URL("./src/assets", import.meta.url));
  const to = fileURLToPath(new URL("./dist/assets", import.meta.url));
  return {
    name: "guild-copy-src-assets",
    apply: "build",
    closeBundle() {
      if (existsSync(from)) cpSync(from, to, { recursive: true });
    },
  };
}

export default defineConfig({
  base: "./",
  publicDir: "public",
  plugins: [copySrcAssets()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2017",
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    lib: {
      entry: fileURLToPath(new URL("./src/main.ts", import.meta.url)),
      name: "AdventurerGuild",
      formats: ["iife"],
      fileName: () => "app.js",
      cssFileName: "style",
    },
  },
});
