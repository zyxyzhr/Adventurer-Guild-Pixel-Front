/**
 * S2 任务大厅占位视图：只打通「点公告板 → 进入任务大厅入口」这一步。
 * 任务列表、详情、发布等属 S3 / T-005，这里不实现。
 */

import type { CharacterProfile } from "../domain/profile";
import { el } from "./dom";

export interface BoardPlaceholderOptions {
  root: HTMLElement;
  profile: CharacterProfile;
  onBack: () => void;
}

export function renderBoardPlaceholder(options: BoardPlaceholderOptions): () => void {
  const { root } = options;
  root.textContent = "";

  const main = el("main", "screen board");
  main.dataset.view = "board";

  const head = el("header", "screen__head");
  head.appendChild(el("p", "eyebrow", "冒险者公会"));
  head.appendChild(el("h1", "screen__title", "任务大厅"));
  head.appendChild(el("p", "screen__sub", "公告板已打开 · " + options.profile.nickname));
  main.appendChild(head);

  const stub = el("section", "stub");
  stub.appendChild(el("p", "stub__title", "任务大厅占位视图"));
  stub.appendChild(
    el("p", "stub__hint", "任务列表、详情与发布在 S3（T-005）实现；S2 只打通从公会场景进入这里。"),
  );
  main.appendChild(stub);

  const back = el("button", "secondary", "返回公会场景");
  back.type = "button";
  back.dataset.action = "back";
  back.addEventListener("click", () => options.onBack());
  main.appendChild(back);

  root.appendChild(main);
  return () => undefined;
}
