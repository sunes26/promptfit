import { cn } from "@/components/ui/cn";

const TABS = [
  { preview: false, label: "쓰기" },
  { preview: true, label: "미리보기" },
] as const;

interface EditorModeTabsProps {
  preview: boolean;
  onSelect: (preview: boolean) => void;
}

export function EditorModeTabs({ preview, onSelect }: EditorModeTabsProps) {
  return (
    <div role="group" aria-label="쓰기·미리보기 전환" className="flex gap-1 border-b border-border-strong px-2">
      {TABS.map((tab) => (
        <button
          key={tab.label}
          type="button"
          aria-pressed={preview === tab.preview}
          onClick={() => onSelect(tab.preview)}
          className={cn(
            "inline-flex min-h-11 items-center border-b-2 px-4 text-caption transition-colors",
            "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent",
            preview === tab.preview
              ? "border-accent font-bold text-text-primary"
              : "border-transparent font-medium text-text-secondary hover:text-text-primary",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
