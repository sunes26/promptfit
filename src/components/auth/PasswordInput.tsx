"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Input, type InputProps } from "@/components/ui/Input";

/** 비밀번호 칸 + 오른쪽 '보기' 버튼 */
export function PasswordInput(props: Omit<InputProps, "type" | "variant">) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={shown ? "text" : "password"} className="pr-20" />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-pressed={shown}
        aria-label={shown ? `${props.label} 숨기기` : `${props.label} 보기`}
        className="absolute right-1 top-[30px] inline-flex h-9 items-center gap-1 rounded-control px-2 text-caption text-text-secondary hover:bg-bg-surface"
      >
        <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
        {shown ? "숨기기" : "보기"}
      </button>
    </div>
  );
}
