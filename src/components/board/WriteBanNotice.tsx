import Link from "next/link";
import { banEndLabel, type WriteBan } from "@/lib/board/write-ban";

/** 글쓰기 영역 자리에 보여 주는 제한 안내(시안 39). place는 "write"(글쓰기·수정 화면), "comment"(댓글 입력 자리). */
export function WriteBanNotice({ ban, place }: { ban: WriteBan; place: "write" | "comment" }) {
  const until = ban.permanent || !ban.until ? null : banEndLabel(ban.until);
  const title = until
    ? place === "write"
      ? `${until}까지 글쓰기가 제한됐어요`
      : `${until}까지 댓글을 쓸 수 없어요`
    : "글쓰기가 제한된 계정이에요";

  return (
    <div role="status" className="flex flex-col items-center gap-2 rounded-card bg-bg-surface p-6 text-center">
      <p className="text-body font-bold text-text-primary">{title}</p>
      <p className="text-body-sm text-text-secondary">
        글·댓글 작성과 수정, 신고를 할 수 없어요. 내가 쓴 글과 댓글은 삭제할 수 있어요.
      </p>
      <p className="text-body-sm text-text-secondary">
        궁금한 점은{" "}
        <Link href="/contact" className="font-medium text-accent underline">
          문의하기
        </Link>
        로 알려 주세요.
      </p>
    </div>
  );
}
