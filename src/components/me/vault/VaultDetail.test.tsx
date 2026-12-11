import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VaultView } from "@/lib/vault/use-vault";
import { makeItem, makeVault } from "./fixtures";

const holder = vi.hoisted(() => ({ vault: null as unknown as VaultView, params: { id: "x" } as { id?: string } }));
const toast = vi.hoisted(() => ({ show: vi.fn() }));
const copy = vi.hoisted(() => ({ copyText: vi.fn(async () => true) }));
const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));

vi.mock("@/lib/vault/use-vault", () => ({ useVault: () => holder.vault }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
vi.mock("@/components/content/copy-text", () => copy);
vi.mock("next/navigation", () => ({ useParams: () => holder.params, useRouter: () => router }));

import { VaultDetail } from "./VaultDetail";

const ID = "11111111-1111-4111-8111-111111111111";
const item = makeItem({
  id: ID,
  title: "회의록 정리",
  body: "아래 [회의록]을 [읽을 사람]이 읽기 좋게 정리해 줘.",
  originalBody: "아래 [회의록]을 정리해 줘.",
  blankValues: { "읽을 사람": "김 팀장님" },
  memo: "화요일 회의 전",
  updatedAt: "2026-12-10T00:40:00.000Z",
});

function open(overrides: Parameters<typeof makeVault>[0] = {}, id = ID): void {
  holder.params = { id };
  holder.vault = makeVault({ items: [item], ...overrides });
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  toast.show.mockClear();
  copy.copyText.mockClear().mockResolvedValue(true);
  router.push.mockClear();
  open();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

async function wait(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("VaultDetail 보기", () => {
  it("준비 전에는 자리 표시만 보인다", () => {
    open({ ready: false });
    render(<VaultDetail />);
    expect(screen.getByRole("status", { name: "프롬프트 불러오는 중" })).toBeInTheDocument();
  });

  it("준비 전에는 편집 화면 모양의 자리만 보이고 실제 입력칸은 없다", () => {
    open({ ready: false });
    const { container } = render(<VaultDetail />);
    const status = screen.getByRole("status", { name: "프롬프트 불러오는 중" });
    expect(status.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThanOrEqual(3);
    expect(status.querySelectorAll(".motion-safe\\:animate-pulse").length).toBeGreaterThanOrEqual(4);
    expect(container.querySelector("textarea, input")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("없는 id면 찾을 수 없다는 빈 상태와 목록 링크를 보인다", () => {
    open({}, "nope");
    render(<VaultDetail />);
    expect(screen.getByRole("heading", { name: "프롬프트를 찾을 수 없어요" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "내 프롬프트로 가기" })).toHaveAttribute("href", "/me/prompts");
  });

  it("빵부스러기·제목·메타·삭제 버튼을 보인다", () => {
    render(<VaultDetail />);
    const crumbs = screen.getByRole("navigation", { name: "경로" });
    expect(within(crumbs).getByRole("link", { name: "내 학습" })).toHaveAttribute("href", "/me");
    expect(within(crumbs).getByRole("link", { name: "내 프롬프트" })).toHaveAttribute("href", "/me/prompts");
    expect(screen.getByRole("heading", { level: 1, name: "회의록 정리" })).toBeInTheDocument();
    expect(screen.getByText(/12\.09 저장 · .* 수정/)).toBeInTheDocument();
    expect(screen.getByText("계정에 저장됨")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "삭제" })).toBeInTheDocument();
  });

  it("비회원이면 이 브라우저에 저장됨이라고 쓴다", () => {
    open({ mode: "guest" });
    render(<VaultDetail />);
    expect(screen.getByText("이 브라우저에 저장됨")).toBeInTheDocument();
  });

  it("'내 버전' 글자가 어디에도 없다", () => {
    const { container } = render(<VaultDetail />);
    expect(container.textContent).not.toContain("내 버전");
  });

  it("미리보기에서 채운 값은 굵게, 빈 빈칸은 원문 그대로 보인다", () => {
    render(<VaultDetail />);
    const preview = screen.getByTestId("vault-preview");
    expect(within(preview).getByText("김 팀장님").tagName).toBe("STRONG");
    expect(within(preview).getByText("[회의록]")).toBeInTheDocument();
  });

  it("빈 빈칸이 있으면 주황 안내를 보인다", () => {
    render(<VaultDetail />);
    expect(
      screen.getByText("빈칸 1개가 비어 있어요. 이대로 복사하면 [회의록]이 글자 그대로 들어가요."),
    ).toBeInTheDocument();
  });

  it("빈칸을 모두 채우면 안내가 사라진다", async () => {
    render(<VaultDetail />);
    fireEvent.change(screen.getByLabelText(/^회의록/), { target: { value: "메모" } });
    expect(screen.queryByText(/비어 있어요\. 이대로/)).toBeNull();
  });

  it("원본 링크 카드를 보인다", () => {
    render(<VaultDetail />);
    expect(screen.getByRole("link", { name: /원본 보기/ })).toHaveAttribute("href", "/prompts/meeting-notes");
    expect(screen.getByText("프롬프트 템플릿 · 12.09에 저장")).toBeInTheDocument();
  });

  it("직접 쓴 것은 원본 카드와 토글이 없다", () => {
    const own = makeItem({ id: ID, sourceType: "custom", sourceRef: null, sourceHref: null, originalBody: null });
    open({ items: [own] });
    render(<VaultDetail />);
    expect(screen.queryByRole("link", { name: /원본 보기/ })).toBeNull();
    expect(screen.queryByRole("group", { name: "본문 보기" })).toBeNull();
    expect(screen.queryByRole("button", { name: "원본으로 되돌리기" })).toBeNull();
  });

  it("바깥 주소 링크는 만들지 않는다", () => {
    open({ items: [makeItem({ id: ID, sourceHref: "https://evil.example/x" })] });
    render(<VaultDetail />);
    expect(screen.queryByRole("link", { name: /원본 보기/ })).toBeNull();
  });
});

describe("VaultDetail 불러오기 실패", () => {
  it("목록을 못 불러왔으면 '찾을 수 없어요' 대신 오류와 다시 시도를 보인다", async () => {
    open({ items: [], error: "불러오지 못했어요" }, "nope");
    render(<VaultDetail />);
    expect(screen.queryByRole("heading", { name: "프롬프트를 찾을 수 없어요" })).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("목록을 불러오지 못했어요.");
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(holder.vault.refresh).toHaveBeenCalled();
  });
});

describe("VaultDetail 제목 고치기", () => {
  it("Enter로 끝내면 포커스가 연필 버튼으로 돌아온다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "제목 고치기" }));
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "제목 고치기" })).toHaveFocus();
  });

  it("연필을 누르면 입력칸이 열리고 Enter로 글자로 돌아간다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "제목 고치기" }));
    const input = screen.getByRole("textbox", { name: "제목" });
    expect(input).toHaveFocus();
    await userEvent.clear(input);
    await userEvent.type(input, "새 제목{Enter}");
    expect(screen.getByRole("heading", { level: 1, name: "새 제목" })).toBeInTheDocument();
  });

  it("포커스가 나가도 글자로 돌아가고 새 프롬프트는 입력칸으로 시작한다", async () => {
    open({ items: [] }, "new");
    render(<VaultDetail />);
    const input = screen.getByRole("textbox", { name: "제목" });
    fireEvent.blur(input);
    expect(screen.getByRole("heading", { level: 1, name: "제목 없는 프롬프트" })).toBeInTheDocument();
  });
});

describe("VaultDetail 원본·수정본", () => {
  it("원본을 고르면 읽기 전용 원문을 보여 준다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "원본" }));
    const box = screen.getByRole("textbox", { name: /^본문/ });
    expect(box).toHaveAttribute("readonly");
    expect(box).toHaveValue("아래 [회의록]을 정리해 줘.");
    await userEvent.click(screen.getByRole("button", { name: "수정본" }));
    expect(screen.getByRole("textbox", { name: /^본문/ })).not.toHaveAttribute("readonly");
  });

  it("원본으로 되돌리기는 수정본을 원본으로 바꾼다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "원본으로 되돌리기" }));
    expect(screen.getByRole("textbox", { name: /^본문/ })).toHaveValue("아래 [회의록]을 정리해 줘.");
    // 같아졌으니 토글과 되돌리기는 꺼진다
    expect(screen.getByRole("button", { name: "원본" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "원본으로 되돌리기" })).toBeNull();
  });

  it("수정본이 원본과 같으면 토글이 비활성이다", () => {
    open({ items: [makeItem({ id: ID, body: "같은 글", originalBody: "같은 글" })] });
    render(<VaultDetail />);
    expect(screen.getByRole("button", { name: "원본" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "수정본" })).toBeDisabled();
  });
});

