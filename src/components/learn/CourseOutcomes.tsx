import { Check } from "lucide-react";
import type { CourseMeta } from "@/lib/content/schema";

export function CourseOutcomes({ outcomes }: { outcomes: CourseMeta["outcomes"] }) {
  return (
    <section aria-labelledby="outcomes-title" className="rounded-card border border-border-default bg-bg-card p-6">
      <h2 id="outcomes-title" className="text-h4 font-bold text-text-primary">
        수료하면 할 수 있어요
      </h2>
      <ul className="mt-4 flex flex-col gap-4">
        {outcomes.map((o) => (
          <li key={o.title} className="flex items-start gap-3">
            <Check aria-hidden="true" strokeWidth={2} className="mt-1 size-4 shrink-0 text-success" />
            <div>
              <p className="text-body-sm font-semibold text-text-primary">{o.title}</p>
              <p className="text-caption text-text-secondary">{o.detail}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
