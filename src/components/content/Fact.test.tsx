import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Fact } from "./Fact";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Fact (서버 컴포넌트)", () => {
  it("값만 그리고 확인일·참고용 배지는 그리지 않는다", () => {
    const { container } = render(<Fact id="claude.free.limit" />);
    const span = container.querySelector('[data-fact="claude.free.limit"]');
    expect(span).not.toBeNull();
    expect(span).toHaveTextContent("5시간 단위 한도와 주간 한도");
    expect(container.querySelector("time")).toBeNull();
    expect(container).not.toHaveTextContent("확인일");
  });

  it("신뢰도 M·유료 계정 화면 사실도 표시 없이 값만 보인다", () => {
    const { container } = render(<Fact id="gemini.menu.web-search" />);
    expect(container).not.toHaveTextContent("참고용");
    expect(container).not.toHaveTextContent("유료 계정 화면");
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

