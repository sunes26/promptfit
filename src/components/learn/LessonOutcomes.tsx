import { CheckCircle2 } from "lucide-react";

interface LessonOutcomesProps {
  /** 강의 frontmatter의 outcomes. 구조화 데이터(teaches)와 같은 문구를 그대로 보여 준다. */
  outcomes: readonly string[];
}

/** 강의 머리 아래의 학습 목표 요약(Figma 47 '이 강의를 마치면'). */
export function LessonOutcomes({ outcomes }: LessonOutcomesProps) {
  if (outcomes.length === 0) return null;
  return (
    <section aria-labelledby="lesson-outcomes-title" className="mt-6 rounded-card bg-bg-surface px-5 py-4">
      <h2 id="lesson-outcomes-title" className="text-body-sm font-bold text-text-primary">
        이 강의를 마치면
      </h2>
      <ul className="mt-2 flex flex-col gap-1.5">
        {outcomes.map((o) => (
          <li key={o} className="flex items-start gap-2.5 text-body-sm text-text-primary">
            <CheckCircle2 aria-hidden="true" size={20} strokeWidth={1.75} className="mt-0.5 shrink-0 text-accent" />
            <span>{o}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
