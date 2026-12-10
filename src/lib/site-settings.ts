/** 사이트 설정(site_settings)의 모양과 판정. 순수 함수만 둔다. */
export const BANNER_KINDS = ["info", "warn", "maintenance"] as const;
export type BannerKind = (typeof BANNER_KINDS)[number];
export const BANNER_KIND_LABEL: Readonly<Record<BannerKind, string>> = { info: "안내", warn: "주의", maintenance: "점검" };

export interface NoticeBanner {
  readonly enabled: boolean;
  readonly text: string;
  readonly kind: BannerKind;
  /** 한국 날짜 YYYY-MM-DD. 없으면 제한 없음. */
  readonly start: string | null;
  readonly end: string | null;
}

export const FEATURE_KEYS = ["board_write", "signup", "error_reports", "course_requests", "contact_form"] as const;
export type FeatureKey = (typeof FEATURE_KEYS)[number];
export type Features = Readonly<Record<FeatureKey, boolean>>;

export interface SiteSettings {
  readonly banner: NoticeBanner;
  readonly features: Features;
}

export const DEFAULT_BANNER: NoticeBanner = { enabled: false, text: "", kind: "info", start: null, end: null };
export const DEFAULT_FEATURES: Features = {
  board_write: true,
  signup: true,
  error_reports: true,
  course_requests: true,
  contact_form: true,
};
export const DEFAULT_SETTINGS: SiteSettings = { banner: DEFAULT_BANNER, features: DEFAULT_FEATURES };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const dateOrNull = (v: unknown): string | null => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export function parseBanner(value: unknown): NoticeBanner {
  if (!isRecord(value)) return DEFAULT_BANNER;
  return {
    enabled: value.enabled === true,
    text: typeof value.text === "string" ? value.text : "",
    kind: BANNER_KINDS.find((k) => k === value.kind) ?? "info",
    start: dateOrNull(value.start),
    end: dateOrNull(value.end),
  };
}

/** DB와 같은 규칙: false를 명시했을 때만 끈다. */
export function parseFeatures(value: unknown): Features {
  const record = isRecord(value) ? value : {};
  return {
    board_write: record.board_write !== false,
    signup: record.signup !== false,
    error_reports: record.error_reports !== false,
    course_requests: record.course_requests !== false,
    contact_form: record.contact_form !== false,
  };
}

export function parseSiteSettings(rows: readonly { key: string; value: unknown }[]): SiteSettings {
  const find = (key: string) => rows.find((r) => r.key === key)?.value;
  return { banner: parseBanner(find("notice_banner")), features: parseFeatures(find("features")) };
}

const KST_OFFSET_MS = 9 * 60 * 60_000;

export function kstDate(nowMs: number): string {
  return new Date(nowMs + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 지금 보여 줄 배너. 꺼져 있거나 기간 밖이면 null. */
export function activeBanner(banner: NoticeBanner, today: string): NoticeBanner | null {
  if (!banner.enabled || !banner.text.trim()) return null;
  if (banner.start && today < banner.start) return null;
  if (banner.end && today > banner.end) return null;
  return banner;
}
