/** 관리자가 끈 기능 자리에 보여 주는 안내(시안 40). */
export function ClosedNotice({ title, description }: { title: string; description: string }) {
  return (
    <div role="status" className="flex flex-col items-center gap-2 rounded-card bg-bg-surface p-6 text-center">
      <p className="text-body font-bold text-text-primary">{title}</p>
      <p className="text-body-sm text-text-secondary">{description}</p>
    </div>
  );
}

export const BOARD_CLOSED = {
  title: "지금은 게시판 글쓰기를 잠시 멈췄어요",
  description: "읽기는 그대로 할 수 있어요. 잠시 뒤에 다시 시도해 주세요.",
} as const;
export const SIGNUP_CLOSED = { title: "지금은 새 가입을 받지 않아요", description: "이미 가입했다면 로그인할 수 있어요." } as const;
export const CONTACT_CLOSED = { title: "지금은 메일로만 문의를 받아요", description: "아래 메일 주소로 보내 주세요." } as const;
