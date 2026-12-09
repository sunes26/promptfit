// rules.json 로더. 패턴은 정규식 문자열이며 읽을 때 한 번만 컴파일한다(대소문자 무시).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

export const DEFAULT_RULES_PATH = fileURLToPath(new URL("./rules.json", import.meta.url));

export const CATEGORIES = ["new-tech", "product", "tool", "tip", "case", "industry", "society", "unknown"] as const;
export type Category = (typeof CATEGORIES)[number];
export const PROMO_TYPES = ["none", "customer-story", "recap", "event", "partnership", "opinion"] as const;
export type PromoType = (typeof PROMO_TYPES)[number];
export const DEPTHS = ["general", "practitioner", "developer-low-level", "research"] as const;
export type Depth = (typeof DEPTHS)[number];

export type TextField = "title" | "summary" | "url";
const fieldSchema = z.enum(["title", "summary", "url"]);
const patterns = z.array(z.string().min(1));

const signalRuleSchema = z.object({
  weight: z.number(),
  fields: z.array(fieldSchema).default(["title", "summary"]),
  patterns: patterns.default([]),
  modelKey: z.boolean().default(false),
  requires: z.string().optional(),
});
const weightedSchema = z.object({ weight: z.number(), patterns });

const rulesFileSchema = z.object({
  version: z.literal(1),
  modelKey: z.object({ pattern: z.string().min(1), stopNames: z.array(z.string()) }),
  categories: z.array(
    z.object({
      category: z.enum(CATEGORIES),
      patterns: patterns.default([]),
      kinds: z.array(z.string()).default([]),
      promoTypes: z.array(z.enum(PROMO_TYPES)).default([]),
      modelKey: z.boolean().default(false),
    }),
  ),
  promo: z.record(z.string(), z.object({ fields: z.array(fieldSchema), patterns })),
  opinion: z.object({ exemptTitle: patterns, exemptUrl: patterns }),
  depth: z.record(z.string(), patterns),
  companies: z.array(z.object({ name: z.string().min(1), patterns })),
  korea: patterns,
  novelty: z.object({
    N1: signalRuleSchema,
    N2: signalRuleSchema,
    N3: signalRuleSchema,
    N4: signalRuleSchema,
    N5: z.object({ weight: z.number() }),
    decay: z.object({ factor: z.number(), promoTypes: z.array(z.enum(PROMO_TYPES)), titlePatterns: patterns }),
  }),
  innovation: z.object({
    I1: signalRuleSchema,
    I2: signalRuleSchema,
    I3: signalRuleSchema,
    I4: z.object({
      weight: z.number(),
      minIndependentSources: z.number(),
      minHnPoints: z.number(),
      minStarsDelta: z.number(),
    }),
  }),
  relevance: z.object({
    base: z.number(),
    fields: z.array(fieldSchema),
    general: weightedSchema,
    work: weightedSchema,
    howto: weightedSchema,
    policy: weightedSchema,
  }),
});
type RulesFile = z.infer<typeof rulesFileSchema>;

const compile = (list: readonly string[]): RegExp[] => list.map((p) => new RegExp(p, "i"));

export interface SignalRule {
  readonly weight: number;
  readonly fields: readonly TextField[];
  readonly patterns: readonly RegExp[];
  readonly modelKey: boolean;
  readonly requires?: string;
}
export interface WeightedRule {
  readonly weight: number;
  readonly patterns: readonly RegExp[];
}
export interface CategoryRule {
  readonly category: Category;
  readonly patterns: readonly RegExp[];
  readonly kinds: readonly string[];
  readonly promoTypes: readonly PromoType[];
  readonly modelKey: boolean;
}

