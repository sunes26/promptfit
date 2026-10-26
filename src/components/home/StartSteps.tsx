import Link from "next/link";
import { Container } from "@/components/layout/Container";

export interface StartStep {
  title: string;
  text: string;
  href: string;
  linkLabel: string;
  time: string;
}

interface Props {
  steps: readonly StartStep[];
}

export function StartSteps({ steps }: Props) {
  return (
    <section aria-labelledby="start-title" className="py-10 md:py-14">
      <Container>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="start-title" className="text-h3 font-bold">
            처음이면 이 순서로 배워 보세요
          </h2>
          <p className="text-caption text-text-secondary">모두 합쳐 10분이면 돼요</p>
        </div>
        <ol className="mt-5 grid gap-px overflow-hidden rounded-card border border-border-default bg-border-default md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-bg-surface px-6 py-6">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-label font-semibold text-text-inverse"
                >
                  {i + 1}
                </span>
                <h3 className="text-h4 font-semibold">{s.title}</h3>
              </div>
              <p className="mt-3 text-body-sm text-text-secondary">{s.text}</p>
              <p className="mt-3 flex items-center gap-3 text-caption text-text-secondary">
                <Link href={s.href} className="link inline-flex min-h-11 items-center font-medium">
                  {s.linkLabel}
                </Link>
                <span>{s.time}</span>
              </p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
