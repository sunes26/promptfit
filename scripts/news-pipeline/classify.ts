// 분류 표지(5.2): category, promo_type, depth, company, korea_related. 순수 함수, 패턴은 rules.json.
import { defaultRules, matchesAny, modelKeyOf, type Category, type Depth, type PromoType, type Rules, type TextField } from "./rules";
import type { Candidate } from "./types";

export interface Classification {
  readonly category: Category;
  readonly promoType: PromoType;
  readonly depth: Depth;
  readonly company: string | null;
  readonly koreaRelated: boolean;
}

/** 규칙이 보는 필드별 텍스트. url은 호스트+경로만 쓴다. */
export function textOf(c: Candidate, fields: readonly TextField[]): string {
  const parts = fields.map((f) => (f === "title" ? c.title : f === "summary" ? c.summaryRaw : c.url));
  return parts.join("\n");
}

const PROMO_ORDER = ["customer-story", "event", "partnership", "recap"] as const;

function isOpinion(c: Candidate, rules: Rules): boolean {
  if (c.kind !== "community") return false;
  if (matchesAny(rules.opinion.exemptTitle, c.title) || matchesAny(rules.opinion.exemptUrl, c.url)) return false;
  // 출시·공개 동사가 제목에 있으면 소식으로 본다(N1 패턴 재사용).
  return !matchesAny(rules.novelty.N1.patterns, c.title);
}

export function promoTypeOf(c: Candidate, rules: Rules = defaultRules()): PromoType {
  for (const type of PROMO_ORDER) {
    const rule = rules.promo[type];
    if (rule && matchesAny(rule.patterns, textOf(c, rule.fields))) return type;
  }
  return isOpinion(c, rules) ? "opinion" : "none";
}

export function depthOf(c: Candidate, rules: Rules = defaultRules()): Depth {
  const text = textOf(c, ["title", "summary", "url"]);
  for (const depth of ["developer-low-level", "research", "practitioner"] as const) {
    if (matchesAny(rules.depth[depth] ?? [], text)) return depth;
  }
  return "general";
}

export function categoryOf(c: Candidate, promoType: PromoType, rules: Rules = defaultRules()): Category {
  const text = textOf(c, ["title", "url"]);
  const hasModelKey = modelKeyOf(c.title, rules) !== null;
  for (const rule of rules.categories) {
    if (rule.promoTypes.includes(promoType)) return rule.category;
    if (rule.kinds.includes(c.kind)) return rule.category;
    if (rule.modelKey && hasModelKey) return rule.category;
    if (matchesAny(rule.patterns, text)) return rule.category;
  }
  return "unknown";
}

export function companyOf(c: Candidate, rules: Rules = defaultRules()): string | null {
  if (c.company) return c.company;
  const text = `${c.title}\n${c.url}`;
  return rules.companies.find((co) => matchesAny(co.patterns, text))?.name ?? null;
}

export function koreaRelatedOf(c: Candidate, rules: Rules = defaultRules()): boolean {
  return c.language === "ko" || matchesAny(rules.korea, `${c.title}\n${c.summaryRaw}`);
}

export function classify(c: Candidate, rules: Rules = defaultRules()): Classification {
  const promoType = promoTypeOf(c, rules);
  return {
    category: categoryOf(c, promoType, rules),
    promoType,
    depth: depthOf(c, rules),
    company: companyOf(c, rules),
    koreaRelated: koreaRelatedOf(c, rules),
  };
}
