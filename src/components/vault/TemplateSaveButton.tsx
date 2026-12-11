"use client";

import { useCallback } from "react";
import { templateToBody, templateValuesByLabel, type TemplateVariableLike } from "@/lib/vault/blanks";
import { templateSourceRef } from "@/lib/vault/source";
import type { VaultCreateInput } from "@/lib/vault/types";
import { SaveToVaultButton, type SaveToVaultButtonProps } from "./SaveToVaultButton";

export interface TemplateSaveButtonProps extends Pick<SaveToVaultButtonProps, "surface" | "label" | "iconOnly" | "className"> {
  promptId: string;
  slug: string;
  title: string;
  template: string;
  variables: readonly (TemplateVariableLike & { key: string })[];
  /** 지금 입력한 빈칸 값(변수 key 기준). 없으면 빈칸 값 없이 저장한다 */
  values?: Readonly<Record<string, string>>;
}

/** 템플릿 하나를 보관함에 저장하는 버튼. 서버 컴포넌트가 함수 대신 값만 넘길 수 있게 입력을 여기서 만든다. */
export function TemplateSaveButton({ promptId, slug, title, template, variables, values, ...button }: TemplateSaveButtonProps) {
  const input = useCallback((): VaultCreateInput => {
    const body = templateToBody(template, variables);
    return {
      title,
      body,
      originalBody: body,
      sourceType: "template",
      sourceRef: templateSourceRef(promptId),
      sourceHref: `/prompts/${slug}`,
      blankValues: templateValuesByLabel(values ?? {}, variables),
    };
  }, [promptId, slug, title, template, variables, values]);
  return <SaveToVaultButton input={input} {...button} />;
}

