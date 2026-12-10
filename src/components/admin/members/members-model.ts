import { parseInboxQuery } from "../inbox/inbox-model";

export type MemberFilter = "all" | "sanctioned" | "staff" | "recent";

export const MEMBER_FILTERS: readonly MemberFilter[] = ["all", "sanctioned", "staff", "recent"];

export const MEMBER_FILTER_LABEL: Readonly<Record<MemberFilter, string>> = {
  all: "전체",
  sanctioned: "제재 중",
  staff: "운영진",
  recent: "최근 가입 7일",
};

export const parseMemberQuery = parseInboxQuery;

/** 0은 영구. DB(admin_apply_sanction)와 같은 값이다. */
export const BAN_DAYS = [1, 3, 7, 30, 0] as const;
export type BanDays = (typeof BAN_DAYS)[number];

export const banDaysLabel = (days: BanDays): string => (days === 0 ? "영구" : `${days}일`);

/** 영구 정지는 DB 값이 'infinity'라 Date로 읽히지 않는다. */
export const isPermanent = (until: string | null): boolean => until === "infinity";

export const MEMBER_ROLES = ["member", "moderator", "admin"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export type SanctionKind = "warn" | "write_ban";

export const SANCTION_KIND_LABEL: Readonly<Record<SanctionKind, string>> = {
  warn: "경고",
  write_ban: "글쓰기 정지",
};

const KST_OFFSET_MS = 9 * 60 * 60_000;
const pad = (n: number) => String(n).padStart(2, "0");

function kst(iso: string): Date | null {
  const t = Date.parse(iso);
  return Number.isNaN(t) ? null : new Date(t + KST_OFFSET_MS);
}

/** "12.06" (한국 시간) */
export function shortDate(iso: string): string {
  const d = kst(iso);
  return d ? `${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}` : "";
}

/** "12.09 10:12" (한국 시간). 값이 없으면 대시. */
export function shortDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = kst(iso);
  return d ? `${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : "—";
}

export function roleLabel(role: string): string {
  if (role === "admin") return "관리자";
  if (role === "moderator") return "운영진";
  return "회원";
}

/** 닉네임이 없을 때를 대비한 화면용 이름. 이메일은 어디에도 쓰지 않는다. */
export function memberName(nickname: string): string {
  return nickname.trim() || "회원";
}

/** 정지가 남아 있나(해제 버튼 표시용). */
export function isBanned(banUntil: string | null, nowMs: number): boolean {
  if (!banUntil) return false;
  if (isPermanent(banUntil)) return true;
  const t = Date.parse(banUntil);
  return !Number.isNaN(t) && t > nowMs;
}

export function sanctionLabel(kind: string, until: string | null): string {
  if (kind === "warn") return "경고";
  if (kind === "unban") return "정지 해제";
  if (kind === "role_change") return "권한 변경";
  if (kind === "write_ban" && isPermanent(until)) return "글쓰기 영구 정지";
  if (kind === "write_ban") return until ? `글쓰기 정지 ~${shortDate(until)}` : "글쓰기 정지";
  return kind;
}

export function isBanDays(value: number): value is BanDays {
  return (BAN_DAYS as readonly number[]).includes(value);
}
