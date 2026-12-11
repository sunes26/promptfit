"use client";

import { Pencil } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { CONTROL_BASE, controlBorder } from "@/components/ui/Field";
import { VAULT_LIMITS } from "@/lib/vault/types";

export interface TitleFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** 처음부터 입력칸으로 연다(새 프롬프트) */
  startEditing?: boolean;
}

/** 제목 글자 + 연필 버튼. 연필을 누르면 바로 고칠 수 있고, Enter나 포커스가 나가면 글자로 돌아간다. */
export function TitleField({ value, onChange, placeholder, startEditing = false }: TitleFieldProps) {
  const [editing, setEditing] = useState(startEditing);
  const inputRef = useRef<HTMLInputElement>(null);
  const focusOnOpen = useRef(false);
  const focusOnClose = useRef(false);
  const penRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (editing && focusOnOpen.current) {
      focusOnOpen.current = false;
      inputRef.current?.focus();
    }
    if (!editing && focusOnClose.current) {
      focusOnClose.current = false;
      penRef.current?.focus();
    }
  }, [editing]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        aria-label="제목"
        value={value}
        maxLength={VAULT_LIMITS.title}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          // 다른 칸으로 옮겨 간 게 아니라 포커스가 갈 곳을 잃었다면 연필 버튼으로 돌려 보낸다.
          if (e.relatedTarget === null) focusOnClose.current = true;
          setEditing(false);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            // 포커스가 옮겨 간 연필 버튼이 같은 Enter로 눌리지 않게 막는다.
            e.preventDefault();
            // 입력칸이 사라져 포커스가 body로 떨어지지 않도록 연필 버튼으로 돌려 보낸다.
            focusOnClose.current = true;
            setEditing(false);
          }
        }}
        className={`${CONTROL_BASE} ${controlBorder(false)} h-12 px-4 text-h4 font-bold md:text-h3`}
      />
    );
  }
  return (
    <div className="flex min-w-0 items-center gap-2">
      <h1 className="min-w-0 break-words text-h2 font-bold text-text-primary md:text-h1">
        {value.trim() === "" ? <span className="text-text-tertiary">{placeholder}</span> : value}
      </h1>
      <button
        ref={penRef}
        type="button"
        aria-label="제목 고치기"
        onClick={() => {
          focusOnOpen.current = true;
          setEditing(true);
        }}
        className="grid size-11 shrink-0 place-items-center rounded-full text-text-secondary hover:bg-bg-surface hover:text-text-primary"
      >
        <Pencil aria-hidden="true" size={18} />
      </button>
    </div>
  );
}
