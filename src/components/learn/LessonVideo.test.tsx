import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { lessonVideoId } from "@/lib/video/lesson-videos";
import { LessonVideo } from "./LessonVideo";

describe("LessonVideo", () => {
  it("처음엔 재생 버튼만 보이고 iframe 은 없다", () => {
    render(<LessonVideo videoId="dQw4w9WgXcQ" title="첫 강의" />);
    expect(screen.getByRole("button", { name: /영상으로 먼저 보기/ })).toBeTruthy();
    expect(document.querySelector("iframe")).toBeNull();
  });

  it("누르면 nocookie 도메인 iframe 이 뜬다", () => {
    render(<LessonVideo videoId="dQw4w9WgXcQ" title="첫 강의" />);
    fireEvent.click(screen.getByRole("button"));
    const src = document.querySelector("iframe")?.getAttribute("src") ?? "";
    expect(src).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
    expect(src).toContain("rel=0");
  });
});

describe("lessonVideoId", () => {
  it("원고의 videoId 가 올바르면 그것을 쓴다", () => {
    expect(lessonVideoId("beginner", "x", "dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });
  it("값이 없거나 형식이 틀리면 null", () => {
    expect(lessonVideoId("beginner", "none")).toBeNull();
    expect(lessonVideoId("beginner", "none", "bad id")).toBeNull();
  });
});
