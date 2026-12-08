import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { IMAGES } from "@/lib/images";

/** 29:337 아래쪽 시작 배너. 모바일(35:3)은 그림 없이 글자와 잉크 버튼만. */
export function StartCta({ href }: { href: string }) {
  const art = IMAGES.bannerStairs;
  return (
    <section aria-labelledby="cta-title" className="pb-12 pt-4 md:pb-[72px] md:pt-0">
      <Container>
        <div
          data-surface="dark-md"
          className="relative overflow-hidden md:flex md:min-h-[420px] md:items-center md:rounded-[28px] md:bg-accent md:px-16 md:py-14"
        >
          <Image
            src={art.src}
            alt=""
            fill
            sizes="(min-width: 1440px) 1296px, 100vw"
            className="hidden object-cover object-right md:block"
          />
          <div className="relative md:max-w-[50%]">
            <h2
              id="cta-title"
              className="text-[1.75rem] font-bold leading-[1.28] tracking-[-0.03em] md:text-h1 md:text-text-inverse"
            >
              첫 질문,
              <br />
              지금 같이 해 봐요
            </h2>
            <p className="mt-3 text-body-sm leading-[1.5] text-text-secondary md:mt-5 md:text-text-inverse">
              가입 없이 첫 레슨부터 볼 수 있어요. 광고로 운영해요.
            </p>
            <Link
              href={href}
              className="mt-5 flex min-h-13 w-full items-center justify-center rounded-button bg-bg-inverse px-[26px] text-body-sm font-bold leading-none text-text-inverse hover:bg-bg-inverse/90 md:inline-flex md:w-auto md:bg-bg-card md:text-accent-strong md:hover:bg-accent-weak"
            >
              무료로 시작하기
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