describe("VaultDetail 자동 저장", () => {
  it("입력이 멈추고 1.5초 뒤에 update를 부른다", async () => {
    render(<VaultDetail />);
    fireEvent.change(screen.getByLabelText(/^메모/), { target: { value: "새 메모" } });
    await wait(1400);
    expect(holder.vault.update).not.toHaveBeenCalled();
    await wait(200);
    expect(holder.vault.update).toHaveBeenCalledTimes(1);
    expect(holder.vault.update).toHaveBeenCalledWith(ID, expect.objectContaining({ memo: "새 메모" }));
  });

  it("본문에서 사라진 빈칸 값은 정리해서 저장한다", async () => {
    render(<VaultDetail />);
    fireEvent.change(screen.getByRole("textbox", { name: /^본문/ }), { target: { value: "[회의록]만 남김" } });
    await wait(1500);
    expect(holder.vault.update).toHaveBeenCalledWith(ID, expect.objectContaining({ blankValues: {} }));
  });

  it("제목을 비우면 '제목 없는 프롬프트'로 저장한다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "제목 고치기" }));
    fireEvent.change(screen.getByRole("textbox", { name: "제목" }), { target: { value: "  " } });
    await wait(1500);
    expect(holder.vault.update).toHaveBeenCalledWith(ID, expect.objectContaining({ title: "제목 없는 프롬프트" }));
  });

  it("저장에 실패하면 이유와 다시 시도 버튼을 보인다", async () => {
    const update = vi.fn().mockResolvedValueOnce({ ok: false, code: "failed", message: "저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요." });
    update.mockResolvedValue({ ok: true, data: item });
    open({ update });
    render(<VaultDetail />);
    fireEvent.change(screen.getByLabelText(/^메모/), { target: { value: "m" } });
    await wait(1500);
    expect(screen.getByRole("alert")).toHaveTextContent("저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(update).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("본문을 비우면 저장하지 않고 안내한다", async () => {
    render(<VaultDetail />);
    fireEvent.change(screen.getByRole("textbox", { name: /^본문/ }), { target: { value: "" } });
    await wait(1000);
    expect(holder.vault.update).not.toHaveBeenCalled();
    expect(screen.getByText("본문이 비어 있어요. 본문을 쓰면 저장돼요.")).toBeInTheDocument();
  });

  it("글자 수를 보여 준다", () => {
    render(<VaultDetail />);
    expect(screen.getByText(`${item.body.length}자 / 8,000`)).toBeInTheDocument();
  });
});

