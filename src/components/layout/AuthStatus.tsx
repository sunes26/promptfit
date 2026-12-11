"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useAuthSession } from "./AuthSession";
import { UserMenu } from "./UserMenu";

/** 헤더 오른쪽: 로그인 전에는 로그인·회원가입, 로그인 뒤에는 닉네임 메뉴. 상태는 AuthSessionProvider가 브라우저에서 확인한다. */
export function AuthStatus() {
  const { member, logout } = useAuthSession();
  if (member) {
    return (
      <>
        <Link
          href="/me/prompts"
          aria-label="내 프롬프트"
          className="inline-flex size-11 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-bg-surface"
        >
          <Bookmark size={20} strokeWidth={1.75} aria-hidden="true" />
        </Link>
        <UserMenu nickname={member.nickname} isStaff={member.isStaff} onLogout={() => void logout()} />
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
