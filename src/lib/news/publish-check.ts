import type { NewsItem, NewsWeek } from "./schema";

/**
 * 주간 발행 전 검사(설계안 2.2·7.2). 발행을 막지 않는 경고 전용 순수 함수 모음이다.
 *
 * - `warning`: 데이터로 판정한 결과 기준을 채우지 못함
 * - `no-data`: 판정에 필요한 필드가 비어 있어 검사를 건너뜀(거짓 경고 방지)
 */
export type PublishWarningLevel = "warning" | "no-data";

export interface PublishWarning {
  code: string;
  level: PublishWarningLevel;
  message: string;
  /** 관련 항목 id(있을 때만) */
  itemIds?: readonly number[];
}

export const MIN_ITEMS = 10;
const MIN_NEW_TECH = 3;
const MIN_PRODUCT_TOOL = 2;
const MIN_TIP = 1;
const MIN_SOCIETY_INDUSTRY = 1;
const MIN_DISTINCT_COMPANIES = 5;
const MAX_COMPANY_SHARE = 0.3;

type Check = (week: NewsWeek) => PublishWarning[];

const warn = (code: string, message: string, itemIds?: readonly number[]): PublishWarning => ({
  code,
  level: "warning",
  message,
  ...(itemIds ? { itemIds } : {}),
});

const noData = (code: string, message: string): PublishWarning => ({ code, level: "no-data", message });

const normalizeCompany = (company: string | undefined): string | undefined => {
  const trimmed = company?.trim().toLowerCase();
  return trimmed ? trimmed : undefined;
};

/** 신기술 여부를 판정할 수 있는가: isNewTech가 있거나 category가 new-tech */
const isNewTechKnown = (item: NewsItem): boolean => item.isNewTech !== undefined || item.category === "new-tech";
const isNewTech = (item: NewsItem): boolean => item.isNewTech === true || item.category === "new-tech";

function groupBy<T>(values: readonly T[], keyOf: (value: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const value of values) {
    const key = keyOf(value);
    groups.set(key, [...(groups.get(key) ?? []), value]);
  }
  return groups;
}

const checkItemCount: Check = (week) =>
  week.items.length < MIN_ITEMS
    ? [warn("too-few-items", `소식이 ${week.items.length}건입니다. 기본은 ${MIN_ITEMS}건 이상이에요. 미만이면 선정 기록에 사유를 남기세요.`)]
    : [];

const checkSelectionReasons: Check = (week) => {
  const missing = week.items.filter((item) => !item.selectionReason?.trim()).map((item) => item.id);
  return missing.length > 0
    ? [warn("missing-selection-reason", `선정 사유가 없는 소식이 ${missing.length}건 있어요.`, missing)]
    : [];
};

const checkCategoryMix: Check = ({ items }) => {
  if (!items.every((item) => item.category !== undefined)) {
    return [noData("category-no-data", "category가 없는 소식이 있어 카테고리 편성 검사를 건너뛰었어요.")];
  }
  const count = (...categories: NewsItem["category"][]) => items.filter((item) => categories.includes(item.category)).length;
  const result: PublishWarning[] = [];
  if (count("product", "tool") < MIN_PRODUCT_TOOL) {
    result.push(warn("product-tool-short", `제품·도구 소식이 ${MIN_PRODUCT_TOOL}건 미만이에요.`));
  }
  if (count("tip") < MIN_TIP) result.push(warn("tip-short", `팁 소식이 ${MIN_TIP}건 미만이에요.`));
  if (count("society", "industry") < MIN_SOCIETY_INDUSTRY) {
    result.push(warn("society-industry-short", `사회·산업 소식이 ${MIN_SOCIETY_INDUSTRY}건 미만이에요.`));
  }
  return result;
};

