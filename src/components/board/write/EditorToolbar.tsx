"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { cn } from "@/components/ui/cn";
import {
  BOARD_IMAGE_ACCEPT,
  BOARD_IMAGE_MAX_BYTES,
  BOARD_IMAGE_MAX_PER_POST,
  BOARD_IMAGE_MESSAGES as MESSAGES,
  BOARD_IMAGE_MIME,
} from "@/lib/board/image-format";
import { shrinkForUpload } from "@/lib/board/image-shrink";
import type { FormatKind } from "./editor-format";

interface ToolbarAction {
  kind: FormatKind;
  label: string;
  ariaLabel: string;
  bold?: boolean;
}

const ACTIONS: readonly ToolbarAction[] = [
  { kind: "bold", label: "굵게", ariaLabel: "굵게 서식 넣기", bold: true },
  { kind: "list", label: "목록", ariaLabel: "목록 서식 넣기" },
  { kind: "link", label: "링크", ariaLabel: "링크 서식 넣기" },
  { kind: "prompt", label: "프롬프트 블록", ariaLabel: "프롬프트 블록 서식 넣기" },
];

const BUTTON =
  "inline-flex min-h-11 items-center rounded-md px-2.5 text-caption text-text-secondary transition-colors " +
  "hover:bg-bg-surface-2 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-1 " +
  "focus-visible:outline-accent md:min-h-9";

const ALLOWED_MIME = new Set<string>(Object.values(BOARD_IMAGE_MIME));
const UPLOAD_URL = "/api/board/images";

interface EditorToolbarProps {
  onFormat: (kind: FormatKind) => void;
  /** 지금 본문에 들어 있는 사진 수(글 하나에 10장까지) */
  imageCount: number;
  /** 올린 사진의 주소를 본문 커서 위치에 넣는다. */
  onInsertImage: (url: string) => void;
}

type UploadResult = { readonly ok: true; readonly url: string } | { readonly ok: false; readonly message: string };

function messageForStatus(status: number): string {
  if (status === 413) return MESSAGES.tooBig;
  if (status === 415) return MESSAGES.badType;
  if (status === 429) return MESSAGES.limited;
  if (status === 401) return MESSAGES.login;
  if (status === 403) return MESSAGES.forbidden;
  return MESSAGES.failed;
}

async function uploadImage(file: File): Promise<UploadResult> {
  const form = new FormData();
  form.append("file", file);
  try {
    const response = await fetch(UPLOAD_URL, { method: "POST", body: form });
    let json: { success?: unknown; error?: unknown; data?: { url?: unknown } } | null = null;
    try {
      json = await response.json();
    } catch {
      json = null;
    }
    const url = json?.data?.url;
    if (response.ok && json?.success === true && typeof url === "string") return { ok: true, url };
    const message = typeof json?.error === "string" && json.error ? json.error : messageForStatus(response.status);
    return { ok: false, message };
  } catch {
    return { ok: false, message: MESSAGES.network };
  }
}

/** 올리기 전에 브라우저에서 형식을 먼저 걸러 본다(서버가 다시 검사한다). 이유 문구, 통과하면 null. */
function precheck(file: File): string | null {
  return ALLOWED_MIME.has(file.type) ? null : MESSAGES.badType;
}

/** 브라우저에서 2048px·4MB 안으로 줄인 뒤 올린다. 줄여도 4MB를 넘으면(큰 GIF 등) 올리지 않는다. */
async function shrinkAndUpload(file: File): Promise<UploadResult> {
  const ready = await shrinkForUpload(file);
  if (ready.size > BOARD_IMAGE_MAX_BYTES) return { ok: false, message: MESSAGES.shrinkFailed };
  return uploadImage(ready);
}

export function EditorToolbar({ onFormat, imageCount, onInsertImage }: EditorToolbarProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const busy = useRef(false);
  const [uploading, setUploading] = useState(0);
  const [failures, setFailures] = useState<readonly string[]>([]);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0 || busy.current) return;

    const errors: string[] = [];
    const queue: File[] = [];
    let room = Math.max(0, BOARD_IMAGE_MAX_PER_POST - imageCount);
    for (const file of files) {
      const reason = precheck(file) ?? (room > 0 ? null : MESSAGES.tooMany);
      if (reason) {
        errors.push(`${file.name}: ${reason}`);
        continue;
      }
      room -= 1;
      queue.push(file);
    }
    setFailures(errors);
    if (queue.length === 0) return;

    busy.current = true;
    setUploading(queue.length);
    try {
      for (const file of queue) {
        const result = await shrinkAndUpload(file);
        if (result.ok) onInsertImage(result.url);
        else errors.push(`${file.name}: ${result.message}`);
      }
    } finally {
      busy.current = false;
      setUploading(0);
      setFailures([...errors]);
    }
  }

  return (
    <>
      <div role="group" aria-label="글 서식" className="flex flex-wrap items-center gap-x-1 border-b border-border-strong bg-bg-surface px-2 py-1">
        {ACTIONS.map((action) => (
          <button
            key={action.kind}
            type="button"
            aria-label={action.ariaLabel}
            onClick={() => onFormat(action.kind)}
            className={cn(BUTTON, action.bold ? "font-bold" : "font-medium")}
          >
            {action.label}
          </button>
        ))}
        <button
          type="button"
          aria-label="이미지 첨부"
          disabled={uploading > 0}
          onClick={() => inputRef.current?.click()}
          className={cn(BUTTON, "font-medium disabled:cursor-not-allowed disabled:opacity-60")}
        >
          이미지
        </button>
        <input
          ref={inputRef}
          type="file"
          hidden
          multiple
          accept={BOARD_IMAGE_ACCEPT}
          aria-label="첨부할 사진 고르기"
          onChange={handleFiles}
        />
      </div>
      <div role="status" aria-live="polite" className={uploading > 0 ? "bg-bg-surface px-4 py-2 text-caption font-medium text-accent" : "sr-only"}>
        {uploading > 0 ? (
          <>
            {`사진 ${uploading}장 올리는 중…`}
            <span className="hidden font-normal text-text-secondary md:inline"> 다 올라가면 본문 커서 자리에 사진 주소가 들어가요.</span>
          </>
        ) : null}
      </div>
      {failures.length > 0 ? (
        <div role="alert" className="flex flex-col gap-0.5 bg-error-weak px-4 py-2 text-caption font-medium text-error-strong">
          {failures.map((message, index) => (
            <p key={index}>{message}</p>
          ))}
        </div>
      ) : null}
    </>
  );
}
