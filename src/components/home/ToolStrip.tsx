import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { ToolLogo, type ToolLogoId } from "@/components/ui/ToolLogo";
import { GUIDE_GROUP_LABEL, guideGroupPath } from "@/lib/content/guide-groups";

const TOOLS: readonly { id: ToolLogoId; maker: string }[] = [
  { id: "chatgpt", maker: "OpenAI" },
  { id: "claude", maker: "Anthropic" },
  { id: "gemini", maker: "Google" },
];

export type ToolGuideCounts = Partial<Record<ToolLogoId, number>>;

interface ToolStripProps {
  /** 도구별 공개된 가이드 수. 0이면 개수를 빼고 보여 준다. */
  guideCounts?: ToolGuideCounts;
}

function ToolCard({ id, maker, count }: { id: ToolLogoId; maker: string; count: number }) {
  return (
    <Link
      href={guideGroupPath(id)}
      className="group flex min-h-16 items-center gap-4 rounded-card border border-border-default bg-bg-card px-4 py-3 transition-colors hover:border-accent md:px-5 md:py-4"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-control bg-bg-surface text-text-primary">
        <ToolLogo tool={id} className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[1.0625rem] font-bold leading-tight text-text-primary">{GUIDE_GROUP_LABEL[id]}</span>
        <span className="mt-1 block text-label text-text-secondary">
          {maker}
          {count > 0 ? ` · 가이드 ${count}편` : null}
        </span>
      </span>
      <ArrowRight
        size={18}
        strokeWidth={2}
        aria-hidden="true"
        className="shrink-0 text-text-tertiary transition-[color,transform] group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
      />
    </Link>
  );
}

/** 29:346 함께 쓰는 AI. 각 도구의 가이드 묶음으로 가는 로고 카드 세 장. */
export function ToolStrip({ guideCounts = {} }: ToolStripProps) {
  return (
    <section aria-labelledby="tool-strip-title" className="border-t border-border-default">
      <Container className="flex flex-col gap-5 py-10 md:py-12 lg:flex-row lg:items-center lg:gap-12">
        <div className="lg:w-[260px] lg:shrink-0">
          <p className="text-label font-bold text-accent">함께 쓰는 AI</p>
          <h2 id="tool-strip-title" className="mt-1.5 text-[1.3125rem] font-bold leading-snug text-text-primary">
            쓰는 도구부터 골라 보세요
          </h2>
          <p className="mt-1.5 text-caption text-text-secondary">화면과 기능이 도구마다 달라요.</p>
        </div>
        <ul className="grid flex-1 gap-3 md:grid-cols-3 md:gap-4">
          {TOOLS.map((t) => (
            <li key={t.id}>
              <ToolCard id={t.id} maker={t.maker} count={guideCounts[t.id] ?? 0} />
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
