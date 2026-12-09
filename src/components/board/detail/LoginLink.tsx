"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { loginHref } from "@/lib/board/login-href";

/** 로그인 화면으로 가는 링크. 로그인하면 지금 보던 글로 돌아온다. */
export function LoginLink({ children = "로그인하기" }: { children?: string }) {
  const pathname = usePathname();
  return (
    <Link href={loginHref(pathname)} className="font-bold text-accent-strong underline underline-offset-4">
      {children}
    </Link>
  );
}
