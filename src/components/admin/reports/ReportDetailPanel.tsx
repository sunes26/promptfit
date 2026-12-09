import Link from "next/link";
import { StatusBadge, formatAgo } from "../primitives";
import type { ReportDetail } from "@/lib/admin/queries";
import { ReportActions } from "./ReportActions";
import { boardHref, reasonLabel } from "./report-model";

const STATUS_TEXT = { visible: "게시 중", hidden: "숨김", deleted: "삭제됨" } as const;

interface ReportDetailPanelProps {
  readonly detail: ReportDetail;
  readonly autoHidden: boolean;
  readonly nowMs: number;
}

export function ReportDetailPanel({ detail, autoHidden, nowMs }: ReportDetailPanelProps) {
  const { target, author, reports } = detail;
  const kind = target.type === "post" ? "글" : "댓글";
  const link = boardHref(target.postId);
  return (
    <section aria-label="신고 상세" className="flex flex-col gap-5 rounded-card border border-border-default bg-bg-card p-5">
      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge>{`${kind} #${target.id}`}</StatusBadge>
          <StatusBadge tone={target.status === "visible" ? "success" : "danger"}>{STATUS_TEXT[target.status] ?? "알 수 없음"}</StatusBadge>
        </div>
        {target.title ? <h2 className="text-h3 font-bold text-text-primary">{target.title}</h2> : null}
        {link ? (
          <Link href={link} className="text-caption font-medium text-accent-strong hover:underline">
            게시판에서 보기
          </Link>
        ) : null}
      </header>

      <p className="whitespace-pre-wrap break-words rounded-card bg-bg-surface p-4 text-body-sm text-text-primary">{target.body}</p>

      <dl className="grid grid-cols-2 gap-3 text-body-sm">
        <div><dt className="text-caption text-text-tertiary">작성자</dt><dd className="text-text-primary">{author.nickname || "알 수 없음"}</dd></div>
        <div><dt className="text-caption text-text-tertiary">가입</dt><dd className="text-text-primary">{formatAgo(author.joinedAt, nowMs) || "-"}</dd></div>
        <div><dt className="text-caption text-text-tertiary">글 / 댓글</dt><dd className="text-text-primary">{author.postCount} / {author.commentCount}</dd></div>
        <div><dt className="text-caption text-text-tertiary">과거 제재</dt><dd className="text-text-primary">{author.sanctionCount}건</dd></div>
      </dl>

      <div className="flex flex-col gap-2">
        <h3 className="text-label font-bold text-text-secondary">신고 사유 ({reports.length})</h3>
        <ul className="flex flex-col gap-2">
          {reports.map((r, i) => (
            <li key={`${r.createdAt}-${i}`} className="flex flex-col gap-1 border-t border-border-default pt-2 text-body-sm">
              <span className="flex items-center gap-2">
                <StatusBadge tone={r.reason === "privacy" ? "danger" : "neutral"}>{reasonLabel(r.reason)}</StatusBadge>
                <span className="text-caption text-text-tertiary">{formatAgo(r.createdAt, nowMs)}</span>
              </span>
              {r.detail ? <span className="whitespace-pre-wrap break-words text-text-secondary">{r.detail}</span> : null}
            </li>
          ))}
        </ul>
      </div>

      <ReportActions targetType={target.type} id={target.id} status={target.status} autoHidden={autoHidden} authorDeleted={target.authorDeleted} />
    </section>
  );
}
