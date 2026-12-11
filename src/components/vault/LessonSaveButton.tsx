"use client";

import { usePathname } from "next/navigation";
import { useCallback } from "react";
import { lessonSourceRef } from "@/lib/vault/source";
import { VAULT_LIMITS, type VaultCreateInput } from "@/lib/vault/types";
import { SaveToVaultButton } from "./SaveToVaultButton";

const TITLE_FROM_BODY = 40;

/** 강 주소에서 끝의 "/all"(전체 보기)을 뺀다. 같은 강은 어느 보기에서도 같은 키가 된다. */
export function lessonKeyFromPath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed.endsWith("/all") ? trimmed.slice(0, -"/all".length) : trimmed;
}

/** 제목은 페이지 h1 글자, 없으면 본문 첫 줄 40자. */
export function lessonTitle(text: string, h1: string | null | undefined): string {
  const heading = h1?.trim();
  if (heading) return heading.slice(0, VAULT_LIMITS.title);
  const firstLine = text.trim().split(/\r?\n/, 1)[0] ?? "";
  return firstLine.slice(0, TITLE_FROM_BODY) || "강의 프롬프트";
}

export interface LessonSaveButtonProps {
  /** 저장할 프롬프트 예시 글 */
  text: string;
}

/** 강의 본문 프롬프트 상자 머리줄의 [저장] 버튼(어두운 바탕, 짧은 라벨). */
export function LessonSaveButton({ text }: LessonSaveButtonProps) {
  const key = lessonKeyFromPath(usePathname() ?? "");
  const body = text.trim().slice(0, VAULT_LIMITS.body);
  const input = useCallback((): VaultCreateInput => {
    const h1 = typeof document === "undefined" ? null : document.querySelector("h1")?.textContent;
    return {
      title: lessonTitle(body, h1),
      body,
      originalBody: body,
      sourceType: "lesson",
      sourceRef: lessonSourceRef(key, body),
      sourceHref: key.startsWith("/") ? key : null,
      blankValues: {},
    };
  }, [key, body]);
  if (body === "") return null;
  return <SaveToVaultButton input={input} surface="dark" label="short" />;
}
