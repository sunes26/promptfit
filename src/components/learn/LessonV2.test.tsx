import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import matter from "gray-matter";
import type { ComponentType, ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { MDXComponents } from "mdx/types";
import { MDX_REGISTRY } from "@/components/content/mdx-registry";
import { progressStore } from "@/lib/progress";
import { LessonProvider } from "./LessonContext";
import { LessonView } from "./LessonView";
import { LessonHeader } from "./LessonHeader";
import { panelComponentsV2, v2PageComponents } from "./LessonSectionsV2";
import { OPEN_MORE_EVENT } from "./More";

type Body = ComponentType<{ components?: MDXComponents }>;

async function evaluateFixture(file: string): Promise<Body> {
  const fromLoader = createRequire(createRequire(import.meta.url).resolve("@mdx-js/loader"));
  const mdx = (await import(pathToFileURL(fromLoader.resolve("@mdx-js/mdx")).href)) as {
    evaluate: (src: string, opts: object) => Promise<{ default: Body }>;
  };
  const raw = fs.readFileSync(path.join("tests", "fixtures", "content-v2", "courses", "v2demo", file), "utf8");
  const { default: Component } = await mdx.evaluate(matter(raw).content, {
    ...runtime,
    useMDXComponents: () => MDX_REGISTRY,
  });
  return Component;
}

const LESSON = { id: "fixture-v2-01", slug: "v2-sample", title: "v2 샘플 강의", order: 1 };
const CTX = {
  courseId: "v2demo",
  lesson: LESSON,
  savePoints: [{ id: "after-prompt", label: "첫 질문까지" }],
};
const QUESTIONS = [
  { id: "q1", type: "choice" as const, question: "객관식 질문이에요?", options: [{ id: "a", text: "가" }, { id: "b", text: "나" }] },
];

let Sample: Body;

beforeEach(async () => {
  window.localStorage.clear();
  progressStore.reset();
  window.history.replaceState(null, "", "/");
  Sample ??= await evaluateFixture("01-v2-sample.mdx");
});
afterEach(cleanup);

function renderView(initial?: string, extra?: { panels?: boolean }) {
  if (initial) window.history.replaceState(null, "", initial);
  const panels = {
    today: <Sample components={panelComponentsV2("today")} />,
    practice: <Sample components={panelComponentsV2("practice")} />,
    check: <Sample components={panelComponentsV2("check")} />,
  };
  void extra;
  return render(
    <LessonProvider value={CTX}>
      <LessonView
        layout="v2"
        course={{ id: "v2demo", slug: "v2demo", title: "코스" }}
        lesson={LESSON}
        lessonIds={[LESSON.id]}
        totalLessons={2}
        panels={panels}
        questions={QUESTIONS}
      />
    </LessonProvider>,
  );
}

const TAB_INDEX: Record<string, number> = { "오늘 할 일": 0, "해 보기": 1, "확인 3분": 2 };
const PANEL_ID: Record<string, string> = { "오늘 할 일": "today", "해 보기": "practice", "확인 3분": "check" };
/** 패널을 돌려준다. open이면 먼저 그 탭을 눌러 보이게 한다(숨은 패널 안은 접근성 질의에 안 잡힌다). */
function panelOf(name: string, open = true): HTMLElement {
  if (open) fireEvent.click(screen.getAllByRole("tab")[TAB_INDEX[name]]);
  return document.getElementById(`${LESSON.id}-panel-${PANEL_ID[name]}`) as HTMLElement;
}

describe("v2 탭 레이아웃", () => {
  it("탭 4개: 오늘 할 일 / 해 보기 / 확인 3분 / 퀴즈, 첫 탭이 열린다", () => {
    renderView();
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent?.replace(/\s+/g, ""))).toEqual([
      "오늘할일",
      "해보기",
      "확인3분",
      expect.stringContaining("퀴즈"),
    ]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("각 패널에는 자기 구획만 들어간다", () => {
    renderView();
    const today = panelOf("오늘 할 일", false);
    expect(today).toHaveTextContent("FIXTURE_CONCEPT");
    expect(today).toHaveTextContent("FIXTURE_EXAMPLE");
    expect(today).not.toHaveTextContent("FIXTURE_PRACTICE");
    expect(today).not.toHaveTextContent("FIXTURE_CHECK");
    const practice = panelOf("해 보기", false);
    expect(practice).toHaveTextContent("FIXTURE_PRACTICE");
    expect(practice).toHaveTextContent("FIXTURE_STUCK");
    expect(practice).toHaveTextContent("FIXTURE_WORK");
    expect(practice).toHaveTextContent("FIXTURE_LIFE");
    expect(practice).not.toHaveTextContent("FIXTURE_CONCEPT");
    const check = panelOf("확인 3분", false);
    expect(check).toHaveTextContent("FIXTURE_CHECK");
    expect(check).not.toHaveTextContent("FIXTURE_PRACTICE");
    expect(check.querySelectorAll("input[type=checkbox]")).toHaveLength(3);
  });

  it("방향키로 탭을 옮기고 본 탭이 진도에 today/check로 저장된다", async () => {
    renderView();
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    const tabs = screen.getAllByRole("tab");
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    fireEvent.keyDown(tabs[1], { key: "ArrowRight" });
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");
    const state = progressStore.getSnapshot();
    expect(state.lessons[LESSON.id]?.tabsSeen).toEqual(expect.arrayContaining(["today", "practice", "check"]));
    expect(state.lastPosition.v2demo?.tab).toBe("check");
  });

  it("옛 주소 #concept 는 오늘 할 일 탭을 열고 더 보기를 펼친다", async () => {
    renderView("/#concept");
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    expect(screen.getAllByRole("tab")[0]).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("details[data-more]")).toHaveAttribute("open");
  });

  it("#practice 로 들어오면 해 보기 탭이 열리고 더 보기는 닫혀 있다", async () => {
    renderView("/#practice");
    await act(async () => {
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    });
    expect(screen.getAllByRole("tab")[1]).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("details[data-more]")).not.toHaveAttribute("open");
  });

  it("더 보기는 처음에는 닫혀 있고, 열기 이벤트로 펼쳐진다", () => {
    renderView();
    const more = document.querySelector("details[data-more]");
    expect(more).not.toHaveAttribute("open");
    act(() => {
      window.dispatchEvent(new Event(OPEN_MORE_EVENT));
    });
    expect(more).toHaveAttribute("open");
  });

  it("마지막 탭 뒤 순서: 퀴즈 탭이 4번째 패널이다", () => {
    renderView();
    expect(screen.getAllByRole("tabpanel", { hidden: true })).toHaveLength(4);
  });
});

