import { catalogJson, catalogNotFound } from "./cache-headers";
import type { CatalogCardData } from "./view";

/** 상세 JSON 응답: { details, similar }. 항목이 없으면 404. */
export function catalogDetailsResponse(item: CatalogCardData | null): Response {
  if (!item?.details) return catalogNotFound();
  return catalogJson({ details: item.details, similar: item.similar });
}
