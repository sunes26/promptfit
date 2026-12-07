/** 진단의 고정값. zod를 끌고 오지 않아서 클라이언트 번들에서도 가볍게 쓴다. */

/** 진단은 항상 5문항이다. */
export const DIAGNOSTIC_QUESTION_COUNT = 5;
/** 수행형(open) 문항 수 범위 */
export const DIAGNOSTIC_OPEN_RANGE = { min: 1, max: 2 } as const;
/** 수행형 답 글자 수 상한(서버·화면 공용) */
export const DIAGNOSTIC_MAX_TEXT = 500;
/** 이 글자 수보다 짧은 수행형 답은 맞힌 것으로 세지 않는다. */
export const DIAGNOSTIC_MIN_TEXT = 6;
/** "잘 모르겠어요"를 보낼 때 쓰는 보기 id(데이터에 없는 예약값). 틀린 것으로 센다. */
export const DIAGNOSTIC_UNSURE = "dk";
