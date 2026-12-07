"use client";

import type { FormEvent } from "react";

/** 동작 없는 정적 폼. 제출해도 아무 데도 보내지 않는다. */
export function SubscribeForm() {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
      <label htmlFor="news-subscribe-email" className="sr-only">
        이메일 주소
      </label>
      <input
        id="news-subscribe-email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="이메일 주소를 입력하세요 (예: name@company.com)"
        className="h-12 w-full rounded-button border border-border-strong bg-white px-4 text-body-sm text-text-primary outline-none placeholder:text-text-placeholder focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
      />
      <button
        type="submit"
        className="h-12 w-full rounded-button bg-accent text-body-sm font-bold text-text-inverse transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        무료 뉴스레터 구독
      </button>
    </form>
  );
}
