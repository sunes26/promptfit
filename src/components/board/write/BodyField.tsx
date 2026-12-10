import { useEffect, useState, type Ref } from "react";
import { AlertCircle } from "lucide-react";
import { RichBody } from "@/components/board/detail/RichBody";
import { cn } from "@/components/ui/cn";
import { Field } from "@/components/ui/Field";
import { parseBody } from "@/lib/board/body-format";
import { countBodyImages } from "@/lib/board/image-format";
import type { FormatKind } from "./editor-format";
import { EditorModeTabs } from "./EditorModeTabs";
import { EditorToolbar } from "./EditorToolbar";
import { WritingGuideBox } from "./WritingGuideBox";

interface BodyFieldProps {
  value: string;
  error?: string;
  textareaRef: Ref<HTMLTextAreaElement>;
  /** 미리보기의 프롬프트 블록 제목(상세와 같게) */
  promptLabel: string;
  onChange: (value: string) => void;
  onFormat: (kind: FormatKind) => void;
  /** 올린 사진의 주소를 커서 위치에 넣는다. */
  onInsertImage: (url: string) => void;
}

/** "returned": 미리보기 중에 내용 오류가 나서 쓰기로 되돌아온 상태(입력칸에 초점을 준다). */
type Mode = "write" | "preview" | "returned";

export function BodyField({ value, error, textareaRef, promptLabel, onChange, onFormat, onInsertImage }: BodyFieldProps) {
  const [mode, setMode] = useState<Mode>("write");
  const preview = mode === "preview" && !error;
  if (mode === "preview" && error) setMode("returned");

  useEffect(() => {
    // 앞 항목(분류·제목) 오류로 이미 초점이 옮겨졌으면 가져오지 않는다.
    if (mode === "returned" && !document.activeElement?.id.startsWith("write-")) {
      document.getElementById("write-body")?.focus();
    }
  }, [mode]);

  return (
    <Field label="내용" id="write-body" required error={undefined}>
      {(control) => (
        <>
          <div
            className={cn(
              "overflow-hidden rounded-xl border bg-bg-card focus-within:border-accent focus-within:ring-1 focus-within:ring-accent",
              error ? "border-error ring-1 ring-error" : "border-border-input",
            )}
          >
            <EditorModeTabs preview={preview} onSelect={(next) => setMode(next ? "preview" : "write")} />
            <div hidden={preview}>
              <EditorToolbar onFormat={onFormat} imageCount={countBodyImages(value)} onInsertImage={onInsertImage} />
              <textarea
                {...control}
                name="body"
                ref={textareaRef}
                value={value}
                placeholder="내용을 입력하세요."
                aria-describedby={[control["aria-describedby"], error ? "write-body-error" : undefined].filter(Boolean).join(" ") || undefined}
                aria-invalid={error ? true : undefined}
                onChange={(event) => onChange(event.target.value)}
                className="block min-h-[280px] w-full resize-y bg-transparent px-5 py-[18px] text-body-sm text-text-primary placeholder:text-text-placeholder focus:outline-none md:min-h-[380px]"
              />
              <WritingGuideBox />
            </div>
            {preview ? (
              <div
                role="region"
                aria-label="미리보기"
                className="flex min-h-[280px] flex-col gap-4 px-5 py-[18px] text-[0.9375rem] leading-[1.65] break-words text-text-primary md:min-h-[380px] md:text-[1rem] md:leading-[1.7]"
              >
                {value.trim() ? (
                  <RichBody blocks={parseBody(value)} promptLabel={promptLabel} />
                ) : (
                  <p className="text-text-placeholder">미리 볼 내용이 없어요.</p>
                )}
              </div>
            ) : null}
          </div>
          <p className="text-caption text-text-tertiary">
            사진은 jpg·png·webp·gif, 한 장에 5MB까지, 글 하나에 10장까지 올릴 수 있어요. 사진 속 위치 정보(EXIF)는 올릴 때 지워요.
          </p>
          {error ? (
            <p id="write-body-error" className="flex items-start gap-1.5 text-label leading-[1.5] text-error-strong">
              <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" className="mt-px shrink-0" />
              <span>{error}</span>
            </p>
          ) : null}
        </>
      )}
    </Field>
  );
}
