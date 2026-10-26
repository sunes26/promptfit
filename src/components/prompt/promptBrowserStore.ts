import type { ViewMode } from "@/components/ui/ViewToggle";

export const VIEW_KEY = "promptfit:prompts-view";

/**
 * 하이드레이션 전에 저장된 보기 방식을 감싼 요소에 표시한다(목록으로 바뀌며 화면이 밀리지 않게).
 * 카드·목록 마크업은 둘 다 그려 두고 CSS(globals.css의 .prompt-view)가 하나만 보여 준다.
 */
export const VIEW_BOOT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify("promptfit:prompts-view")})==="list")document.currentScript.parentElement.setAttribute("data-prompt-view","list")}catch(e){}`;

/** 서버가 그린 바깥 요소(data-prompt-root)의 보기 표시를 맞춘다. */
export function syncViewRoot(mode: ViewMode): void {
  document.querySelectorAll("[data-prompt-root]").forEach((el) => el.setAttribute("data-prompt-view", mode));
}
const DRAWER_STATE_KEY = "promptDrawer";
const LIST_PATH = "/prompts";

const listeners = new Set<() => void>();
let viewOverride: ViewMode | null = null;

function emit(): void {
  listeners.forEach((listener) => listener());
}

/** 보기 방식과 ?p= 값을 구독한다(popstate·storage·직접 알림). */
export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
    window.removeEventListener("storage", listener);
  };
}

export function getViewSnapshot(): ViewMode {
  if (viewOverride) return viewOverride;
  try {
    return window.localStorage.getItem(VIEW_KEY) === "list" ? "list" : "card";
  } catch {
    return "card";
  }
}

export const getViewServerSnapshot = (): ViewMode => "card";

export function setViewMode(mode: ViewMode): void {
  viewOverride = mode;
  try {
    window.localStorage.setItem(VIEW_KEY, mode);
  } catch {
    // 저장소를 못 쓰면 이번 방문 동안만 기억한다
  }
  emit();
}

/** 주소의 ?p= 값(열린 템플릿 slug). */
export function getParamSnapshot(): string | null {
  return new URLSearchParams(window.location.search).get("p");
}

export const getParamServerSnapshot = (): string | null => null;

export function openPrompt(slug: string): void {
  const url = `${LIST_PATH}?p=${encodeURIComponent(slug)}`;
  // 서랍이 이미 열려 있으면 기록을 쌓지 않고 바꾼다(닫으면 바로 목록으로 돌아가게).
  if (getParamSnapshot() !== null) window.history.replaceState(window.history.state, "", url);
  else window.history.pushState({ [DRAWER_STATE_KEY]: true }, "", url);
  emit();
}

export function closePrompt(): void {
  const state: unknown = window.history.state;
  const pushedByUs = typeof state === "object" && state !== null && DRAWER_STATE_KEY in state;
  if (pushedByUs) {
    window.history.back();
    return;
  }
  window.history.replaceState(window.history.state, "", LIST_PATH);
  emit();
}
