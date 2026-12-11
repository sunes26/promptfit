"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useAuthSession } from "@/components/layout/AuthSession";
import { useToast } from "@/components/ui/Toast";
import { useProgress } from "@/lib/progress";
import {
  mergeLocalIntoAccount,
  migrateBookmarksToAccount,
  migrateBookmarksToLocal,
  type SyncOutcome,
} from "@/lib/vault/sync";
import { hasSessionCookie } from "@/lib/vault/session-cookie";
import { GUEST_LIMIT_MESSAGE, VAULT_MESSAGES } from "@/lib/vault/types";
import { vaultStore } from "@/lib/vault/vault-store";

const SEE_ALL = { label: "보러 가기", href: "/me/prompts" } as const;

const MERGE_FAILED_MESSAGE = "이 브라우저의 프롬프트를 계정으로 옮기지 못했어요. 잠시 뒤 다시 시도해요.";

/**
 * 보관함 상태를 로그인과 맞추고(회원/비회원), 로그인하면 이 브라우저 항목을 계정으로 옮기며,
 * 예전 프롬프트 북마크를 보관함으로 옮긴다. 그리는 것은 없다.
 */
export function VaultSync() {
  const { member } = useAuthSession();
  const toast = useToast();
  const { bookmarks } = useProgress();
  const userId = member?.id ?? null;
  const tried = useRef(new Set<string>());
  const { ready } = useSyncExternalStore(vaultStore.subscribe, vaultStore.getSnapshot, vaultStore.getServerSnapshot);

  const promptIds = bookmarks.filter((b) => b.type === "prompt").map((b) => b.id);
  const promptKey = [...promptIds].sort().join("\n");

  useEffect(() => {
    // 세션 쿠키는 있는데 회원 id를 아직 모르면 비회원으로 열지 않고 기다린다(시간이 지나면 비회원으로 연다).
    if (userId === null && hasSessionCookie()) vaultStore.awaitMember();
    else vaultStore.setUser(userId);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    void mergeLocalIntoAccount()
      .then((out) => {
        if (out.limited) {
          toast.show(`${VAULT_MESSAGES.limit} 넣지 못한 ${out.left}개는 이 브라우저에 남겨 뒀어요.`, { action: SEE_ALL });
        } else if (out.failed) {
          toast.show(MERGE_FAILED_MESSAGE, { action: SEE_ALL });
        }
      })
      .catch(() => toast.show(MERGE_FAILED_MESSAGE, { action: SEE_ALL }));
  }, [userId, toast]);

  useEffect(() => {
    if (promptKey === "") return;
    if (!userId && !ready) return; // 로그인 확인이 끝나 보관함이 열리면 다시 온다
    const key = `${userId ?? "guest"}:${promptKey}`;
    if (tried.current.has(key)) return;
    tried.current.add(key);
    const run = userId ? migrateBookmarksToAccount : migrateBookmarksToLocal;
    void run(promptKey.split("\n")).then((out: SyncOutcome) => {
      if (out.limited) toast.show(userId ? VAULT_MESSAGES.limit : GUEST_LIMIT_MESSAGE, { action: SEE_ALL });
    });
  }, [userId, promptKey, ready, toast]);

  return null;
}
