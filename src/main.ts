import "./style.css";
import { startApp } from "./app";
import { applyUiSkin } from "./render/skin";
import { createStore } from "./platform/storage";

async function boot(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) return;
  const store = await createStore();
  applyUiSkin();
  await startApp(root, store);
}

void boot();
