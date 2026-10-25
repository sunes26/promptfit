"use client";

import { useEffect, useState } from "react";

export interface HeadingTop {
  id: string;
  /** 화면 위쪽 기준 y (getBoundingClientRect().top) */
  top: number;
}

export interface TocTracking {
  activeId: string | undefined;
  /** 0~100 */
  percent: number;
}

/**
 * 머리글이 이 선(화면 위에서 px)을 지나면 "읽는 중"으로 본다.
 * 목차를 눌러 이동하면 머리글은 scroll-padding(84) + scroll-margin(96) = 180px 아래에 멈추므로 그보다 조금 아래로 잡는다.
 */
export const ACTIVE_LINE_PX = 200;

/**
 * 선을 지난 머리글 중 마지막 것. 아직 첫 머리글 전이면 undefined.
 * 페이지 끝까지 내려 더 올라올 수 없으면(atBottom) 화면 안에 보이는 마지막 머리글을 고른다.
 */
export function pickActiveId(
  tops: readonly HeadingTop[],
  line: number = ACTIVE_LINE_PX,
  bottom?: { atBottom: boolean; viewport: number },
): string | undefined {
  let active: string | undefined;
  for (const item of tops) {
    if (item.top <= line) active = item.id;
    else break;
  }
  if (!bottom?.atBottom) return active;
  const visible = tops.filter((item) => item.top > line && item.top < bottom.viewport);
  return visible.length > 0 ? visible[visible.length - 1].id : active;
}

/** 글 요소가 화면을 지나간 정도. rectTop은 글 위쪽의 화면 y. */
export function readingPercent(rectTop: number, height: number, viewport: number): number {
  const scrollable = height - viewport;
  if (scrollable <= 0) return rectTop + height <= viewport ? 100 : 0;
  const ratio = -rectTop / scrollable;
  return Math.min(100, Math.max(0, Math.round(ratio * 100)));
}

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** 머리글로 스크롤하고 주소의 #을 맞춘다. offset은 고정 머리줄 높이. */
export function scrollToHeading(id: string, offset: number): void {
  const el = document.getElementById(id);
  if (!el) return;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  window.history.replaceState(null, "", `#${id}`);
}

export function scrollToTop(): void {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  window.history.replaceState(null, "", window.location.pathname + window.location.search);
}

/**
 * 읽고 있는 머리글과 읽은 정도(표시용, 저장 안 함)를 추적한다.
 * IntersectionObserver는 머리글이 구역을 드나들 때 다시 계산하라는 신호로만 쓰고,
 * 실제 값은 위치로 계산한다. 스크롤·크기 변화도 rAF 한 번으로 묶는다.
 */
export function useTocTracking(ids: readonly string[], articleId: string): TocTracking {
  const [state, setState] = useState<TocTracking>({ activeId: undefined, percent: 0 });
  const key = ids.join("|");

  useEffect(() => {
    const headings = key
      .split("|")
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const article = document.getElementById(articleId);
    let frame = 0;

    function measure(): void {
      frame = 0;
      const tops = headings.map((el) => ({ id: el.id, top: el.getBoundingClientRect().top }));
      const scroller = document.documentElement;
      const atBottom = Math.ceil(window.scrollY + window.innerHeight) >= scroller.scrollHeight - 2;
      const activeId = pickActiveId(tops, ACTIVE_LINE_PX, { atBottom, viewport: window.innerHeight });
      const percent = article
        ? readingPercent(article.getBoundingClientRect().top, article.offsetHeight, window.innerHeight)
        : 0;
      setState((prev) => (prev.activeId === activeId && prev.percent === percent ? prev : { activeId, percent }));
    }

    function schedule(): void {
      if (frame === 0) frame = requestAnimationFrame(measure);
    }

    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(schedule, { rootMargin: `-${ACTIVE_LINE_PX}px 0px 0px 0px` });
    headings.forEach((el) => observer?.observe(el));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [key, articleId]);

  return state;
}
