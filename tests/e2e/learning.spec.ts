import { expect, test, type Page } from "@playwright/test";
import {
  beginnerCoreCount,
  choiceQuestions,
  correctOption,
  escapeRegExp,
  FIRST_LESSON,
  lessonPath,
  openQuestions,
  SECOND_LESSON,
  wrongOption,
} from "./helpers/beginner-content";

const LESSON = lessonPath(FIRST_LESSON);
const NEXT_LESSON_TITLE = SECOND_LESSON.title;
const CHOICES = choiceQuestions(FIRST_LESSON);
const OPENS = openQuestions(FIRST_LESSON);
/** 틀렸다가 다시 풀 문항(첫 객관식). */
const TRIAL = CHOICES[0];

/** 테스트마다 다른 가짜 IP로 보내서 요청 제한(메모리)이 서로 섞이지 않게 한다. */
async function useFreshIp(page: Page): Promise<void> {
  const n = () => Math.floor(Math.random() * 250) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${n()}.${n()}.${n()}` });
}

async function openQuiz(page: Page): Promise<void> {
  await page.goto(LESSON);
  await page.getByRole("tab", { name: /확인 퀴즈/ }).click();
  await expect(page.getByRole("tab", { name: /확인 퀴즈/ })).toHaveAttribute("aria-selected", "true");
}

/** 서술·수정형(생각해 보기)은 "내 답 확인하기"를 한 번 눌러 답한 것으로 센다. */
async function confirmOpenAnswers(page: Page): Promise<void> {
  for (let i = 0; i < OPENS.length; i += 1) {
    await page.getByRole("button", { name: "내 답 확인하기" }).first().click();
  }
}

/** 1강 퀴즈: 첫 객관식을 틀렸다가 다시 풀어 모두 통과한다. 완료 모달이 열린 상태로 끝난다. */
async function passLessonOne(page: Page): Promise<void> {
  await openQuiz(page);
  const grade = page.getByRole("button", { name: /^채점하/ });
  await expect(grade).toBeDisabled();

  await page.getByRole("radio", { name: wrongOption(TRIAL).text, exact: true }).click();
  for (const q of CHOICES.slice(1)) await page.getByRole("radio", { name: correctOption(q).text, exact: true }).click();
  await confirmOpenAnswers(page);
  await expect(grade).toBeEnabled();
  await grade.click();

  await expect(
    page.getByText(`객관식 ${CHOICES.length}문항 중 ${CHOICES.length - 1}문항 맞았어요`),
  ).toBeVisible();
  await expect(page.getByText("오답", { exact: true })).toBeVisible();
  await expect(page.getByText("왜 틀렸나요")).toBeVisible();
  await expect(page.getByText(TRIAL.explanation.slice(0, 20))).toBeVisible();

  await page.getByRole("button", { name: "틀린 문제 다시 풀기" }).click();
  await expect(page.getByRole("heading", { name: new RegExp(escapeRegExp(TRIAL.question)) })).toBeFocused();
  await page.getByRole("radio", { name: correctOption(TRIAL).text, exact: true }).click();
  await page.getByRole("button", { name: /^채점하/ }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "1강 완료" })).toBeVisible();
  await expect(dialog.getByText(/다 맞았어요!/)).toBeVisible();
  await expect(dialog.getByText(`${CHOICES.length}/${CHOICES.length}`)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

test("(a) 퀴즈: 오답 → 해설 → 다시 풀기 → 완료 모달 → 다음 강", async ({ page }) => {
  await passLessonOne(page);
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("link", { name: `다음 강 듣기: ${NEXT_LESSON_TITLE}` }).click();
  await expect(page).toHaveURL(new RegExp(`${escapeRegExp(lessonPath(SECOND_LESSON))}$`));
  await expect(page.getByRole("heading", { level: 1, name: NEXT_LESSON_TITLE })).toBeVisible();
});

test("(b) 완료 뒤: 이어서 듣기 띠와 로드맵 1강 완료", async ({ page }) => {
  await passLessonOne(page);
  await page.getByRole("dialog").getByRole("button", { name: "닫기" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.goto("/courses");
  const band = page.locator("section", { has: page.locator("#start-title") });
  await expect(band.getByRole("heading", { level: 2 })).toHaveText(`초급 2강 · ${NEXT_LESSON_TITLE}`);
  await expect(band.getByText(`초급 코스 1 / ${beginnerCoreCount()}강 완료`)).toBeVisible();
  await expect(band.getByRole("link", { name: "이어서 듣기" })).toHaveAttribute(
    "href",
    new RegExp(escapeRegExp(lessonPath(SECOND_LESSON))),
  );

  await page.goto("/courses/beginner");
  const roadmap = page.getByRole("list", { name: /로드맵/ });
  const first = roadmap.getByRole("listitem").first();
  await expect(first.getByText("완료", { exact: true })).toBeVisible();
  await expect(first.getByRole("link", { name: "1강 다시 보기" })).toBeVisible();
  await expect(roadmap.getByRole("link", { name: "2강 이어서 듣기" })).toBeVisible();
  await expect(roadmap.getByText("이전 강의를 먼저 완료하세요")).toHaveCount(1);

  // 다시 들어오면 통과한 채점 화면을 보여 준다.
  await page.goto(`${LESSON}#quiz`);
  await expect(page.getByText(`객관식 ${CHOICES.length}문항 중 ${CHOICES.length}문항 맞았어요`)).toBeVisible();
  await expect(page.getByRole("button", { name: "다시 풀어 보기" })).toBeVisible();
});

test("(c) 강의 요청 폼: 너무 짧으면 안내, 올바르면 접수", async ({ page }) => {
  await page.goto("/courses");
  const box = page.locator("#course-request");
  const text = box.getByLabel("어떤 걸 배우고 싶나요?");
  await text.fill("AI");
  await box.getByRole("button", { name: "요청 보내기" }).click();
  await expect(box.getByRole("alert")).toContainText("5자 이상 적어 주세요");
  await expect(text).toHaveAttribute("aria-invalid", "true");

  await text.fill("https://example.com 에 있는 강의 요약해 주세요");
  await box.getByRole("button", { name: "요청 보내기" }).click();
  await expect(box.getByRole("alert")).toContainText("링크는 넣을 수 없어요");

  await text.fill("ChatGPT로 엑셀 표를 정리하는 법을 배우고 싶어요");
  await box.getByRole("button", { name: "Claude" }).click();
  await box.getByRole("button", { name: "요청 보내기" }).click();
  await expect(box.getByRole("status")).toContainText("요청을 받았어요");
});

test("(d) 첫 강(v2): 오늘 할 일·해 보기·확인 3분·확인 퀴즈 탭이 모두 있다", async ({ page }) => {
  await page.goto(LESSON);
  await expect(page.getByRole("heading", { level: 1, name: FIRST_LESSON.title })).toBeVisible();
  for (const name of ["오늘 할 일", "해 보기", "확인 3분", "확인 퀴즈"]) {
    await expect(page.getByRole("tab", { name: new RegExp(escapeRegExp(name)) })).toBeVisible();
  }
});
