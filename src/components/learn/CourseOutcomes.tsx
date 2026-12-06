import { Check } from "lucide-react";
import type { CourseMeta } from "@/lib/content/schema";

/** "이 코스에서 배워요" 상자(시안 31:218). 자세한 설명은 화면에서 줄이고 제목만 보여 준다. */
export function CourseOutcomes({ outcomes }: { outcomes: CourseMeta["outcomes"] }) {
  return (
    <section aria-labelledby="outcomes-title" className="rounded-panel bg-bg-surface p-6 md:p-[26px]">
      <h2 id="outcomes-title" className="text-body-lg font-bold leading-snug text-text-primary">
        이 코스에서 배워요
      </h2>
      <ul className="mt-3 flex flex-col gap-2.5">
        {outcomes.map((o) => (
          <li key={o.title} className="flex items-start gap-2 text-body-sm text-text-secondary">
            <Check aria-hidden="true" strokeWidth={2} className="mt-1 size-4 shrink-0 text-teal-strong" />
            <span>{o.title}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
