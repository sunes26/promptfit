import { ReasonActionButton } from "../ReasonActionButton";
import { resolveReportAction, setContentStatusAction } from "@/lib/admin/actions/moderation";
import type { ContentStatus, ReportTargetType } from "@/lib/admin/types";

interface ReportActionsProps {
  readonly targetType: ReportTargetType;
  readonly id: number;
  readonly status: ContentStatus;
  readonly autoHidden: boolean;
  /** 작성자가 직접 삭제한 건이면 복구 버튼을 숨긴다. */
  readonly authorDeleted: boolean;
}

export function ReportActions({ targetType, id, status, autoHidden, authorDeleted }: ReportActionsProps) {
  const kind = targetType === "post" ? "글" : "댓글";
  const base = { targetType, id };
  return (
    <div className="flex flex-col gap-3">
      {autoHidden ? (
        <p className="text-body-sm text-text-secondary">서로 다른 3명이 신고해 자동으로 숨겨졌어요.</p>
      ) : null}
      {authorDeleted ? (
        <p className="text-body-sm text-text-secondary">작성자가 직접 삭제한 {kind}이라 복구할 수 없어요. 신고만 닫을 수 있어요.</p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {status === "visible" ? (
          <ReasonActionButton
            label="숨김 후 해결"
            variant="primary"
            title={`${kind}을 숨기고 신고를 해결할까요?`}
            description={`${kind}이 게시판에서 보이지 않게 되고, 열린 신고가 처리됨으로 바뀌어요. 복구할 수 있어요.`}
            action={setContentStatusAction}
            payload={{ ...base, status: "hidden" }}
          />
        ) : null}
        {status === "hidden" ? (
          <ReasonActionButton
            label="숨김 유지 후 해결"
            variant="primary"
            title={`${kind}을 숨긴 채로 신고를 해결할까요?`}
            description={`${kind}은 계속 숨겨지고, 열린 신고가 처리됨으로 바뀌어요.`}
            action={resolveReportAction}
            payload={{ ...base, resolution: "resolved" }}
            reasonKey="note"
          />
        ) : null}
        {status !== "deleted" ? (
          <ReasonActionButton
            label="삭제 후 해결"
            variant="secondary"
            title={`${kind}을 삭제하고 신고를 해결할까요?`}
            description="되돌릴 수 있어요(게시판 관리에서 복구). 삭제하면 게시판에서 사라져요."
            action={setContentStatusAction}
            payload={{ ...base, status: "deleted" }}
          />
        ) : null}
        {status !== "visible" && !authorDeleted ? (
          <ReasonActionButton
            label="복구"
            variant="secondary"
            title={`${kind}을 다시 보이게 할까요?`}
            description={`${kind}이 게시판에 다시 보여요. 같은 신고로는 다시 자동 숨김되지 않아요.`}
            action={setContentStatusAction}
            payload={{ ...base, status: "visible" }}
          />
        ) : null}
        <ReasonActionButton
          label="기각"
          variant="ghost"
          title="신고를 기각할까요?"
          description={`${kind}은 그대로 두고, 열린 신고를 모두 닫아요.`}
          action={resolveReportAction}
          payload={{ ...base, resolution: "dismissed" }}
          reasonKey="note"
        />
      </div>
    </div>
  );
}
