import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LessonOutcomes } from "@/components/learn/LessonOutcomes";
import { absoluteUrl, articleJsonLd } from "@/lib/seo/jsonld";

describe("LessonOutcomes", () => {
  it("학습 목표를 제목과 목록으로 보여 준다", () => {
    render(<LessonOutcomes outcomes={["첫 질문을 보내 답을 받는다", "결제 화면을 닫아도 되는 이유를 안다"]} />);
    expect(screen.getByRole("heading", { name: "이 강의를 마치면" })).toBeTruthy();
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "첫 질문을 보내 답을 받는다",
      "결제 화면을 닫아도 되는 이유를 안다",
    ]);
  });

  it("목표가 없으면 아무것도 그리지 않는다", () => {
    const { container } = render(<LessonOutcomes outcomes={[]} />);
    expect(container.innerHTML).toBe("");
  });
});

describe("articleJsonLd 강의 맥락", () => {
  const base = { title: "t", description: "d", path: "/courses/beginner/x", dateModified: "2026-12-01" };

  it("teaches와 코스(isPartOf·educationalLevel)를 담는다", () => {
    const ld = articleJsonLd({
      ...base,
      teaches: ["목표 1", "목표 2"],
      course: { name: "초급 코스", path: "/courses/beginner", level: "초급" },
    }) as Record<string, unknown>;
    expect(ld.teaches).toEqual(["목표 1", "목표 2"]);
    expect(ld.educationalLevel).toBe("초급");
    expect(ld.isPartOf).toEqual({ "@type": "Course", name: "초급 코스", url: absoluteUrl("/courses/beginner") });
  });

  it("넘기지 않으면 teaches·isPartOf가 없다", () => {
    const ld = articleJsonLd(base) as Record<string, unknown>;
    expect(ld).not.toHaveProperty("teaches");
    expect(ld).not.toHaveProperty("isPartOf");
    expect(ld).not.toHaveProperty("educationalLevel");
  });
});
