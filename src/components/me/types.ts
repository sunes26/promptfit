/** /me 서버 페이지가 만들어 클라이언트로 넘기는 코스·강의 목록(정답 등 제외). */
export interface MeLesson {
  id: string;
  slug: string;
  title: string;
  order: number;
  /** 표시 번호("0", "M1"). 없으면 order */
  code?: string;
  /** 선택 트랙은 수료 기준에 들어가지 않는다 */
  track?: "core" | "optional";
  /** 이 강이 대신하는 옛 강 id (개편 전 기록 인정) */
  legacyIds?: readonly string[];
}

export interface MeCourse {
  /** 진도 저장소의 courseId (코스 slug) */
  id: string;
  slug: string;
  title: string;
  open: boolean;
  /** 수료 기준 강의 수(코어만, 공개 전 강의 포함). */
  total: number;
  lessons: readonly MeLesson[];
}
