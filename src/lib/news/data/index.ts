import type { NewsWeek } from "../schema";
import { WEEK_2026_12_1W } from "./2026-12-1w";

/** 최신순으로 정렬해 둘 것. 새 주차는 맨 앞에 추가한다. */
const WEEKS: readonly NewsWeek[] = Object.freeze([WEEK_2026_12_1W]);

function assertWeekIntegrity(week: NewsWeek): void {
  const ids = week.items.map((item) => item.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error(`[news] ${week.slug}: 소식 id가 중복됩니다.`);
  }
  const idSet = new Set(ids);
  if (!idSet.has(week.featuredItemId)) {
    throw new Error(`[news] ${week.slug}: featuredItemId(${week.featuredItemId})에 해당하는 소식이 없습니다.`);
  }
  for (const id of week.headlineItemIds) {
    if (!idSet.has(id)) {
      throw new Error(`[news] ${week.slug}: headlineItemIds(${id})에 해당하는 소식이 없습니다.`);
    }
  }
}

WEEKS.forEach(assertWeekIntegrity);

export const NEWS_WEEKS = WEEKS;
