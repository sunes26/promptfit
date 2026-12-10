"use client";

import { useState, useTransition, type FormEvent } from "react";
import { addBannedWordAction, removeBannedWordAction } from "@/lib/admin/actions/settings";
import type { BannedWord } from "@/lib/admin/settings";
import { chipClass } from "./SettingsForm";

const MODE_LABEL = { block: "글 등록 막기", flag: "자동 숨김" } as const;

/** 금칙어 추가·삭제. 바로 반영된다. */
export function BannedWords({ words }: { words: readonly BannedWord[] }) {
  const [pattern, setPattern] = useState("");
  const [mode, setMode] = useState<BannedWord["mode"]>("block");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function add(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    setMessage(null);
    startTransition(async () => {
      const result = await addBannedWordAction({ pattern, mode });
      if (result.ok) setPattern("");
      else setMessage(result.message);
    });
  }

  function remove(id: number): void {
    setMessage(null);
    startTransition(async () => {
      const result = await removeBannedWordAction({ id });
      if (!result.ok) setMessage(result.message);
    });
  }

  return (
    <section aria-label="금칙어" className="rounded-card border border-border-default bg-bg-card">
      <div className="flex items-center justify-between border-b border-border-default px-5 py-4">
        <h2 className="text-body font-bold text-text-primary">금칙어</h2>
        <span className="rounded-full bg-bg-surface px-2 py-0.5 text-caption text-text-secondary">{words.length}개</span>
      </div>
      <div className="flex flex-col gap-4 p-5">
        <form onSubmit={add} className="flex gap-2">
          <input
            aria-label="금칙어 입력"
            placeholder="금칙어 입력"
            value={pattern}
            maxLength={100}
            onChange={(e) => setPattern(e.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-control border border-border-strong bg-bg-card px-3 text-body-sm"
          />
          <button type="submit" disabled={pending} className="min-h-11 rounded-button bg-accent px-4 text-body-sm font-bold text-text-inverse disabled:opacity-60">
            추가
          </button>
        </form>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="mb-1.5 text-caption font-bold text-text-secondary">처리 방식</legend>
          {(["block", "flag"] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} className={chipClass(mode === m)} onClick={() => setMode(m)}>
              {MODE_LABEL[m]}
            </button>
          ))}
        </fieldset>
        <p role="alert" className="text-caption text-error-strong">
          {message}
        </p>
        {(["block", "flag"] as const).map((m) => (
          <div key={m} className="flex flex-col gap-1.5">
            <p className="text-caption font-bold text-text-secondary">{MODE_LABEL[m]}</p>
            <ul className="flex flex-wrap gap-2">
              {words.filter((w) => w.mode === m).map((w) => (
                <li key={w.id} className="inline-flex items-center gap-1 rounded-control bg-bg-surface pl-3 text-caption text-text-primary">
                  {w.pattern}
                  <button type="button" aria-label={`${w.pattern} 삭제`} disabled={pending} onClick={() => remove(w.id)} className="min-h-9 min-w-9 text-text-tertiary">
                    ×
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p className="text-caption text-text-secondary">
          금칙어는 띄어쓰기와 대소문자를 무시하고 비교해요. 너무 짧은 단어는 정상 글까지 막을 수 있어요. 운영진 글에는 적용하지 않아요.
        </p>
      </div>
    </section>
  );
}
