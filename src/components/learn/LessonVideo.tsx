"use client";

import { Play } from "lucide-react";
import { useState } from "react";

export interface LessonVideoProps {
  /** 유튜브 영상 ID(11자) */
  videoId: string;
  title: string;
}

/**
 * 강의 영상. 처음엔 그림 없이 재생 버튼만 두고, 누를 때 유튜브 플레이어를 불러온다(페이지를 가볍게 유지).
 * 개인정보 보호 도메인(youtube-nocookie)을 쓰고 관련 영상 추천은 끈다.
 */
export function LessonVideo({ videoId, title }: LessonVideoProps) {
  const [playing, setPlaying] = useState(false);
  return (
    <section aria-label="강의 영상" className="mb-8">
      <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-border-default bg-surface-muted">
        {playing ? (
          <iframe
            className="absolute inset-0 h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&autoplay=1`}
            title={`${title} 강의 영상`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-text-primary"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-primary text-white">
              <Play aria-hidden="true" className="h-7 w-7" />
            </span>
            <span className="text-base font-semibold">영상으로 먼저 보기</span>
            <span className="text-sm text-text-secondary">{title}</span>
          </button>
        )}
      </div>
    </section>
  );
}
