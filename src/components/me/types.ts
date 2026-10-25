/** /me 서버 페이지가 만들어 클라이언트로 넘기는 코스·강의 목록(정답 등 제외). */
export interface MeLesson {
  id: string;
  slug: string;
  title: string;
  order: number;
}

export interface MeCourse {
  /** 진도 저장소의 courseId (코스 slug) */
  id: string;
  slug: string;
  title: string;
  open: boolean;
  /** 코스 전체 강의 수(공개 전 강의 포함). 수료 기준. */
  total: number;
  lessons: readonly MeLesson[];
}
