import { NEWS_WEEKS } from "./data";
import type { NewsItem, NewsWeek } from "./schema";

export type { NewsItem, NewsMedia, NewsWeek } from "./schema";

export const NEWS_BASE_PATH = "/news";

const WEEKDAYS_KO = ["일", "월", "화", "수", "목", "금", "토"] as const;
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const NEWS_ID_PATTERN = /^\d{1,2}$/;

export function getAllWeeks(): readonly NewsWeek[] {
  return NEWS_WEEKS;
}

export function getLatestWeek(): NewsWeek {
  return NEWS_WEEKS[0];
}

export function getWeek(slug: string): NewsWeek | undefined {
  return NEWS_WEEKS.find((week) => week.slug === slug);
}

export function getNewsItem(weekSlug: string, id: number): NewsItem | undefined {
  return getWeek(weekSlug)?.items.find((item) => item.id === id);
}

export function getAdjacentItems(week: NewsWeek, id: number): { prev?: NewsItem; next?: NewsItem } {
  const index = week.items.findIndex((item) => item.id === id);
  if (index === -1) return {};
  return { prev: week.items[index - 1], next: week.items[index + 1] };
}

export function newsWeekPath(slug: string): string {
  return `${NEWS_BASE_PATH}/${slug}`;
}

export function newsItemPath(weekSlug: string, id: number): string {
  return `${newsWeekPath(weekSlug)}/${id}`;
}

export function formatIssueNumber(id: number): string {
  return String(id).padStart(2, "0");
}

function parseIsoDate(iso: string): { year: string; month: string; day: string; date: Date } {
  const match = ISO_DATE_PATTERN.exec(iso);
  if (!match) throw new Error(`[news] 잘못된 날짜 형식입니다: ${iso}`);
  const [, year, month, day] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    throw new Error(`[news] 존재하지 않는 날짜입니다: ${iso}`);
  }
  return { year, month, day, date };
}

export function formatPublishedDate(iso: string): string {
  const { year, month, day } = parseIsoDate(iso);
  return `${year}.${month}.${day}`;
}

export function formatPeriod(period: NewsWeek["period"]): string {
  return `${formatPublishedDate(period.start)} ~ ${formatPublishedDate(period.end)}`;
}

export function formatPublishedDateWithWeekday(iso: string): string {
  const { date } = parseIsoDate(iso);
  return `${formatPublishedDate(iso)} (${WEEKDAYS_KO[date.getUTCDay()]})`;
}

export function parseNewsId(raw: string): number | undefined {
  if (!NEWS_ID_PATTERN.test(raw)) return undefined;
  const id = Number(raw);
  return id >= 1 && id <= 99 ? id : undefined;
}
