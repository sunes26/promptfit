import { coreMinutes, formatStudyTime, lessonCount, optionalCount } from "@/components/learn/course-stats";
import { lessonLabel } from "@/components/learn/lesson-label";
import type { CourseMeta, LessonMeta } from "@/lib/content/schema";
import { absoluteUrl } from "./jsonld";

const oneLine = (text: string): string => text.replace(/\s+/g, " ").trim();

/** llms.txt의 링크 한 줄. 설명이 여러 줄이어도 한 줄로 만든다. */
export const llmsLine = (title: string, path: string, desc: string): string =>
  `- [${oneLine(title)}](${absoluteUrl(path)}): ${oneLine(desc)}`;

type LessonLine = Pick<
  LessonMeta,
  "course" | "slug" | "title" | "description" | "order" | "code" | "track" | "minutes" | "isCard" | "safetyCard"
>;

/** "핵심 5강 · 약 1시간 · 선택 2개". 선택 모듈이 없으면 그 조각은 뺀다. */
export function courseSummary(c: Pick<CourseMeta, "outline">): string {
  const optional = optionalCount(c);
  return [
    `핵심 ${lessonCount(c)}강`,
    formatStudyTime(coreMinutes(c)),
    ...(optional > 0 ? [`선택 ${optional}개`] : []),
  ].join(" · ");
}

/** 강의 한 줄: 번호 표시(강·카드·선택) + 제목, 설명 끝에 시간과 카드 표시를 붙인다. */
function lessonLine(courseTitle: string, l: LessonLine): string {
  const tags = [`약 ${l.minutes}분`, ...(l.safetyCard ? ["안전 카드"] : l.isCard ? ["카드"] : [])];
  return llmsLine(
    `${courseTitle} ${lessonLabel(l)} ${l.title}`,
    `/courses/${l.course}/${l.slug}`,
    `${l.description} (${tags.join(" · ")})`,
  );
}

/**
 * "## 코스" 아래 줄들. 코스마다 소개 한 줄 → 핵심 강의 → (있으면) "선택 모듈" 소제목과 선택 강의.
 * 어떤 코스·강의를 넣을지는 부르는 쪽이 고른다(숨김 코스·합쳐진 강의는 이미 빠진 목록을 넘긴다).
 */
export function courseLlmsLines(courses: readonly CourseMeta[], lessons: readonly LessonLine[]): string[] {
  return courses.flatMap((c) => {
    const own = lessons.filter((l) => l.course === c.slug);
    const optional = own.filter((l) => l.track === "optional");
    return [
      llmsLine(c.title, `/courses/${c.slug}`, `${c.summary} (${courseSummary(c)})`),
      ...own.filter((l) => l.track !== "optional").map((l) => lessonLine(c.title, l)),
      ...(optional.length > 0
        ? ["", `### ${c.title} 선택 모듈 (수료에 들어가지 않아요)`, ...optional.map((l) => lessonLine(c.title, l))]
        : []),
    ];
  });
}