describe("VaultDetail 새 프롬프트", () => {
  beforeEach(() => {
    open({ items: [] }, "new");
  });

  it("빈 상태로 열리고 삭제 버튼은 없다", () => {
    render(<VaultDetail />);
    expect(screen.getByRole("textbox", { name: /^본문/ })).toHaveValue("");
    expect(screen.queryByRole("button", { name: "삭제" })).toBeNull();
    expect(screen.getByText("본문을 쓰면 저장돼요.")).toBeInTheDocument();
  });

  it("본문을 쓰면 직접 작성으로 만들고 주소를 바꾼다", async () => {
    const replaceState = vi.spyOn(window.history, "replaceState");
    render(<VaultDetail />);
    fireEvent.change(screen.getByRole("textbox", { name: /^본문/ }), { target: { value: "새 글 [이름]" } });
    await wait(1500);
    expect(holder.vault.create).toHaveBeenCalledWith({
      title: "제목 없는 프롬프트",
      body: "새 글 [이름]",
      originalBody: null,
      sourceType: "custom",
      sourceRef: null,
      sourceHref: null,
      blankValues: {},
      memo: "",
    });
    expect(replaceState).toHaveBeenCalledWith(null, "", "/me/prompts/22222222-2222-4222-8222-222222222222");
    expect(await screen.findByRole("button", { name: "삭제" })).toBeInTheDocument();
  });

  it("만든 뒤 이어 쓰면 새로 만들지 않고 고친다", async () => {
    render(<VaultDetail />);
    fireEvent.change(screen.getByRole("textbox", { name: /^본문/ }), { target: { value: "가" } });
    await wait(1500);
    fireEvent.change(screen.getByRole("textbox", { name: /^본문/ }), { target: { value: "가나" } });
    await wait(1500);
    expect(holder.vault.create).toHaveBeenCalledTimes(1);
    expect(holder.vault.update).toHaveBeenCalledWith(
      "22222222-2222-4222-8222-222222222222",
      expect.objectContaining({ body: "가나" }),
    );
  });

  it("한도에 걸리면 오류를 보인다", async () => {
    const create = vi.fn(async () => ({ ok: false as const, code: "limit" as const, message: "보관함에는 200개까지 저장할 수 있어요." }));
    open({ items: [], create }, "new");
    render(<VaultDetail />);
    fireEvent.change(screen.getByRole("textbox", { name: /^본문/ }), { target: { value: "글" } });
    await wait(1500);
    expect(screen.getByRole("alert")).toHaveTextContent("보관함에는 200개까지 저장할 수 있어요.");
  });
});