export interface Rules {
  readonly modelKey: { readonly pattern: RegExp; readonly stopNames: ReadonlySet<string> };
  readonly categories: readonly CategoryRule[];
  readonly promo: Readonly<Record<string, { readonly fields: readonly TextField[]; readonly patterns: readonly RegExp[] }>>;
  readonly opinion: { readonly exemptTitle: readonly RegExp[]; readonly exemptUrl: readonly RegExp[] };
  readonly depth: Readonly<Record<string, readonly RegExp[]>>;
  readonly companies: readonly { readonly name: string; readonly patterns: readonly RegExp[] }[];
  readonly korea: readonly RegExp[];
  readonly novelty: {
    readonly N1: SignalRule;
    readonly N2: SignalRule;
    readonly N3: SignalRule;
    readonly N4: SignalRule;
    readonly N5: { readonly weight: number };
    readonly decay: { readonly factor: number; readonly promoTypes: readonly PromoType[]; readonly titlePatterns: readonly RegExp[] };
  };
  readonly innovation: {
    readonly I1: SignalRule;
    readonly I2: SignalRule;
    readonly I3: SignalRule;
    readonly I4: RulesFile["innovation"]["I4"];
  };
  readonly relevance: {
    readonly base: number;
    readonly fields: readonly TextField[];
    readonly general: WeightedRule;
    readonly work: WeightedRule;
    readonly howto: WeightedRule;
    readonly policy: WeightedRule;
  };
}

const signal = (r: z.infer<typeof signalRuleSchema>): SignalRule => ({
  weight: r.weight,
  fields: r.fields,
  patterns: compile(r.patterns),
  modelKey: r.modelKey,
  ...(r.requires ? { requires: r.requires } : {}),
});
const weighted = (r: z.infer<typeof weightedSchema>): WeightedRule => ({ weight: r.weight, patterns: compile(r.patterns) });

/** 잘못된 형식이나 정규식은 즉시 throw한다(설정 오류는 조용히 넘기지 않는다). */
export function parseRules(raw: unknown): Rules {
  const f = rulesFileSchema.parse(raw);
  return {
    modelKey: { pattern: new RegExp(f.modelKey.pattern), stopNames: new Set(f.modelKey.stopNames.map((s) => s.toLowerCase())) },
    categories: f.categories.map((c) => ({ ...c, patterns: compile(c.patterns) })),
    promo: Object.fromEntries(Object.entries(f.promo).map(([k, v]) => [k, { fields: v.fields, patterns: compile(v.patterns) }])),
    opinion: { exemptTitle: compile(f.opinion.exemptTitle), exemptUrl: compile(f.opinion.exemptUrl) },
    depth: Object.fromEntries(Object.entries(f.depth).map(([k, v]) => [k, compile(v)])),
    companies: f.companies.map((c) => ({ name: c.name, patterns: compile(c.patterns) })),
    korea: compile(f.korea),
    novelty: {
      N1: signal(f.novelty.N1),
      N2: signal(f.novelty.N2),
      N3: signal(f.novelty.N3),
      N4: signal(f.novelty.N4),
      N5: f.novelty.N5,
      decay: { ...f.novelty.decay, titlePatterns: compile(f.novelty.decay.titlePatterns) },
    },
    innovation: { I1: signal(f.innovation.I1), I2: signal(f.innovation.I2), I3: signal(f.innovation.I3), I4: f.innovation.I4 },
    relevance: {
      base: f.relevance.base,
      fields: f.relevance.fields,
      general: weighted(f.relevance.general),
      work: weighted(f.relevance.work),
      howto: weighted(f.relevance.howto),
      policy: weighted(f.relevance.policy),
    },
  };
}

export function loadRules(path: string = DEFAULT_RULES_PATH): Rules {
  return parseRules(JSON.parse(readFileSync(path, "utf8")));
}

let cached: Rules | null = null;
/** 기본 rules.json을 한 번만 읽어 재사용한다(읽기 전용 캐시). */
export function defaultRules(): Rules {
  cached ??= loadRules();
  return cached;
}

export const matchesAny = (patternsList: readonly RegExp[], text: string): boolean => patternsList.some((p) => p.test(text));
export const matchedPatterns = (patternsList: readonly RegExp[], text: string): number => patternsList.filter((p) => p.test(text)).length;

/** 제목에서 "제품명+버전" 키를 뽑는다. 예: "Welcome Qwen 4: ..." -> "qwen 4". 없으면 null. */
export function modelKeyOf(title: string, rules: Rules): string | null {
  const global = new RegExp(rules.modelKey.pattern.source, "g");
  for (const m of title.matchAll(global)) {
    const name = (m[1] ?? "").toLowerCase();
    if (name && !rules.modelKey.stopNames.has(name)) return `${name} ${m[2]}`;
  }
  return null;
}