describe("해 보기 부품", () => {
  it("저장 지점: 누르면 진도에 저장되고 다시 누르면 취소된다", () => {
    renderView();
    const practice = panelOf("해 보기");
    const button = within(practice).getByRole("button", { name: "여기까지 했어요" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(practice).toHaveTextContent("첫 질문까지");
    fireEvent.click(button);
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.savePoints).toEqual(["after-prompt"]);
    const pressed = within(practice).getByRole("button", { name: /여기까지 했어요 \(취소\)/ });
    expect(pressed).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(pressed);
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.savePoints).toEqual([]);
  });

  it("저장된 저장 지점은 다시 열면 눌린 채로 복원된다", () => {
    progressStore.markSavePoint("v2demo", LESSON.id, "after-prompt");
    renderView();
    expect(within(panelOf("해 보기")).getByRole("button", { name: /\(취소\)/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("막힐 때 링크를 누르면 상자로 포커스가 간다", () => {
    renderView();
    const practice = panelOf("해 보기");
    const box = practice.querySelector("#lesson-stuck") as HTMLElement;
    box.scrollIntoView = () => undefined;
    fireEvent.click(within(practice).getByRole("button", { name: /막혔나요/ }));
    expect(box).toHaveFocus();
    expect(within(box).getByRole("heading", { name: "막힐 때" })).toBeInTheDocument();
  });

  it("<SelfCheck>는 화면에서만 체크하고 저장하지 않는다", () => {
    renderView();
    const today = panelOf("오늘 할 일");
    const boxes = within(today).getAllByRole("checkbox");
    expect(boxes).toHaveLength(3);
    fireEvent.click(boxes[0]);
    expect(today).toHaveTextContent("3개 중 1개");
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.selfChecks).toBeUndefined();
  });
});

describe("확인 3분 기록", () => {
  it("체크가 진도에 저장되고 다시 열면 복원된다", () => {
    const { unmount } = renderView();
    const check = panelOf("확인 3분");
    const boxes = within(check).getAllByRole("checkbox");
    fireEvent.click(boxes[0]);
    fireEvent.click(boxes[2]);
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.check).toMatchObject({ verified: true, saved: true });
    unmount();
    renderView();
    const again = within(panelOf("확인 3분")).getAllByRole("checkbox");
    expect(again.map((c) => (c as HTMLInputElement).checked)).toEqual([true, false, true]);
    fireEvent.click(again[0]);
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.check?.verified).toBe(false);
  });

  it("확인 3분 체크는 완료 조건이 아니다(강의가 완료로 바뀌지 않는다)", () => {
    renderView();
    const boxes = within(panelOf("확인 3분")).getAllByRole("checkbox");
    boxes.forEach((b) => fireEvent.click(b));
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.completedAt).toBeUndefined();
  });
});

describe("한 페이지 보기(/all)", () => {
  function renderAll() {
    return render(
      <LessonProvider value={CTX}>
        <Sample components={v2PageComponents()} />
      </LessonProvider>,
    );
  }

  it("모든 구획이 제목과 함께 나오고 더 보기가 처음부터 열려 있다", () => {
    renderAll();
    expect(screen.getByRole("heading", { level: 2, name: "오늘 할 일" })).toHaveAttribute("id", "lesson-section-today");
    expect(screen.getByRole("heading", { level: 2, name: "해 보기" })).toHaveAttribute("id", "lesson-section-practice");
    expect(screen.getByRole("heading", { level: 2, name: "확인 3분" })).toHaveAttribute("id", "lesson-section-check");
    expect(document.querySelector("details[data-more]")).toHaveAttribute("open");
    for (const marker of ["FIXTURE_CONCEPT", "FIXTURE_EXAMPLE", "FIXTURE_PRACTICE", "FIXTURE_STUCK", "FIXTURE_CHECK"]) {
      expect(document.body).toHaveTextContent(marker);
    }
    expect(screen.getAllByRole("checkbox")).toHaveLength(6); // 점검표 3 + 확인 3분 3
  });

  it("저장 지점과 확인 기록이 /all 에서도 같은 진도에 저장된다", () => {
    renderAll();
    fireEvent.click(screen.getByRole("button", { name: "여기까지 했어요" }));
    expect(progressStore.getSnapshot().lessons[LESSON.id]?.savePoints).toEqual(["after-prompt"]);
  });
});

describe("LessonHeader (v2)", () => {
  const base = {
    title: "제목",
    description: "설명 문장이에요",
    order: 6,
    total: 17,
    minutes: 18,
    quizCount: 3,
    lastVerified: "2026-12-01",
    alternate: { href: "/x", label: "한 페이지로 보기" },
  };

  it("읽기·직접 해 보기 시간을 첫 시도 기준으로 보여 준다", () => {
    render(<LessonHeader {...base} v2={{ readMinutes: 6, practiceMinutes: 12 }} />);
    expect(screen.getByText(/읽기 6분 \+ 직접 해 보기 12분 \(첫 시도 기준\)/)).toBeInTheDocument();
    expect(screen.getByText(/6강/)).toBeInTheDocument();
  });

  it("카드·안전 카드·유료 필요 배지와 무료 대체를 보여 준다", () => {
    render(
      <LessonHeader
        {...base}
        v2={{
          readMinutes: 2,
          practiceMinutes: 3,
          isCard: true,
          safetyCard: true,
          needsPaid: "required",
          freeAlternative: "무료 계정으로 같은 질문을 해요",
        }}
      />,
    );
    expect(screen.getByText("짧은 카드")).toBeInTheDocument();
    expect(screen.getByText("안전 카드")).toBeInTheDocument();
    const note = screen.getByRole("note");
    expect(note).toHaveTextContent("유료 필요");
    expect(note).toHaveTextContent("무료로 하려면: 무료 계정으로 같은 질문을 해요");
  });

  it("선택 트랙은 '선택 M1'로 쓰고 전체 N강을 붙이지 않는다", () => {
    render(<LessonHeader {...base} code="M1" track="optional" v2={{ readMinutes: 3, practiceMinutes: 4 }} />);
    expect(screen.getByText("선택 M1")).toBeInTheDocument();
    expect(screen.queryByText(/전체/)).toBeNull();
  });

  it("v2가 없으면 기존 머리 그대로다", () => {
    render(<LessonHeader {...base} />);
    expect(screen.getByText(/6강/)).toBeInTheDocument();
    expect(screen.getByText(/읽는 데 18분/)).toBeInTheDocument();
    expect(screen.queryByRole("note")).toBeNull();
  });
});

describe("공급자 밖", () => {
  it("공급자가 없어도 던지지 않고 비활성으로 그린다", () => {
    render(<Sample components={panelComponentsV2("check") as MDXComponents & { x?: ReactNode }} />);
    expect(screen.getAllByRole("checkbox").every((c) => (c as HTMLInputElement).disabled)).toBe(true);
  });
});
