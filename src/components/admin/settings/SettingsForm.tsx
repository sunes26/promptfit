"use client";

import { useState, useTransition } from "react";
import { BannerBox } from "@/components/site/BannerBox";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/components/ui/cn";
import { saveSettingsAction } from "@/lib/admin/actions/settings";
import { BANNER_KINDS, BANNER_KIND_LABEL, type FeatureKey, FEATURE_KEYS, type SiteSettings } from "@/lib/site-settings";

const FEATURE_TEXT: Readonly<Record<FeatureKey, { title: string; hint: string }>> = {
  board_write: { title: "게시판 글쓰기", hint: "끄면 읽기만 가능해요" },
  signup: { title: "새 회원 가입", hint: "끄면 로그인만 가능해요" },
  error_reports: { title: "오류 제보 받기", hint: "강의·가이드 하단 제보 상자" },
  course_requests: { title: "강의 요청 받기", hint: "홈·강의 끝 요청 상자" },
  contact_form: { title: "문의 폼", hint: "끄면 이메일 안내로 바뀌어요" },
};

const INPUT = "min-h-11 rounded-control border border-border-strong bg-bg-card px-3 text-body-sm text-text-primary";

export function chipClass(selected: boolean): string {
  return cn(
    "inline-flex min-h-9 items-center rounded-full border px-4 text-caption font-medium",
    selected ? "border-bg-inverse bg-bg-inverse text-text-inverse" : "border-border-strong bg-bg-card text-text-secondary",
  );
}

/** 공지 배너와 기능 스위치. '변경 저장'을 눌러야 반영된다. */
export function SettingsForm({ initial }: { initial: SiteSettings }) {
  const [banner, setBanner] = useState(initial.banner);
  const [features, setFeatures] = useState(initial.features);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save(): void {
    setMessage(null);
    startTransition(async () => {
      const result = await saveSettingsAction({ banner, features });
      setMessage(result.ok ? "저장했어요. 사이트에 반영돼요." : result.message);
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <section aria-label="공지 배너" className="rounded-card border border-border-default bg-bg-card">
        <div className="flex items-center justify-between border-b border-border-default px-5 py-3">
          <h2 className="text-body font-bold text-text-primary">공지 배너</h2>
          <Switch label="공지 배너" checked={banner.enabled} onChange={(enabled) => setBanner({ ...banner, enabled })} />
        </div>
        <div className="flex flex-col gap-4 p-5">
          <label className="flex flex-col gap-1.5 text-caption font-bold text-text-secondary">
            배너 문구
            <input className={INPUT} value={banner.text} maxLength={200} onChange={(e) => setBanner({ ...banner, text: e.target.value })} />
          </label>
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="mb-1.5 text-caption font-bold text-text-secondary">종류</legend>
            {BANNER_KINDS.map((kind) => (
              <button key={kind} type="button" aria-pressed={banner.kind === kind} className={chipClass(banner.kind === kind)} onClick={() => setBanner({ ...banner, kind })}>
                {BANNER_KIND_LABEL[kind]}
              </button>
            ))}
          </fieldset>
          <fieldset className="flex flex-wrap items-center gap-2">
            <legend className="mb-1.5 text-caption font-bold text-text-secondary">노출 기간 (비우면 제한 없음)</legend>
            <input type="date" aria-label="시작일" className={INPUT} value={banner.start ?? ""} onChange={(e) => setBanner({ ...banner, start: e.target.value || null })} />
            <span aria-hidden="true">~</span>
            <input type="date" aria-label="종료일" className={INPUT} value={banner.end ?? ""} onChange={(e) => setBanner({ ...banner, end: e.target.value || null })} />
          </fieldset>
          <div className="flex flex-col gap-1.5">
            <p className="text-caption font-bold text-text-secondary">미리보기</p>
            <BannerBox kind={banner.kind} text={banner.text || "배너 문구를 입력해 주세요."} className="rounded-control" />
          </div>
        </div>
      </section>

      <section aria-label="기능 스위치" className="rounded-card border border-border-default bg-bg-card">
        <h2 className="border-b border-border-default px-5 py-4 text-body font-bold text-text-primary">기능 스위치</h2>
        <ul>
          {FEATURE_KEYS.map((key) => (
            <li key={key} className="flex items-center justify-between gap-3 border-b border-border-default px-5 py-2 last:border-b-0">
              <div>
                <p className="text-body-sm font-medium text-text-primary">{FEATURE_TEXT[key].title}</p>
                <p className="text-caption text-text-secondary">{FEATURE_TEXT[key].hint}</p>
              </div>
              <Switch label={FEATURE_TEXT[key].title} checked={features[key]} onChange={(next) => setFeatures({ ...features, [key]: next })} />
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={pending} onClick={save} className="min-h-11 rounded-button bg-accent px-6 text-body-sm font-bold text-text-inverse disabled:opacity-60">
          {pending ? "저장하는 중" : "변경 저장"}
        </button>
        <p role="status" className="text-body-sm text-text-secondary">
          {message}
        </p>
      </div>
    </div>
  );
}
