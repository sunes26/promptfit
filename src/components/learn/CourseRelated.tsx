import { ChevronRight } from "lucide-react";
import Link from "next/link";

export interface CourseRelatedLink {
  href: string;
  label: string;
}

export interface CourseRelatedProps {
  links: readonly CourseRelatedLink[];
}

/** "같이 보면 좋아요" 상자(시안 31:223). 실제로 있는 화면으로만 잇는다. */
export function CourseRelated({ links }: CourseRelatedProps) {
  if (links.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="rounded-panel border border-border-default p-6 md:p-[26px]">
      <h2 id="related-title" className="text-body-lg font-bold leading-snug text-text-primary">
        같이 보면 좋아요
      </h2>
      <ul className="mt-1.5 flex flex-col">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 items-center gap-1 text-body-sm font-medium text-accent-strong hover:underline"
            >
              {link.label}
              <ChevronRight aria-hidden="true" strokeWidth={2} className="size-4" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
