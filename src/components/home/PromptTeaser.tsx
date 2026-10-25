import Link from "next/link";
import { Container } from "@/components/layout/Container";

export interface PromptRow {
  slug: string;
  title: string;
  description: string;
}

interface Props {
  rows: readonly PromptRow[];
}

export function PromptTeaser({ rows }: Props) {
  return (
    <section aria-labelledby="prompt-title" className="py-12 md:py-16">
      <Container>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="prompt-title" className="text-h3 font-bold">
            빈칸만 채우는 템플릿
          </h2>
          <Link href="/prompts" className="link inline-flex min-h-11 items-center text-caption">
            템플릿 전체 보기
          </Link>
        </div>
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {rows.map((p) => (
            <li key={p.slug}>
              <Link
                href={`/prompts/${p.slug}`}
                className="block h-full rounded-card border border-border-default bg-bg-card px-5 py-4 hover:border-border-strong hover:bg-bg-surface"
              >
                <span className="block text-body-sm font-semibold">{p.title}</span>
                <span className="mt-1 block text-caption text-text-secondary">{p.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
