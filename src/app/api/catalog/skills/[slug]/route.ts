import { getSkillItem, getSkillItems } from "@/lib/catalog";
import { catalogDetailsResponse } from "@/lib/catalog/details-response";

/** 스킬 상세 JSON. 빌드할 때 슬러그마다 미리 만들어 둔다(목록 화면이 서랍을 열 때 받아 간다). */
export function generateStaticParams(): { slug: string }[] {
  return getSkillItems().map((i) => ({ slug: i.slug }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await params;
  return catalogDetailsResponse(getSkillItem(slug));
}
