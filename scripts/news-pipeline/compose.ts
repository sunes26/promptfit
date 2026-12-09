// 주간 편성 검사(2.2). 경고용이며 발행을 막지 않는다. 순수 함수.
export interface CompositionItem {
  readonly category: string;
  readonly isNewTech: boolean;
  readonly company: string | null;
  readonly korea: boolean;
  readonly manual: boolean;
  readonly promoType: string;
}

export interface CompositionViolation {
  readonly code: string;
  readonly message: string;
}

export const MIN_ITEMS = 10;

const count = (items: readonly CompositionItem[], pred: (i: CompositionItem) => boolean): number => items.filter(pred).length;

function companyViolations(items: readonly CompositionItem[], max: number): CompositionViolation[] {
  const out: CompositionViolation[] = [];
  const byCompany = new Map<string, CompositionItem[]>();
  for (const i of items) {
    if (!i.company) continue;
    const key = i.company.trim().toLowerCase();
    byCompany.set(key, [...(byCompany.get(key) ?? []), i]);
  }
  for (const [name, list] of byCompany) {
    if (list.length > max) {
      out.push({ code: "COMPANY_MAX", message: `같은 회사(${list[0]?.company ?? name}) 소식이 ${list.length}건으로 상한 ${max}건을 넘음` });
    }
    const cats = list.map((i) => i.category);
    if (new Set(cats).size < cats.length) {
      out.push({ code: "COMPANY_SAME_CATEGORY", message: `같은 회사(${list[0]?.company ?? name}) 소식끼리 카테고리가 겹침` });
    }
  }
  const distinct = byCompany.size;
  if (distinct < 5) out.push({ code: "COMPANY_DIVERSITY", message: `서로 다른 회사·기관이 ${distinct}곳(최소 5곳)` });
  return out;
}

export function checkComposition(items: readonly CompositionItem[]): CompositionViolation[] {
  const n = items.length;
  const v: CompositionViolation[] = [];
  const add = (code: string, message: string) => v.push({ code, message });
  const cap = (ratio: number): number => Math.floor(n * ratio);

  if (n < MIN_ITEMS) add("COUNT_MIN", `소식이 ${n}건으로 최소 ${MIN_ITEMS}건에 못 미침`);
  const newTech = count(items, (i) => i.isNewTech);
  if (newTech < 3) add("NEW_TECH_MIN", `신기술 소식이 ${newTech}건(최소 3건)`);
  const productTool = count(items, (i) => i.category === "product" || i.category === "tool");
  if (productTool < 2) add("PRODUCT_TOOL_MIN", `제품·도구 소식이 ${productTool}건(최소 2건)`);
  const tips = count(items, (i) => i.category === "tip");
  if (tips < 1) add("TIP_MIN", "팁 소식이 없음(최소 1건)");
  if (tips > cap(0.2)) add("TIP_MAX", `팁 소식이 ${tips}건으로 상한 ${cap(0.2)}건을 넘음`);
  const socInd = count(items, (i) => i.category === "society" || i.category === "industry");
  if (socInd < 1) add("SOCIETY_INDUSTRY_MIN", "사회·산업 소식이 없음(최소 1건)");
  if (socInd > cap(0.3)) add("SOCIETY_INDUSTRY_MAX", `사회·산업 소식이 ${socInd}건으로 상한 ${cap(0.3)}건을 넘음`);
  const cases = count(items, (i) => i.category === "case");
  if (cases > cap(0.2)) add("CASE_MAX", `사례 소식이 ${cases}건으로 상한 ${cap(0.2)}건을 넘음`);
  const stories = count(items, (i) => i.promoType === "customer-story");
  if (stories > 1) add("CUSTOMER_STORY_MAX", `기업 고객 사례가 ${stories}건(주 1건까지)`);
  v.push(...companyViolations(items, cap(0.3)));
  if (count(items, (i) => i.korea) < 1) add("KOREA_MIN", "한국 관련 소식이 없음(최소 1건)");
  const manual = count(items, (i) => i.manual);
  if (manual < 2) add("MANUAL_MIN", `수동 제출 출신이 ${manual}건(최소 2건)`);
  return v;
}
