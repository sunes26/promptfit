import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPostAction } from "@/app/board/actions";
import { DRAFT_STORAGE_KEY } from "./draft-storage";
import { WriteForm } from "./WriteForm";

vi.mock("@/app/board/actions", () => ({ createPostAction: vi.fn() }));

const createPost = vi.mocked(createPostAction);

beforeEach(() => {
  // 화살표 함수로 mock을 그대로 돌려주면 vitest가 정리 함수로 오해해 호출하므로 중괄호로 감싼다.
  createPost.mockReset();
});
afterEach(() => window.localStorage.clear());

const NOT_READY = /글을 저장할 수 없어요/;

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("combobox", { name: /^분류/ }));
  await user.click(screen.getByRole("option", { name: "질문" }));
  await user.type(screen.getByLabelText(/^제목/), "ChatGPT가 같은 말만 반복해요");
  await user.type(screen.getByLabelText(/^내용/), "같은 답변이 계속 나와요. 어떻게 하나요?");
}

describe("WriteForm", () => {
  it("빈 제출이면 필드 에러와 alert가 나오고 저장 안내는 없다", async () => {
    const user = userEvent.setup();
    render(<WriteForm />);
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(screen.getByRole("alert")).toHaveTextContent("3개");
    expect(screen.getByText("분류를 선택해 주세요.")).toBeInTheDocument();
    expect(screen.getByLabelText(/^제목/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^내용/)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^분류/)).toHaveFocus();
    expect(createPost).not.toHaveBeenCalled();
  });

  it("유효하게 제출하면 서버 액션에 검증된 값을 보내고 '등록하는 중'을 보인다", async () => {
    const user = userEvent.setup();
    let release: (value: undefined) => void = () => {};
    createPost.mockReturnValue(new Promise((resolve) => (release = resolve as typeof release)) as never);
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(createPost).toHaveBeenCalledWith({
      category: "question",
      title: "ChatGPT가 같은 말만 반복해요",
      body: "같은 답변이 계속 나와요. 어떻게 하나요?",
    });
    expect(await screen.findByRole("button", { name: "등록하는 중…" })).toBeDisabled();
    release(undefined);
  });

  it("등록을 빠르게 두 번 눌러도 서버 액션은 한 번만 부른다", async () => {
    const user = userEvent.setup();
    let release: (value: undefined) => void = () => {};
    createPost.mockReturnValue(new Promise((resolve) => (release = resolve as typeof release)) as never);
    render(<WriteForm />);
    await fillValid(user);
    await user.dblClick(screen.getByRole("button", { name: "등록" }));

    expect(createPost).toHaveBeenCalledTimes(1);
    release(undefined);
  });

  it("서버 액션 redirect 예외는 실패로 보지 않고 초안을 되살리지 않는다", async () => {
    const user = userEvent.setup();
    createPost.mockRejectedValue(
      Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;push;/board/1;307;" }),
    );
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "등록" }));

    await waitFor(() => expect(createPost).toHaveBeenCalled());
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("");
  });

  it("성공하면(redirect로 이동 중) 이 브라우저의 임시저장을 지운다", async () => {
    const user = userEvent.setup();
    createPost.mockResolvedValue(undefined as never);
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "임시저장" }));
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "등록" }));
    await waitFor(() => expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).toBeNull());
    expect(screen.queryByRole("alert")).toHaveTextContent("");
  });

  it("서버 오류 메시지를 상단에 보이고 입력과 임시저장을 지키며 다시 누를 수 있다", async () => {
    const user = userEvent.setup();
    createPost.mockResolvedValue({
      ok: false,
      error: "failed",
      message: "글은 5분에 3개까지 올릴 수 있어요. 잠시 뒤에 다시 올려 주세요.",
    });
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("5분에 3개까지");
    expect(screen.getByLabelText(/^제목/)).toHaveValue("ChatGPT가 같은 말만 반복해요");
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
    expect(screen.getByRole("button", { name: "등록" })).toBeEnabled();
  });

  it("서버가 필드 오류를 주면 해당 필드에 표시한다", async () => {
    const user = userEvent.setup();
    createPost.mockResolvedValue({
      ok: false,
      error: "invalid",
      message: "입력을 확인해 주세요.",
      fieldErrors: { title: "제목은 2자 이상 적어 주세요." },
    });
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "등록" }));
    expect(await screen.findByText("제목은 2자 이상 적어 주세요.")).toBeInTheDocument();
    expect(screen.getByLabelText(/^제목/)).toHaveAttribute("aria-invalid", "true");
  });

  it("로그인이 필요하다는 응답이면 로그인 링크를 준다", async () => {
    const user = userEvent.setup();
    createPost.mockResolvedValue({ ok: false, error: "login", message: "로그인이 필요해요." });
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "등록" }));
    expect(await screen.findByRole("link", { name: "로그인하기" })).toHaveAttribute(
      "href",
      "/login?next=%2Fboard%2Fwrite",
    );
  });

  it("네트워크 오류로 액션이 던져도 안내하고 임시저장을 되살린다", async () => {
    const user = userEvent.setup();
    createPost.mockRejectedValue(new Error("network"));
    render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "등록" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("처리하지 못했어요"));
    expect(window.localStorage.getItem(DRAFT_STORAGE_KEY)).not.toBeNull();
  });

  it("저장할 수 없는 환경(canSubmit=false)이면 안내하고 등록을 막는다", async () => {
    const user = userEvent.setup();
    render(<WriteForm canSubmit={false} />);
    expect(screen.getByText(NOT_READY)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "등록" })).toBeDisabled();
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "임시저장" }));
    expect(screen.getByTestId("save-status")).toHaveTextContent("이 브라우저에만 저장했어요");
    expect(createPost).not.toHaveBeenCalled();
  });

  it("개인정보 확인 체크박스는 없다", () => {
    render(<WriteForm />);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByText(/개인정보 확인/)).not.toBeInTheDocument();
  });

  it("이미지 버튼은 aria-disabled이고 안내 title이 있다", () => {
    render(<WriteForm />);
    const image = screen.getByRole("button", { name: /이미지/ });
    expect(image).toHaveAttribute("aria-disabled", "true");
    expect(image).toHaveAttribute("title", "이미지 첨부는 아직 준비 중이에요");
  });

  it("취소는 /board로 가는 링크", () => {
    render(<WriteForm />);
    expect(screen.getByRole("link", { name: "취소" })).toHaveAttribute("href", "/board");
  });

  it("굵게 버튼이 본문에 서식을 넣는다", async () => {
    const user = userEvent.setup();
    render(<WriteForm />);
    await user.click(screen.getByRole("button", { name: /굵게/ }));
    expect(screen.getByLabelText(/^내용/)).toHaveValue("**굵게**");
  });

  it("임시저장은 이 브라우저에만 저장하고 다시 열면 복원한다", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<WriteForm />);
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "임시저장" }));
    expect(screen.getByTestId("save-status")).toHaveTextContent("이 브라우저에만 저장했어요");
    unmount();

    render(<WriteForm />);
    expect(screen.getByLabelText(/^제목/)).toHaveValue("ChatGPT가 같은 말만 반복해요");
    expect(screen.getByTestId("save-status")).toHaveTextContent("불러왔어요");
  });

  it("내용이 없으면 임시저장 안내만 보인다", async () => {
    const user = userEvent.setup();
    render(<WriteForm />);
    await user.click(screen.getByRole("button", { name: "임시저장" }));
    expect(screen.getByTestId("save-status")).toHaveTextContent("저장할 내용이 아직 없어요");
  });
});
