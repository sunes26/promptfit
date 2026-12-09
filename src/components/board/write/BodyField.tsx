import type { Ref } from "react";
import { AlertCircle } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { Field } from "@/components/ui/Field";
import type { FormatKind } from "./editor-format";
import { EditorToolbar } from "./EditorToolbar";
import { WritingGuideBox } from "./WritingGuideBox";

interface BodyFieldProps {
  value: string;
  error?: string;
  textareaRef: Ref<HTMLTextAreaElement>;
  onChange: (value: string) => void;
  onFormat: (kind: FormatKind) => void;
}

export function BodyField({ value, error, textareaRef, onChange, onFormat }: BodyFieldProps) {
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
            <EditorToolbar onFormat={onFormat} />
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
