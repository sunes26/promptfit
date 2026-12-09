/** 버튼 아래 상태 줄에 보여 줄 안내. login이면 로그인 링크를 함께 보인다. */
export interface Notice {
  readonly text: string;
  readonly login?: boolean;
}

export const GENERIC_FAILURE = "지금은 처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요.";
