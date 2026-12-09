import { cn } from "@/components/ui/cn";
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

const IMAGE_HINT = "이미지 첨부는 아직 준비 중이에요";
const IMAGE_HINT_ID = "write-toolbar-image-hint";

interface EditorToolbarProps {
  onFormat: (kind: FormatKind) => void;
}

export function EditorToolbar({ onFormat }: EditorToolbarProps) {
  return (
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
      {/* disabled 대신 aria-disabled: 키보드·스크린리더가 버튼을 찾고 사유를 읽을 수 있다. 핸들러가 없어 눌러도 동작하지 않는다. */}
      <button
        type="button"
        aria-disabled="true"
        aria-label="이미지 첨부 (준비 중)"
        aria-describedby={IMAGE_HINT_ID}
        title={IMAGE_HINT}
        className={cn(BUTTON, "cursor-not-allowed font-medium opacity-60 hover:bg-transparent hover:text-text-secondary")}
      >
        이미지
      </button>
      <span id={IMAGE_HINT_ID} className="sr-only">
        {IMAGE_HINT}
      </span>
    </div>
  );
}
