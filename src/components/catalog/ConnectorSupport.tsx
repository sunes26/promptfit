"use client";

import { ArrowUpRight } from "lucide-react";
import { cn } from "@/components/ui/cn";
import type { CatalogSupport, SupportTool } from "@/lib/catalog/view";

export const TOOL_NAME: Record<SupportTool, string> = { claude: "Claude", chatgpt: "ChatGPT", gemini: "Gemini" };
const TOOL_DOT: Record<SupportTool, string> = { claude: "bg-tool-claude", chatgpt: "bg-tool-chatgpt", gemini: "bg-tool-gemini" };

/** AI별 커넥터 화면 주소. 공식 도움말에서 확인(2026-10-30). 서비스별 바로가기 주소는 공식으로 안내되지 않아 목록 화면으로 보낸다. */
export const CONNECT_URL: Record<SupportTool, string> = {
  claude: "https://claude.ai/customize/connectors",
  chatgpt: "https://chatgpt.com/plugins",
  gemini: "https://gemini.google.com/apps",
};

/** 커넥터 카드 아래의 Claude·ChatGPT·Gemini 지원 칸 3개 */
export function SupportCells({ support }: { support: readonly CatalogSupport[] }) {
  return (
    <ul className="mt-3 grid grid-cols-3 gap-2" aria-label="AI별 지원">
      {support.map((s) => (
        <li key={s.tool} className="rounded-control bg-bg-surface px-2.5 py-2">
          <span className="flex items-center gap-1.5 text-label text-text-secondary">
            <span aria-hidden="true" className={cn("size-2 rounded-full", TOOL_DOT[s.tool])} />
            {TOOL_NAME[s.tool]}
          </span>
          <span className={cn("mt-0.5 block text-body-sm font-semibold", s.status === "no" ? "text-text-tertiary" : "text-text-primary")}>
            {s.label}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** AI별 커넥터 메뉴 위치. 표현은 /guides/basics/connectors와 같게 맞춘다. */
function howTo(tool: SupportTool, app: string): string {
  if (tool === "claude") return `사용자 지정 → 커넥터 → '탐색'에서 ${app}을(를) 골라 연결하고, 로그인해 권한을 승인해요.`;
  if (tool === "chatgpt") return `왼쪽 메뉴 → 플러그인에서 ${app}을(를) 찾아 설치하고, 계정을 연결해요.`;
  return `맞춤설정 → 커넥터에서 ${app}을(를) 켜요.`;
}

/** 상세 탭: 되는 AI마다 연결 순서와 조건 */
export function ConnectorSteps({ name, support }: { name: string; support: readonly CatalogSupport[] }) {
  const usable = support.filter((s) => s.status !== "no");
  const missing = support.filter((s) => s.status === "no");
  return (
    <div className="mt-4 flex flex-col gap-4">
      {usable.map((s) => (
        <section key={s.tool} className="rounded-card border border-border-default p-4">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("size-2 rounded-full", TOOL_DOT[s.tool])} />
            <h4 className="text-body font-semibold text-text-primary">{TOOL_NAME[s.tool]}</h4>
            <span
              className={cn(
                "rounded-[4px] px-1.5 text-label font-semibold",
                s.status === "free" ? "bg-accent-weak text-accent" : "bg-bg-surface text-text-secondary",
              )}
            >
              {s.label}
            </span>
          </div>
          <p className="mt-2 text-body-sm text-text-primary">{howTo(s.tool, s.app ?? name)}</p>
          {s.note ? <p className="mt-1.5 text-caption text-text-secondary">{s.note}</p> : null}
          <a
            href={CONNECT_URL[s.tool]}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-control border border-border-default bg-bg-card px-3 text-body-sm font-medium text-text-primary hover:border-border-strong"
          >
            {TOOL_NAME[s.tool]}에서 연결하러 가기
            <ArrowUpRight aria-hidden="true" size={15} strokeWidth={2} className="text-text-tertiary" />
            <span className="sr-only">(새 창)</span>
          </a>
        </section>
      ))}
      {missing.length > 0 ? (
        <p className="text-caption text-text-secondary">
          {missing.map((s) => TOOL_NAME[s.tool]).join("·")}에는 공식 커넥터가 없어요.
          {missing.map((s) => s.note).filter(Boolean).join(" ")}
        </p>
      ) : null}
    </div>
  );
}
