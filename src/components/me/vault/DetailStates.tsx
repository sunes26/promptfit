import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/Button";

const BLOCK = "rounded-control bg-bg-surface motion-safe:animate-pulse";
const PANEL = "rounded-card bg-bg-surface motion-safe:animate-pulse";
const LABEL = "프롬프트 불러오는 중";

/** 상세 화면이 준비되기 전 자리. VaultEditor의 경로·제목 줄과 본문·빈칸 / 미리보기·원본 두 칸과 같은 모양이다. */
export function DetailSkeleton() {
  return (
    <div role="status" aria-label={LABEL} className="flex flex-col gap-5 md:gap-6">
      <span className="sr-only">{LABEL}</span>
      <div aria-hidden="true" className={`${BLOCK} h-5 w-56`} />
      <div aria-hidden="true" className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className={`${BLOCK} h-10 w-3/5 md:h-12`} />
          <div className={`${BLOCK} mt-2 h-4 w-2/5`} />
        </div>
        <div className={`${BLOCK} h-11 w-20 shrink-0 rounded-button`} />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="flex flex-col gap-6">
          <div className={`${PANEL} h-72`} />
          <div className={`${PANEL} h-48`} />
        </div>
        <div className="flex flex-col gap-6 lg:gap-5">
          <div className={`${PANEL} h-64`} />
          <div className={`${PANEL} h-20`} />
        </div>
      </div>
    </div>
  );
}

/** 없는 id이거나 이미 지운 프롬프트. */
export function DetailNotFound() {
  return (
    <section className="flex flex-col items-start gap-3 rounded-card bg-bg-surface px-6 py-8 sm:px-8">
      <span className="grid size-12 place-items-center rounded-button bg-bg-card text-accent shadow-card">
        <FileQuestion aria-hidden="true" size={24} strokeWidth={1.75} />
      </span>
      <h1 className="text-h4 font-bold text-text-primary">프롬프트를 찾을 수 없어요</h1>
      <p className="max-w-prose text-body-sm text-text-secondary">이미 지웠거나 주소가 잘못됐을 수 있어요.</p>
      <Button href="/me/prompts" variant="primary" className="mt-1">
        내 프롬프트로 가기
      </Button>
    </section>
  );
}
