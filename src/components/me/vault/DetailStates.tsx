import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function DetailSkeleton() {
  return <div role="status" aria-label="프롬프트 불러오는 중" className="min-h-96 rounded-card bg-bg-surface" />;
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
