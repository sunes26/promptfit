/** 빌드 때 만든 JSON: 브라우저 5분(배포가 섞이지 않게 짧게), CDN 1년(배포하면 새로 만들어진다), 만료 뒤 하루는 묵은 것을 먼저 보여 준다 */
export const CATALOG_JSON_CACHE = "public, max-age=300, s-maxage=31536000, stale-while-revalidate=86400";

/** 없는 항목: 오래 기억하지 않는다 */
export const CATALOG_NOT_FOUND_CACHE = "public, max-age=60, s-maxage=60";

export function catalogNotFound(): Response {
  return Response.json({ error: "not found" }, { status: 404, headers: { "Cache-Control": CATALOG_NOT_FOUND_CACHE } });
}

export function catalogJson(body: unknown): Response {
  return Response.json(body, { headers: { "Cache-Control": CATALOG_JSON_CACHE } });
}
