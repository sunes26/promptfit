import Link from "next/link";
import { EmptyRow, StatusBadge, TableCard, Td, Th } from "@/components/admin/primitives";
import type { MemberRow } from "@/lib/admin/members";
import { isBanned, memberName, roleLabel, shortDate, shortDateTime } from "./members-model";

interface MembersTableProps {
  readonly rows: readonly MemberRow[];
  readonly selectedId: string | null;
  readonly nowMs: number;
  readonly query: string;
  readonly hrefFor: (userId: string) => string;
}

/** 회원 목록. 이메일은 관리자에게만 내려온다. */
export function MembersTable({ rows, selectedId, nowMs, query, hrefFor }: MembersTableProps) {
  return (
    <TableCard caption="회원 목록">
      <thead>
        <tr>
          <Th>닉네임</Th>
          <Th>권한</Th>
          <Th>상태</Th>
          <Th>마지막 접속</Th>
          <Th />
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={5}>{query ? "검색 결과가 없어요" : "회원이 없어요"}</EmptyRow>
        ) : (
          rows.map((r) => {
            const banned = isBanned(r.banUntil, nowMs);
            return (
              <tr key={r.userId} className={r.userId === selectedId ? "bg-accent-soft" : undefined}>
                <Td>
                  <p className="font-bold text-text-primary">{memberName(r.nickname)}</p>
                  <p className="text-caption text-text-tertiary">
                    가입 {shortDate(r.joinedAt)} · 글 {r.postCount} · 댓글 {r.commentCount}
                  </p>
                  {r.email ? <p className="break-all text-caption text-text-tertiary">{r.email}</p> : null}
                </Td>
                <Td>
                  <StatusBadge tone={r.role === "member" ? "neutral" : "accent"}>{roleLabel(r.role)}</StatusBadge>
                </Td>
                <Td>
                  <StatusBadge tone={banned ? "danger" : "success"}>{banned ? "글쓰기 정지" : "정상"}</StatusBadge>
                </Td>
                <Td className="whitespace-nowrap">{shortDateTime(r.lastSeenAt)}</Td>
                <Td>
                  <Link
                    href={hrefFor(r.userId)}
                    scroll={false}
                    aria-label={`${memberName(r.nickname)} 상세`}
                    className="inline-flex min-h-9 items-center rounded-control border border-border-strong bg-bg-card px-3 text-caption font-bold text-text-primary hover:bg-bg-surface"
                  >
                    상세
                  </Link>
                </Td>
              </tr>
            );
          })
        )}
      </tbody>
    </TableCard>
  );
}
