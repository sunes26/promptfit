import { EmptyRow, StatusBadge, TableCard, Td, Th, formatAgo } from "@/components/admin/primitives";
import type { ErrorReportGroup } from "@/lib/admin/queries";
import Link from "next/link";
import { categoryLabel } from "./config";

interface ErrorReportGroupTableProps {
  readonly rows: readonly ErrorReportGroup[];
  readonly nowMs: number;
  /** 페이지 하나의 제보를 목록으로 보는 링크. */
  readonly hrefForPath: (path: string) => string;
}

/** 같은 페이지로 들어온 오류 제보를 한 줄로 묶어 보여 준다. */
export function ErrorReportGroupTable({ rows, nowMs, hrefForPath }: ErrorReportGroupTableProps) {
  return (
    <TableCard caption="페이지별 오류 제보 묶음">
      <thead>
        <tr>
          <Th>페이지</Th>
          <Th>제보 수</Th>
          <Th>처리 전</Th>
          <Th>주요 분류</Th>
          <Th>마지막 확인일</Th>
          <Th>최근 접수</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={6}>묶을 제보가 없어요</EmptyRow>
        ) : (
          rows.map((g) => (
            <tr key={g.path}>
              <Td className="max-w-[260px]">
                <Link href={hrefForPath(g.path)} className="break-all font-medium text-text-primary hover:text-accent-strong">
                  {g.path || "-"}
                </Link>
              </Td>
              <Td>{g.reportCount}</Td>
              <Td>{g.openCount > 0 ? <StatusBadge tone="accent">{g.openCount}건</StatusBadge> : "0"}</Td>
              <Td>{categoryLabel("error_report", g.topCategory)}</Td>
              <Td>{g.lastVerified || "-"}</Td>
              <Td>{formatAgo(g.latestAt, nowMs)}</Td>
            </tr>
          ))
        )}
      </tbody>
    </TableCard>
  );
}
