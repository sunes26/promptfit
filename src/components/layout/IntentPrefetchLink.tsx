"use client";

import Link from "next/link";
import { useState, type ComponentProps, type FocusEvent, type PointerEvent } from "react";

type IntentPrefetchLinkProps = Omit<ComponentProps<typeof Link>, "prefetch"> & {
  /** true(기본)면 포인터를 올리거나 초점이 올 때까지 미리 받지 않는다. */
  deferPrefetch?: boolean;
};

/**
 * 크기가 큰 화면으로 가는 메뉴 링크용. 화면에 보이기만 해서는 미리 받지 않고,
 * 사용자가 누르려는 뜻(포인터 올림·키보드 초점)을 보이면 그때 기본 미리 받기(App Shell)를 켠다.
 * 문서(app/guides/prefetching.md "Hover-triggered prefetch")의 방식: partialPrefetching에서는 false → "auto".
 */
export function IntentPrefetchLink({
  deferPrefetch = true,
  onPointerEnter,
  onFocus,
  ...props
}: IntentPrefetchLinkProps) {
  const [intent, setIntent] = useState(false);

  function handlePointerEnter(event: PointerEvent<HTMLAnchorElement>): void {
    setIntent(true);
    onPointerEnter?.(event);
  }

  function handleFocus(event: FocusEvent<HTMLAnchorElement>): void {
    setIntent(true);
    onFocus?.(event);
  }

  const prefetch = deferPrefetch ? (intent ? "auto" : false) : undefined;
  return <Link {...props} prefetch={prefetch} onPointerEnter={handlePointerEnter} onFocus={handleFocus} />;
}
