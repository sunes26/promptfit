"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { unsubscribeCopy, type UnsubscribeState } from "./copy";

const SETTINGS_PATH = "/me/settings";
const NEWS_PATH = "/news";
const CONTACT_PATH = "/contact";
const KINDS = ["news", "content", "comment", "newsletter"];

/** 비회원 구독자는 알림 설정이 없다: 해제 전·후엔 최신소식, 링크가 깨졌으면 문의로 보낸다. */
function nextLink(kind: string, state: UnsubscribeState): { href: string; label: string } {
  if (kind === "newsletter") {
    return state === "invalid" ? { href: CONTACT_PATH, label: "문의하기로 가기 →" } : { href: NEWS_PATH, label: "최신소식으로 가기 →" };
  }
  return { href: SETTINGS_PATH, label: state === "ready" ? "알림 설정에서 하나씩 고르기 →" : "알림 설정으로 가기 →" };
}

/** 링크를 열기만 해서는 끄지 않는다. 버튼을 눌러야 끈다(메일 보안 검사기가 링크를 미리 여는 경우 대비). */
export function UnsubscribePanel() {
  const params = useSearchParams();
  const u = params.get("u") ?? "";
  const k = params.get("k") ?? "";
  const s = params.get("s") ?? "";
  const linkLooksValid = u !== "" && s !== "" && KINDS.includes(k);
  const [state, setState] = useState<UnsubscribeState>(linkLooksValid ? "ready" : "invalid");

  async function submit(): Promise<void> {
    setState("working");
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ u, k, s }),
      });
      if (res.ok) setState("done");
      else setState(res.status === 400 ? "invalid" : "error");
    } catch {
      setState("error");
    }
  }

  const copy = unsubscribeCopy(state, k);
  const link = nextLink(k, state);
  return (
    <section className="rounded-2xl border border-border-default bg-bg-card p-8" aria-live="polite">
      <h1 className="text-h3 font-bold text-text-primary">{copy.title}</h1>
      <p className="mt-3 text-body-sm leading-[1.7] text-text-secondary">{copy.description}</p>
      {copy.receipt ? (
        <p role="status" className="mt-3 text-caption font-medium text-text-primary">
          {copy.receipt}
        </p>
      ) : null}
      {state === "ready" || state === "working" || state === "error" ? (
        <Button className="mt-6" onClick={submit} disabled={state === "working"}>
          {state === "working" ? "해제하는 중…" : "수신 거부하기"}
        </Button>
      ) : null}
      <p className="mt-5 text-caption">
        <Link href={link.href} className="font-medium text-accent underline-offset-2 hover:underline">
          {link.label}
        </Link>
      </p>
    </section>
  );
}
