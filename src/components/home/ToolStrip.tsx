import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { cn } from "@/components/ui/cn";
import { guideGroupPath } from "@/lib/content/guide-groups";

const TOOLS = [
  { group: "chatgpt", label: "ChatGPT", dot: "bg-tool-chatgpt" },
  { group: "claude", label: "Claude", dot: "bg-tool-claude" },
  { group: "gemini", label: "Gemini", dot: "bg-tool-gemini" },
] as const;

/** 29:346 함께 쓰는 AI 띠. 각 도구의 가이드 묶음으로 간다. */
export function ToolStrip() {
  return (
    <div className="hidden border-t border-border-default md:block">
      <Container className="flex items-center justify-center gap-10 py-6 lg:gap-20">
        <p className="text-label text-text-tertiary">함께 쓰는 AI</p>
        <ul className="flex items-center gap-10 lg:gap-20">
          {TOOLS.map((t) => (
            <li key={t.group}>
              <Link
                href={guideGroupPath(t.group)}
                className="inline-flex min-h-11 items-center gap-2 text-[20px] font-black leading-none tracking-[-0.02em] text-text-primary/85 hover:text-text-primary"
              >
                <span aria-hidden="true" className={cn("size-3.5 rounded-full", t.dot)} />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </div>
  );
}
