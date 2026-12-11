"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { mergeLocalIntoAccount } from "./sync";
import { vaultStore } from "./vault-store";
import type {
  VaultCreateInput,
  VaultItem,
  VaultResult,
  VaultSourceType,
  VaultUpdateInput,
} from "./types";

export interface VaultView {
  /** 처음 불러오기 끝남(하이드레이션 전에는 false) */
  ready: boolean;
  mode: "member" | "guest";
  /** updatedAt 내림차순 */
  items: readonly VaultItem[];
  error: string | null;
  /** 회원일 때 이 브라우저에 아직 남은 항목 수(계정으로 못 옮긴 것). 비회원은 0 */
  pendingLocal: number;
  refresh(): Promise<void>;
  /** 이 브라우저에 남은 항목을 계정으로 다시 옮겨 보고 목록을 새로 받는다 */
  retryMerge(): Promise<void>;
  findBySource(sourceType: VaultSourceType, sourceRef: string): VaultItem | null;
  getById(id: string): VaultItem | null;
  create(input: VaultCreateInput): Promise<VaultResult<{ item: VaultItem; created: boolean }>>;
  update(id: string, patch: VaultUpdateInput): Promise<VaultResult<VaultItem>>;
  remove(id: string): Promise<VaultResult<null>>;
}

async function retryMerge(): Promise<void> {
  await mergeLocalIntoAccount();
  await vaultStore.refresh();
}

export function useVault(): VaultView {
  const state = useSyncExternalStore(vaultStore.subscribe, vaultStore.getSnapshot, vaultStore.getServerSnapshot);
  useEffect(() => {
    vaultStore.ensureStarted();
  }, []);

  const { items } = state;
  const findBySource = useCallback(
    (sourceType: VaultSourceType, sourceRef: string): VaultItem | null =>
      items.find((i) => i.sourceType === sourceType && i.sourceRef === sourceRef) ?? null,
    [items],
  );
  const getById = useCallback((id: string): VaultItem | null => items.find((i) => i.id === id) ?? null, [items]);

  return useMemo<VaultView>(
    () => ({
      ready: state.ready,
      mode: state.userId === null ? "guest" : "member",
      items,
      error: state.error,
      pendingLocal: state.userId === null ? 0 : state.pendingLocal,
      refresh: vaultStore.refresh,
      retryMerge,
      findBySource,
      getById,
      create: vaultStore.create,
      update: vaultStore.update,
      remove: vaultStore.remove,
    }),
    [state.ready, state.userId, state.error, state.pendingLocal, items, findBySource, getById],
  );
}
