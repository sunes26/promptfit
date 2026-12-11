"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import type { VaultItem } from "@/lib/vault/types";
import { useVault } from "@/lib/vault/use-vault";
import { DetailNotFound, DetailSkeleton } from "./DetailStates";
import { LoadError } from "./VaultNotices";
import { VaultEditor } from "./VaultEditor";

export const NEW_ID = "new";

/** 찾은 항목을 기억해 둔다. 지운 직후 저장소에서 사라져도 이동하기 전까지 화면이 '없음'으로 바뀌지 않게 한다. */
function useRemembered(found: VaultItem | null): VaultItem | null {
  const [remembered, setRemembered] = useState<VaultItem | null>(found);
  if (found !== null && found !== remembered) setRemembered(found);
  return found ?? remembered;
}

/**
 * /me/prompts/[id] 화면. 정적 껍데기에서 주소의 id를 브라우저가 읽는다.
 * id가 "new"면 빈 상태로 열어 직접 쓰고, 그 밖에는 보관함에서 찾아 편집한다.
 */
export function VaultDetail() {
  const params = useParams<{ id?: string | string[] }>();
  const raw = params?.id;
  const routeId = typeof raw === "string" ? raw : "";
  const vault = useVault();
  const item = useRemembered(routeId === NEW_ID ? null : vault.getById(routeId));

  if (!vault.ready) return <DetailSkeleton />;
  if (routeId !== NEW_ID && item === null) {
    return vault.error && vault.items.length === 0 ? <LoadError onRetry={vault.refresh} /> : <DetailNotFound />;
  }
  // 같은 key를 써서, 새 프롬프트가 만들어져 주소가 바뀌어도 입력 중인 편집칸이 그대로 이어진다.
  return <VaultEditor key="editor" item={item} />;
}
