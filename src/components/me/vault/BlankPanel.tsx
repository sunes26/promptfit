"use client";

import { useId } from "react";
import { CONTROL_BASE, controlBorder } from "@/components/ui/Field";
import { VAULT_LIMITS } from "@/lib/vault/types";

export interface BlankPanelProps {
  labels: readonly string[];
  values: Readonly<Record<string, string>>;
  onChange: (label: string, value: string) => void;
}

/** 값이 길 수 있는 빈칸(회의 메모 붙여 넣기 같은 것)은 여러 줄 입력으로 보인다. */
export function isLongBlank(label: string): boolean {
  return label.includes("붙여 넣");
}

const MAX_VALUE = 2000;

function BlankField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId();
  const empty = value.trim() === "";
  const common = {
    id,
    value,
    maxLength: MAX_VALUE,
    onChange: (e: { target: { value: string } }) => onChange(e.target.value),
  };
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline gap-2 text-label font-bold text-text-primary">
        <span className="min-w-0 break-words">{label}</span>
        {empty ? <span className="shrink-0 text-label font-normal text-text-secondary">비어 있음</span> : null}
      </label>
      {isLongBlank(label) ? (
        <textarea
          {...common}
          rows={4}
          placeholder="여기에 붙여 넣으세요"
          className={`${CONTROL_BASE} ${controlBorder(false)} min-h-24 resize-y px-4 py-3`}
        />
      ) : (
        <input {...common} type="text" className={`${CONTROL_BASE} ${controlBorder(false)} h-12 px-4`} />
      )}
    </div>
  );
}

/** 본문의 빈칸마다 입력칸을 하나씩 만든다. 값은 라벨 기준으로 함께 저장된다. */
export function BlankPanel({ labels, values, onChange }: BlankPanelProps) {
  return (
    <section aria-labelledby="vault-blank-title" className="rounded-card border border-border-default bg-bg-card p-5 md:p-6">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="vault-blank-title" className="text-h4 font-bold text-text-primary">
          빈칸 채우기
        </h2>
        <span className="rounded-full bg-bg-surface px-2.5 py-0.5 text-label text-text-secondary">
          본문에서 {labels.length}개 찾음
        </span>
      </div>
      {labels.length === 0 ? (
        <p className="mt-3 text-caption text-text-secondary">
          본문에서 {"{ }"} 또는 [ ]로 감싼 말이 빈칸이 돼요. 감싼 말이 생기면 여기에 입력칸이 나타나요.
        </p>
      ) : (
        <>
          <p className="mt-2 text-caption text-text-secondary">
            채운 값은 이 프롬프트에 함께 저장돼요. 본문을 고치면 빈칸 목록도 바로 바뀌어요.
          </p>
          <div className="mt-4 flex flex-col gap-4">
            {labels.map((label) => (
              <BlankField key={label} label={label} value={values[label] ?? ""} onChange={(v) => onChange(label, v)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/** 빈칸 값 전체가 서버 한도(16KB)를 넘는지. */
export function blankValuesTooLarge(values: Readonly<Record<string, string>>): boolean {
  return new TextEncoder().encode(JSON.stringify(values)).length > VAULT_LIMITS.blankValuesBytes;
}
