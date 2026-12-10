import { cn } from "@/components/ui/cn";
import { BANNER_KIND_LABEL, type BannerKind } from "@/lib/site-settings";

const TONE: Readonly<Record<BannerKind, string>> = {
  info: "border-accent/40 bg-accent/10",
  warn: "border-error-strong/40 bg-error-strong/10",
  maintenance: "border-border-strong bg-bg-surface-2",
};

/** 공지 배너 모양. 사이트 위쪽과 관리 화면 미리보기가 같이 쓴다. */
export function BannerBox({ kind, text, className }: { kind: BannerKind; text: string; className?: string }) {
  return (
    <div className={cn("flex items-start gap-3 border px-4 py-3 text-body-sm text-text-primary", TONE[kind], className)}>
      <span className="shrink-0 font-bold">{BANNER_KIND_LABEL[kind]}</span>
      <p className="min-w-0 break-words">{text}</p>
    </div>
  );
}
