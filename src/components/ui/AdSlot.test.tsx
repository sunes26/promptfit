import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdSlot, NoAdsZone } from "./AdSlot";

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("AdSlot", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_FLAG_ADS", "1");
  });

  it("ADS 스위치가 꺼져 있으면 아무것도 그리지 않는다", () => {
    vi.stubEnv("NEXT_PUBLIC_FLAG_ADS", "0");
    const { container } = render(<AdSlot size="leaderboard" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("ADS 스위치가 켜지면 광고 자리와 '광고' 칩을 그린다", () => {
    render(<AdSlot size="leaderboard" />);
    expect(screen.getByLabelText("광고")).toHaveAttribute("data-ad-size", "leaderboard");
  });

  it("NoAdsZone 안에서는 아무것도 그리지 않는다", () => {
    const { container } = render(
      <NoAdsZone>
        <AdSlot size="sidebar" />
      </NoAdsZone>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
