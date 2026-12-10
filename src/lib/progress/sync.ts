import { reportError } from "@/lib/monitoring";
import { canonical, mergeProgress, sameProgress } from "./merge";
import { EMPTY_PROGRESS, progressStore } from "./store";
import { PROGRESS_API_PATH, type ProgressApiResponse, type ProgressSnapshot } from "./sync-shared";
import { setSyncStatus } from "./sync-status";
import type { ProgressState } from "./types";

/*
 * 로그인 회원의 학습 기록을 계정과 맞춘다(브라우저 쪽). 로그인했을 때만 내려받는다(ProgressSync.tsx).
 *
 * 이 브라우저 기록(localStorage, store.ts)이 언제나 먼저다. 화면은 그것만 읽고, 이 모듈이 뒤에서 계정과 맞춘다.
 * 저장에 실패해도 브라우저 기록은 그대로 남고, 나중에 다시 보낸다.
 *
 * 동기화 정보(META_KEY): owner = 이 브라우저 기록을 마지막으로 계정과 맞춘 회원, revision = 그때 계정 기록 버전,
 * syncedHash = 그때 기록의 지문. 지금 기록의 지문이 다르면 "아직 계정에 안 보낸 변경"이 있다.
 *
 * 로그인했을 때(pull)
 * - owner가 다른 회원: 다른 사람 기록이 섞이지 않게 이 브라우저 기록을 계정 기록으로 바꾼다(합치지 않는다).
 * - 계정 기록 없음: 이 브라우저 기록을 올린다.
 * - 보낼 변경 없음: 계정 기록을 그대로 받는다(다른 기기에서 지운 것도 반영).
 * - 보낼 변경 있음 + 계정 기록이 그 뒤로 안 바뀜: 이 브라우저 기록으로 바꾼다.
 * - 그 밖(처음 로그인, 둘 다 바뀜): 합친다(merge.ts) → 합친 기록을 올린다.
 * 그 뒤 변경은 DEBOUNCE_MS 모아 보낸다. 서버 충돌 규칙은 sync-rules.ts.
 */

export const META_KEY = "promptfit:progress:sync:v1";
export const DEBOUNCE_MS = 3000;
/** 다른 탭·기기 변경을 받으러 다시 읽는 최소 간격(탭이 다시 보일 때). */
export const PULL_INTERVAL_MS = 60_000;
const BACKOFF_MS = [5_000, 15_000, 60_000, 5 * 60_000] as const;
/** keepalive 요청 본문 상한(브라우저 제한 64KiB보다 작게). */
const KEEPALIVE_MAX_BYTES = 60_000;

interface SyncMeta {
  owner: string | null;
  revision: number | null;
  syncedHash: string | null;
}

const EMPTY_META: SyncMeta = { owner: null, revision: null, syncedHash: null };

/** 기록 지문(FNV-1a 32비트). 같은 내용이면 같은 값. */
export function progressHash(state: ProgressState): string {
  const text = canonical(state);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `${text.length.toString(36)}-${(h >>> 0).toString(36)}`;
}

const EMPTY_HASH = progressHash(EMPTY_PROGRESS);

function readMeta(): SyncMeta {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(META_KEY) ?? "null");
    if (typeof raw !== "object" || raw === null) return EMPTY_META;
    const o = raw as Record<string, unknown>;
    return {
      owner: typeof o.owner === "string" ? o.owner : null,
      revision: typeof o.revision === "number" && Number.isInteger(o.revision) ? o.revision : null,
      syncedHash: typeof o.syncedHash === "string" ? o.syncedHash : null,
    };
  } catch {
    return EMPTY_META;
  }
}

function writeMeta(meta: SyncMeta): void {
  try {
    window.localStorage.setItem(META_KEY, JSON.stringify(meta));
  } catch (error) {
    reportError(error, { scope: "progress.sync.meta" });
  }
}

type ApiResult =
  | { kind: "ok"; data: ProgressSnapshot }
  | { kind: "unauthorized" }
  | { kind: "invalid" }
  | { kind: "retry"; afterMs: number | null; offline: boolean };

async function call(init: RequestInit): Promise<ApiResult> {
  let res: Response;
  try {
    res = await fetch(PROGRESS_API_PATH, { ...init, credentials: "same-origin", cache: "no-store" });
  } catch {
    return { kind: "retry", afterMs: null, offline: true };
  }
  if (res.status === 401) return { kind: "unauthorized" };
  if (res.status === 400 || res.status === 403 || res.status === 413) return { kind: "invalid" };
  if (!res.ok) {
    const after = Number(res.headers.get("retry-after"));
    return {
      kind: "retry",
      afterMs: Number.isFinite(after) && after > 0 ? after * 1000 : null,
      offline: false,
    };
  }
  try {
    const body = (await res.json()) as ProgressApiResponse;
    if (body.success) return { kind: "ok", data: body.data };
  } catch {
    // 아래로
  }
  return { kind: "retry", afterMs: null, offline: false };
}

