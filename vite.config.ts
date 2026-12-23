import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

// 小红书小工具要求：经典脚本（iife）、ES2017、单 index.html、无外链。
export default defineConfig({
  base: "./",
  publicDir: "public",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    target: "es2017",
    cssCodeSplit: false,
    lib: {
      entry: fileURLToPath(new URL("./src/main.ts", import.meta.url)),
      name: "AdventurerGuild",
      formats: ["iife"],
      fileName: () => "app.js",
      cssFileName: "style",
    },
  },
});
