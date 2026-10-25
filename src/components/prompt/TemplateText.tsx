import { splitTemplate, type TemplateVariable } from "./template";

export interface TemplateTextProps {
  template: string;
  variables: readonly TemplateVariable[];
}

/** 템플릿 글자를 보여 주고 빈칸은 [라벨] 형광펜으로 표시한다. */
export function TemplateText({ template, variables }: TemplateTextProps) {
  return (
    <>
      {splitTemplate(template, variables).map((part, i) =>
        part.kind === "blank" ? (
          <mark key={i} className="hl">
            [{part.label}]
          </mark>
        ) : (
          <span key={i}>{part.value}</span>
        ),
      )}
    </>
  );
}
