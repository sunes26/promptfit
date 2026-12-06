import "server-only";
import { readJson } from "@/lib/content/files";
import {
  connectorFileSchema,
  mcpFileSchema,
  skillFileSchema,
  type ConnectorItem,
  type McpItem,
  type RepoMeta,
  type SkillItem,
} from "./schema";
import {
  SUPPORT_LABEL,
  formatStars,
  similarOf,
  type CatalogCardData,
  type CatalogSupport,
  type CatalogTag,
  type SupportTool,
} from "./view";

export interface CatalogRepo extends RepoMeta {
  href: string;
  stars: number | null;
}

export interface Catalog {
  lastVerified: string;
  categories: string[];
  repos: CatalogRepo[];
  items: CatalogCardData[];
}

const CONNECTOR_GUIDE = "/guides/basics/connectors";

export const MCP_CONNECTION_LABEL: Record<McpItem["connection"], string> = {
  connector: "공식 커넥터",
  remote: "주소로 직접 추가",
  local: "내 컴퓨터에 설치",
};

const MCP_TOOL_TAG: Record<McpItem["tools"][number], CatalogTag> = {
  claude: { label: "Claude", dot: "bg-tool-claude", logo: "claude" },
  chatgpt: { label: "ChatGPT", dot: "bg-tool-chatgpt", logo: "chatgpt" },
  gemini: { label: "Gemini", dot: "bg-tool-gemini", logo: "gemini" },
};

const SKILL_PLATFORM_TAG: Record<SkillItem["platforms"][number], CatalogTag> = {
  "claude-app": { label: "Claude 앱", dot: "bg-tool-claude", logo: "claude" },
  "claude-code": { label: "Claude Code", dot: "bg-tool-claude", logo: "claude" },
  other: { label: "다른 AI", dot: "bg-tool-etc" },
};

function repoHref(repo: string, path?: string, branch = "main"): string {
  return path ? `https://github.com/${repo}/tree/${branch}/${path}` : `https://github.com/${repo}`;
}

function starsOf(stars: Record<string, number>, repo?: string): number | null {
  return repo ? (stars[repo] ?? null) : null;
}

function sourceLabel(repo: string | undefined, stars: number | null): string {
  if (!repo) return "앱 설정에서 바로 연결";
  return stars === null ? repo : `${repo} · ★ ${formatStars(stars)}`;
}

function withHref(repos: readonly RepoMeta[], stars: Record<string, number>): CatalogRepo[] {
  return repos.map((r) => ({ ...r, href: repoHref(r.name), stars: starsOf(stars, r.name) }));
}

export function getMcpCatalog(): Catalog {
  const file = readJson("catalog/mcp.json", mcpFileSchema);
  const catalog: Catalog = {
    lastVerified: file.lastVerified,
    categories: file.categories,
    repos: withHref(file.repos, file.stars),
    items: file.items.map((item, order): CatalogCardData => {
      const stars = starsOf(file.stars, item.repo);
      const external = Boolean(item.repo) && item.connection !== "connector";
      const href = external && item.repo ? repoHref(item.repo, item.path) : CONNECTOR_GUIDE;
      return {
        slug: item.slug,
        name: item.name,
        subtitle: MCP_CONNECTION_LABEL[item.connection],
        category: item.category,
        description: item.description,
        example: item.example,
        origin: item.origin,
        sourceLabel: sourceLabel(item.repo, stars),
        license: item.repo ? (file.licenses[item.repo] ?? null) : null,
        tags: item.tools.map((t) => MCP_TOOL_TAG[t]),
        href,
        external,
        installPrompt: external ? `이 MCP 서버를 설치하고 연결해 줘: ${href}` : null,
        level: item.level,
        details: item.details,
        similar: [],
        support: null,
        icon: null,
        facets: { ai: item.tools, category: [item.category] },
        stars,
        order,
      };
    }),
  };
  return withSimilar(catalog);
}

function withSimilar(catalog: Catalog): Catalog {
  return { ...catalog, items: catalog.items.map((i) => ({ ...i, similar: similarOf(catalog.items, i.slug) })) };
}

/** 저장소 브랜치가 main이 아닌 곳 */
const REPO_BRANCH: Record<string, string> = { "ComposioHQ/awesome-claude-skills": "master" };

export function getSkillCatalog(): Catalog {
  const file = readJson("catalog/skills.json", skillFileSchema);
  const catalog: Catalog = {
    lastVerified: file.lastVerified,
    categories: file.categories,
    repos: withHref(file.repos, file.stars),
    items: file.items.map((item, order): CatalogCardData => {
      const stars = starsOf(file.stars, item.repo);
      const href = repoHref(item.repo, item.path, REPO_BRANCH[item.repo]);
      return {
        slug: item.slug,
        name: item.name,
        subtitle: item.english,
        category: item.category,
        description: item.description,
        example: item.example,
        origin: item.origin,
        sourceLabel: sourceLabel(item.repo, stars),
        license: item.repo ? (file.licenses[item.repo] ?? null) : null,
        tags: item.platforms.map((p) => SKILL_PLATFORM_TAG[p]),
        href,
        external: true,
        installPrompt: `이 스킬을 설치해 줘: ${href}`,
        level: item.level,
        details: item.details,
        similar: [],
        support: null,
        icon: null,
        facets: { platform: item.platforms, category: [item.category] },
        stars,
        order,
      };
    }),
  };
  return withSimilar(catalog);
}

const SUPPORT_TOOLS: readonly SupportTool[] = ["claude", "chatgpt", "gemini"];

function supportOf(item: ConnectorItem): CatalogSupport[] {
  return SUPPORT_TOOLS.map((tool) => {
    const s = item.support[tool];
    return { tool, status: s.status, label: SUPPORT_LABEL[s.status], app: s.app ?? null, note: s.note ?? null };
  });
}

export function getConnectorCatalog(): Catalog {
  const file = readJson("catalog/connectors.json", connectorFileSchema);
  const catalog: Catalog = {
    lastVerified: file.lastVerified,
    categories: file.categories,
    repos: [],
    items: file.items.map((item, order): CatalogCardData => {
      const support = supportOf(item);
      return {
        slug: item.slug,
        name: item.name,
        subtitle: item.maker,
        category: item.category,
        description: item.description,
        example: item.example,
        origin: "official",
        sourceLabel: "",
        license: null,
        tags: [],
        href: CONNECTOR_GUIDE,
        external: false,
        installPrompt: null,
        level: null,
        details: null,
        similar: [],
        support,
        icon: `/img/connectors/${item.slug}.svg`,
        facets: {
          // 한국에서 못 쓰는 "미국만"은 거르기에서 뺀다
          ai: support.filter((s) => s.status !== "no" && s.status !== "region").map((s) => s.tool),
          category: [item.category],
        },
        stars: null,
        order,
      };
    }),
  };
  return withSimilar(catalog);
}
