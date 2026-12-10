"use client";

import { useEffect } from "react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";
import { reportError } from "@/lib/monitoring";

interface RouteErrorProps {
  error: unknown;
  /** 같은 화면을 다시 불러 본다(Next 16의 retry). */
  retry: () => void;
  /** 오류가 난 구역(보고용 꼬리표). */
  area: string;
  title: string;
  description: string;
  homeHref?: string;
  homeLabel?: string;
}

/** 구역별 error.tsx가 함께 쓰는 친절한 오류 화면. 머리줄·푸터는 레이아웃이 그대로 보여 준다. */
export function RouteError({ error, retry, area, title, description, homeHref = "/", homeLabel = "홈으로 가기" }: RouteErrorProps) {
  useEffect(() => {
    reportError(error, { where: `${area}/error-boundary` });
  }, [error, area]);

  return (
    <Container className="flex flex-col items-center py-16 text-center md:py-24">
      <h1 className="text-[1.5rem] font-bold leading-[1.3] tracking-[-0.03em] md:text-h1">{title}</h1>
      <p className="mt-4 text-body-sm leading-[1.7] text-text-secondary md:mt-5 md:text-body">{description}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2.5 md:mt-7">
        <Button size="lg" onClick={() => retry()}>
          다시 시도
        </Button>
        <Button href={homeHref} variant="secondary" size="lg">
          {homeLabel}
        </Button>
      </div>
    </Container>
  );
}
