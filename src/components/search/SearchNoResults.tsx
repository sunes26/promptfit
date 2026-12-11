import Link from "next/link";
import { PencilLine } from "lucide-react";
import type { ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { BOARD_WRITE_PATH } from "@/lib/board/constants";
import { directionParticle } from "@/lib/search/josa";
import { POPULAR_SEARCHES, searchHref } from "@/lib/search/popular";
import { DidYouMean } from "./DidYouMean";
import { SearchMoreHelp } from "./SearchMoreHelp";
import { SearchTermLinks } from "./SearchTermLinks";

const BROWSE = [
  { href: "/courses/beginner", label: "초급 코스" },
  { href: "/guides", label: "AI 도구 가이드" },
  { href: "/prompts", label: "프롬프트 템플릿" },
] as const;

export interface SearchNoResultsProps {
  query: string;
  suggestions: readonly string[];
  /** 첫 번째 추천어로 찾으면 나오는 결과 수 */
  suggestionCount: number;
  /** 게시판도 찾아봤는데 0개일 때만 true → 3단계 "게시판에 물어보기"를 보여 준다(게시판을 못 쓰면 false) */
  askBoard?: boolean;
}

interface StepProps {
  n: number;
  title: string;
  text: string;
  children?: ReactNode;
}

function Step({ n, title, text, children }: StepProps) {
  return (
    <li className="flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
      <div className="flex gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-accent text-label font-semibold text-accent"
        >
          {n}
        </span>
        <div>
          <p className="text-body-sm font-semibold text-text-primary">{title}</p>
          <p className="mt-0.5 text-caption text-text-secondary">{text}</p>
        </div>
      </div>
      {children ? <div className="shrink-0 pl-9 md:pl-0">{children}</div> : null}
    </li>
  );
}

/** 결과 0개 화면: 오타 추천, 해 볼 일, 많이 찾는 말. */
export function SearchNoResults({ query, suggestions, suggestionCount, askBoard = false }: SearchNoResultsProps) {
  const first = suggestions[0];
  return (
    <div className="mt-6">
      <h2 className="text-h4 font-bold text-text-primary">
        검색어 &apos;{query}&apos; <span aria-hidden="true">·</span> 0개
      </h2>
      <DidYouMean query={query} suggestions={suggestions} />

      <h3 className="mt-8 text-h4 font-semibold text-text-primary">이렇게 해 보세요</h3>
      <ol className="mt-2 divide-y divide-border-default">
        <Step
          n={1}
          title="철자 확인하기"
          text={first ? `"${query}"이 아니라 "${first}"일 수 있어요. 맞춤법과 띄어쓰기를 확인해요.` : "맞춤법과 띄어쓰기를 확인해요."}
        >
          {first ? (
            <Link href={searchHref(first)} prefetch={false} replace scroll={false} className={buttonClasses("primary", "md", false)}>
              &apos;{first}&apos;{directionParticle(first)} 찾기 ({suggestionCount}개)
            </Link>
          ) : null}
        </Step>
        <Step n={2} title="다른 말로 찾기" text={'더 짧거나 비슷한 말로 찾아요. 예: "회의록 요약" 대신 "회의".'}>
          <ul className="flex flex-wrap gap-x-4">
            {BROWSE.map((b) => (
              <li key={b.href}>
                <Link href={b.href} prefetch={false} className="link inline-flex min-h-11 items-center text-body-sm">
                  {b.label}
                </Link>
              </li>
            ))}
          </ul>
        </Step>
        {askBoard ? (
          <Step n={3} title="게시판에 물어보기" text="게시판 글에도 없었어요. 질문을 남기면 써 본 사람들이 답해 줘요.">
            <Link href={BOARD_WRITE_PATH} prefetch={false} className={buttonClasses("primary", "md", false)}>
              <PencilLine aria-hidden="true" strokeWidth={1.75} className="size-4" />
              게시판에 질문하기
            </Link>
          </Step>
        ) : null}
      </ol>

      <section aria-labelledby="popular-help" className="mt-6 border-t border-border-default pt-6">
        <h3 id="popular-help" className="text-body-sm font-semibold text-text-primary">
          많이 찾는 말
        </h3>
        <SearchTermLinks terms={POPULAR_SEARCHES} />
      </section>
      <SearchMoreHelp />
    </div>
  );
}
