import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { lessonSourceRef } from "@/lib/vault/source";
import { vaultStore } from "@/lib/vault/vault-store";
import { LessonSaveButton, lessonKeyFromPath, lessonTitle } from "./LessonSaveButton";

const path = "/courses/chatgpt-basics/lessons/summary/all";
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => path }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/app/me/prompts/actions", () => ({
  listVaultAction: vi.fn(),
  createVaultItemAction: vi.fn(),
  updateVaultItemAction: vi.fn(),
  deleteVaultItemAction: vi.fn(),
}));

beforeEach(() => {
  window.localStorage.clear();
  vaultStore.resetForTest();
  document.body.innerHTML = "";
});
afterEach(cleanup);

const stored = () => JSON.parse(window.localStorage.getItem("promptfit:vault:v1") ?? "[]");

describe("LessonSaveButton", () => {
  it("강 키는 끝의 /all을 뺀 경로다", () => {
    expect(lessonKeyFromPath("/a/b/all")).toBe("/a/b");
    expect(lessonKeyFromPath("/a/b/")).toBe("/a/b");
    expect(lessonKeyFromPath("/a/b")).toBe("/a/b");
  });

  it("제목은 h1, 없으면 본문 첫 줄 40자", () => {
    expect(lessonTitle("본문", " 요약하기 ")).toBe("요약하기");
    expect(lessonTitle("가".repeat(60) + "\n둘째", null)).toBe("가".repeat(40));
    expect(lessonTitle("   ", undefined)).toBe("강의 프롬프트");
  });

  it("누르면 강 경로·h1 제목으로 저장한다", async () => {
    const h1 = document.createElement("h1");
    h1.textContent = "회의록 요약하기";
    document.body.appendChild(h1);
    const text = "너는 10년 차 매니저야.\n회의록을 요약해 줘.";
    const host = document.body.appendChild(document.createElement("div"));
    render(
      <ToastProvider>
        <LessonSaveButton text={text} />
      </ToastProvider>,
      { container: host },
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "저장" }));
    });
    expect(stored()[0]).toMatchObject({
      title: "회의록 요약하기",
      body: text,
      originalBody: text,
      sourceType: "lesson",
      sourceRef: lessonSourceRef("/courses/chatgpt-basics/lessons/summary", text),
      sourceHref: "/courses/chatgpt-basics/lessons/summary",
    });
  });

  it("글이 비면 아무것도 그리지 않는다", () => {
    const { container } = render(
      <ToastProvider>
        <LessonSaveButton text="   " />
      </ToastProvider>,
    );
    expect(container.querySelector("button")).toBeNull();
  });
});
