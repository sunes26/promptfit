import Link from "next/link";
import type { ReactNode } from "react";
import { ReasonActionButton } from "@/components/admin/ReasonActionButton";
import { StatusBadge } from "@/components/admin/primitives";
import { setInboxStatusAction } from "@/lib/admin/actions/inbox";
import type { InboxRow } from "@/lib/admin/queries";
import type { InboxKind } from "@/lib/admin/types";
import { categoryLabel, INBOX_CONFIGS, sourceLabel, statusLabel, statusTone } from "./config";
import { guessLessonFile, isSitePath } from "./lessonFile";

function Meta({ label, children }: { label: string; children: ReactNode }): ReactNode {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-label font-bold text-text-secondary">{label}</dt>
      <dd className="break-words text-body-sm text-text-primary">{children}</dd>
    </div>
  );
}

function KindMeta({ kind, row }: { kind: InboxKind; row: InboxRow }): ReactNode {
  const d = row.detail;
  if (kind === "error_report") {
    const path = d.path ?? "";
    const file = guessLessonFile(path);
    return (
      <>
        <Meta label="페이지">
          {isSitePath(path) ? (
            <Link href={path} target="_blank" rel="noopener noreferrer" className="break-all text-accent">
              {path}
            </Link>
          ) : (
            <span className="break-all">{path || "-"}</span>
          )}
        </Meta>
        <Meta label="분류">{categoryLabel(kind, d.category ?? "")}</Meta>
        <Meta label="마지막 확인일">{d.lastVerified || "-"}</Meta>
        {file ? (
          <Meta label="수정할 파일(추정)">
            <code className="break-all rounded-control bg-bg-surface px-1.5 py-0.5 text-caption">{file}</code>
          </Meta>
        ) : null}
      </>
    );
  }
  if (kind === "course_request") {
    return (
      <>
        <Meta label="도구">{d.tools || "-"}</Meta>
        <Meta label="유입">{sourceLabel(d.source ?? "")}</Meta>
      </>
    );
  }
  return (
    <>
      <Meta label="분류">{categoryLabel(kind, d.category ?? "")}</Meta>
      <Meta label="답장 이메일">
        {d.replyEmail ? (
          <span className="select-all break-all">{d.replyEmail}</span>
        ) : (
          <span className="text-text-tertiary">적지 않았어요</span>
        )}
      </Meta>
    </>
  );
}

export interface InboxDetailProps {
  readonly kind: InboxKind;
  readonly row: InboxRow;
  readonly closeHref: string;
}

/** 오른쪽 상세 패널. 본문은 사용자가 쓴 데이터이므로 텍스트로만 그린다(링크 변환·HTML 없음). */
export function InboxDetail({ kind, row, closeHref }: InboxDetailProps) {
  const config = INBOX_CONFIGS[kind];
  return (
    <aside
      aria-label={`${config.title} 상세`}
      className="flex flex-col gap-4 rounded-card border border-border-default bg-bg-card p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <StatusBadge tone={statusTone(row.status)}>{statusLabel(kind, row.status)}</StatusBadge>
        <Link href={closeHref} className="text-caption text-text-secondary hover:text-text-primary">
          닫기
        </Link>
      </div>
      <p className="whitespace-pre-wrap break-words text-body text-text-primary">{row.summary}</p>
      <dl className="flex flex-col gap-3">
        <KindMeta kind={kind} row={row} />
        <Meta label="접수">{row.createdAt.slice(0, 16).replace("T", " ")}</Meta>
        {row.adminNote ? <Meta label="메모"><span className="whitespace-pre-wrap">{row.adminNote}</span></Meta> : null}
      </dl>
      <div className="flex flex-wrap gap-2" role="group" aria-label="상태 바꾸기">
        {config.statuses.map((s) => (
          <ReasonActionButton
            key={s.value}
            label={s.label}
            title={`'${s.label}'(으)로 바꿀까요?`}
            description="상태를 바꿔요. 필요하면 메모를 남길 수 있어요."
            action={setInboxStatusAction}
            payload={{ kind, id: row.id, status: s.value }}
            reasonKey="note"
            reasonRequired={false}
            disabled={s.value === row.status}
          />
        ))}
      </div>
    </aside>
  );
}
