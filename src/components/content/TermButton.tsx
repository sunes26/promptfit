"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";

export interface TermButtonProps {
  id: string;
  /** 쉬운 말 */
  plain: string;
  /** 전문 용어 */
  term: string;
  body: string;
  /** 본문에 보이는 글 */
  children: ReactNode;
}

/**
 * 눌러서 보는 용어 풀이. 본문 글에 점선 밑줄을 긋고, 누르면 아래에서 올라오는 시트로 풀이를 보여 준다
 * (화면 크기와 상관없이 같은 방식이라 손가락으로 누르기 쉽다). 글 자체는 서버가 그려 스크립트 없이도 읽힌다.
 */
export function TermButton({ id, plain, term, body, children }: TermButtonProps) {
  const [open, setOpen] = useState(false);
  const descId = useId();

  return (
    <>
      <button
        type="button"
        data-term={id}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${plain}, ${term} 뜻 보기`}
        onClick={() => setOpen(true)}
        className="relative cursor-help border-0 border-b-2 border-dotted border-accent bg-transparent p-0 text-inherit [font:inherit] hover:bg-accent-weak focus-visible:outline-2 focus-visible:outline-accent before:absolute before:inset-x-0 before:top-1/2 before:h-[44px] before:-translate-y-1/2 before:content-['']"
      >
        {children}
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title={plain} className="sm:mx-auto sm:max-w-lg">
        <p className="m-0 text-caption font-bold text-teal-strong">{term}</p>
        <p id={descId} className="mb-4 mt-2 text-body leading-[1.7] text-text-primary">
          {body}
        </p>
        <Link href={`/glossary#${id}`} className="link inline-flex min-h-11 items-center text-body-sm font-bold">
          용어 풀이 모아 보기
        </Link>
      </BottomSheet>
    </>
  );
}
