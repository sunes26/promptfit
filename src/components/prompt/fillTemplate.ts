export interface FillVariable {
  key: string;
  label: string;
}

export type FillPart =
  | { kind: "text"; value: string }
  | { kind: "filled"; key: string; value: string }
  | { kind: "blank"; key: string; label: string };

const PLACEHOLDER = /\{\{(\w+)\}\}/g;

function usable(value: string | undefined): value is string {
  return value !== undefined && value.trim() !== "";
}

function labelOf(key: string, variables: readonly FillVariable[]): string {
  return variables.find((v) => v.key === key)?.label ?? key;
}

/**
 * 템플릿의 {{key}}를 값으로 바꾼 글자를 돌려준다.
 * 값이 없거나 공백뿐이면 [라벨]로 남긴다(라벨이 없으면 key). 값은 치환 함수 안에서만 쓰이므로
 * `$&` 같은 특수 패턴이 해석되지 않는다.
 */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, string>>,
  variables: readonly FillVariable[] = [],
): string {
  return template.replace(PLACEHOLDER, (_match, key: string) => {
    const value = Object.hasOwn(values, key) ? values[key] : undefined;
    return usable(value) ? value.trim() : `[${labelOf(key, variables)}]`;
  });
}

/** 미리보기용: 글자 / 채워진 값 / 남은 빈칸 조각으로 나눈다. */
export function fillSegments(
  template: string,
  values: Readonly<Record<string, string>>,
  variables: readonly FillVariable[] = [],
): FillPart[] {
  const parts: FillPart[] = [];
  let last = 0;
  for (const m of template.matchAll(PLACEHOLDER)) {
    const at = m.index ?? 0;
    const key = m[1];
    if (at > last) parts.push({ kind: "text", value: template.slice(last, at) });
    const value = Object.hasOwn(values, key) ? values[key] : undefined;
    parts.push(
      usable(value)
        ? { kind: "filled", key, value: value.trim() }
        : { kind: "blank", key, label: labelOf(key, variables) },
    );
    last = at + m[0].length;
  }
  if (last < template.length) parts.push({ kind: "text", value: template.slice(last) });
  return parts;
}

/** 템플릿에 나오는 서로 다른 빈칸 중 아직 비어 있는 개수. */
export function countBlanks(template: string, values: Readonly<Record<string, string>>): number {
  const keys = new Set(
    fillSegments(template, values)
      .filter((p) => p.kind === "blank")
      .map((p) => p.key),
  );
  return keys.size;
}
