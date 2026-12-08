"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Container } from "@/components/layout/Container";
import { cn } from "@/components/ui/cn";
import { promptImage } from "./prompt-images";

export interface RailItem {
  key: string;
  href: string;
  title: string;
  /** 제목 아래 작은 글씨(예: "업무 · 템플릿") */
  meta: string;
  text: string;
  /** 카드 아래 줄(예: "복사 가능") */
  foot: string;
  /** 템플릿이면 그 슬러그로 동그란 그림을 고른다 */
  avatarSlug?: string;
  /** 강의면 순서 번호를 동그라미에 쓴다 */
  order?: number;
}

type Tab = "templates" | "lessons";

interface Props {
  templates: readonly RailItem[];
  lessons: readonly RailItem[];
}

const TABS: readonly { id: Tab; label: string }[] = [
  { id: "templates", label: "템플릿" },
  { id: "lessons", label: "코스" },
];

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

function Avatar({ item }: { item: RailItem }) {
  if (item.avatarSlug) {
    const img = promptImage(item.avatarSlug);
    return (
      <span className="relative size-11 shrink-0 overflow-hidden rounded-full bg-bg-surface">
        <Image src={img.src} alt="" fill sizes="44px" className="object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="grid size-11 shrink-0 place-items-center rounded-full bg-teal-weak text-body-sm font-bold text-teal-strong"
    >
      {item.order ?? ""}
    </span>
  );
}

function RailCard({ item }: { item: RailItem }) {
  return (
    <Link
      href={item.href}
      className="flex h-full flex-col rounded-card border-2 border-transparent bg-bg-card p-[26px] shadow-[0_4px_12px_rgb(0_0_0/0.04)] hover:border-teal"
    >
      <div className="flex items-center gap-3">
        <Avatar item={item} />
        <div className="min-w-0">
          <h3 className="text-[1.0625rem] font-bold leading-[1.2] text-text-primary">{item.title}</h3>
          <p className="mt-1 text-label text-text-tertiary">{item.meta}</p>
        </div>
      </div>
      <p className="mt-3.5 line-clamp-3 flex-1 text-[0.875rem] leading-[1.75] text-text-secondary">{item.text}</p>
      <p className="mt-3.5 flex gap-2 border-t border-border-default pt-3.5 text-label">
        <span className="font-bold text-teal-strong">프롬핏</span>
        <span className="text-text-tertiary">{item.foot}</span>
      </p>
    </Link>
  );
}

interface ArrowButtonProps {
  dir: "prev" | "next";
  /** 넘기는 대상 이름(예: "템플릿") */
  noun: string;
  controls: string;
  onClick: () => void;
}

function ArrowButton({ dir, noun, controls, onClick }: ArrowButtonProps) {
  const Icon = dir === "prev" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${dir === "prev" ? "이전" : "다음"} ${noun}`}
      aria-controls={controls}
      className="hidden size-11 shrink-0 place-items-center rounded-full bg-bg-card text-text-primary shadow-[0_4px_12px_rgb(0_0_0/0.1)] hover:bg-bg-surface md:grid"
    >
      <Icon aria-hidden="true" strokeWidth={2} className="size-5" />
    </button>
  );
}

/** 29:269 상황별 템플릿 모음: 템플릿/코스를 골라 가로로 넘겨 보는 목록. 자동으로 넘어가지 않는다. */
export function TemplateRail({ templates, lessons }: Props) {
  const [tab, setTab] = useState<Tab>("templates");
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const items = tab === "templates" ? templates : lessons;
  const noun = tab === "templates" ? "템플릿" : "강의";

  const scroll = (sign: 1 | -1) => {
    const list = listRef.current;
    if (!list) return;
    list.scrollBy({ left: sign * list.clientWidth, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };

  return (
    <section aria-labelledby="rail-title" className="bg-bg-mint py-14 md:py-[72px]">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="rail-title" className="text-[1.625rem] font-bold leading-[1.3] tracking-[-0.03em] md:text-h2">
              상황별 템플릿 모음
            </h2>
            <p className="mt-2 text-[0.875rem] text-text-secondary">내 일에 맞는 템플릿을 골라 보세요</p>
          </div>
          <div role="group" aria-label="보기" className="flex gap-1">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 px-2 text-caption",
                  tab === t.id ? "font-bold text-teal-strong" : "text-text-secondary hover:text-text-primary",
                )}
              >
                {tab === t.id ? <span aria-hidden="true" className="size-2 rounded-full bg-teal" /> : null}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 flex items-center gap-5">
          <ArrowButton dir="prev" noun={noun} controls={listId} onClick={() => scroll(-1)} />
          <ul
            key={tab}
            id={listId}
            ref={listRef}
            aria-label={tab === "templates" ? "템플릿 목록" : "코스 강의 목록"}
            className="-mx-5 -my-1 flex flex-1 snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-1 md:-mx-1 md:gap-5 md:px-1"
          >
            {items.map((item) => (
              <li key={item.key} className="w-[82%] shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
                <RailCard item={item} />
              </li>
            ))}
          </ul>
          <ArrowButton dir="next" noun={noun} controls={listId} onClick={() => scroll(1)} />
        </div>
      </Container>
    </section>
  );
}
