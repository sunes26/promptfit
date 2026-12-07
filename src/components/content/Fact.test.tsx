import { renderToString } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Fact } from "./Fact";
import { FactStamp } from "./FactStamp";

const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fact (서버 컴포넌트)", () => {
  it("값과 확인일 배지를 함께 그린다", () => {
    const { container } = render(<Fact id="claude.free.limit" />);
    const span = container.querySelector('[data-fact="claude.free.limit"]');
    expect(span).not.toBeNull();
    expect(span).toHaveTextContent("5시간 단위 한도와 주간 한도");
    const time = container.querySelector("time");
    expect(time).toHaveAttribute("datetime", "2026-12-07");
    expect(time).toHaveTextContent("확인일 2026.12.07");
  });

  it("신뢰도 M이면 '참고용'을, 유료 계정 화면이면 그 표시를 함께 보인다", () => {
    render(<Fact id="gemini.menu.web-search" />);
    expect(screen.getByText(/참고용/)).toHaveTextContent("유료 계정 화면");
  });

  it("신뢰도 H는 '참고용'이 붙지 않는다", () => {
    const { container } = render(<Fact id="claude.free.limit" />);
    expect(container).not.toHaveTextContent("참고용");
  });

  it("stamp={false}면 배지를 숨긴다", () => {
    const { container } = render(<Fact id="claude.free.limit" stamp={false} />);
    expect(container.querySelector("time")).toBeNull();
    expect(container).toHaveTextContent("5시간 단위 한도");
  });

  it("없는 id는 조용히 넘어가지 않고 던진다", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Fact id="no.such.fact" />)).toThrow(/없는 Fact id: no\.such\.fact/);
  });

  it("신뢰도 L(확인 안 된 승인 단계 사실)은 던진다", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Fact id="make.human-approval" />)).toThrow(/신뢰도 L/);
  });
});

describe("FactStamp (클라이언트 섬)", () => {
  const props = { verifiedAt: "2026-12-07", confidence: "H", warnAfterDays: 90, reportAfterDays: 150 } as const;

  it("서버 렌더(효과 전)에는 항상 중립 표시다", () => {
    const html = renderToString(<FactStamp {...props} nowMs={at("2028-01-01")} />);
    expect(html).toContain("확인일 2026.12.07");
    expect(html).not.toContain("오래됐어요");
    expect(html).toContain('data-fact-stamp="ok"');
  });

  it("90일 이내면 경고가 없다", () => {
    const { container } = render(<FactStamp {...props} nowMs={at("2027-03-07")} />);
    expect(container).not.toHaveTextContent("오래됐어요");
  });

  it("90일을 넘으면 하이드레이션 뒤 경고를 덧붙인다", () => {
    const { container } = render(<FactStamp {...props} nowMs={at("2027-03-08")} />);
    expect(container).toHaveTextContent("확인한 지 오래됐어요(91일)");
    expect(container.firstElementChild).toHaveAttribute("data-fact-stamp", "stale");
  });

  it("150일을 넘어도 같은 경고 표시다", () => {
    const { container } = render(<FactStamp {...props} nowMs={at("2027-06-01")} />);
    expect(container).toHaveTextContent("오래됐어요");
  });
});
