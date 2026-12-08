import Image from "next/image";
import { Container } from "@/components/layout/Container";
import { IMAGES } from "@/lib/images";

interface Feature {
  title: string;
  lines: readonly [string, string];
}

/** icon-strip-b의 그림 4개 순서와 같다(연필·문서·돋보기·클립보드). */
const FEATURES: readonly Feature[] = [
  { title: "질문 연습형", lines: ["직접 써 보며", "질문하는 감각을 익혀요"] },
  { title: "빈칸 채움형", lines: ["내 상황만 적으면", "프롬프트가 완성돼요"] },
  { title: "오류 점검형", lines: ["틀린 이유까지", "퀴즈로 알려 줘요"] },
  { title: "복사 활용형", lines: ["ChatGPT, Claude, Gemini", "어디든 붙여 넣어요"] },
];

/** 칸 위치. Tailwind가 찾을 수 있게 클래스 전체를 적어 둔다. */
const OFFSET = ["left-0", "-left-full", "-left-[200%]", "-left-[300%]"] as const;

/**
 * 아이콘 띠(960×320, 3:1)에서 index번째 칸(1/4)만 보이게 잘라 낸다.
 * 그림은 480×160(3:1 그대로)으로 그리고, 가운데 부분 96px만 보이게 위로 올린다.
 */
function StripIcon({ index }: { index: number }) {
  const strip = IMAGES.iconStripB;
  return (
    <span aria-hidden="true" className="relative block h-24 w-[120px] overflow-hidden">
      <Image
        src={strip.src}
        alt=""
        width={strip.width}
        height={strip.height}
        sizes="480px"
        className={`absolute top-[-33.33%] h-[166.67%] w-[400%] max-w-none ${OFFSET[index] ?? "left-0"}`}
      />
    </span>
  );
}

/** 29:317 프롬핏의 학습 방식 4가지. */
export function SpecialFeatures() {
  return (
    <section aria-labelledby="feature-title" className="py-16 md:py-[88px]">
      <Container className="flex flex-col items-center text-center">
        <p className="text-body-sm font-bold leading-none text-teal-strong">프롬핏의 학습 방식</p>
        <h2 id="feature-title" className="mt-6 text-[1.625rem] font-bold leading-[1.4] tracking-[-0.03em] md:mt-11 md:text-h2">
          프롬핏은 처음 쓰는 사람의 눈높이로
          <br />
          프롬프트 학습을 만들어요
        </h2>
        <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 md:mt-11 md:grid-cols-4 md:gap-x-10 lg:gap-x-20">
          {FEATURES.map((f, i) => (
            <li key={f.title} className="flex w-full max-w-[200px] flex-col items-center gap-3">
              <StripIcon index={i} />
              <h3 className="text-[1.0625rem] font-bold leading-[1.2]">{f.title}</h3>
              <p className="text-caption leading-[1.65] text-text-secondary">
                {f.lines[0]}
                <br />
                {f.lines[1]}
              </p>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
