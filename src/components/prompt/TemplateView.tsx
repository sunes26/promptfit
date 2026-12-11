"use client";

import type { ReactNode } from "react";
import type { PromptEntry } from "@/lib/content";
import { TemplateSaveButton } from "@/components/vault/TemplateSaveButton";
import { TemplateFiller, type FillerValues } from "./TemplateFiller";

export interface TemplateViewProps {
  prompt: PromptEntry;
  /** 넓은 화면 왼쪽 열 맨 위 머리말(분류·제목·설명) */
  intro?: ReactNode;
  /** 빈칸 채우기 뒤 본문(모바일 복사 막대가 이 본문 끝까지 따라온다) */
  children?: ReactNode;
}

/**
 * 상세 페이지(4안 33:423): 왼쪽 머리말·빈칸 입력, 오른쪽 완성된 프롬프트·보관함 저장·AI에서 열기.
 * 모바일은 위아래로 쌓고 아래 복사 막대를 붙인다. 광고 금지 구역은 TemplateFiller가 입력·미리보기에만 건다. 처음 HTML에는 [라벨] 형태의 원문이 그대로 들어 있다.
 * 입력값을 저장 버튼에 넘기려고 함수 prop을 쓰므로 클라이언트 컴포넌트다(머리말·본문은 서버에서 그린 것을 그대로 받는다).
 */
export function TemplateView({ prompt, intro, children }: TemplateViewProps) {
  const save = (values: FillerValues, iconOnly: boolean): ReactNode => (
    <TemplateSaveButton
      promptId={prompt.id}
      slug={prompt.slug}
      title={prompt.title}
      template={prompt.template}
      variables={prompt.variables}
      values={values}
      surface="light"
      label="long"
      iconOnly={iconOnly}
    />
  );
  return (
    <div>
      <TemplateFiller
        promptId={prompt.id}
        template={prompt.template}
        variables={prompt.variables}
        tools={prompt.tools}
        layout="split"
        intro={intro}
        actions={(values) => <span className="hidden md:contents">{save(values, false)}</span>}
        copyBarStart={(values) => save(values, true)}
      >
        {children}
      </TemplateFiller>
    </div>
  );
}
