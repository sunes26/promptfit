"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, Info } from "lucide-react";
import clsx from "clsx";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import {
  CONTACT_BODY_MAX,
  CONTACT_BODY_MIN,
  CONTACT_CATEGORIES,
  CONTACT_MESSAGES as MSG,
  type ContactCategory,
} from "@/lib/contact-shared";

type Status = "idle" | "sending" | "done";

interface ErrorBody {
  error?: { message?: unknown };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function sendContact(payload: Record<string, string>): Promise<string | null> {
  try {
    const response = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (response.ok) return null;
    const data = (await response.json().catch(() => ({}))) as ErrorBody;
    const message = data.error?.message;
    return typeof message === "string" && message ? message : MSG.server;
  } catch {
    return MSG.server;
  }
}

function CategoryRadios({
  value,
  error,
  onChange,
}: {
  value: ContactCategory | "";
  error: string;
  onChange: (next: ContactCategory) => void;
}) {
  const groupId = useId();
  const errorId = `${groupId}-error`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined}>
      <legend className="text-label font-bold text-text-primary">
        어떤 문의인가요? <span className="font-normal text-text-secondary">(하나 고르기)</span>
      </legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {CONTACT_CATEGORIES.map((item) => {
          const checked = value === item.value;
          return (
            <label
              key={item.value}
              className={clsx(
                "flex min-h-11 cursor-pointer items-center gap-3 rounded-control border px-4 py-2.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent",
                checked ? "border-accent bg-accent-weak" : "border-border-default bg-bg-card hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name={`${groupId}-category`}
                value={item.value}
                checked={checked}
                onChange={() => onChange(item.value)}
                className="size-5 shrink-0 accent-accent focus-visible:outline-none"
              />
              <span className="text-body-sm font-semibold text-text-primary">{item.label}</span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="mt-1.5 text-caption text-error-strong">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function bodyError(length: number): string {
  if (length < CONTACT_BODY_MIN) return MSG.tooShort;
  return length > CONTACT_BODY_MAX ? MSG.tooLong : "";
}

/** 사이트 안 문의 폼. 이름·전화번호는 받지 않고, 답장용 이메일은 선택이다. */
export function ContactForm() {
  const [category, setCategory] = useState<ContactCategory | "">("");
  const [email, setEmail] = useState("");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState({ category: "", email: "", body: "" });
  const [formError, setFormError] = useState("");
  const honeypot = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);
  const formErrorId = useId();

  // 폼이 사라지므로 성공 문구로 초점을 옮긴다.
  useEffect(() => {
    if (status === "done") doneRef.current?.focus();
  }, [status]);

  function validate(): boolean {
    const trimmedEmail = email.trim();
    const next = {
      category: category === "" ? MSG.category : "",
      email: trimmedEmail !== "" && !EMAIL_PATTERN.test(trimmedEmail) ? MSG.email : "",
      body: bodyError(body.trim().length),
    };
    setErrors(next);
    return next.category === "" && next.email === "" && next.body === "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (status === "sending" || !validate() || category === "") return;
    setStatus("sending");
    setFormError("");
    const failure = await sendContact({
      category,
      replyEmail: email.trim(),
      body: body.trim(),
      website: honeypot.current?.value ?? "",
    });
    if (failure) {
      setFormError(failure);
      setStatus("idle");
      return;
    }
    setCategory("");
    setEmail("");
    setBody("");
    setStatus("done");
  }

  if (status === "done") {
    return (
      <div className="flex flex-col items-start gap-3 py-2">
        <CheckCircle2 aria-hidden="true" size={32} strokeWidth={1.75} className="text-accent" />
        <h3 ref={doneRef} tabIndex={-1} className="text-h4 font-semibold text-text-primary outline-none">
          {MSG.success}
        </h3>
        <Button variant="secondary" onClick={() => setStatus("idle")}>
          다른 문의 보내기
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <CategoryRadios
        value={category}
        error={errors.category}
        onChange={(next) => {
          setCategory(next);
          setErrors((prev) => ({ ...prev, category: "" }));
        }}
      />
      <Input
        label="답장 받을 이메일 (선택)"
        type="email"
        autoComplete="email"
        hint="답장이 필요하면 적어 주세요. 문의 처리 후 90일 안에 지워요."
        value={email}
        error={errors.email || undefined}
        onChange={(e) => setEmail(e.target.value)}
      />
      <div>
        <Textarea
          label="내용"
          required
          rows={5}
          maxLength={CONTACT_BODY_MAX}
          hint="주민등록번호·계좌번호 등은 적지 마세요."
          value={body}
          error={errors.body || undefined}
          onChange={(e) => setBody(e.target.value)}
        />
        <p className="mt-1 text-right text-caption tabular-nums text-text-secondary" aria-hidden="true">
          {body.length}/{CONTACT_BODY_MAX}
        </p>
      </div>

      {/* 사람에게는 보이지 않는 칸: 봇만 채운다. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          웹사이트
          <input ref={honeypot} type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      <p className="flex items-center gap-2 rounded-control bg-bg-surface px-3 py-2.5 text-caption text-text-secondary">
        <Info aria-hidden="true" size={16} strokeWidth={1.75} className="shrink-0" />
        이름과 전화번호는 받지 않아요.
      </p>

      <div aria-live="polite">
        {formError ? (
          <p id={formErrorId} className="text-caption text-error-strong">
            {formError}
          </p>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={status === "sending"} aria-describedby={formError ? formErrorId : undefined}>
          {status === "sending" ? "보내는 중" : "문의 보내기"}
        </Button>
      </div>
    </form>
  );
}
