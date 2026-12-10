"use client";

import { useEffect, useState } from "react";
import { authErrorMessage, nextFromSearch } from "@/lib/auth/rules";
import { readSupabaseEnv } from "@/lib/supabase/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

type Provider = "kakao" | "google";

const PROVIDERS: readonly { id: Provider; mark: string; name: string }[] = [
  { id: "kakao", mark: "K", name: "카카오" },
  { id: "google", mark: "G", name: "구글" },
];

type ProviderSettings = Partial<Record<Provider, boolean>>;

let settingsCache: { id: string; promise: Promise<ProviderSettings | null> } | null = null;

/** 테스트에서 캐시를 비운다. */
export function resetProviderSettingsCache(): void {
  settingsCache = null;
}

/**
 * Supabase 공개 설정은 페이지당 한 번만 요청한다(StrictMode 이중 실행·여러 버튼 묶음이 같은 요청을 나눠 쓴다).
 * 실패한 요청은 캐시에 남기지 않아 다음에 열 때 다시 시도한다.
 */
function loadProviderSettings(url: string, key: string): Promise<ProviderSettings | null> {
  const id = `${url}|${key}`;
  if (settingsCache?.id === id) return settingsCache.promise;
  const promise = fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`settings ${r.status}`))))
    .then((d: { external?: Record<string, boolean> } | null): ProviderSettings | null =>
      d?.external ? { kakao: d.external.kakao === true, google: d.external.google === true } : null,
    )
    .catch(() => {
      if (settingsCache?.promise === promise) settingsCache = null;
      return null;
    });
  settingsCache = { id, promise };
  return promise;
}

/** 로그인 뒤 돌아갈 곳. 기본(홈)은 예전 주소 그대로 `/`, 그 밖의 경로만 인코딩해 허용 목록과 어긋나지 않게 한다. */
function callbackNext(): string {
  const next = nextFromSearch(window.location.search);
  return next === "/" ? "/" : encodeURIComponent(next);
}

/** 카카오·구글 로그인 버튼. 누르면 그 서비스 로그인 화면으로 갔다가 /auth/callback으로 돌아온다. */
export function OAuthButtons({
  verb,
  onError,
  disabled = false,
  beforeStart,
}: {
  verb: "계속하기" | "시작하기";
  onError: (message: string) => void;
  /** true면 두 버튼 모두 누를 수 없다(가입 동의 전). */
  disabled?: boolean;
  /** 로그인 화면으로 이동하기 직전에 부른다(가입 동의 기억 등). 실패하면 이동하지 않는다. */
  beforeStart?: () => Promise<void>;
}) {
  const [busy, setBusy] = useState<Provider | null>(null);
  const [enabled, setEnabled] = useState<Partial<Record<Provider, boolean>>>({});
  const env = readSupabaseEnv();
  const ready = env !== null;
  const url = env?.url ?? "";
  const key = env?.publishableKey ?? "";

  // 켜 둔 로그인 방법만 누를 수 있게: Supabase 공개 설정을 읽는다(실패하면 모두 눌러 볼 수 있게 둔다).
  useEffect(() => {
    if (!url) return;
    let active = true;
    loadProviderSettings(url, key).then((d) => {
      if (active && d) setEnabled(d);
    });
    return () => {
      active = false;
    };
  }, [url, key]);

  const start = async (provider: Provider): Promise<void> => {
    setBusy(provider);
    try {
      if (beforeStart) await beforeStart();
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${callbackNext()}` },
      });
      if (error) onError(authErrorMessage(error.message));
    } catch (e) {
      onError(authErrorMessage(e instanceof Error ? e.message : null));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {PROVIDERS.map((p) => (
        <button
          key={p.id}
          type="button"
          disabled={!ready || disabled || busy !== null || enabled[p.id] === false}
          onClick={() => start(p.id)}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-border-default bg-bg-card px-4 text-body-sm font-semibold text-text-primary hover:border-border-strong disabled:cursor-not-allowed disabled:text-text-tertiary"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-5 items-center justify-center rounded-[4px] bg-bg-surface text-label font-medium text-text-secondary"
          >
            {p.mark}
          </span>
          {busy === p.id ? "이동하는 중…" : `${p.name}로 ${verb}`}
          {enabled[p.id] === false ? <span className="text-caption font-normal">(준비 중)</span> : null}
        </button>
      ))}
    </div>
  );
}

/** "또는 이메일" 구분선 */
export function OrEmail({ label = "또는 이메일" }: { label?: string }) {
  return (
    <div
      className="my-5 flex items-center gap-3 text-caption text-text-tertiary"
      role="separator"
      aria-label={label}
    >
      <span className="h-px flex-1 bg-border-default" />
      {label}
      <span className="h-px flex-1 bg-border-default" />
    </div>
  );
}

/** Supabase 접속 정보가 없을 때(개발·미설정) 안내 */
export function AuthNotReady() {
  if (readSupabaseEnv() !== null) return null;
  return (
    <p role="status" className="mb-5 rounded-card bg-bg-surface px-4 py-3 text-body-sm text-text-secondary">
      로그인은 준비 중이에요. 지금은 로그인 없이도 모든 강의와 템플릿을 쓸 수 있어요.
    </p>
  );
}
