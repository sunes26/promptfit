"use client";

import { useCallback } from "react";
import { boardPostPath } from "@/lib/board/constants";
import { boardSourceRef } from "@/lib/vault/source";
import { VAULT_LIMITS, type VaultCreateInput } from "@/lib/vault/types";
import { SaveToVaultButton } from "./SaveToVaultButton";

export interface BoardSaveButtonProps {
  postId: number;
  postTitle: string;
  /** 저장할 프롬프트 글 */
  text: string;
}

/** 게시판 글의 프롬프트 상자 [저장] 버튼(밝은 바탕, 짧은 라벨). 원본 주소는 그 글이다. */
export function BoardSaveButton({ postId, postTitle, text }: BoardSaveButtonProps) {
  const body = text.trim().slice(0, VAULT_LIMITS.body);
  const input = useCallback(
    (): VaultCreateInput => ({
      title: postTitle.trim().slice(0, VAULT_LIMITS.title) || "게시판 프롬프트",
      body,
      originalBody: body,
      sourceType: "board",
      sourceRef: boardSourceRef(postId, body),
      sourceHref: boardPostPath(postId),
      blankValues: {},
    }),
    [postId, postTitle, body],
  );
  if (body === "") return null;
  return <SaveToVaultButton input={input} surface="light" label="short" />;
}
