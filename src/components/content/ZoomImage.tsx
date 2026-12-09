"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { zoomSizes } from "./figure-sizes";
import { buildZoomPlan, type ZoomRegion } from "./zoom-regions";

export interface ZoomImageProps {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** 차례로 확대해 보여 줄 곳(그림 크기에 대한 백분율) */
  zoom: readonly ZoomRegion[];
}

/** 처음 보일 때 몇 번 반복할지. 계속 움직이지 않고 멈춘다. */
const LOOPS = 3;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/**
 * 전체 화면이었다가 중요한 곳으로 부드럽게 확대되는 그림.
 * 그림 파일은 그대로 두고 브라우저가 확대하므로 끊김이 없고 글씨가 또렷하다.
 * 스크립트가 없거나 움직임 줄이기를 켠 사람에게는 전체 그림이 그대로 보인다.
 */
export function ZoomImage({ src, alt, width, height, zoom }: ZoomImageProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const animationRef = useRef<Animation | null>(null);
  const [canAnimate, setCanAnimate] = useState(false);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);

  const play = useCallback(() => {
    const img = imgRef.current;
    const plan = buildZoomPlan(zoom);
    if (!img || !plan || typeof img.animate !== "function") return;
    animationRef.current?.cancel();
    const animation = img.animate(plan.keyframes, {
      duration: plan.durationMs,
      iterations: LOOPS,
    });
    animation.onfinish = () => {
      setRunning(false);
      setPaused(false);
    };
    animation.oncancel = () => setRunning(false);
    animationRef.current = animation;
    setRunning(true);
    setPaused(false);
  }, [zoom]);

  /** 5초 넘게 움직이는 그림을 멈추거나 이어서 본다(WCAG 2.2.2). */
  const togglePause = useCallback(() => {
    const animation = animationRef.current;
    if (!animation) return;
    if (animation.playState === "paused") {
      animation.play();
      setPaused(false);
    } else {
      animation.pause();
      setPaused(true);
    }
  }, []);

  useEffect(() => {
    if (prefersReducedMotion() || typeof imgRef.current?.animate !== "function") return;
    setCanAnimate(true);
    const frame = frameRef.current;
    if (!frame || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          play();
          observer.disconnect();
        }
      },
      { threshold: 0.6 },
    );
    observer.observe(frame);
    return () => {
      observer.disconnect();
      animationRef.current?.cancel();
    };
  }, [play]);

  // 운영체제의 움직임 줄이기 설정이 중간에 바뀌면 바로 따른다.
  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query?.addEventListener) return;
    const onChange = () => {
      if (query.matches) {
        animationRef.current?.cancel();
        setCanAnimate(false);
      } else if (typeof imgRef.current?.animate === "function") {
        setCanAnimate(true);
      }
    };
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  const buttonClass =
    "mt-2 inline-flex min-h-11 items-center rounded-full border border-border-strong bg-bg-card px-4 text-body-sm text-text-primary hover:bg-bg-surface disabled:cursor-not-allowed disabled:text-text-disabled";

  return (
    <div className="my-0">
      <div
        ref={frameRef}
        className="w-fit max-w-full overflow-hidden rounded-card border border-border-default"
      >
        <Image
          ref={imgRef}
          src={src}
          alt={alt}
          width={width}
          height={height}
          sizes={zoomSizes(width)}
          style={{ transformOrigin: "0 0", willChange: "transform" }}
          className="block h-auto max-w-full"
        />
      </div>
      {canAnimate ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={play} className={buttonClass}>
            확대 다시 보기
          </button>
          <button
            type="button"
            onClick={togglePause}
            aria-pressed={paused}
            disabled={!running}
            className={buttonClass}
          >
            움직임 멈추기
          </button>
        </div>
      ) : null}
    </div>
  );
}
