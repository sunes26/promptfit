import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LegalToc } from "./LegalToc";

type Callback = (entries: Partial<IntersectionObserverEntry>[]) => void;
let observerCallback: Callback | undefined;

class FakeObserver {
  constructor(cb: Callback) {
    observerCallback = cb;
  }
  observe = vi.fn();
  disconnect = vi.fn();
  unobserve = vi.fn();
}

const sections = [
  { id: "purpose", label: "제1조 목적" },
  { id: "service", label: "제2조 서비스 내용" },
];

beforeEach(() => {
  observerCallback = undefined;
  vi.stubGlobal("IntersectionObserver", FakeObserver);
  for (const s of sections) {
    const el = document.createElement("section");
    el.id = s.id;
    document.body.appendChild(el);
  }
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const s of sections) document.getElementById(s.id)?.remove();
});

describe("LegalToc", () => {
  it("목차 링크를 그리고 처음에는 첫 항목을 현재 위치로 표시한다", () => {
    render(<LegalToc sections={sections} />);
    expect(screen.getByRole("link", { name: "제1조 목적" })).toHaveAttribute("href", "#purpose");
    expect(screen.getByRole("link", { name: "제1조 목적" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "제2조 서비스 내용" })).not.toHaveAttribute("aria-current");
  });

  it("화면에 들어온 조항을 현재 위치로 바꾼다", () => {
    render(<LegalToc sections={sections} />);
    const target = document.getElementById("service") as HTMLElement;
    act(() => observerCallback?.([{ isIntersecting: true, target }]));
    expect(screen.getByRole("link", { name: "제2조 서비스 내용" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "제1조 목적" })).not.toHaveAttribute("aria-current");
  });
});
