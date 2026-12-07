import { reportError } from "@/lib/monitoring";
import { EMPTY_PREFS, parsePrefsJson } from "./schema";
import type { DiagnosticPref, Prefs, ToolPref } from "./types";

export const PREFS_STORAGE_KEY = "promptfit:prefs:v1";

let current: Prefs | null = null;
let listening = false;
const listeners = new Set<() => void>();

const isBrowser = (): boolean => typeof window !== "undefined";

function readStorage(): Prefs {
  try {
    return parsePrefsJson(window.localStorage.getItem(PREFS_STORAGE_KEY));
  } catch (error) {
    // 저장소 접근 자체가 막힌 경우(시크릿 모드·정책). 메모리 값으로만 동작한다.
    reportError(error, { scope: "prefs.read" });
    return EMPTY_PREFS;
  }
}

function writeStorage(state: Prefs): void {
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    reportError(error, { scope: "prefs.write" });
  }
}

function emit(): void {
  listeners.forEach((cb) => cb());
}

function getSnapshot(): Prefs {
  if (!isBrowser()) return EMPTY_PREFS;
  if (current === null) current = readStorage();
  return current;
}

function getServerSnapshot(): Prefs {
  return EMPTY_PREFS;
}

function update(fn: (s: Prefs) => Prefs): void {
  if (!isBrowser()) return;
  const prev = getSnapshot();
  const next = fn(prev);
  if (next === prev) return;
  current = next;
  writeStorage(next);
  emit();
}

function onStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== PREFS_STORAGE_KEY) return;
  current = readStorage();
  emit();
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (isBrowser() && !listening) {
    window.addEventListener("storage", onStorage);
    listening = true;
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && listening) {
      window.removeEventListener("storage", onStorage);
      listening = false;
    }
  };
}

export const prefsStore = {
  getSnapshot,
  getServerSnapshot,
  subscribe,
  /** 도구 선택을 저장한다. 같은 도구를 다시 고르면 아무것도 바꾸지 않는다. */
  setTool(tool: ToolPref, now: Date = new Date()): void {
    update((s) => (s.tool === tool ? s : { ...s, tool, toolAt: now.toISOString() }));
  },
  setDiagnostic(diagnostic: DiagnosticPref): void {
    update((s) => ({ ...s, diagnostic }));
  },
  /** 저장값을 비우고(키 삭제) 구독자에게 알린다. 주로 테스트·"선택 지우기"용. */
  reset(): void {
    if (!isBrowser()) return;
    try {
      window.localStorage.removeItem(PREFS_STORAGE_KEY);
    } catch (error) {
      reportError(error, { scope: "prefs.reset" });
    }
    current = EMPTY_PREFS;
    emit();
  },
  /** 테스트용: 메모리 캐시를 버려 다음 읽기에서 저장소를 다시 읽게 한다. */
  invalidate(): void {
    current = null;
    emit();
  },
};
