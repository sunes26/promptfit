import { EmptyRow, StatusBadge, TableCard, Td, Th } from "@/components/admin/primitives";
import type { AuditRow } from "@/lib/admin/audit";
import { auditActionLabel, auditActionTone, auditTargetLabel, auditTime } from "./audit-model";

/** 감사 로그 표. 읽기 전용이다(수정·삭제 동작 없음). */
export function AuditTable({ rows, query }: { rows: readonly AuditRow[]; query: string }) {
  return (
    <TableCard caption="운영자 처리 기록">
      <thead>
        <tr>
          <Th>시각</Th>
          <Th>주체</Th>
          <Th>동작</Th>
          <Th>대상</Th>
          <Th>사유</Th>
          <Th>자동 여부</Th>
        </tr>
      </thead>
      <tbody>
        {rows.length === 0 ? (
          <EmptyRow colSpan={6}>{query ? "검색 결과가 없어요" : "기록이 없어요"}</EmptyRow>
        ) : (
          rows.map((r) => (
            <tr key={r.id}>
              <Td className="whitespace-nowrap">{auditTime(r.createdAt)}</Td>
              <Td>
                <StatusBadge tone={r.automatic ? "neutral" : "accent"}>{r.automatic ? "시스템" : "운영자"}</StatusBadge>
              </Td>
              <Td>
                <StatusBadge tone={auditActionTone(r.action)}>{auditActionLabel(r)}</StatusBadge>
              </Td>
              <Td className="whitespace-nowrap">{auditTargetLabel(r.targetType, r.targetId)}</Td>
              <Td className="max-w-[320px] break-words">{r.note || "—"}</Td>
              <Td>{r.automatic ? "자동" : "자동 아님"}</Td>
            </tr>
          ))
        )}
      </tbody>
    </TableCard>
  );
}
