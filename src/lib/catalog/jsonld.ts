import { organizationRef } from "@/lib/seo/jsonld";
import { SITE } from "@/lib/site";
import { licenseKind, type CatalogCardData } from "./view";

const SPDX_LIKE = /^[A-Za-z0-9.+-]+$/;
const GITHUB_OWNER = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\//;

/**
 * 라이선스 문구를 SPDX 비슷한 식별자로 바꾼다. "Apache 2.0" → "Apache-2.0".
 * 괄호·가운뎃점·한글이 섞인 문구처럼 깨끗한 식별자가 아니면 null.
 */
export function spdxLikeLicense(license: string | null): string | null {
  if (license === null || licenseKind(license) !== "standard") return null;
  const normalised = license.trim().replace(/^([A-Za-z]+)\s+(\d[\w.+-]*)$/, "$1-$2");
  return SPDX_LIKE.test(normalised) ? normalised : null;
}

/** GitHub 주소에서 저장소 주인 이름을 꺼낸다. GitHub 주소가 아니면 null. */
function repoOwner(href: string): string | null {
  return GITHUB_OWNER.exec(href)?.[1] ?? null;
}

/**
 * 항목 페이지용 SoftwareSourceCode 구조화 데이터. path는 항목 페이지 경로(예: /skills/humanizer)이고
 * url·mainEntityOfPage는 그 절대 주소(canonical)다. 라이선스는 깨끗한 식별자일 때만 넣는다.
 */
export function softwareSourceCodeJsonLd(item: CatalogCardData, path: string): object {
  const pageUrl = `${SITE.url.replace(/\/+$/, "")}${path}`;
  const license = spdxLikeLicense(item.license);
  const owner = repoOwner(item.href);
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: item.name,
    url: pageUrl,
    mainEntityOfPage: pageUrl,
    description: item.description,
    codeRepository: item.href,
    ...(license ? { license } : {}),
    ...(item.details ? { dateModified: item.details.updated } : {}),
    ...(owner
      ? { author: { "@type": "Organization", name: owner, url: `https://github.com/${owner}` } }
      : {}),
    publisher: organizationRef(),
    isAccessibleForFree: true,
    inLanguage: "ko",
  };
}
