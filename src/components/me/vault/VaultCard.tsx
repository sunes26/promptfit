"use client";

import Link from "next/link";
import { Copy } from "lucide-react";
import type { VaultItem } from "@/lib/vault/types";
import { cardMeta } from "./format";

export interface VaultCardProps {
  item: VaultItem;
  now: Date;
  onCopy: (item: VaultItem) => void;
}

/** 카드 전체가 상세 링크이고, 복사 버튼만 따로 눌린다. 본문은 글자 그대로(텍스트 노드) 한 줄만 보인다. */
export function VaultCard({ item, now, onCopy }: VaultCardProps) {
  return (
    <li className="relative flex min-w-0 flex-col gap-2 rounded-card border border-border-default bg-bg-card p-5 transition-colors focus-within:border-accent hover:border-border-strong">
      <div className="flex items-start justify-between gap-3">
        <h3 className="min-w-0 break-words text-h4 font-bold text-text-primary">
          <Link
            href={`/me/prompts/${item.id}`}
            className="after:absolute after:inset-0 after:rounded-card after:content-[''] focus-visible:after:outline-2 focus-visible:after:outline-accent"
          >
            {item.title}
          </Link>
        </h3>
        <button
          type="button"
          onClick={() => onCopy(item)}
          aria-label={`${item.title} 완성본 복사`}
          className="relative z-10 -mr-2 -mt-2 grid size-11 shrink-0 place-items-center rounded-control text-text-secondary transition-colors hover:bg-bg-surface hover:text-text-primary"
        >
          <Copy aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
        </button>
      </div>
      <p className="truncate text-body-sm text-text-secondary">{item.body}</p>
      <p className="text-label text-text-secondary">{cardMeta(item, now)}</p>
    </li>
  );
}
