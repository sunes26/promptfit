import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { isSitePath } from "@/lib/vault/site-path";
import type { VaultItem } from "@/lib/vault/types";
import { monthDay } from "./format";

const SOURCE_KIND = {
  template: "프롬프트 템플릿",
  lesson: "강의 예시",
  board: "게시판 글",
} as const;


/** 원본 링크 카드. 직접 쓴 것이거나 원본 경로가 없으면 그리지 않는다. */
export function SourceCard({ item }: { item: Pick<VaultItem, "title" | "sourceType" | "sourceHref" | "createdAt"> }) {
  if (item.sourceType === "custom" || !item.sourceHref || !isSitePath(item.sourceHref)) return null;
  return (
    <section aria-label="원본" className="flex items-center justify-between gap-4 rounded-card bg-bg-surface p-5">
      <div className="min-w-0">
        <p className="text-label font-bold text-text-secondary">원본</p>
        <p className="mt-0.5 break-words text-body-sm font-bold text-text-primary">{item.title}</p>
        <p className="mt-0.5 text-label text-text-secondary">
          {SOURCE_KIND[item.sourceType]} · {monthDay(item.createdAt)}에 저장
        </p>
      </div>
      <Link
        href={item.sourceHref}
        className="inline-flex min-h-11 shrink-0 items-center gap-1 text-body-sm font-bold text-accent-strong hover:underline"
      >
        원본 보기
        <ArrowUpRight aria-hidden="true" size={16} />
      </Link>
    </section>
  );
}
