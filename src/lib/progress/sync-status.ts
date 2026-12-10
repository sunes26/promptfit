"use client";

import { useSyncExternalStore } from "react";

/*
 * 계정 저장 상태(작은 모듈). 동기화 본체(sync.ts)는 로그인했을 때만 내려받지만,
 * /me 화면은 상태 표시만 필요하므로 이 파일만 가져온다.
 *
 * - off: 로그인 전(이 브라우저에만 저장)
 * - loading: 계정 기록을 불러오는 중
 * - pending: 바뀐 기록을 곧 저장
 * - saving: 저장 중
 * - saved: 계정에 저장됨
 * - offline: 연결이 끊겨 이 브라우저에만 저장, 연결되면 다시 저장
 * - error: 저장하지 못함(이 브라우저에는 남아 있음), 잠시 뒤 다시 시도
 */
export type SyncStatus = "off" | "loading" | "pending" | "saving" | "saved" | "offline" | "error";

let status: SyncStatus = "off";
const listeners = new Set<() => void>();

export function setSyncStatus(next: SyncStatus): void {
  if (next === status) return;
  status = next;
  listeners.forEach((cb) => cb());
}

export function getSyncStatus(): SyncStatus {
  return status;
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(subscribe, getSyncStatus, () => "off" as const);
}
