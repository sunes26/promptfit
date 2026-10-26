import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { getGuides } from "@/lib/content";
import { guidePath } from "@/lib/content/guide-groups";

export const metadata: Metadata = {
  title: "없는 주소예요",
  robots: { index: false, follow: true },
};

const LINKS = [
  { href: "/", label: "홈" },
  { href: "/courses", label: "학습 코스" },
  { href: "/guides", label: "가이드" },
  { href: "/search", label: "검색" },
] as const;

export default function NotFound() {
  const guides = getGuides().slice(0, 3);
  return (
    <Container className="py-14 md:py-20">
      <p className="text-body-sm font-semibold text-text-tertiary">404</p>
      <h1 className="mt-2 text-h2 font-bold md:text-h1">없는 주소예요</h1>

      <div className="mt-10 max-w-[720px]">
        <div className="ml-auto w-fit max-w-full rounded-chat bg-bg-surface px-5 py-3.5">
          <p className="text-body">이 페이지 보여 줘</p>
          <p className="text-caption text-text-tertiary">입력한 주소</p>
        </div>

        <div className="mt-6 flex gap-3">
          <span aria-hidden="true" className="mt-3 size-2.5 shrink-0 rounded-full bg-accent" />
          <p className="text-body">
            찾을 수 없는 주소예요. 주소가 바뀌었거나 글이 내려갔어요. 아래에서 찾아볼까요?
          </p>
        </div>

        <nav aria-label="바로 가기" className="mt-6 flex flex-wrap gap-3 pl-5">
          {LINKS.map((l, i) => (
            <Button key={l.href} href={l.href} variant={i === 0 ? "primary" : "secondary"}>
              {l.label}
            </Button>
          ))}
        </nav>

        {guides.length > 0 ? (
          <section aria-labelledby="nf-guides" className="mt-10 pl-5">
            <h2 id="nf-guides" className="text-body-sm text-text-secondary">
              많이 보는 가이드
            </h2>
            <ul className="mt-2 border-t border-border-default">
              {guides.map((g) => (
                <li key={g.id} className="border-b border-border-default">
                  <Link
                    href={guidePath(g)}
                    className="link flex min-h-12 items-center gap-2.5 text-body"
                  >
                    <BookOpen aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-text-secondary" />
                    {g.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <p className="mt-8 pl-5 text-body-sm text-text-secondary">
          계속 안 되면 <Link href="/contact" className="link">문의하기</Link>에 주소를 알려 주세요.
        </p>
      </div>
    </Container>
  );
}
