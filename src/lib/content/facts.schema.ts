import { z } from "@/lib/zod";
import { TOOLS } from "./schema";

/**
 * 사실(Fact) 단일 출처 파일(content/facts/facts.json)의 형식.
 * 규칙은 design §7-2·§7-4, 구현 계획 §2-3. 낡음 기준 일수는 policy 한 곳에서만 정한다(첫 분기 뒤 조정할 제안값).
 */

export const FACT_KINDS = [
  "price", // 요금·금액
  "limit", // 한도·업로드 수치
  "menu", // 메뉴·버튼 이름·설정 경로
  "policy", // 개인정보·학습·보관 정책
  "feature", // 기능 존재 여부
  "number", // 그 밖의 수치
  "law", // 법령·공식 지침
  "contact", // 전화번호·신고처
  "recommendation", // 프롬핏의 운영 추천(출처 있는 사실만 이유로)
  "model-role", // 모델 이름 대신 역할 표현
] as const;

export const CONFIDENCES = ["H", "M", "L"] as const;
/** 보인 화면의 계정 종류. paid면 무료 계정 화면과 다를 수 있다. */
export const OBSERVED_PLANS = ["free", "paid"] as const;

export type FactKind = (typeof FACT_KINDS)[number];
export type Confidence = (typeof CONFIDENCES)[number];
export type ObservedPlan = (typeof OBSERVED_PLANS)[number];

const FACT_ID = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

/** 달력에 있는 YYYY-MM-DD만 통과(2026-02-30 같은 값을 걸러낸다). */
export const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "날짜는 YYYY-MM-DD")
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, "달력에 없는 날짜예요");

export const factSchema = z
  .object({
    id: z
      .string()
      .regex(FACT_ID, "id는 영문 소문자·숫자와 . - 만 써요(예: claude.free.upload-limit)"),
    kind: z.enum(FACT_KINDS),
    /** 운영자가 알아보는 짧은 이름(본문에는 안 나온다) */
    label: z.string().trim().min(2),
    /** 본문에 그대로 들어가는 한국어 문구. 모델 이름은 쓰지 않는다 */
    value: z.string().trim().min(1, "value가 비어 있어요"),
    tools: z.array(z.enum(TOOLS)).min(1),
    sourceUrls: z.array(z.url()),
    verifiedAt: isoDateString,
    confidence: z.enum(CONFIDENCES),
    owner: z.string().trim().min(1),
    note: z.string().optional(),
    /** 앱 화면을 직접 보고 적었을 때 그 계정 종류 */
    observedPlan: z.enum(OBSERVED_PLANS).optional(),
  })
  .superRefine((f, ctx) => {
    if (f.confidence === "H" && f.sourceUrls.length < 2) {
      ctx.addIssue({ code: "custom", path: ["sourceUrls"], message: "신뢰도 H는 공식 출처가 2곳 이상이어야 해요" });
    }
    if (f.confidence === "M" && f.sourceUrls.length < 1) {
      ctx.addIssue({ code: "custom", path: ["sourceUrls"], message: "신뢰도 M도 출처가 1곳 이상 있어야 해요" });
    }
    if (new Set(f.sourceUrls).size !== f.sourceUrls.length) {
      ctx.addIssue({ code: "custom", path: ["sourceUrls"], message: "같은 출처가 두 번 들어 있어요" });
    }
    if (f.observedPlan === "paid") {
      if (f.confidence === "H") {
        ctx.addIssue({ code: "custom", path: ["confidence"], message: "유료 계정 화면만 본 사실은 H가 될 수 없어요(무료 화면과 다를 수 있어요)" });
      }
      if (!f.note?.trim()) {
        ctx.addIssue({ code: "custom", path: ["note"], message: "유료 계정에서 본 사실은 note에 어느 계정이었는지 적어요" });
      }
    }
  });

export const factPolicySchema = z
  .object({
    /** 이 일수를 넘으면 본문 배지에 '오래됐어요' 경고 */
    warnAfterDays: z.number().int().positive(),
    /** 이 일수를 넘으면 facts:report 목록에 오른다(빌드는 막지 않는다) */
    reportAfterDays: z.number().int().positive(),
  })
  .refine((p) => p.reportAfterDays >= p.warnAfterDays, "reportAfterDays는 warnAfterDays 이상이어야 해요");

export const factsFileSchema = z
  .object({
    policy: factPolicySchema,
    facts: z.array(factSchema),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>();
    file.facts.forEach((f, i) => {
      if (seen.has(f.id)) {
        ctx.addIssue({ code: "custom", path: ["facts", i, "id"], message: `id가 중복돼요: ${f.id}` });
      }
      seen.add(f.id);
    });
  });

export type Fact = z.infer<typeof factSchema>;
export type FactPolicy = z.infer<typeof factPolicySchema>;
export type FactsFile = z.infer<typeof factsFileSchema>;