const checkNewTech: Check = ({ items }) => {
  if (!items.every(isNewTechKnown)) {
    return [noData("new-tech-no-data", "isNewTech가 없는 소식이 있어 신기술 건수 검사를 건너뛰었어요.")];
  }
  const total = items.filter(isNewTech).length;
  return total < MIN_NEW_TECH ? [warn("new-tech-short", `신기술 소식이 ${total}건입니다. ${MIN_NEW_TECH}건 이상이 기준이에요.`)] : [];
};

const checkCompanies: Check = ({ items }) => {
  if (!items.every((item) => normalizeCompany(item.company))) {
    return [noData("company-no-data", "company가 없는 소식이 있어 회사 편중 검사를 건너뛰었어요.")];
  }
  const result: PublishWarning[] = [];
  const byCompany = groupBy(items, (item) => normalizeCompany(item.company) as string);
  const limit = Math.floor(items.length * MAX_COMPANY_SHARE);
  for (const group of byCompany.values()) {
    if (group.length > limit) {
      result.push(
        warn("company-over-limit", `${group[0].company?.trim()} 소식이 ${group.length}건입니다. 한도는 ${limit}건이에요.`, group.map((i) => i.id)),
      );
    }
  }
  if (byCompany.size < MIN_DISTINCT_COMPANIES) {
    result.push(warn("company-diversity-short", `서로 다른 회사가 ${byCompany.size}곳입니다. ${MIN_DISTINCT_COMPANIES}곳 이상이 기준이에요.`));
  }
  if (items.every((item) => item.category !== undefined)) {
    for (const group of groupBy(items, (i) => `${normalizeCompany(i.company)}|${i.category}`).values()) {
      if (group.length > 1) {
        result.push(warn("company-same-category", `${group[0].company?.trim()}의 같은 카테고리 소식이 ${group.length}건이에요.`, group.map((i) => i.id)));
      }
    }
  }
  return result;
};

const checkHeadlines: Check = (week) => {
  const headlines = week.headlineItemIds
    .map((id) => week.items.find((item) => item.id === id))
    .filter((item): item is NewsItem => item !== undefined);
  const result: PublishWarning[] = [];

  const companies = headlines.map((item) => normalizeCompany(item.company));
  if (companies.some((company) => company === undefined)) {
    result.push(noData("headline-company-no-data", "헤드라인 소식에 company가 없어 회사 중복 검사를 건너뛰었어요."));
  } else if (new Set(companies).size < companies.length) {
    result.push(warn("headline-company-duplicate", "헤드라인 소식의 회사가 서로 달라야 해요.", headlines.map((i) => i.id)));
  }

  if (!headlines.every(isNewTechKnown)) {
    result.push(noData("headline-new-tech-no-data", "헤드라인 소식에 신기술 정보가 없어 신기술 포함 검사를 건너뛰었어요."));
  } else if (!headlines.some(isNewTech)) {
    result.push(warn("headline-no-new-tech", "헤드라인에 신기술 소식이 1건 이상 있어야 해요.", headlines.map((i) => i.id)));
  }
  return result;
};

/** 원문 이미지(image)나 영상 임베드(video)가 아닌 대체 카드(text·그래프·도식)를 쓴 항목 */
const checkNonImageMedia: Check = ({ items }) => {
  const ids = items.filter((item) => item.media.type !== "image" && item.media.type !== "video").map((item) => item.id);
  return ids.length > 0
    ? [warn("non-image-media", "원문 이미지가 없는 항목: 에디터가 이미지를 찾아 넣거나 중요 표시 사유를 기록하세요.", ids)]
    : [];
};

const CHECKS: readonly Check[] = [
  checkItemCount,
  checkSelectionReasons,
  checkCategoryMix,
  checkNewTech,
  checkCompanies,
  checkHeadlines,
  checkNonImageMedia,
];

/** 주간 데이터를 검사해 경고 목록을 돌려준다. 입력은 변경하지 않는다. */
export function checkWeekPublishReadiness(week: NewsWeek): PublishWarning[] {
  return CHECKS.flatMap((check) => check(week));
}
