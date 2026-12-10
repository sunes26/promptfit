"use client";

import { RouteError } from "@/components/site/RouteError";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <RouteError
      error={error}
      retry={retry}
      area="admin"
      title="관리자 화면을 불러오지 못했어요"
      description="데이터를 가져오는 중에 오류가 났어요. 다시 시도해 보세요."
      homeHref="/admin"
      homeLabel="관리자 홈으로"
    />
  );
}
