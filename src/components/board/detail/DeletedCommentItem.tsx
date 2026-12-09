/** 부모 댓글이 삭제돼 볼 수 없을 때 그 자리에 보이는 안내. 대댓글은 이 아래에 그대로 남는다. */
export function DeletedCommentItem() {
  return (
    <div className="border-t border-border-default px-5 py-3.5 text-[0.875rem] text-text-tertiary md:px-0 md:py-[18px] md:text-[0.9375rem]">
      <p>삭제된 댓글입니다.</p>
    </div>
  );
}
