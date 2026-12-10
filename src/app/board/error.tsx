"use client";

import { RouteError } from "@/components/site/RouteError";

export default function BoardError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <RouteError
      error={error}
      retry={retry}
      area="board"
      title="게시판을 불러오지 못했어요"
      description="일시적인 문제일 수 있어요. 잠시 뒤에 다시 시도해 보세요."
      homeHref="/board"
      homeLabel="게시판 처음으로"
    />
  );
}
