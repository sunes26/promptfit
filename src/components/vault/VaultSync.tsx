"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuthSession } from "@/components/layout/AuthSession";
import { useToast } from "@/components/ui/Toast";
import { useProgress } from "@/lib/progress";
import {
  mergeLocalIntoAccount,
  migrateBookmarksToAccount,
  migrateBookmarksToLocal,
  type SyncOutcome,
} from "@/lib/vault/sync";
import { clearLocalItems, readLocalItems } from "@/lib/vault/local-store";
import { hasSessionCookie } from "@/lib/vault/session-cookie";
import { GUEST_LIMIT_MESSAGE, VAULT_MESSAGES } from "@/lib/vault/types";
import { vaultStore } from "@/lib/vault/vault-store";
import { MergeConsentDialog } from "./MergeConsentDialog";

const SEE_ALL = { label: "보러 가기", href: "/me/prompts" } as const;

const MERGE_FAILED_MESSAGE = "이 브라우저의 프롬프트를 계정으로 옮기지 못했어요. 잠시 뒤 다시 시도해요.";

const MERGE_LATER_PREFIX = "promptfit:vault:merge-later:";
const CLEARED_MESSAGE = "이 브라우저의 프롬프트를 지웠어요.";

function readLater(userId: string): boolean {
  try {
    return window.sessionStorage.getItem(MERGE_LATER_PREFIX + userId) !== null;
  } catch {
    return false;
  }
}

function writeLater(userId: string): void {
  try {
    window.sessionStorage.setItem(MERGE_LATER_PREFIX + userId, "1");
  } catch {
    // 저장소를 쓸 수 없으면 이 화면을 다시 열 때까지만 다시 묻지 않는다(askedFor가 막는다).
  }
}

function clearLaterFlags(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key?.startsWith(MERGE_LATER_PREFIX)) keys.push(key);
    }
    keys.forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // 저장소를 쓸 수 없으면 지울 표시도 없다.
  }
}

/**
 * 보관함 상태를 로그인과 맞추고(회원/비회원), 로그인하면 이 브라우저 항목을 계정으로 옮길지 묻고,
 * 예전 프롬프트 북마크를 보관함으로 옮긴다. 옮기기 확인 창 말고는 그리는 것이 없다.
 */
export function VaultSync() {
  const { member } = useAuthSession();
  const toast = useToast();
  const { bookmarks } = useProgress();
  const userId = member?.id ?? null;
  const tried = useRef(new Set<string>());
  const { ready, userId: storeUserId } = useSyncExternalStore(
    vaultStore.subscribe,
    vaultStore.getSnapshot,
    vaultStore.getServerSnapshot,
  );
  const asked = useRef(new Set<string>());
  const prevUserId = useRef<string | null>(null);
  const [consent, setConsent] = useState<{ userId: string; count: number } | null>(null);
  const [merging, setMerging] = useState(false);

  const promptIds = bookmarks.filter((b) => b.type === "prompt").map((b) => b.id);
  const promptKey = [...promptIds].sort().join("\n");

  useEffect(() => {
    // 세션 쿠키는 있는데 회원 id를 아직 모르면 비회원으로 열지 않고 기다린다(시간이 지나면 비회원으로 연다).
    if (userId === null && hasSessionCookie()) vaultStore.awaitMember();
    else vaultStore.setUser(userId);
  }, [userId]);

  // 로그아웃하면 "나중에" 표시를 모두 지워 다음 로그인에 다시 묻는다.
  useEffect(() => {
    if (prevUserId.current !== null && userId === null) {
      clearLaterFlags();
      asked.current.clear();
      setConsent(null);
    }
    prevUserId.current = userId;
  }, [userId]);

  // 로그인하고 보관함이 열리면(회원 id가 맞는 상태) 한 번만 묻는다. 자동으로 옮기지 않는다.
  useEffect(() => {
    if (!userId || !ready || storeUserId !== userId) return;
    if (asked.current.has(userId)) return;
    asked.current.add(userId);
    if (readLater(userId)) return;
    const count = readLocalItems().length;
    // 효과 안에서 바로 상태를 바꾸지 않고 한 박자 뒤에 연다.
    if (count > 0) queueMicrotask(() => setConsent({ userId, count }));
  }, [userId, ready, storeUserId]);

  const closeConsent = useCallback((id: string) => {
    writeLater(id);
    setConsent(null);
  }, []);

  const mergeNow = useCallback(
    async (id: string) => {
      setMerging(true);
      try {
        const out = await mergeLocalIntoAccount();
        if (out.limited) {
          toast.show(`${VAULT_MESSAGES.limit} 넣지 못한 ${out.left}개는 이 브라우저에 남겨 뒀어요.`, { action: SEE_ALL });
        } else if (out.failed) {
          toast.show(MERGE_FAILED_MESSAGE, { action: SEE_ALL });
        }
      } catch {
        toast.show(MERGE_FAILED_MESSAGE, { action: SEE_ALL });
      } finally {
        setMerging(false);
        closeConsent(id);
        await vaultStore.refresh();
      }
    },
    [toast, closeConsent],
  );

  const clearNow = useCallback(
    (id: string) => {
      clearLocalItems();
      vaultStore.refreshPending();
      closeConsent(id);
      toast.show(CLEARED_MESSAGE);
    },
    [toast, closeConsent],
  );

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

  return (
    <MergeConsentDialog
      open={consent !== null}
      count={consent?.count ?? 0}
      pending={merging}
      onMerge={() => consent && void mergeNow(consent.userId)}
      onClear={() => consent && clearNow(consent.userId)}
      onLater={() => consent && closeConsent(consent.userId)}
    />
  );
}
