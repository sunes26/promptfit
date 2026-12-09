import Link from "next/link";
import { EmptyRow, formatAgo, StatusBadge, Td, TableCard, Th } from "@/components/admin/primitives";
import type { CommentRow } from "@/lib/admin/queries";
import { STATUS_LABEL, STATUS_TONE } from "./labels";
import { RowActions } from "./RowActions";

export function CommentsTable({ rows, nowMs }: { rows: readonly CommentRow[]; nowMs: number }) {
  return (
    <TableCard caption="게시판 댓글 목록">
      <thead>
        <tr>
          <Th>본문</Th>
          <Th>글</Th>
          <Th>작성자</Th>
          <Th>추천</Th>
          <Th>상태</Th>
          <Th>작성일</Th>
          <Th>동작</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={7}>조건에 맞는 댓글이 없어요.</EmptyRow>
        ) : (
          rows.map((row) => (
            <tr key={row.id}>
              <Td className="max-w-xs">
                <p className="line-clamp-2 break-words text-text-primary">{row.bodyExcerpt}</p>
                <span className="text-caption text-text-tertiary">
                  댓글 #{row.id}
                  {row.openReportCount > 0 ? ` · 신고 ${row.openReportCount}건` : ""}
                </span>
              </Td>
              <Td className="whitespace-nowrap">
                <Link href={`/board/${row.postId}`} className="text-accent-strong hover:underline">
                  글 #{row.postId}
                </Link>
              </Td>
              <Td>{row.authorNickname ?? "탈퇴한 회원"}</Td>
              <Td>{row.likesCount}</Td>
              <Td>
                <StatusBadge tone={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status]}</StatusBadge>
              </Td>
              <Td className="whitespace-nowrap">{formatAgo(row.createdAt, nowMs)}</Td>
              <Td>
                <RowActions targetType="comment" id={row.id} status={row.status} authorDeleted={row.authorDeleted} />
              </Td>
            </tr>
          ))
        )}
      </tbody>
    </TableCard>
  );
}
