import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { DetailSkeleton } from "@/components/me/vault/DetailStates";
import { VaultDetail } from "@/components/me/vault/VaultDetail";

export const metadata: Metadata = {
  title: "내 프롬프트",
  robots: { index: false, follow: false },
};

/**
 * 주소의 id를 미리 알 수 없는 동적 경로다. 머리줄의 usePathname 같은 값이 껍데기에 섞이므로
 * 미리 그리지 않고 요청 때 그린다(내용은 어차피 브라우저에서만 채운다).
 */
export const instant = false;

/**
 * 껍데기. 보관함 내용(본문·메모)은 서버에서 읽지 않고, 주소의 id도 브라우저에서 읽는다.
 * id가 "new"면 직접 쓰는 빈 화면이다.
 */
export default async function MePromptDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await params;
  await io();
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <VaultDetail />
    </Suspense>
  );
}
