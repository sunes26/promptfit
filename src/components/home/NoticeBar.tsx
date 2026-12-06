import Link from "next/link";
import { Container } from "@/components/layout/Container";

export interface Notice {
  href: string;
  text: string;
  /** YYYY-MM-DD */
  date: string;
}

/** 29:211 공지 한 줄. 가장 최근에 다시 확인한 가이드를 알린다(가짜 공지 없음). */
export function NoticeBar({ notice }: { notice: Notice | undefined }) {
  if (!notice) return null;
  return (
    <div className="hidden border-b border-border-default md:block">
      <Container className="flex items-center gap-4 py-2">
        <p className="text-label font-black leading-none text-text-primary">NOTICE</p>
        <Link href={notice.href} className="inline-flex min-h-11 min-w-0 items-center text-caption text-text-secondary hover:text-text-primary">
          <span className="truncate">{notice.text}</span>
        </Link>
        <time dateTime={notice.date} className="shrink-0 text-label text-text-tertiary">
          {notice.date.replaceAll("-", ".")}
        </time>
      </Container>
    </div>
  );
}
