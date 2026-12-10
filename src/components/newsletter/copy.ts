export type ConfirmState = "ready" | "working" | "done" | "invalid" | "error";

/** 구독 확인 페이지 문구(Figma '알림 메일 · 시안' 157:607 ①②③). */
export function confirmCopy(state: ConfirmState): { title: string; description: string } {
  switch (state) {
    case "done":
      return {
        title: "구독을 확인했어요",
        description: "다음 월요일부터 뉴스 브리핑을 보내 드려요. 그만 받고 싶으면 메일 아래 수신 거부를 눌러 주세요.",
      };
    case "invalid":
      return {
        title: "링크를 확인할 수 없어요",
        description: "이미 확인한 링크이거나 7일이 지나 만료됐어요. 최신소식 페이지에서 다시 신청할 수 있어요.",
      };
    case "error":
      return {
        title: "지금은 확인하지 못했어요",
        description: "잠시 뒤 다시 눌러 주세요. 링크는 받은 날부터 7일 동안 쓸 수 있어요.",
      };
    default:
      return {
        title: "뉴스 브리핑 구독을 확인할까요?",
        description: "버튼을 누르면 구독이 시작되고, 매주 월요일 아침에 AI 소식을 보내 드려요. 메일 아래 수신 거부로 언제든 끊을 수 있어요.",
      };
  }
}
