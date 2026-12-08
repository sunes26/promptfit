import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { getPrompts } from "@/lib/content";
import { IMAGES } from "@/lib/images";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "없는 주소예요";

// Next가 404 응답에 `noindex` 태그를 직접 넣는다(node_modules/next/dist/docs/app/api-reference/file-conventions/not-found.md).
// 루트 레이아웃의 robots(index, follow)가 그대로 남으면 태그끼리 어긋나므로, 같은 `noindex`만 맞춰 둔다(follow는 쓰지 않는다).
export const metadata: Metadata = {
  title: TITLE,
  robots: { index: false },
  ...pageOpenGraph({ path: "/", title: TITLE, description: "찾는 주소가 없거나 옮겨졌어요. 프롬프트 템플릿이나 학습 코스로 이어서 가 보세요." }),
};

/** 시안 29:402의 추천 순서(사과 메일·엑셀 수식·회의록·한 장 보고서). 없는 슬러그는 건너뛴다. */
const SUGGESTED_PROMPTS = ["apology-email", "excel-formula", "meeting-minutes", "report-one-page"] as const;

const pillClass =
  "inline-flex min-h-11 items-center rounded-full border border-border-strong bg-bg-card px-4 text-caption font-medium text-text-secondary hover:border-text-tertiary hover:text-text-primary";

export default function NotFound() {
  const prompts = getPrompts();
  const suggestions = SUGGESTED_PROMPTS.flatMap((slug) => {
    const p = prompts.find((x) => x.slug === slug);
    return p ? [{ href: `/prompts/${p.slug}`, label: p.title }] : [];
  });
  const art = IMAGES.questionBubble;

  return (
    <Container className="flex flex-col items-center py-12 text-center md:py-20">
      <Image
        src={art.src}
        alt=""
        width={art.width}
        height={art.height}
        sizes="(min-width: 768px) 280px, 180px"
        className="size-[180px] rounded-[24px] object-cover md:size-[280px]"
      />
      <p className="mt-5 text-body-sm font-black leading-none text-accent-strong">404</p>
      <h1 className="mt-5 text-[1.5rem] font-bold leading-[1.3] tracking-[-0.03em] md:text-h1">찾는 페이지가 없어요</h1>
      <p className="mt-4 text-body-sm leading-[1.7] text-text-secondary md:mt-5 md:text-body">
        주소가 바뀌었거나 사라졌을 수 있어요.
        <br className="hidden md:block" /> 아래에서 필요한 곳으로 이동해 보세요.
      </p>

      <nav aria-label="바로 가기" className="mt-6 flex flex-wrap justify-center gap-2.5 md:mt-7">
        <Button href="/" size="lg">
          홈으로 가기
        </Button>
        <span className="hidden md:inline-flex">
          <Button href="/search" variant="secondary" size="lg">
            템플릿 검색
          </Button>
        </span>
      </nav>

      {suggestions.length > 0 ? (
        <section aria-labelledby="nf-suggest" className="mt-11 hidden flex-col items-center gap-3 md:flex">
          <h2 id="nf-suggest" className="text-caption font-bold leading-none text-text-secondary">
            이런 페이지는 어때요?
          </h2>
          <ul className="flex flex-wrap justify-center gap-2">
            {suggestions.map((s) => (
              <li key={s.href}>
                <Link href={s.href} className={pillClass}>
                  {s.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/courses/beginner" className={pillClass}>
                초급 코스
              </Link>
            </li>
          </ul>
        </section>
      ) : null}
    </Container>
  );
}
