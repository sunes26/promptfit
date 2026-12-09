"use client";

import { useRef, useState } from "react";
import type { ActionFailure } from "@/lib/board/action-types";
import { GENERIC_FAILURE, type Notice } from "./notice";

export type ToggleOutcome = { readonly ok: true; readonly active: boolean } | ActionFailure;

interface Options {
  readonly initial: boolean;
  readonly loggedIn: boolean;
  /** 비로그인일 때 보여 줄 문구 */
  readonly loginText: string;
  readonly run: () => Promise<ToggleOutcome>;
  readonly onNotice: (notice: Notice | null) => void;
}

/**
 * 추천·스크랩 같은 켜고 끄는 버튼의 낙관적 갱신.
 * 먼저 화면을 바꾸고 서버 액션을 부른 뒤, 실패하면 원래대로 되돌리고 안내한다. 처리 중에는 다시 눌러도 무시한다.
 */
export function useOptimisticToggle({ initial, loggedIn, loginText, run, onNotice }: Options) {
  const [active, setActive] = useState(initial);
  const busy = useRef(false);

  async function toggle(): Promise<void> {
    if (!loggedIn) {
      onNotice({ text: loginText, login: true });
      return;
    }
    if (busy.current) return;
    busy.current = true;
    const previous = active;
    setActive(!previous);
    onNotice(null);
    try {
      const outcome = await run();
      if (outcome.ok) {
        setActive(outcome.active);
      } else {
        setActive(previous);
        onNotice({ text: outcome.message, login: outcome.error === "login" });
      }
    } catch {
      setActive(previous);
      onNotice({ text: GENERIC_FAILURE });
    } finally {
      busy.current = false;
    }
  }

  return { active, toggle };
}
