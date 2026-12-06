import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Level } from "@/lib/content/schema";
import { IMAGES, type SiteImage } from "@/lib/images";
import { courseImage } from "./course-visual";

export interface NextCourseInfo {
  id: string;
  slug: string;
  title: string;
  summary: string;
  open: boolean;
  /** 추천 카드 그림을 고르는 데 쓴다. */
  level?: Level;
  /** 계획된 강의 수. 없으면 메타 줄에서 뺀다. */
  lessonCount?: number;
}

interface RecommendItem {
  href: string;
  eyebrow: string;
  title: string;
  meta: string;
  image: SiteImage;
}

function nextItem(next: NextCourseInfo): RecommendItem {
  const parts = [
    ...(next.lessonCount ? [`강의 ${next.lessonCount}개`] : []),
    next.open ? "무료" : "준비 중",
  ];
  return {
    href: `/courses/${next.slug}`,
    eyebrow: "다음 코스",
    title: next.title,
    meta: parts.join(" · "),
    image: next.level ? courseImage(next.level) : IMAGES.bannerStairs,
  };
}

const PROMPTS_ITEM: RecommendItem = {
  href: "/prompts",
  eyebrow: "바로 써 보기",
  title: "프롬프트 템플릿",
  meta: "복사해서 바로 쓰는 템플릿",
  image: IMAGES.photoOfficeLaptop,
};

const GUIDES_ITEM: RecommendItem = {
  href: "/guides",
  eyebrow: "도구 익히기",
  title: "AI 도구 가이드",
  meta: "ChatGPT·Claude 쓰는 법",
  image: IMAGES.checklist,
};

function RecommendCard({ item }: { item: RecommendItem }) {
  return (
    <li className="relative flex items-center gap-4 rounded-panel border border-border-default bg-bg-card p-4 shadow-card md:gap-5 md:p-5">
      <div className="relative size-20 shrink-0 overflow-hidden rounded-card bg-bg-surface md:size-24">
        <Image src={item.image.src} alt="" fill sizes="96px" className="object-cover" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-caption font-bold text-teal-strong">{item.eyebrow}</p>
        <h3 className="mt-1 text-h4 font-bold text-text-primary">
          <Link
            href={item.href}
            className="after:absolute after:inset-0 after:rounded-panel focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent"
          >
            {item.title}
          </Link>
        </h3>
        <p className="mt-1 text-caption text-text-secondary">{item.meta}</p>
      </div>
      <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-text-tertiary" />
    </li>
  );
}

/** 수료 화면 아래 "다음으로 추천해요"(시안 31:386). */
export function CompleteRecommend({ next }: { next?: NextCourseInfo }) {
  const items = next ? [nextItem(next), PROMPTS_ITEM] : [PROMPTS_ITEM, GUIDES_ITEM];
  return (
    <section aria-labelledby="recommend-title" className="mt-14 md:mt-20">
      <h2 id="recommend-title" className="text-h3 font-bold text-text-primary md:text-h2">
        다음으로 추천해요
      </h2>
      <ul className="mt-5 grid gap-4 md:mt-6 md:grid-cols-2 md:gap-6">
        {items.map((item) => (
          <RecommendCard key={item.href} item={item} />
        ))}
      </ul>
    </section>
  );
}
