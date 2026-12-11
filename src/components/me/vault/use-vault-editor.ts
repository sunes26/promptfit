"use client";

import { useCallback, useRef, useState } from "react";
import { pruneBlankValues } from "@/lib/vault/blanks";
import type { VaultItem } from "@/lib/vault/types";
import { useVault } from "@/lib/vault/use-vault";
import { blankValuesTooLarge } from "./BlankPanel";
import { useAutosave, type SaveStatus } from "./use-autosave";

export const UNTITLED = "제목 없는 프롬프트";

export interface Draft {
  title: string;
  body: string;
  blankValues: Record<string, string>;
  memo: string;
}

const EMPTY_DRAFT: Draft = { title: "", body: "", blankValues: {}, memo: "" };

function draftOf(item: VaultItem | null): Draft {
  return item
    ? { title: item.title, body: item.body, blankValues: item.blankValues, memo: item.memo }
    : EMPTY_DRAFT;
}

export interface VaultEditorState {
  draft: Draft;
  /** 서버·브라우저에 만들어진 뒤의 id. 새 프롬프트는 본문을 쓰기 전까지 null */
  itemId: string | null;
  /** 지금 화면에 보일 항목(저장소 값). 아직 만들기 전이면 null */
  current: VaultItem | null;
  status: SaveStatus;
  /** 저장 실패 사유(사용자에게 보일 문장) */
  error: string | null;
  /** 저장할 수 없는 이유가 있으면 그 문장 */
  blocker: string | null;
  patch: (change: Partial<Draft>) => void;
  setBlank: (label: string, value: string) => void;
  retry: () => Promise<void>;
  /** 삭제 중에는 자동 저장을 멈추고, 삭제가 실패하면 다시 이어 간다 */
  pause: () => void;
  resume: () => void;
  /** 진행 중인 저장까지 끝내고 기다린다 */
  flush: () => Promise<void>;
}

/**
 * 상세 화면의 편집 상태와 자동 저장(입력이 멈추고 1.5초 뒤).
 * 새 프롬프트는 본문이 처음 비지 않게 된 뒤 직접 작성으로 만들고 주소를 /me/prompts/<id>로 바꾼다.
 */
export function useVaultEditor(item: VaultItem | null): VaultEditorState {
  const vault = useVault();
  const [draft, setDraft] = useState<Draft>(() => draftOf(item));
  const [createdId, setCreatedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  // 만들기가 끝나기 전에 다음 저장이 시작돼도 같은 항목으로 가도록 ref로 들고 있는다.
  const idRef = useRef<string | null>(item?.id ?? null);
  const itemId = createdId ?? item?.id ?? null;

  const save = useCallback(
    async (d: Draft): Promise<boolean | "rate_limited"> => {
      setError(null);
      const title = d.title.trim() || UNTITLED;
      const blankValues = pruneBlankValues(d.body, d.blankValues);
      const id = idRef.current;
      const result =
        id === null
          ? await vault.create({
              title,
              body: d.body,
              originalBody: null,
              sourceType: "custom",
              sourceRef: null,
              sourceHref: null,
              blankValues,
              memo: d.memo,
            })
          : await vault.update(id, { title, body: d.body, blankValues, memo: d.memo });
      if (!result.ok) {
        setError(result.message);
        return result.code === "rate_limited" ? "rate_limited" : false;
      }
      if (id === null && "item" in result.data) {
        const created = result.data.item.id;
        idRef.current = created;
        setCreatedId(created);
        window.history.replaceState(window.history.state, "", `/me/prompts/${created}`);
      }
      return true;
    },
    [vault],
  );

  const tooLarge = blankValuesTooLarge(draft.blankValues);
  const emptyBody = draft.body.trim() === "";
  const blocker = tooLarge
    ? "빈칸에 적은 값이 너무 길어요. 줄이면 저장돼요."
    : emptyBody && itemId !== null
      ? "본문이 비어 있어요. 본문을 쓰면 저장돼요."
      : null;
  const enabled = !paused && !emptyBody && !tooLarge;
  const autosave = useAutosave({ value: draft, save, enabled });

  const patch = useCallback((change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change })), []);
  const setBlank = useCallback(
    (label: string, value: string) => setDraft((d) => ({ ...d, blankValues: { ...d.blankValues, [label]: value } })),
    [],
  );
  const pause = useCallback(() => setPaused(true), []);
  const resume = useCallback(() => setPaused(false), []);

  return {
    draft,
    itemId,
    current: itemId ? vault.getById(itemId) : null,
    status: autosave.status,
    error,
    blocker,
    patch,
    setBlank,
    retry: autosave.retry,
    pause,
    resume,
    flush: autosave.flush,
  };
}
