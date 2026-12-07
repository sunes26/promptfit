import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import type { NewsMedia } from "@/lib/news/schema";
import { NewsMediaView } from "./NewsMediaView";

const neural: NewsMedia = { type: "neural-graph", label: "리서치 하이라이트", badge: "KEY ISSUE" };
const benchmark: NewsMedia = { type: "benchmark-chart", label: "성능·효율 리포트", badge: "2026 Q4" };
const mcp: NewsMedia = { type: "mcp-diagram", label: "워크플로우 연결 구조", badge: "AUTO SYNC" };
const video: NewsMedia = { type: "video", duration: "01:24", caption: "클릭해서 데모 영상 보기", url: "https://www.youtube.com/watch?v=abc" };
const text: NewsMedia = { type: "text", label: "핵심 인사이트 노트", note: "문서에 없는 내용은 [정보 없음]으로 표기하도록 제약을 걸어요." };

describe("NewsMediaView", () => {
  it.each([
    [neural, "neural-graph"],
    [benchmark, "benchmark-chart"],
    [mcp, "mcp-diagram"],
    [video, "video"],
    [text, "text"],
  ] as const)("%j 타입을 렌더한다", (media, type) => {
    const { container } = render(<NewsMediaView media={media} size="card" />);
    expect(container.querySelector(`[data-news-media="${type}"]`)).toBeInTheDocument();
    expect(screen.getByRole("img")).toBeInTheDocument();
  });

  it("card는 높이 176px, hero는 288px(모바일 220px) 클래스를 쓴다", () => {
    const { rerender } = render(<NewsMediaView media={neural} size="card" />);
    expect(screen.getByRole("img")).toHaveClass("h-[176px]");
    rerender(<NewsMediaView media={neural} size="hero" />);
    const hero = screen.getByRole("img");
    expect(hero).toHaveClass("h-[220px]");
    expect(hero).toHaveClass("sm:h-[288px]");
    expect(hero).toHaveAttribute("data-size", "hero");
  });

  it("className을 바깥 틀에 덧붙인다", () => {
    render(<NewsMediaView media={neural} size="card" className="extra" />);
    expect(screen.getByRole("img")).toHaveClass("extra");
  });

  it("라벨과 배지를 보여 준다", () => {
    render(<NewsMediaView media={neural} size="card" />);
    expect(screen.getByText("리서치 하이라이트")).toBeInTheDocument();
    expect(screen.getByText("KEY ISSUE")).toBeInTheDocument();
  });

  it("벤치마크 차트: 라벨·배지", () => {
    render(<NewsMediaView media={benchmark} size="card" />);
    expect(screen.getByText("성능·효율 리포트")).toBeInTheDocument();
    expect(screen.getByText("2026 Q4")).toBeInTheDocument();
  });

  it("MCP 다이어그램: 박스 이름과 라벨", () => {
    render(<NewsMediaView media={mcp} size="card" />);
    for (const t of ["AI 모델", "연동 허브", "Notion", "Slack", "워크플로우 연결 구조", "AUTO SYNC"]) {
      expect(screen.getByText(t)).toBeInTheDocument();
    }
  });

  it("비디오: 길이·캡션·VIDEO DEMO", () => {
    render(<NewsMediaView media={video} size="card" />);
    expect(screen.getByText("01:24")).toBeInTheDocument();
    expect(screen.getByText("클릭해서 데모 영상 보기")).toBeInTheDocument();
    expect(screen.getByText("VIDEO DEMO")).toBeInTheDocument();
  });

  it("비디오: duration이 없으면 길이 표시와 aria-label 길이를 생략한다", () => {
    render(<NewsMediaView media={{ type: "video", caption: "c", url: "https://youtu.be/abc" }} size="card" />);
    expect(screen.queryByText("01:24")).not.toBeInTheDocument();
    expect(screen.getByRole("img", { name: "비디오 데모" })).toBeInTheDocument();
  });

  it("텍스트 노트: 라벨과 노트 문장", () => {
    render(<NewsMediaView media={text} size="hero" />);
    expect(screen.getByText(/핵심 인사이트 노트/)).toBeInTheDocument();
    expect(screen.getByText(/\[정보 없음\]/)).toBeInTheDocument();
  });

  it("최상위에 요약 aria-label을 둔다", () => {
    const { rerender } = render(<NewsMediaView media={video} size="card" />);
    expect(screen.getByRole("img", { name: "비디오 데모, 길이 01:24" })).toBeInTheDocument();
    rerender(<NewsMediaView media={text} size="card" />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/핵심 인사이트 노트: 문서에 없는 내용은/);
    rerender(<NewsMediaView media={neural} size="card" />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/리서치 하이라이트.*KEY ISSUE/);
  });

  it("장식 SVG는 aria-hidden이다", () => {
    const { container } = render(<NewsMediaView media={mcp} size="card" />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });
});
