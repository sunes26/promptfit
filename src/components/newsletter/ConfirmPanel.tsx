"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { confirmCopy, type ConfirmState } from "./copy";

const NEWS_PATH = "/news";
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{43}$/;

/** 링크를 열기만 해서는 확인하지 않는다. 버튼을 눌러야 구독이 시작된다(메일 보안 검사기가 링크를 미리 여는 경우 대비). */
export function ConfirmPanel() {
  const params = useSearchParams();
  const token = params.get("t") ?? "";
  const [state, setState] = useState<ConfirmState>(TOKEN_SHAPE.test(token) ? "ready" : "invalid");

  async function submit(): Promise<void> {
    setState("working");
    try {
      const res = await fetch("/api/newsletter/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token }),
      });
      if (res.ok) setState("done");
      else setState(res.status === 400 ? "invalid" : "error");
    } catch {
      setState("error");
    }
  }

  const copy = confirmCopy(state);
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
          {state === "working" ? "확인하는 중…" : "구독 확인하기"}
        </Button>
      ) : null}
      <p className="mt-5 text-caption">
        <Link href={NEWS_PATH} className="font-medium text-accent underline-offset-2 hover:underline">
          {state === "ready" ? "최신소식 보러 가기 →" : "최신소식으로 가기 →"}
        </Link>
      </p>
    </section>
  );
}
