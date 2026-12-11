import { FileText } from "lucide-react";
import { Button } from "@/components/ui/Button";

const STEPS = [
  { title: "저장하기", text: "템플릿·강의·게시판의 프롬프트 옆 [보관함에 저장]을 눌러요." },
  { title: "내 상황에 맞게 고치기", text: "원본은 그대로 두고, 내 말투와 상황에 맞게 고쳐요." },
  { title: "빈칸 채우고 복사", text: "[회사명] 같은 빈칸만 채우면 완성본을 바로 복사해요." },
] as const;

/** 저장한 프롬프트가 하나도 없을 때. 저장 → 고치기 → 빈칸 채우고 복사, 세 단계를 알려 준다. */
export function VaultEmptyState() {
  return (
    <section aria-labelledby="vault-empty-title" className="flex flex-col items-start gap-4 rounded-card bg-bg-surface p-6 md:gap-5 md:p-8">
      <span className="grid size-12 place-items-center rounded-button bg-bg-card text-accent shadow-card">
        <FileText aria-hidden="true" size={24} strokeWidth={1.75} />
      </span>
      <div>
        <h2 id="vault-empty-title" className="text-h3 font-bold text-text-primary">
          아직 저장한 프롬프트가 없어요
        </h2>
        <p className="mt-1 text-body-sm text-text-secondary">
          마음에 드는 프롬프트를 저장해 두면, 내 상황에 맞게 고쳐서 몇 번이고 다시 쓸 수 있어요.
        </p>
      </div>
      <ol className="grid w-full gap-3 md:grid-cols-3 md:gap-4">
        {STEPS.map((step, index) => (
          <li key={step.title} className="rounded-card bg-bg-card p-4 md:p-5">
            <p className="flex items-center gap-2 text-body-sm font-bold text-text-primary">
              <span
                aria-hidden="true"
                className="grid size-5 place-items-center rounded-full border border-accent text-label font-bold text-accent"
              >
                {index + 1}
              </span>
              {step.title}
            </p>
            <p className="mt-2 text-caption text-text-secondary">{step.text}</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2.5">
        <Button href="/prompts" variant="primary">
          템플릿 둘러보기
        </Button>
        <Button href="/me/prompts/new" variant="secondary">
          직접 써 보기
        </Button>
      </div>
    </section>
  );
}
