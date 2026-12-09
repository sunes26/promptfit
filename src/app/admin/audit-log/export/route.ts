import { NextResponse, type NextRequest } from "next/server";
import { io } from "next/cache";
import {
  CSV_HEADER,
  CSV_MAX_ROWS,
  auditActionLabel,
  auditTargetLabel,
  auditTime,
  csvRow,
  parseAuditCategory,
  parseAuditQuery,
} from "@/components/admin/audit/audit-model";
import { exportAuditLogs } from "@/lib/admin/audit";
import { resolveAdmin } from "@/lib/admin/guard";
import { reportError } from "@/lib/monitoring";

/** 감사 로그 CSV. 관리자만. 권한이 없으면 /admin이 있다는 사실을 숨기려고 404를 돌려준다. */
export async function GET(request: NextRequest): Promise<NextResponse> {
  await io();
  const ctx = await resolveAdmin();
  if (!ctx) return new NextResponse(null, { status: 404 });

  const params = request.nextUrl.searchParams;
  const category = parseAuditCategory(params.get("category") ?? undefined);
  const query = parseAuditQuery(params.get("q") ?? undefined);

  try {
    const rows = await exportAuditLogs(ctx.supabase, category, query, CSV_MAX_ROWS);
    const lines = [
      csvRow(CSV_HEADER),
      ...rows.map((r) =>
        csvRow([
          auditTime(r.createdAt),
          r.automatic ? "시스템" : "운영자",
          auditActionLabel(r),
          auditTargetLabel(r.targetType, r.targetId),
          r.note ?? "",
          r.automatic ? "자동" : "자동 아님",
        ]),
      ),
    ];
    // 엑셀이 한글을 깨뜨리지 않게 BOM을 붙인다.
    return new NextResponse(`\uFEFF${lines.join("\r\n")}\r\n`, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="audit-log.csv"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error: unknown) {
    reportError(error, { where: "admin/audit-log/export" });
    return new NextResponse("기록을 내보내지 못했어요.", { status: 500 });
  }
}