export interface ProgressSync {
  stop(): void;
  /** 기록 지우기: 이미 지운 이 브라우저 기록(빈 기록)으로 계정 기록도 바꾼다. */
  replaceRemote(): void;
}

let active: ProgressSync | null = null;

/** 기록 지우기 화면이 부른다. 동기화 중이 아니면(로그인 전) 아무것도 하지 않는다. */
export function replaceRemoteProgress(): void {
  active?.replaceRemote();
}

export function startProgressSync(userId: string): ProgressSync {
  active?.stop();

  let stopped = false;
  let applying = false;
  let inflight = false;
  let pulling = false;
  let again = false;
  let mode: "sync" | "replace" = "sync";
  /** 기록 지우기 요청 번호. 보내는 동안 또 지우면 번호가 달라져 replace를 한 번 더 보낸다. */
  let replaceSeq = 0;
  /** 저장(push)을 시작할 때마다 오른다. 불러오기(pull) 응답이 그 사이 저장보다 옛것인지 알아챈다. */
  let pushGen = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  /** 실패 뒤 다시 시도할 때까지 기다리는 중이면 true(변경이 와도 기다림을 줄이지 않는다). */
  let backingOff = false;
  let failures = 0;
  let lastPullAt = 0;
  let pulled = false;

  const apply = (next: ProgressState): void => {
    if (sameProgress(next, progressStore.getSnapshot())) return;
    applying = true;
    try {
      progressStore.replaceAll(next);
    } finally {
      applying = false;
    }
  };

  const schedule = (ms: number, fn: () => void): void => {
    clearTimeout(timer);
    backingOff = false;
    timer = setTimeout(fn, ms);
  };

  const retryLater = (r: { afterMs: number | null; offline: boolean }, fn: () => void): void => {
    setSyncStatus(r.offline ? "offline" : "error");
    const ms = r.afterMs ?? BACKOFF_MS[Math.min(failures, BACKOFF_MS.length - 1)];
    failures += 1;
    schedule(ms, fn);
    backingOff = true;
  };

  const isDirty = (): boolean => {
    const meta = readMeta();
    return mode === "replace" || progressHash(progressStore.getSnapshot()) !== meta.syncedHash;
  };

  /** 로그인이 풀렸다(401). 멈춰 두고, 탭이 다시 보이면 불러오기부터 다시 시도한다. 로그아웃이면 ProgressSync가 stop한다. */
  const pause = (): void => {
    pulled = false;
    clearTimeout(timer);
    backingOff = false;
    setSyncStatus("off");
  };

  async function push(keepalive = false): Promise<void> {
    if (stopped || !pulled) return;
    if (inflight) {
      again = true;
      return;
    }
    const meta = readMeta();
    const sent = progressStore.getSnapshot();
    const sentHash = progressHash(sent);
    if (mode === "sync" && sentHash === meta.syncedHash) {
      setSyncStatus("saved");
      return;
    }
    if (typeof navigator !== "undefined" && navigator.onLine === false) {
      setSyncStatus("offline");
      return;
    }
    const sentMode = mode;
    const sentReplaceSeq = replaceSeq;
    const body = JSON.stringify({ state: sent, baseRevision: meta.revision, mode: sentMode });
    inflight = true;
    pushGen += 1;
    setSyncStatus("saving");
    const result = await call({
      method: "PUT",
      headers: { "content-type": "application/json" },
      body,
      keepalive: keepalive && new TextEncoder().encode(body).byteLength <= KEEPALIVE_MAX_BYTES,
    });
    inflight = false;
    if (stopped) return;
    if (result.kind === "unauthorized") return pause();
    const replaceDone = sentMode === "replace" && replaceSeq === sentReplaceSeq;
    if (result.kind === "invalid") {
      // 형식·크기 문제는 다시 보내도 같다. 다음 변경 때 다시 시도한다. 기록은 이 브라우저에 남아 있다.
      if (replaceDone) mode = "sync";
      setSyncStatus("error");
      return;
    }
    if (result.kind === "retry") return retryLater(result, () => void push());
    failures = 0;
    if (replaceDone) mode = "sync";
    const server = result.data.state ?? EMPTY_PROGRESS;
    if (mode === "replace") {
      // 보내는 동안 기록을 (다시) 지웠다 → 서버 기록을 받지 않고 지운 기록으로 다시 바꾼다.
      writeMeta({ owner: userId, revision: result.data.revision, syncedHash: null });
    } else {
      const now = progressStore.getSnapshot();
      // 보내는 동안 이 브라우저에서 더 바뀌었으면 그 변경을 살린다(서버가 합친 경우에만 합친다).
      if (progressHash(now) === sentHash) apply(server);
      else if (!sameProgress(server, sent)) apply(mergeProgress(now, server));
      writeMeta({ owner: userId, revision: result.data.revision, syncedHash: progressHash(server) });
    }
    if (again || isDirty()) {
      again = false;
      setSyncStatus("pending");
      schedule(mode === "replace" ? 0 : DEBOUNCE_MS, () => void push());
    } else {
      setSyncStatus("saved");
    }
  }

  async function pull(): Promise<void> {
    if (stopped || inflight || pulling) return;
    pulling = true;
    lastPullAt = Date.now();
    const genAtStart = pushGen;
    if (!pulled) setSyncStatus("loading");
    const result = await call({ method: "GET" });
    pulling = false;
    if (stopped) return;
    if (result.kind === "unauthorized") return pause();
    if (result.kind !== "ok") {
      const retry = result.kind === "retry" ? result : { afterMs: null, offline: false };
      return retryLater(retry, () => void pull());
    }
    // 불러오는 사이 저장이 시작·완료됐으면 이 응답은 옛것이다. 버린다(저장 응답이 이미 맞춰 두었다).
    if (pulled && (inflight || pushGen !== genAtStart)) return;
    failures = 0;
    const { state: server, revision } = result.data;
    const meta = readMeta();
    const local = progressStore.getSnapshot();
    const localHash = progressHash(local);
    pulled = true;

    if (mode === "replace") {
      // 불러오기 전에 기록을 지웠다 → 계정 기록을 받지 않고 지운 기록으로 바꾼다.
      writeMeta({ owner: userId, revision, syncedHash: null });
      await push();
      return;
    }
    if (meta.owner !== null && meta.owner !== userId) {
      const next = server ?? EMPTY_PROGRESS;
      apply(next);
      writeMeta({ owner: userId, revision, syncedHash: progressHash(next) });
      setSyncStatus("saved");
      return;
    }
    const dirty = meta.owner === null ? localHash !== EMPTY_HASH : localHash !== meta.syncedHash;
    if (server === null) {
      // 계정 기록이 없거나 읽을 수 없다 → 이 브라우저 기록이 있으면 올린다.
      writeMeta({ owner: userId, revision, syncedHash: localHash === EMPTY_HASH ? localHash : null });
    } else if (!dirty) {
      apply(server);
      writeMeta({ owner: userId, revision, syncedHash: progressHash(server) });
    } else if (meta.owner === userId && meta.revision === revision) {
      // 계정 기록은 그대로고 이 브라우저만 바뀌었다(오프라인 변경 등) → 이 브라우저 기록으로 바꾼다.
      writeMeta({ owner: userId, revision, syncedHash: meta.syncedHash });
    } else {
      apply(mergeProgress(local, server));
      writeMeta({ owner: userId, revision, syncedHash: progressHash(server) });
    }
    if (isDirty()) await push();
    else setSyncStatus("saved");
  }

  const onLocalChange = (): void => {
    if (applying || stopped || !pulled) return;
    if (!isDirty()) return;
    // 실패 뒤 기다리는 중이면 그 시각에 함께 보낸다(요청 제한·장애 때 3초마다 다시 보내지 않게).
    if (backingOff) return;
    setSyncStatus("pending");
    schedule(DEBOUNCE_MS, () => void push());
  };

  /** 탭을 닫거나 숨길 때 남은 변경을 바로 보낸다. */
  const flush = (): void => {
    if (!pulled || inflight || backingOff || !isDirty()) return;
    clearTimeout(timer);
    void push(true);
  };

  const onVisibility = (): void => {
    if (document.visibilityState === "hidden") flush();
    else if (!pulled) {
      if (!backingOff) void pull();
    } else if (Date.now() - lastPullAt >= PULL_INTERVAL_MS && !isDirty()) void pull();
  };
  const onOnline = (): void => {
    failures = 0;
    backingOff = false;
    if (pulled) flush();
    else void pull();
  };

  const unsubscribe = progressStore.subscribe(onLocalChange);
  window.addEventListener("online", onOnline);
  window.addEventListener("pagehide", flush);
  document.addEventListener("visibilitychange", onVisibility);

  function halt(): void {
    stopped = true;
    clearTimeout(timer);
    unsubscribe();
    window.removeEventListener("online", onOnline);
    window.removeEventListener("pagehide", flush);
    document.removeEventListener("visibilitychange", onVisibility);
    setSyncStatus("off");
    if (active === sync) active = null;
  }

  const sync: ProgressSync = {
    stop: halt,
    replaceRemote(): void {
      if (stopped) return;
      mode = "replace";
      replaceSeq += 1;
      // 아직 불러오기 전이면 예약된 불러오기를 그대로 두고, 불러온 뒤 replace를 보낸다(pull 참고).
      if (!pulled) return;
      if (inflight) {
        again = true;
        return;
      }
      clearTimeout(timer);
      backingOff = false;
      void push();
    },
  };
  active = sync;
  void pull();
  return sync;
}
