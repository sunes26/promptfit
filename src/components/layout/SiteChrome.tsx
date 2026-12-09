"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

/** 관리자 영역(/admin, /admin/…)인지. `/administrator` 같은 다른 경로는 해당하지 않는다. */
export function isAdminPath(pathname: string | null): boolean {
  return pathname === "/admin" || (pathname?.startsWith("/admin/") ?? false);
}

/**
 * 사이트 공통 틀(헤더·푸터·하단 탭)을 관리자 영역에서는 그리지 않는다.
 * 관리자 화면은 자체 사이드바·상단 바를 쓰므로 공개 사이트의 내비게이션이 겹치면 안 된다.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return isAdminPath(pathname) ? null : <>{children}</>;
}
