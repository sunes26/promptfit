"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { UserMenu } from "./UserMenu";

interface Member {
  nickname: string;
}

function nicknameOf(meta: Record<string, unknown> | undefined, email: string | undefined): string {
  const pick = (k: string): string | null => (typeof meta?.[k] === "string" && (meta[k] as string).trim() ? (meta[k] as string).trim() : null);
  return pick("nickname") ?? pick("name") ?? pick("full_name") ?? email?.split("@")[0] ?? "프롬프터님";
}

/** 헤더 오른쪽: 로그인 전에는 로그인·회원가입, 로그인 뒤에는 닉네임 메뉴. 페이지는 정적으로 두고 브라우저에서만 확인한다. */
export function AuthStatus() {
  const [member, setMember] = useState<Member | null>(null);

  useEffect(() => {
    if (!readSupabaseEnv()) return;
    const supabase = createSupabaseBrowserClient();
    const apply = (user: { email?: string; user_metadata?: Record<string, unknown> } | null): void => {
      setMember(user ? { nickname: nicknameOf(user.user_metadata, user.email) } : null);
    };
    supabase.auth.getUser().then(({ data }) => apply(data.user)).catch(() => apply(null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => apply(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  if (member) {
    const onLogout = async (): Promise<void> => {
      await createSupabaseBrowserClient().auth.signOut();
      setMember(null);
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
