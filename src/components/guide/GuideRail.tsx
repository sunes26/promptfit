import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { guidePath, type GuideGroupId } from "@/lib/content/guide-groups";

export interface GuideSibling {
  group: GuideGroupId;
  slug: string;
  title: string;
}

export interface GuideSiblingNavProps {
  groupLabel: string;
  siblings: readonly GuideSibling[];
  currentSlug: string;
}

/** 같은 묶음의 다른 가이드. 오른쪽 칸 목차 아래에 둔다. */
export function GuideSiblingNav({ groupLabel, siblings, currentSlug }: GuideSiblingNavProps) {
  if (siblings.length < 2) return null;
  return (
    <nav aria-label={`${groupLabel} 가이드 목록`} className="text-caption">
      <p className="mb-2 font-bold text-text-tertiary">{groupLabel} 가이드</p>
      <ol>
        {siblings.map((g) => {
          const current = g.slug === currentSlug;
          return (
            <li key={g.slug}>
              <Link
                href={guidePath(g)}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center py-2 leading-snug",
                  current ? "font-bold text-accent-strong" : "text-text-secondary hover:text-text-primary",
                )}
              >
                {g.title}
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** 시안 33:264 "다음 단계" 틸 카드. */
export function GuideNextStep() {
  return (
    <Link
      href="/courses/beginner"
      className="group block rounded-[16px] bg-bg-mint p-5 transition-colors hover:bg-teal-weak"
    >
      <span className="block text-caption font-bold leading-none text-teal-strong">다음 단계</span>
      <span className="mt-2 flex items-start gap-2 text-body-sm font-medium leading-[1.6] text-text-primary">
        <span className="flex-1">초급 코스에서 질문을 잘 쓰는 법을 배워 보세요.</span>
        <ArrowRight
          aria-hidden="true"
          strokeWidth={1.75}
          className="mt-1 size-4 shrink-0 text-teal-strong transition-transform group-hover:translate-x-0.5"
        />
      </span>
    </Link>
  );
}