describe("VaultDetail 복사·열기", () => {
  it("완성본 복사는 채운 값이 들어간 글을 복사한다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getAllByRole("button", { name: "완성본 복사" })[0]);
    expect(copy.copyText).toHaveBeenCalledWith("아래 [회의록]을 김 팀장님이 읽기 좋게 정리해 줘.");
    expect(toast.show).toHaveBeenCalledWith("복사했어요");
  });

  it("모바일 하단 막대에도 복사 버튼이 있다", () => {
    render(<VaultDetail />);
    expect(screen.getAllByRole("button", { name: "완성본 복사" })).toHaveLength(2);
  });

  it("ChatGPT는 바로 새 창으로 연다", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: /ChatGPT에서 열기/ }));
    expect(open).toHaveBeenCalledWith(expect.stringContaining("https://chatgpt.com/?prompt="), "_blank", "noopener,noreferrer");
    expect(copy.copyText).not.toHaveBeenCalled();
  });

  it("Claude는 먼저 복사하고 열고 붙여 넣기 안내를 띄운다", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: /Claude에서 열기/ }));
    expect(copy.copyText).toHaveBeenCalled();
    expect(open).toHaveBeenCalledWith("https://claude.ai/new", "_blank", "noopener,noreferrer");
    expect(toast.show).toHaveBeenCalledWith("복사했어요. 열린 창에 붙여 넣으세요");
  });

  it("복사에 실패하면 창을 열지 않는다", async () => {
    copy.copyText.mockResolvedValue(false);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: /Gemini에서 열기/ }));
    expect(open).not.toHaveBeenCalled();
    expect(toast.show).toHaveBeenCalledWith(expect.stringContaining("복사하지 못했어요"));
  });
});

