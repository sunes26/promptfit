"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { UserMenu } from "./UserMenu";

interface Member {
  nickname: string;
}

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

/** 헤더 오른쪽: 로그인 전에는 로그인·회원가입, 로그인 뒤에는 닉네임 메뉴. 페이지는 정적으로 두고 브라우저에서만 확인한다. */
export function AuthStatus() {
  const [member, setMember] = useState<Member | null>(null);
  const [loggedOut, setLoggedOut] = useState(false);
  const pathname = usePathname();
  // 같은 탭에서 로그인한 뒤 클라이언트 이동으로 돌아와도 헤더가 바뀌도록, 경로가 바뀌어 다시 그려질 때마다 쿠키를 다시 본다.
  // (서버·하이드레이션 첫 그림은 항상 로그인 전 화면이라 정적 페이지와 어긋나지 않는다.)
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
    const apply = (user: { email?: string; user_metadata?: Record<string, unknown> } | null): void => {
      if (!cancelled) setMember(user ? { nickname: nicknameOf(user.user_metadata, user.email) } : null);
    };
    loadBrowserClient()
      .then((supabase) => {
        if (cancelled) return;
        supabase.auth.getUser().then(({ data }) => apply(data.user)).catch(() => apply(null));
        const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user ?? null));
        unsubscribe = () => data.subscription.unsubscribe();
      })
      .catch(() => apply(null));
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [hasSession]);

  // 세션이 없어졌으면 이전 사용자 정보는 보이지 않는다.
  if (hasSession && member) {
    const onLogout = async (): Promise<void> => {
      await (await loadBrowserClient()).auth.signOut();
      setMember(null);
      setLoggedOut(true);
    };
    return (
      <>
        <Link
          href="/me#bookmarks"
          aria-label="북마크"
          className="inline-flex size-11 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-bg-surface"
        >
          <Bookmark size={20} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <UserMenu nickname={member.nickname} onLogout={onLogout} />
      </>
    );
  }
  return (
    <>
      <Button href="/login" variant="secondary">
        로그인
      </Button>
      <Button href="/signup" variant="primary">
        회원가입
      </Button>
    </>
  );
}
