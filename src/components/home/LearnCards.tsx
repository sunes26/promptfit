import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/components/ui/cn";
import { IMAGES, type SiteImage } from "@/lib/images";

export interface CourseFacts {
  lessons: number;
  quizzes: number;
  minutes: number;
}

interface Props {
  course: CourseFacts | undefined;
  promptCount: number;
  courseHref: string;
  quizHref: string;
}

interface CardTone {
  /** 데스크톱 카드 바탕(그림이 덮지만 로딩 전에 보이는 색) */
  bg: string;
  label: string;
  pill: string;
}

/** 보라 카드. pill은 흰 글자 대비 AA(≈5:1)인 lavender-button 토큰. */
const LAVENDER: CardTone = { bg: "md:bg-bg-lavender", label: "text-lavender-strong", pill: "bg-lavender-button" };
const MINT: CardTone = { bg: "md:bg-bg-mint", label: "text-teal-strong", pill: "bg-teal-strong" };

/** 세 카드 모두 데스크톱 첫 화면에 들어오므로 eager. 가장 큰 첫 카드(LCP)만 우선순위를 높인다. */
function CardArt({
  image,
  position,
  wide,
  lcp,
}: {
  image: SiteImage;
  position: string;
  wide?: boolean;
  lcp?: boolean;
}) {
  return (
    <span className="relative size-[76px] shrink-0 overflow-hidden rounded-control md:absolute md:inset-0 md:size-auto md:rounded-none">
      <Image
        src={image.src}
        alt=""
        fill
        loading="eager"
        fetchPriority={lcp ? "high" : undefined}
        sizes={wide ? "(min-width: 1024px) 616px, (min-width: 768px) 100vw, 76px" : "(min-width: 768px) 320px, 76px"}
        className={cn("object-cover", position)}
      />
    </span>
  );
}

const CARD =
  "relative flex items-center gap-4 overflow-hidden rounded-card bg-bg-card p-4 shadow-card md:h-[330px] md:flex-col md:items-start md:gap-0 md:rounded-image md:shadow-none";

function CourseCard({ course, href }: { course: CourseFacts; href: string }) {
  return (
    <Link href={href} className={cn(CARD, "md:bg-accent md:px-11 md:py-10")}>
      <CardArt image={IMAGES.bannerStairs} position="object-[85%_50%]" wide lcp />
      {/* 좁은 데스크톱(lg 1024 언저리)에서 글자가 계단 그림에 닿아도 흰 글자 대비를 지키도록 왼쪽을 파랑으로 덮는다 */}
      <span
        aria-hidden="true"
        className="absolute inset-0 hidden bg-linear-to-r from-accent via-accent/85 to-transparent md:block"
      />
      <div className="relative min-w-0 md:max-w-[62%]">
        <span className="hidden md:block">
          <Badge variant="new">NEW</Badge>
        </span>
        <h3 className="text-h4 font-bold md:mt-3.5 md:text-[2.125rem] md:leading-[1.28] md:tracking-[-0.03em] md:text-text-inverse lg:text-[1.75rem] xl:text-[2.125rem]">
          <span className="hidden md:inline">처음 쓰는 AI</span>
          <br className="hidden md:block" />
          초급 코스 {course.lessons}강이 열렸어요
        </h3>
        <p className="mt-1 text-body-sm text-text-secondary md:hidden">
          레슨 {course.lessons}개 · 퀴즈 {course.quizzes}문항 · 약 {course.minutes}분
        </p>
        <dl className="mt-3.5 hidden gap-y-1.5 text-caption leading-[1.3] md:grid md:grid-cols-[34px_1fr] md:gap-x-4">
          <dt className="font-bold text-text-inverse">대상</dt>
          <dd className="text-text-inverse">AI를 처음 쓰는 누구나</dd>
          <dt className="font-bold text-text-inverse">방식</dt>
          <dd className="text-text-inverse">
            짧은 레슨 {course.lessons}개와 퀴즈 {course.quizzes}문항
          </dd>
          <dt className="font-bold text-text-inverse">비용</dt>
          <dd className="text-text-inverse">무료</dd>
        </dl>
      </div>
    </Link>
  );
}

interface SmallCardProps {
  href: string;
  tone: CardTone;
  label: string;
  title: readonly [string, string];
  summary: string;
  action: string;
  image: SiteImage;
}

function SmallCard({ href, tone, label, title, summary, action, image }: SmallCardProps) {
  return (
    <Link href={href} className={cn(CARD, tone.bg, "md:px-7 md:py-[30px]")}>
      <CardArt image={image} position="object-center" />
      <div className="relative min-w-0">
        <p className={cn("hidden text-label font-bold leading-none md:block", tone.label)}>{label}</p>
        <h3 className="text-h4 font-bold md:mt-2.5 md:text-h3 md:leading-[1.38]">
          {title[0]}
          <br className="hidden md:block" /> {title[1]}
        </h3>
        <p className="mt-1 text-body-sm text-text-secondary md:hidden">{summary}</p>
        <span
          className={cn(
            "mt-2.5 hidden items-center gap-1.5 rounded-full px-4 py-2.5 text-label font-bold leading-none text-text-inverse md:inline-flex",
            tone.pill,
          )}
        >
          {action}
          <ArrowRight aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}

/** 29:182 코스·템플릿·퀴즈 카드. 모바일(35:3)에서는 "이렇게 배워요" 목록이 된다. */
export function LearnCards({ course, promptCount, courseHref, quizHref }: Props) {
  return (
    <section aria-labelledby="learn-title" className="bg-bg-surface py-10 md:bg-transparent md:py-0">
      <Container>
        <h2 id="learn-title" className="text-h3 font-bold md:sr-only">
          이렇게 배워요
        </h2>
        <ul className="mt-4 grid gap-4 md:mt-0 md:grid-cols-2 md:gap-5 lg:grid-cols-[2fr_1fr_1fr]">
          {course ? (
            <li className="md:col-span-2 lg:col-span-1">
              <CourseCard course={course} href={courseHref} />
            </li>
          ) : null}
          <li>
            <SmallCard
              href="/prompts"
              tone={LAVENDER}
              label="템플릿"
              title={["빈칸만 채우면 되는", `프롬프트 ${promptCount}개`]}
              summary="빈칸만 채우면 완성돼요."
              action="둘러보기"
              image={IMAGES.chatBubbles}
            />
          </li>
          <li>
            <SmallCard
              href={quizHref}
              tone={MINT}
              label="퀴즈"
              title={["내 질문은 어떨까?", "퀴즈로 확인해요"]}
              summary="틀린 이유까지 알려 드려요."
              action="풀어보기"
              image={IMAGES.checklist}
            />
          </li>
        </ul>
      </Container>
    </section>
  );
}