describe("VaultDetail 삭제", () => {
  it("확인 뒤 지우고 목록으로 이동한다", async () => {
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    expect(screen.getByText("이 프롬프트를 지울까요?")).toBeInTheDocument();
    expect(screen.getByText(/지우면 되돌릴 수 없어요/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    expect(holder.vault.remove).toHaveBeenCalledWith(ID);
    expect(toast.show).toHaveBeenCalledWith("보관함에서 지웠어요");
    expect(router.push).toHaveBeenCalledWith("/me/prompts");
  });

  it("지우기에 실패하면 창 안에 이유를 보이고 이동하지 않는다", async () => {
    const remove = vi.fn(async () => ({ ok: false as const, code: "failed" as const, message: "지우지 못했어요." }));
    open({ remove });
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    await userEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    expect(await screen.findByText("지우지 못했어요.")).toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("지우기에 실패하면 자동 저장이 다시 이어진다", async () => {
    const remove = vi.fn(async () => ({ ok: false as const, code: "failed" as const, message: "지우지 못했어요." }));
    open({ remove });
    render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    await userEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    expect(await screen.findByText("지우지 못했어요.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "취소" }));
    fireEvent.change(screen.getByLabelText(/^메모/), { target: { value: "실패 뒤에 쓴 메모" } });
    await wait(1500);
    expect(holder.vault.update).toHaveBeenCalledWith(ID, expect.objectContaining({ memo: "실패 뒤에 쓴 메모" }));
  });

  it("지우기 전에 진행 중인 저장이 끝나기를 기다린다", async () => {
    let release: (v: unknown) => void = () => undefined;
    const update = vi.fn(() => new Promise((resolve) => (release = resolve)));
    open({ update: update as never });
    render(<VaultDetail />);
    fireEvent.change(screen.getByLabelText(/^메모/), { target: { value: "쓰는 중" } });
    await wait(1500);
    expect(update).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    await userEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    expect(holder.vault.remove).not.toHaveBeenCalled();
    await act(async () => {
      release({ ok: true, data: item });
    });
    await wait(0);
    expect(holder.vault.remove).toHaveBeenCalledWith(ID);
  });

  it("지운 뒤 저장소에서 사라져도 이동하기 전까지 화면이 그대로다", async () => {
    const view = render(<VaultDetail />);
    await userEvent.click(screen.getByRole("button", { name: "삭제" }));
    await userEvent.click(screen.getByRole("button", { name: "삭제하기" }));
    open({ items: [] });
    view.rerender(<VaultDetail />);
    expect(screen.queryByText("프롬프트를 찾을 수 없어요")).toBeNull();
  });
});

describe("VaultDetail 빈칸 입력", () => {
  it("라벨마다 입력칸이 있고 '붙여 넣'이 들어간 라벨은 여러 줄이다", () => {
    open({ items: [makeItem({ id: ID, body: "[이름] [여기에 메모 붙여 넣기]", blankValues: {} })] });
    render(<VaultDetail />);
    expect(screen.getByText("본문에서 2개 찾음")).toBeInTheDocument();
    expect(screen.getByLabelText(/^이름/).tagName).toBe("INPUT");
    expect(screen.getByLabelText(/^여기에 메모 붙여 넣기/).tagName).toBe("TEXTAREA");
  });

  it("값을 쓰면 미리보기가 바로 바뀐다", () => {
    render(<VaultDetail />);
    fireEvent.change(screen.getByLabelText(/^읽을 사람/), { target: { value: "박 대리" } });
    expect(within(screen.getByTestId("vault-preview")).getByText("박 대리")).toBeInTheDocument();
  });

  it("빈칸이 없으면 안내만 보인다", () => {
    open({ items: [makeItem({ id: ID, body: "빈칸 없는 글" })] });
    render(<VaultDetail />);
    expect(screen.getByText("본문에서 0개 찾음")).toBeInTheDocument();
  });

  it("빈칸 값이 너무 길면 저장을 막고 알린다", () => {
    open({ items: [makeItem({ id: ID, body: "[가]", blankValues: { 가: "한".repeat(6000) } })] });
    render(<VaultDetail />);
    expect(screen.getByText("빈칸에 적은 값이 너무 길어요. 줄이면 저장돼요.")).toBeInTheDocument();
  });
});

describe("VaultDetail 안전", () => {
  it("본문·메모의 HTML은 글자 그대로 보인다", () => {
    open({ items: [makeItem({ id: ID, body: "<script>alert(1)</script> <b>x</b>", memo: "<img src=x>" })] });
    const { container } = render(<VaultDetail />);
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(screen.getByTestId("vault-preview")).toHaveTextContent("<script>alert(1)</script> <b>x</b>");
  });
});
