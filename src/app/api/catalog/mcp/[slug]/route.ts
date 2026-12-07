import { getMcpItem, getMcpItems } from "@/lib/catalog";
import { catalogDetailsResponse } from "@/lib/catalog/details-response";

/** MCP 상세 JSON. 빌드할 때 슬러그마다 미리 만들어 둔다(목록 화면이 서랍을 열 때 받아 간다). */
export function generateStaticParams(): { slug: string }[] {
  return getMcpItems().map((i) => ({ slug: i.slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  return catalogDetailsResponse(getMcpItem(slug));
}
