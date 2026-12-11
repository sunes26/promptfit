import { createInputSchema, type CreateInput } from "../schema";
import { templateToBody, type TemplateVariableLike } from "../blanks";
import { templateSourceRef } from "../source";

/** 템플릿 한 건에서 보관함이 쓰는 값만 */
export interface TemplateLike {
  id: string;
  slug: string;
  title: string;
  template: string;
  variables: readonly TemplateVariableLike[];
}

/** 템플릿 → 보관함 저장 입력. 한도·형식이 맞지 않으면 null. */
export function templateEntryToInput(entry: TemplateLike): CreateInput | null {
  const body = templateToBody(entry.template, entry.variables);
  const parsed = createInputSchema.safeParse({
    title: entry.title,
    body,
    originalBody: body,
    sourceType: "template",
    sourceRef: templateSourceRef(entry.id),
    sourceHref: `/prompts/${entry.slug}`,
    blankValues: {},
    memo: "",
  });
  return parsed.success ? parsed.data : null;
}

/** id 목록에 맞는 템플릿을 입력으로 바꾼다. 없는 id·중복 id·변환 실패는 missing으로 센다. */
export function findTemplateInputs(
  ids: readonly string[],
  entries: readonly TemplateLike[],
): { inputs: CreateInput[]; missing: number } {
  const byId = new Map(entries.map((e) => [e.id, e]));
  const seen = new Set<string>();
  const inputs: CreateInput[] = [];
  let missing = 0;
  for (const id of ids) {
    const entry = byId.get(id);
    const input = entry && !seen.has(id) ? templateEntryToInput(entry) : null;
    seen.add(id);
    if (input) inputs.push(input);
    else missing += 1;
  }
  return { inputs, missing };
}
