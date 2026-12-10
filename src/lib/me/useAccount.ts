"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { toAccount, type Account, type AccountState } from "./account";

/** supabase 클라이언트는 필요할 때만 내려받는다(공통 번들에서 제외). */
export async function loadBrowserClient(): Promise<SupabaseClient> {
  const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
  return createSupabaseBrowserClient();
}

async function readAccount(supabase: SupabaseClient): Promise<Account | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  // 닉네임 변경 시각 같은 설정 열은 본인만 읽도록 함수로 연다(0027).
  const { data: rows } = await supabase.rpc("my_profile_settings");
  const profile = Array.isArray(rows) && rows.length > 0 ? (rows[0] as { nickname: string; nickname_changed_at: string | null }) : null;
  return toAccount(data.user, profile);
}

export interface UseAccountResult {
  state: AccountState;
  /** 닉네임을 바꾼 뒤처럼 서버 값을 다시 읽는다. */
  reload: () => void;
  /** 닉네임을 바꾼 직후 화면만 먼저 바꾼다. */
  patch: (changes: Partial<Account>) => void;
}

/**
 * 지금 로그인한 사람의 계정 정보. 페이지는 정적으로 두고 브라우저에서만 확인한다.
 * Supabase 설정이 없거나 로그인하지 않았으면 guest.
 */
export function useAccount(): UseAccountResult {
  const [state, setState] = useState<AccountState>({ status: "loading" });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    // Supabase 설정이 없으면 계정이 있을 수 없다. 상태 변경은 항상 비동기 뒤에 한다.
    Promise.resolve()
      .then(() => (readSupabaseEnv() === null ? null : loadBrowserClient().then(readAccount)))
      .then((account) => {
        if (cancelled) return;
        setState(account ? { status: "member", account } : { status: "guest" });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "guest" });
      });
    return () => {
      cancelled = true;
    };
  }, [version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const patch = useCallback((changes: Partial<Account>) => {
    setState((prev) =>
      prev.status === "member" ? { status: "member", account: { ...prev.account, ...changes } } : prev,
    );
  }, []);

  return { state, reload, patch };
}
