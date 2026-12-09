"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isStaffWhoAmI } from "@/lib/admin/whoami";
import { readSupabaseEnv } from "@/lib/supabase/env";

export interface Member {
  id: string;
  nickname: string;
  /** 운영자(moderator/admin)+이메일 인증일 때만 true. 첫 그림·서버·확인 실패·로그아웃 뒤에는 항상 false. */
  isStaff: boolean;
}

interface AuthSessionValue {
  member: Member | null;
  logout: () => Promise<void>;
}

const SIGNED_OUT: AuthSessionValue = { member: null, logout: async () => undefined };
const AuthSessionContext = createContext<AuthSessionValue>(SIGNED_OUT);

export function useAuthSession(): AuthSessionValue {
  return useContext(AuthSessionContext);
}

type AuthUser = { id?: string; email?: string; user_metadata?: Record<string, unknown> };
type BrowserClient = Awaited<ReturnType<typeof loadBrowserClient>>;

function nicknameOf(meta: Record<string, unknown> | undefined, email: string | undefined): string {
  const pick = (k: string): string | null => (typeof meta?.[k] === "string" && (meta[k] as string).trim() ? (meta[k] as string).trim() : null);
  return pick("nickname") ?? pick("name") ?? pick("full_name") ?? email?.split("@")[0] ?? "프롬프터님";
}

/** Supabase 세션 쿠키(sb-<프로젝트>-auth-token, 길면 .0 .1 조각)가 있는지. 없으면 로그인 전이라 supabase 코드를 받을 이유가 없다. */
function hasSessionCookie(): boolean {
  return /(?:^|;\s*)sb-[^=;]*-auth-token(?:\.\d+)?=/.test(document.cookie);
}

const noopSubscribe = (): (() => void) => () => undefined;
const readHasSession = (): boolean => readSupabaseEnv() !== null && hasSessionCookie();
const serverHasSession = (): boolean => false;

/** supabase 클라이언트는 세션이 있을 때만 내려받는다(공통 번들에서 제외). */
async function loadBrowserClient() {
  const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
  return createSupabaseBrowserClient();
}

/** 운영자 여부. 어떤 실패(오류·형식 불일치·예외)도 false. */
async function checkStaff(supabase: BrowserClient, userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("admin_whoami");
    return !error && isStaffWhoAmI(data, userId);
  } catch {
    return false;
  }
}

/**
 * 로그인 상태를 한 곳에서 확인해 머리줄(큰 화면 메뉴)과 모바일 메뉴가 함께 쓴다.
 * 서버·하이드레이션 첫 그림은 항상 로그인 전이라 정적 페이지와 어긋나지 않는다.
 */
export function AuthSessionProvider({ children }: { children: ReactNode }) {
  const [member, setMember] = useState<Member | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const pathname = usePathname();
  // 같은 탭에서 로그인한 뒤 클라이언트 이동으로 돌아와도 바뀌도록, 경로가 바뀌어 다시 그려질 때마다 쿠키를 다시 본다.
  const cookieSession = useSyncExternalStore(noopSubscribe, readHasSession, serverHasSession);
  const [seenPath, setSeenPath] = useState(pathname);
  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setLoggedOut(false);
  }
  const hasSession = cookieSession && !loggedOut;

  useEffect(() => {
    if (!hasSession) return;
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    let staffCheckedFor: string | null = null;

    const apply = (supabase: BrowserClient, user: AuthUser | null): void => {
      if (cancelled) return;
      if (!user) {
        staffCheckedFor = null;
        setMember(null);
        return;
      }
      const id = typeof user.id === "string" ? user.id : "";
      const nickname = nicknameOf(user.user_metadata, user.email);
      // 같은 사용자의 토큰 갱신에는 운영자 표시를 그대로 둔다(깜빡임 방지). 사용자가 바뀌면 false로 시작한다.
      setMember((prev) => (prev && prev.id === id ? { ...prev, nickname } : { id, nickname, isStaff: false }));
      if (staffCheckedFor === id) return;
      staffCheckedFor = id;
      void checkStaff(supabase, id).then((isStaff) => {
        if (cancelled || staffCheckedFor !== id) return;
        setMember((prev) => (prev && prev.id === id ? { ...prev, isStaff } : prev));
      });
    };

    loadBrowserClient()
      .then((supabase) => {
        if (cancelled) return;
        supabase.auth
          .getUser()
          .then(({ data }) => apply(supabase, data.user))
          .catch(() => apply(supabase, null));
        const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(supabase, session?.user ?? null));
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => {
        if (!cancelled) setMember(null);
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [hasSession]);

  const logout = async (): Promise<void> => {
    await (await loadBrowserClient()).auth.signOut();
    setMember(null);
    setLoggedOut(true);
  };

  // 세션이 없어졌으면 이전 사용자 정보(운영자 표시 포함)는 보이지 않는다.
  const value: AuthSessionValue = hasSession && member ? { member, logout } : { member: null, logout };
  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}
