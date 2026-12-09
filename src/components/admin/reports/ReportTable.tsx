import { EmptyRow, StatusBadge, TableCard, Td, TitleCell, Th, buildHref, formatAgo } from "../primitives";
import type { ReportTargetRow } from "@/lib/admin/queries";
import {
  ROW_STATUS_LABEL,
  reasonLabel,
  rowReason,
  rowStatus,
  targetKey,
  targetSub,
  targetSummary,
  type ReportView,
  type RowStatus,
} from "./report-model";

const STATUS_TONE: Record<RowStatus, "danger" | "accent" | "neutral"> = {
  autoHidden: "danger",
  pending: "accent",
  done: "neutral",
};

interface ReportTableProps {
  readonly rows: readonly ReportTargetRow[];
  readonly view: ReportView;
  readonly page: number;
  readonly selectedKey: string | null;
  readonly nowMs: number;
  readonly query: string;
}

function hrefFor(view: ReportView, query: string, page: number, row: ReportTargetRow): string {
  return buildHref("/admin/reports", {
    view: view === "open" ? undefined : view,
    q: query || undefined,
    page: page > 1 ? page : undefined,
    target: targetKey({ type: row.targetType, id: row.targetId }),
  });
}

export function ReportTable({ rows, view, page, selectedKey, nowMs, query }: ReportTableProps) {
  return (
    <TableCard caption="신고된 글과 댓글 목록">
      <thead>
        <tr>
          <Th>대상</Th>
          <Th>사유</Th>
          <Th>신고 수</Th>
          <Th>최근 신고</Th>
          <Th>상태</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={5}>{query ? "검색 결과가 없어요" : "처리할 신고가 없어요"}</EmptyRow>
        ) : (
          rows.map((row) => {
            const key = targetKey({ type: row.targetType, id: row.targetId });
            const status = rowStatus(row);
            const reason = rowReason(row);
            return (
              <tr key={key} aria-current={key === selectedKey ? "true" : undefined} className={key === selectedKey ? "bg-bg-surface" : undefined}>
                <Td className="max-w-[280px]">
                  <TitleCell title={targetSummary(row)} sub={targetSub(row)} href={hrefFor(view, query, page, row)} />
                </Td>
                <Td>
                  <StatusBadge tone={reason === "privacy" ? "danger" : "neutral"}>{reasonLabel(reason)}</StatusBadge>
                </Td>
                <Td>{row.reportCount}</Td>
                <Td>{formatAgo(row.lastReportedAt, nowMs)}</Td>
                <Td>
                  <StatusBadge tone={STATUS_TONE[status]}>{ROW_STATUS_LABEL[status]}</StatusBadge>
                </Td>
              </tr>
            );
          })
        )}
      </tbody>
    </TableCard>
  );
}
