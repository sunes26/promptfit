import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ prefetch, children, ...rest }: { prefetch?: unknown; children: React.ReactNode } & Record<string, unknown>) => (
    <a data-prefetch={String(prefetch)} {...rest}>
      {children}
    </a>
  ),
}));

import { IntentPrefetchLink } from "./IntentPrefetchLink";

describe("IntentPrefetchLink", () => {
  it("뜻을 보이기 전에는 미리 받기를 끈다", () => {
    render(<IntentPrefetchLink href="/skills">스킬</IntentPrefetchLink>);
    expect(screen.getByRole("link", { name: "스킬" })).toHaveAttribute("data-prefetch", "false");
  });

  it("포인터를 올리면 기본 미리 받기를 켠다", () => {
    render(<IntentPrefetchLink href="/skills">스킬</IntentPrefetchLink>);
    const link = screen.getByRole("link", { name: "스킬" });
    fireEvent.pointerEnter(link);
    expect(link).toHaveAttribute("data-prefetch", "auto");
  });

  it("키보드로 초점이 오면 기본 미리 받기를 켠다", () => {
    render(<IntentPrefetchLink href="/mcp">MCP</IntentPrefetchLink>);
    const link = screen.getByRole("link", { name: "MCP" });
    fireEvent.focus(link);
    expect(link).toHaveAttribute("data-prefetch", "auto");
  });

  it("지연하지 않는 링크는 기본값(undefined)을 그대로 쓴다", () => {
    render(
      <IntentPrefetchLink href="/courses" deferPrefetch={false}>
        코스
      </IntentPrefetchLink>,
    );
    expect(screen.getByRole("link", { name: "코스" })).toHaveAttribute("data-prefetch", "undefined");
  });

  it("넘긴 이벤트 처리기도 함께 부른다", () => {
    const onFocus = vi.fn();
    render(
      <IntentPrefetchLink href="/skills" onFocus={onFocus}>
        스킬
      </IntentPrefetchLink>,
    );
    fireEvent.focus(screen.getByRole("link", { name: "스킬" }));
    expect(onFocus).toHaveBeenCalledTimes(1);
  });
});
