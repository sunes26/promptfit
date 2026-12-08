import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { IMAGES } from "@/lib/images";

interface Props {
  firstLessonHref: string;
  /** 위쪽 알약 배지(실제 개수로 만든 문구) */
  badge: string;
}

/** 29:166(데스크톱)·35:3(모바일) 히어로. */
export function Hero({ firstLessonHref, badge }: Props) {
  const art = IMAGES.guideCharacter;
  return (
    <section aria-labelledby="home-title" className="pb-10 pt-6 md:pb-5 md:pt-7">
      <Container className="grid items-center gap-6 md:grid-cols-[1fr_auto] md:gap-[30px]">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent-badge px-3 py-[7px] text-label font-bold leading-none text-accent-strong">
            <span aria-hidden="true" className="size-[7px] rounded-full bg-accent" />
            {badge}
          </p>
          <h1
            id="home-title"
            className="mt-[18px] text-[2rem] font-bold leading-[1.25] tracking-[-0.03em] md:text-[2.75rem] xl:text-display xl:leading-[1.15]"
          >
            AI에게 말 거는 법,
            <br />
            써 보면서 배워요
          </h1>
          <p className="mt-[18px] max-w-[34rem] text-body-sm leading-[1.7] text-text-secondary md:text-body">
            ChatGPT, Claude, Gemini를 처음 쓰는 분을 위한 짧은 레슨과 복사해서 쓰는 템플릿이에요. 모두 무료예요.
          </p>
          <div className="mt-6 hidden flex-wrap gap-2.5 md:flex">
            <Button href={firstLessonHref} size="lg">
              첫 레슨 시작
            </Button>
            <Button href="/prompts" variant="secondary" size="lg">
              템플릿 둘러보기
            </Button>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[350px] md:mx-0 md:w-[260px] lg:w-[300px]">
          <div className="relative aspect-[350/260] overflow-hidden rounded-[24px] md:aspect-square md:rounded-[40px]">
            <Image
              src={art.src}
              alt=""
              fill
              loading="eager"
              fetchPriority="high"
              sizes="(min-width: 1024px) 300px, (min-width: 768px) 260px, 350px"
              className="object-cover object-top"
            />
          </div>
          <div className="absolute -left-[150px] top-10 hidden rounded-[16px] bg-bg-card px-[18px] py-3.5 shadow-[0_8px_24px_rgb(0_0_0/0.12)] lg:block">
            <p className="text-[0.875rem] font-bold leading-[1.2]">처음이세요?</p>
            <p className="mt-1 text-label leading-[1.2] text-text-secondary">빈칸 하나부터 시작해요</p>
          </div>
        </div>

        <Button href={firstLessonHref} size="lg" className="w-full md:hidden">
          첫 레슨 시작하기
        </Button>
      </Container>
    </section>
  );
}
