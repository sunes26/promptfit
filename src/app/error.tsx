"use client";

import { RouteError } from "@/components/site/RouteError";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <RouteError
      error={error}
      retry={retry}
      area="app"
      title="잠시 문제가 생겼어요"
      description="화면을 불러오는 중에 오류가 났어요. 잠시 뒤에 다시 시도해 보세요. 계속되면 홈에서 다시 시작해 주세요."
    />
  );
}
