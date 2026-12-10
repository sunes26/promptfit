"use client";

import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import { useAuthSession } from "@/components/layout/AuthSession";
import { Button } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { loadBrowserClient } from "@/lib/me/useAccount";
import { SUBSCRIBE_COPY as COPY } from "./subscribe-copy";

const SETTINGS_PATH = "/me/settings";
const PRIVACY_PATH = "/privacy";
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type GuestState = "idle" | "sending" | "sent" | "failed";

/** 비회원: 이메일 → 확인 메일(더블 옵트인). 숨은 website 칸은 봇 거르기용(사람은 볼 수 없다). */
function GuestForm() {
  const id = useId();
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<GuestState>("idle");
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!EMAIL_SHAPE.test(email.trim())) {
      setError(COPY.invalidEmail);
      return;
    }
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      if (res.ok) {
        setState("sent");
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: { message?: unknown } } | null;
      const message = typeof body?.error?.message === "string" ? body.error.message : COPY.failed;
      setError(message);
      setState("failed");
    } catch {
      setError(COPY.failed);
      setState("failed");
    }
  }

  if (state === "sent") {
    return (
      <div className="flex flex-col gap-3" aria-live="polite">
        <div role="status" className="rounded-card border border-border-default bg-bg-card p-5">
          <p className="text-body font-bold text-text-primary">{COPY.sentTitle}</p>
          <p className="mt-2 text-body-sm text-text-secondary">{COPY.sentBody}</p>
        </div>
        <button
          type="button"
          className="self-start text-caption font-medium text-accent underline-offset-2 hover:underline"
          onClick={() => {
            setEmail("");
            setState("idle");
          }}
        >
          {COPY.again}
        </button>
      </div>
    );
  }

  const errorId = `${id}-error`;
  const noteId = `${id}-note`;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <label htmlFor={`${id}-email`} className="sr-only">
        {COPY.emailLabel}
      </label>
      <input
        id={`${id}-email`}
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        maxLength={254}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={COPY.emailPlaceholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={cn(error ? errorId : "", noteId) || undefined}
        className={cn(
          "h-12 w-full rounded-button border bg-white px-4 text-body-sm text-text-primary outline-none placeholder:text-text-placeholder focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30",
          error ? "border-error ring-1 ring-error" : "border-border-strong",
        )}
      />
      {/* 봇 거르기: 화면·보조기기에서 감추고 탭으로도 닿지 않게 한다. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor={`${id}-website`}>웹사이트</label>
        <input
          id={`${id}-website`}
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-caption font-medium text-pen-red">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" className="w-full" disabled={state === "sending"}>
        {state === "sending" ? COPY.submitting : COPY.submit}
      </Button>
      <p id={noteId} className="text-caption text-text-tertiary">
        {COPY.guestNote}{" "}
        <Link href={PRIVACY_PATH} className="text-accent underline underline-offset-2">
          {COPY.privacyLink}
        </Link>
      </p>
    </form>
  );
}

type MemberLoad = { status: "loading" } | { status: "off" } | { status: "working" } | { status: "on" } | { status: "failed" };

/** 회원: 알림 설정의 뉴스 브리핑(notify_news)을 켠다. 이미 켜져 있으면 안내만 한다. */
function MemberAction({ userId }: { readonly userId: string }) {
  const [load, setLoad] = useState<MemberLoad>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadBrowserClient()
      .then((supabase) => supabase.rpc("my_profile_settings"))
      .then(({ data, error }) => {
        if (cancelled) return;
        const row = Array.isArray(data) ? (data[0] as { notify_news?: boolean } | undefined) : undefined;
        setLoad(!error && row?.notify_news === true ? { status: "on" } : { status: "off" });
      })
      .catch(() => !cancelled && setLoad({ status: "off" }));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  async function turnOn(): Promise<void> {
    setLoad({ status: "working" });
    try {
      const supabase = await loadBrowserClient();
      const { error } = await supabase.from("profiles").update({ notify_news: true }).eq("id", userId);
      setLoad(error ? { status: "failed" } : { status: "on" });
    } catch {
      setLoad({ status: "failed" });
    }
  }

  if (load.status === "on") {
    return (
      <div className="flex flex-col gap-3" aria-live="polite">
        <div role="status" className="rounded-card border border-border-default bg-bg-card p-5">
          <p className="text-body font-bold text-text-primary">{COPY.memberOnTitle}</p>
          <p className="mt-2 text-body-sm text-text-secondary">{COPY.memberOnBody}</p>
        </div>
        <Link href={SETTINGS_PATH} className="self-start text-caption font-medium text-accent underline-offset-2 hover:underline">
          {COPY.settingsLink}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-body-sm text-text-secondary">{COPY.memberLead}</p>
      {load.status === "failed" ? (
        <p role="alert" className="text-caption font-medium text-pen-red">
          {COPY.failed}
        </p>
      ) : null}
      <Button size="lg" className="w-full" onClick={turnOn} disabled={load.status === "loading" || load.status === "working"}>
        {load.status === "working" ? COPY.memberWorking : COPY.memberButton}
      </Button>
      <p className="text-caption text-text-tertiary">{COPY.memberNote}</p>
    </div>
  );
}

export function SubscribeAction() {
  const { member } = useAuthSession();
  return member ? <MemberAction userId={member.id} /> : <GuestForm />;
}
