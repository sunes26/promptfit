import { ReasonActionButton } from "@/components/admin/ReasonActionButton";
import type { ContentStatus } from "@/lib/admin/types";
import { setContentStatusAction, setPostPinnedAction } from "@/lib/admin/actions/moderation";

interface RowActionsProps {
  readonly targetType: "post" | "comment";
  readonly id: number;
  readonly status: ContentStatus;
  /** 글만. 댓글이면 undefined. */
  readonly pinned?: boolean;
  /** 작성자가 직접 삭제한 건. 운영자는 복구할 수 없다. */
  readonly authorDeleted?: boolean;
}

const NOUN = { post: "글", comment: "댓글" } as const;

/** 한 행의 동작 모음. 모두 사유를 받는 확인 대화상자를 거친다. */
export function RowActions({ targetType, id, status, pinned, authorDeleted = false }: RowActionsProps) {
  const noun = NOUN[targetType];
  const base = { targetType, id };
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status === "visible" ? (
        <>
          <ReasonActionButton
            label="숨김"
            variant="secondary"
            title={`${noun} 숨기기`}
            description={`${noun}이 목록과 상세에서 보이지 않아요. 언제든 복구할 수 있어요.`}
            action={setContentStatusAction}
            payload={{ ...base, status: "hidden" }}
          />
          <ReasonActionButton
            label="삭제"
            variant="ghost"
            title={`${noun} 삭제`}
            description={`${noun}이 삭제 상태가 돼요. 되돌릴 수 있어요. 완전 삭제 기능은 없어요.`}
            action={setContentStatusAction}
            payload={{ ...base, status: "deleted" }}
          />
        </>
      ) : authorDeleted ? (
        <span className="rounded-full bg-bg-surface px-2.5 py-1 text-caption font-medium text-text-secondary">작성자 삭제</span>
      ) : (
        <ReasonActionButton
          label="복구"
          variant="secondary"
          title={`${noun} 복구`}
          description={`${noun}을 다시 공개 상태로 돌려요.`}
          action={setContentStatusAction}
          payload={{ ...base, status: "visible" }}
        />
      )}
      {targetType === "post" && pinned !== undefined ? (
        <ReasonActionButton
          label={pinned ? "고정 해제" : "고정"}
          variant="ghost"
          title={pinned ? "고정 해제" : "글 고정"}
          description={pinned ? "목록 맨 위 고정을 풀어요." : "목록 맨 위에 고정해요. 언제든 해제할 수 있어요."}
          action={setPostPinnedAction}
          payload={{ id, pinned: !pinned }}
        />
      ) : null}
    </div>
  );
}
