"use client";

import type { ReactNode } from "react";
import { CopyButton } from "@/components/content/CopyButton";
import type { CatalogCardData } from "@/lib/catalog/view";
import { Heading, subLevel, type HeadingLevel } from "./CatalogDetailSections";

function Section({ title, sub, level, children }: { title: string; sub?: string; level: HeadingLevel; children: ReactNode }) {
  return (
    <section className="rounded-card border border-border-default bg-bg-card p-5">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <Heading level={subLevel(level)} className="text-body font-bold text-text-primary">{title}</Heading>
        {sub ? <p className="text-caption text-text-secondary">{sub}</p> : null}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

/** 설치 방법: GitHub 항목은 Claude Code 설치 문장, 스킬은 쓰는 곳별 안내. (커넥터는 ConnectorSteps) */
export function CatalogInstall({ item, headingLevel = 3 }: { item: CatalogCardData; headingLevel?: HeadingLevel }) {
  const platforms = item.facets.platform;
  const showClaudeCode = Boolean(item.installPrompt) && (!platforms || platforms.includes("claude-code"));

  return (
    <div className="mt-4 flex flex-col gap-4">
      {showClaudeCode && item.installPrompt ? (
        <Section level={headingLevel} title="Claude Code" sub="붙여 넣으면 알아서 설치해 줘요">
          <p className="break-all rounded-control bg-bg-surface px-3 py-2.5 text-caption text-text-primary">
            {item.installPrompt}
          </p>
          <CopyButton
            text={item.installPrompt}
            tool="claude"
            label="설치 문장 복사"
            className="mt-3"
          />
        </Section>
      ) : null}
      {platforms?.includes("claude-app") ? (
        <Section level={headingLevel} title="Claude 앱" sub="파일을 올려서 설치해요">
          <ol className="flex flex-col gap-2 text-body-sm text-text-primary">
            <li>1. 아래 &lsquo;GitHub에서 보기&rsquo;를 눌러 스킬 폴더를 내려받아 ZIP 파일로 묶어요.</li>
            <li>2. Claude 설정 → 사용자 지정 → Skills에서 &lsquo;+ 추가&rsquo;를 눌러요.</li>
            <li>3. ZIP 파일을 올리고 스킬이 켜져 있는지 확인해요.</li>
          </ol>
        </Section>
      ) : null}
      {platforms?.includes("other") ? (
        <Section level={headingLevel} title="다른 AI">
          <p className="text-body-sm text-text-primary">Codex·Cursor처럼 스킬(SKILL.md)을 읽는 AI에서도 써요.</p>
        </Section>
      ) : null}
    </div>
  );
}
