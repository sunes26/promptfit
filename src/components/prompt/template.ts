export interface TemplateVariable {
  key: string;
  label: string;
}

export type TemplatePart = { kind: "text"; value: string } | { kind: "blank"; label: string };

/** 템플릿 원문을 글자와 [빈칸 라벨] 조각으로 나눈다. */
export function splitTemplate(template: string, variables: readonly TemplateVariable[]): TemplatePart[] {
  const labels = new Map(variables.map((v) => [v.key, v.label]));
  const parts: TemplatePart[] = [];
  let last = 0;
  for (const m of template.matchAll(/\{\{(\w+)\}\}/g)) {
    const at = m.index ?? 0;
    if (at > last) parts.push({ kind: "text", value: template.slice(last, at) });
    parts.push({ kind: "blank", label: labels.get(m[1]) ?? m[1] });
    last = at + m[0].length;
  }
  if (last < template.length) parts.push({ kind: "text", value: template.slice(last) });
  return parts;
}

/** 카드 미리보기용으로 앞쪽 비어 있지 않은 줄만 남긴다. */
export function previewTemplate(template: string, maxLines: number): { text: string; truncated: boolean } {
  const lines = template.split(/\r?\n/).filter((l) => l.trim() !== "");
  return { text: lines.slice(0, maxLines).join("\n"), truncated: lines.length > maxLines };
}
