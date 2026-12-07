import { getMcpItems, getSkillItems } from "@/lib/catalog";
import { SEARCH_KINDS, catalogSearchResponse, isSearchKind } from "@/lib/catalog/search-response";

/** 빌드할 때 종류마다 미리 만들어 둔다(스킬·MCP 목록 화면이 검색할 때 받아 간다). */
export function generateStaticParams(): { kind: string }[] {
  return SEARCH_KINDS.map((kind) => ({ kind }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ kind: string }> },
): Promise<Response> {
  const { kind } = await params;
  if (!isSearchKind(kind)) return catalogSearchResponse(null);
  return catalogSearchResponse(kind === "skills" ? getSkillItems() : getMcpItems());
}
