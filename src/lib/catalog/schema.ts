import { z } from "@/lib/zod";

const slug = z.string().regex(/^[a-z0-9-]+$/, "소문자·숫자·하이픈만");
const repoName = z.string().regex(/^[\w.-]+\/[\w.-]+$/, "owner/repo 형식");
const origin = z.enum(["official", "community"]);

/** 위쪽 "많이 쓰는 모음"에 보이는 저장소 */
export const repoSchema = z.object({
  name: repoName,
  origin,
  description: z.string().min(10),
});

const itemBase = {
  slug,
  name: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(10),
  example: z.string().min(5),
  origin,
  /** 저장소가 없으면 앱 안에서 바로 연결하는 공식 커넥터 */
  repo: repoName.optional(),
  /** 저장소 안의 폴더(스킬). 없으면 저장소 첫 화면으로 잇는다 */
  path: z.string().optional(),
};


/** 상세 탭 내용. 저장소의 README·SKILL.md에서 확인한 것만 쓴다 */
/** 첫 부탁은 그대로 붙여 넣는 완성 문장이어야 한다. [글 붙여 넣기] 같은 자리표시는 안 된다 */
const pasteReady = z
  .string()
  .min(2)
  .refine((text) => !/\[[^\]\n]*\]/.test(text), "대괄호 자리표시 대신 실제 예시를 넣어요");

export const detailsSchema = z.object({
  /** 이런 분께 좋아요 */
  forWho: z.string().min(5),
  can: z.array(z.string().min(5)).min(1).max(4),
  /** 이렇게 써요: 실제 사용 흐름 */
  steps: z.array(z.string().min(5)).min(2).max(4),
  /** 받게 되는 결과물 */
  result: z.string().min(5),
  before: z.array(z.string().min(5)).max(3),
  firstPrompt: pasteReady,
  firstHint: z.string().min(5),
  check: z.string().min(5).nullable(),
  /** 스킬 폴더를 마지막으로 고친 커밋 날짜 */
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const skillLevels = ["beginner", "intermediate", "advanced", "expert"] as const;

export const mcpItemSchema = z.object({
  ...itemBase,
  connection: z.enum(["connector", "remote", "local"]),
  tools: z.array(z.enum(["claude", "chatgpt", "gemini"])).min(1),
  level: z.enum(skillLevels),
  details: detailsSchema,
});

export const skillItemSchema = z.object({
  ...itemBase,
  repo: repoName,
  /** 누구에게 맞는지: 초보자·중급자·고급자·전문가 */
  level: z.enum(skillLevels),
  english: z.string().min(1),
  platforms: z.array(z.enum(["claude-app", "claude-code", "other"])).min(1),
  details: detailsSchema,
});

const supportSchema = z.object({
  status: z.enum(["free", "yes", "paid", "work", "mobile", "english", "region", "no"]),
  /** 그 AI의 메뉴에서 찾을 앱 이름이 카드 이름과 다를 때. 예: Google Workspace */
  app: z.string().min(1).optional(),
  note: z.string().min(5).optional(),
});

export const connectorItemSchema = z.object({
  slug,
  name: z.string().min(1),
  maker: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(10),
  example: z.string().min(5),
  support: z.object({ claude: supportSchema, chatgpt: supportSchema, gemini: supportSchema }),
});

/** 커넥터는 AI 회사 공식 목록을 확인한 날짜(lastVerified) 기준이다 */
export const connectorFileSchema = z.object({
  lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  categories: z.array(z.string().min(1)).min(1),
  items: z.array(connectorItemSchema).min(1),
});

function catalogFile<T extends z.ZodType>(item: T) {
  return z.object({
    lastVerified: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    categories: z.array(z.string().min(1)).min(1),
    /** 저장소별 별 개수(lastVerified 날짜에 GitHub에서 확인한 값) */
    stars: z.record(repoName, z.number().int().nonnegative()),
    /** 저장소별 라이선스(GitHub가 알려 준 것만) */
    licenses: z.record(repoName, z.string().min(2)).default({}),
    repos: z.array(repoSchema).length(4),
    items: z.array(item).min(1),
  });
}

export const mcpFileSchema = catalogFile(mcpItemSchema);
export const skillFileSchema = catalogFile(skillItemSchema);

export type RepoMeta = z.infer<typeof repoSchema>;
export type McpItem = z.infer<typeof mcpItemSchema>;
export type SkillItem = z.infer<typeof skillItemSchema>;
export type CatalogDetails = z.infer<typeof detailsSchema>;
export type ConnectorItem = z.infer<typeof connectorItemSchema>;
