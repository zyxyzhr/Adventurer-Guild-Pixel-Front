// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { startApp } from "../src/app";
import { createStore, type KeyValueStore } from "../src/platform/storage";

function newRoot(): HTMLElement {
  const div = document.createElement("div");
  document.body.appendChild(div);
  return div;
}

function fillForm(root: HTMLElement, nickname: string, appearance = "brown", job = "mage"): void {
  const input = root.querySelector<HTMLInputElement>("#nickname");
  if (!input) throw new Error("nickname input not found");
  input.value = nickname;
  const appBtn = root.querySelector<HTMLButtonElement>('[data-appearance="' + appearance + '"]');
  const jobBtn = root.querySelector<HTMLButtonElement>('[data-job="' + job + '"]');
  if (appBtn) appBtn.click();
  if (jobBtn) jobBtn.click();
  const form = root.querySelector("form");
  if (!form) throw new Error("form not found");
  form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = "";
});

describe("角色创建流程", () => {
  it("创建 → 保存 → 重新加载后直接进入大厅", async () => {
    const root = newRoot();
    await startApp(root, await createStore());
    expect(root.textContent).toContain("创建你的冒险者");

    fillForm(root, "小冒险家");
    await vi.waitFor(() => expect(root.textContent).toContain("欢迎，小冒险家"));
    expect(root.textContent).toContain("法师");
    expect(root.textContent).toContain("棕发旅人");

    const raw = localStorage.getItem("guild:v1:profile");
    expect(raw).toBeTruthy();
    const saved = JSON.parse(raw as string);
    expect(saved.nickname).toBe("小冒险家");
    expect(saved.schemaVersion).toBe(1);

    // 模拟刷新：新的 root + 新的 store，从存储恢复
    const root2 = newRoot();
    await startApp(root2, await createStore());
    expect(root2.textContent).toContain("欢迎，小冒险家");
    expect(root2.querySelector("form")).toBeNull();
  });

  it("空昵称与超长昵称有提示，且不写入存储", async () => {
    const root = newRoot();
    await startApp(root, await createStore());

    fillForm(root, "   ");
    expect(root.textContent).toContain("请输入昵称");

    fillForm(root, "一二三四五六七八九十十一十二十三");
    expect(root.textContent).toContain("昵称最多 12 个字");
    expect(localStorage.getItem("guild:v1:profile")).toBeNull();
  });

  it("未选外观 / 职业有提示", async () => {
    const root = newRoot();
    await startApp(root, await createStore());
    const input = root.querySelector<HTMLInputElement>("#nickname");
    if (!input) throw new Error("no input");
    input.value = "测试";
    root.querySelector("form")?.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    expect(root.textContent).toContain("请选择外观");
    expect(root.textContent).toContain("请选择职业");
  });

  it("存储内容损坏时回到创建页", async () => {
    localStorage.setItem("guild:v1:profile", "{not-json");
    const root = newRoot();
    await startApp(root, await createStore());
    expect(root.textContent).toContain("创建你的冒险者");
  });

  it("写入失败时给出提示，不假装成功", async () => {
    const failing: KeyValueStore = {
      kind: "memory",
      get: async () => null,
      set: async () => false,
    };
    const root = newRoot();
    await startApp(root, failing);
    fillForm(root, "失败测试");
    await vi.waitFor(() => expect(root.textContent).toContain("保存失败"));
    expect(root.textContent).not.toContain("欢迎，");
  });
});
