export type UnsubscribeState = "ready" | "working" | "done" | "invalid" | "error";

const LABEL: Readonly<Record<string, string>> = {
  news: "뉴스 브리핑 메일",
  content: "새 코스·가이드 알림",
  comment: "댓글 알림 메일",
};

const OTHERS: Readonly<Record<string, string>> = {
  news: "다른 알림(댓글·새 강의)은 그대로예요.",
  content: "다른 알림(뉴스 브리핑·댓글)은 그대로예요.",
  comment: "다른 알림(뉴스 브리핑·새 강의)은 그대로예요.",
};

/** 화면 문구(Figma 152:546 수신 거부 페이지 ①②③). */
export function unsubscribeCopy(state: UnsubscribeState, kind: string): { title: string; description: string } {
  const label = LABEL[kind] ?? "알림 메일";
  switch (state) {
    case "done":
      return {
        title: `${label}을 껐어요`,
        description: "앞으로 더 보내지 않아요. 마음이 바뀌면 알림 설정에서 다시 켤 수 있어요.",
      };
    case "invalid":
      return {
        title: "링크를 확인할 수 없어요",
        description: "메일의 링크가 잘렸거나 바뀐 것 같아요. 로그인한 뒤 알림 설정에서 직접 끌 수 있어요.",
      };
    case "error":
      return {
        title: "지금은 처리하지 못했어요",
        description: "잠시 뒤 다시 눌러 주세요. 계속 안 되면 로그인한 뒤 알림 설정에서 끌 수 있어요.",
      };
    default:
      return {
        title: `${label}을 그만 받을까요?`,
        description: `버튼을 누르면 바로 해제돼요. ${OTHERS[kind] ?? ""}`.trim(),
      };
  }
}
