import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/**
 * e2e가 강의 문구를 직접 적지 않고 프런트매터에서 읽도록 돕는다.
 * 콘텐츠가 바뀌어도 이 파일의 파일명(첫 강·둘째 강)만 맞으면 된다.
 */
const BEGINNER_DIR = path.join(process.cwd(), "content", "courses", "beginner");

export interface QuizOptionData {
  id: string;
  text: string;
}
export interface ChoiceQuizData {
  id: string;
  question: string;
  options: QuizOptionData[];
  answerId: string;
  explanation: string;
  type?: undefined;
}
export interface OpenQuizData {
  id: string;
  question: string;
  type: "open";
}
export type QuizData = ChoiceQuizData | OpenQuizData;

export interface LessonData {
  id: string;
  slug: string;
  title: string;
  order: number;
  quiz: QuizData[];
}

function readLesson(file: string): LessonData {
  const { data } = matter(fs.readFileSync(path.join(BEGINNER_DIR, file), "utf8"));
  return {
    id: String(data.id),
    slug: String(data.slug),
    title: String(data.title),
    order: Number(data.order),
    quiz: (data.quiz ?? []) as QuizData[],
  };
}

/** 초급 코스의 첫 강(가입)과 다음 강(첫 질문). 파일 이름은 content/courses/beginner/ 에 있다. */
export const FIRST_LESSON = readLesson("01-choose-tool-signup.mdx");
export const SECOND_LESSON = readLesson("02-first-chat.mdx");

export const lessonPath = (l: LessonData): string => `/courses/beginner/${l.slug}`;

/** 수료 기준(코어) 강의 수. course.json 의 outline 에서 센다. */
export function beginnerCoreCount(): number {
  const course = JSON.parse(fs.readFileSync(path.join(BEGINNER_DIR, "course.json"), "utf8")) as {
    outline: { track?: string }[];
  };
  return course.outline.filter((o) => o.track !== "optional").length;
}

export const choiceQuestions = (l: LessonData): ChoiceQuizData[] =>
  l.quiz.filter((q): q is ChoiceQuizData => q.type !== "open");

export const openQuestions = (l: LessonData): OpenQuizData[] =>
  l.quiz.filter((q): q is OpenQuizData => q.type === "open");

/** 정답이 아닌 보기 하나(오답 흐름용). */
export function wrongOption(q: ChoiceQuizData): QuizOptionData {
  const found = q.options.find((o) => o.id !== q.answerId);
  if (!found) throw new Error(`${q.id}: 오답으로 쓸 보기가 없어요`);
  return found;
}

export function correctOption(q: ChoiceQuizData): QuizOptionData {
  const found = q.options.find((o) => o.id === q.answerId);
  if (!found) throw new Error(`${q.id}: 정답 보기가 없어요`);
  return found;
}

/** getByText·getByRole 의 name 에 쓸 정규식 조각을 안전하게 만든다. */
export const escapeRegExp = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
