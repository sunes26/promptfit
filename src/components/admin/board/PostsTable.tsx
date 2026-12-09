import { EmptyRow, formatAgo, StatusBadge, Td, TableCard, TitleCell, Th } from "@/components/admin/primitives";
import { Badge } from "@/components/ui/Badge";
import type { PostRow } from "@/lib/admin/queries";
import { categoryLabel, STATUS_LABEL, STATUS_TONE } from "./labels";
import { RowActions } from "./RowActions";

function postSub(row: PostRow): string {
  const parts = [`글 #${row.id}`];
  if (row.pinned) parts.push("고정됨");
  if (row.openReportCount > 0) parts.push(`신고 ${row.openReportCount}건`);
  return parts.join(" · ");
}

export function PostsTable({ rows, nowMs }: { rows: readonly PostRow[]; nowMs: number }) {
  return (
    <TableCard caption="게시판 글 목록">
      <thead>
        <tr>
          <Th>제목</Th>
          <Th>분류</Th>
          <Th>작성자</Th>
          <Th>조회·추천·댓글</Th>
          <Th>상태</Th>
          <Th>작성일</Th>
          <Th>동작</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={7}>조건에 맞는 글이 없어요.</EmptyRow>
        ) : (
          rows.map((row) => (
            <tr key={row.id}>
              <Td className="max-w-xs">
                <TitleCell title={row.title} sub={postSub(row)} href={`/board/${row.id}`} />
              </Td>
              <Td>
                <Badge variant={row.category === "notice" ? "accent" : "neutral"}>{categoryLabel(row.category)}</Badge>
              </Td>
              <Td>{row.authorNickname ?? "탈퇴한 회원"}</Td>
              <Td className="whitespace-nowrap">
                {row.views} · {row.likesCount} · {row.commentCount}
              </Td>
              <Td>
                <StatusBadge tone={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status]}</StatusBadge>
              </Td>
              <Td className="whitespace-nowrap">{formatAgo(row.createdAt, nowMs)}</Td>
              <Td>
                <RowActions targetType="post" id={row.id} status={row.status} pinned={row.pinned} authorDeleted={row.authorDeleted} />
              </Td>
            </tr>
          ))
        )}
      </tbody>
    </TableCard>
  );
}
