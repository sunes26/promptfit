import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTACT_MESSAGES } from "@/lib/contact-shared";
import { ContactForm } from "./ContactForm";

afterEach(() => vi.unstubAllGlobals());

function fill(): void {
  fireEvent.click(screen.getByRole("radio", { name: "제휴·광고" }));
  fireEvent.change(screen.getByLabelText(/내용/), { target: { value: "협업 제안드려요" } });
}

describe("ContactForm", () => {
  it("분류와 내용이 비어 있으면 보내지 않고 오류를 보여 준다", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fireEvent.click(screen.getByRole("button", { name: "문의 보내기" }));
    expect(screen.getByText(CONTACT_MESSAGES.category)).toBeInTheDocument();
    expect(screen.getByText(CONTACT_MESSAGES.tooShort)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("잘못된 이메일은 막는다", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fill();
    fireEvent.change(screen.getByLabelText(/답장 받을 이메일/), { target: { value: "abc" } });
    fireEvent.click(screen.getByRole("button", { name: "문의 보내기" }));
    expect(screen.getByText(CONTACT_MESSAGES.email)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("성공하면 성공 문구를 보여 주고 폼을 비운다", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true }), { status: 202 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<ContactForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "문의 보내기" }));
    expect(await screen.findByText(CONTACT_MESSAGES.success)).toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/contact");
    expect(JSON.parse(String(init.body))).toMatchObject({ category: "partnership", body: "협업 제안드려요", website: "" });
    fireEvent.click(screen.getByRole("button", { name: "다른 문의 보내기" }));
    expect((screen.getByLabelText(/내용/) as HTMLTextAreaElement).value).toBe("");
  });

  it("서버 오류 문구를 보여 주고 다시 보낼 수 있다", async () => {
    const body = { success: false, error: { message: CONTACT_MESSAGES.rateLimited } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 429 })));
    render(<ContactForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "문의 보내기" }));
    expect(await screen.findByText(CONTACT_MESSAGES.rateLimited)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "문의 보내기" })).toBeEnabled());
  });

  it("전송 중에는 버튼이 비활성이다", () => {
    vi.stubGlobal("fetch", vi.fn(() => new Promise(() => undefined)));
    render(<ContactForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: "문의 보내기" }));
    expect(screen.getByRole("button", { name: "보내는 중" })).toBeDisabled();
  });
});
