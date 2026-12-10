"use client";

import Link from "next/link";
import { Checkbox } from "@/components/ui/Checkbox";

export interface ConsentValue {
  readonly over14: boolean;
  readonly terms: boolean;
  readonly privacy: boolean;
  readonly marketing: boolean;
}

/** 마케팅 동의가 켜는 것(0035): 알림 설정의 뉴스 브리핑·새 코스 알림. */
export const MARKETING_NOTE = "뉴스 브리핑·새 코스 알림 메일을 받아요. 알림 설정에서 언제든 끌 수 있어요.";

export const EMPTY_CONSENT: ConsentValue = { over14: false, terms: false, privacy: false, marketing: false };

export type RequiredConsent = "over14" | "terms" | "privacy";

export function hasRequiredConsent(value: ConsentValue): boolean {
  return value.over14 && value.terms && value.privacy;
}

const REQUIRED: readonly { key: RequiredConsent; label: string; link?: { href: string; text: string } }[] = [
  { key: "over14", label: "만 14세 이상입니다 (필수)" },
  { key: "terms", label: "이용약관 동의 (필수)", link: { href: "/terms", text: "이용약관 보기" } },
  { key: "privacy", label: "개인정보 수집·이용 동의 (필수)", link: { href: "/privacy", text: "개인정보 처리 내용 보기" } },
];

/** 가입 동의 목록(전체 동의·필수 3개·마케팅 선택). 이메일 가입과 소셜 가입 동의 화면이 같은 문구를 쓴다. */
export function ConsentFieldset({
  value,
  onChange,
  errors = {},
  disabled = false,
  idPrefix = "signup",
}: {
  value: ConsentValue;
  onChange: (next: ConsentValue) => void;
  errors?: Partial<Record<RequiredConsent, string>>;
  disabled?: boolean;
  idPrefix?: string;
}) {
  const all = hasRequiredConsent(value) && value.marketing;
  return (
    <fieldset className="mt-2 flex flex-col" disabled={disabled}>
      <legend className="sr-only">약관 동의</legend>
      <Checkbox
        label={<span className="font-semibold">전체 동의</span>}
        checked={all}
        onChange={(e) => {
          const c = e.target.checked;
          onChange({ over14: c, terms: c, privacy: c, marketing: c });
        }}
      />
      <div className="my-1 h-px bg-border-default" />
      {REQUIRED.map((c) => (
        <div key={c.key}>
          <div className="flex items-center justify-between gap-3">
            <Checkbox
              label={c.label}
              checked={value[c.key]}
              onChange={(e) => onChange({ ...value, [c.key]: e.target.checked })}
              aria-invalid={errors[c.key] ? true : undefined}
              aria-describedby={errors[c.key] ? `${idPrefix}-${c.key}-error` : undefined}
            />
            {c.link ? (
              <Link href={c.link.href} target="_blank" rel="noopener noreferrer" className="shrink-0 text-caption text-accent underline underline-offset-4">
                {c.link.text}
              </Link>
            ) : null}
          </div>
          {errors[c.key] ? (
            <p id={`${idPrefix}-${c.key}-error`} role="alert" className="mb-1 text-caption text-pen-red">
              {errors[c.key]}
            </p>
          ) : null}
        </div>
      ))}
      <Checkbox
        label="마케팅 정보 수신 (선택)"
        checked={value.marketing}
        onChange={(e) => onChange({ ...value, marketing: e.target.checked })}
        aria-describedby={`${idPrefix}-marketing-note`}
      />
      <p id={`${idPrefix}-marketing-note`} className="-mt-1 ml-9 text-caption text-text-tertiary">
        {MARKETING_NOTE}
      </p>
    </fieldset>
  );
}
