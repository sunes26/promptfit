import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import type { NewsMedia } from "@/lib/news/schema";
import { ImageMedia } from "./ImageMedia";

afterEach(cleanup);

const media: Extract<NewsMedia, { type: "image" }> = {
  type: "image",
  src: "/images/news/2026-12-1w/item-1.png",
  alt: "예시 이미지",
  width: 1300,
  height: 800,
  credit: "예시 출처",
  creditUrl: "https://example.com/a",
};

describe("ImageMedia 로딩 우선순위", () => {
  it("hero는 eager + fetchPriority high로 LCP 후보를 앞당긴다", () => {
    const { container } = render(<ImageMedia media={media} size="hero" />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("card는 lazy 기본값을 유지한다", () => {
    const { container } = render(<ImageMedia media={media} size="card" />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).not.toHaveAttribute("fetchpriority", "high");
  });

  it("card라도 priority면 eager + fetchPriority high", () => {
    const { container } = render(<ImageMedia media={media} size="card" priority />);
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });
});

describe("ImageMedia 출처 표기", () => {
  it("이미지 위에는 출처를 그리지 않는다(출처는 카드 하단·상세 머리에만)", () => {
    const { container } = render(<ImageMedia media={media} size="card" />);
    expect(container.textContent).not.toContain("출처");
  });
});
