import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VaultView } from "@/lib/vault/use-vault";
import { progressStore } from "@/lib/progress/store";
import { makeItem, makeVault } from "./fixtures";

const holder = vi.hoisted(() => ({ vault: null as unknown as VaultView }));
const toast = vi.hoisted(() => ({ show: vi.fn() }));
const copy = vi.hoisted(() => ({ copyText: vi.fn(async () => true) }));

vi.mock("@/lib/vault/use-vault", () => ({ useVault: () => holder.vault }));
vi.mock("@/components/ui/Toast", () => ({ useToast: () => toast }));
vi.mock("@/components/content/copy-text", () => copy);

import { VaultList } from "./VaultList";

const tpl = makeItem({ id: "t1", title: "회의록 정리", body: "[회의록]을 [읽을 사람]용으로", updatedAt: "2026-12-09T01:00:00Z" });
const les = makeItem({ id: "l1", title: "역할 정해 주고", body: "너는 [직업] 전문가야", sourceType: "lesson", sourceRef: "l", updatedAt: "2026-12-08T01:00:00Z", createdAt: "2026-12-08T01:00:00Z" });
const own = makeItem({ id: "c1", title: "주간 보고", body: "이번 주 한 일", sourceType: "custom", sourceRef: null, originalBody: null, updatedAt: "2026-12-07T01:00:00Z", createdAt: "2026-12-07T01:00:00Z" });

function useItems(items = [tpl, les, own], overrides: Partial<VaultView> = {}): void {
  holder.vault = makeVault({ items, ...overrides });
}

beforeEach(() => {
  act(() => progressStore.reset());
  toast.show.mockClear();
  copy.copyText.mockClear();
  useItems();
});
afterEach(cleanup);

describe("VaultList 기본", () => {
  it("준비되기 전에는 자리 표시만 보인다", () => {
    useItems([], { ready: false });
    render(<VaultList />);
    expect(screen.getByRole("status", { name: "내 프롬프트 불러오는 중" })).toBeInTheDocument();
    expect(screen.queryByText("아직 저장한 프롬프트가 없어요")).toBeNull();
  });

  it("준비되기 전에는 카드 모양 자리 6개가 보이고 실제 화면 요소는 없다", () => {
    useItems([], { ready: false });
    render(<VaultList />);
    const status = screen.getByRole("status", { name: "내 프롬프트 불러오는 중" });
    expect(within(status).getAllByTestId("vault-skeleton-card")).toHaveLength(6);
    expect(status.querySelectorAll("li")).toHaveLength(6);
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("searchbox")).toBeNull();
  });

  it("회원이면 제목·개수·동기화 줄·새 프롬프트 버튼과 카드를 보인다", () => {
    render(<VaultList />);
    expect(screen.getByRole("heading", { name: "내 프롬프트3" })).toBeInTheDocument();
    expect(screen.getByText("계정에 저장됨 · 다른 기기에서도 이어서 볼 수 있어요.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "새 프롬프트" })).toHaveAttribute("href", "/me/prompts/new");
    expect(screen.getByRole("link", { name: "회의록 정리" })).toHaveAttribute("href", "/me/prompts/t1");
    expect(screen.getByText("템플릿에서 · 빈칸 2개 · 12.09 저장")).toBeInTheDocument();
    expect(screen.queryByText(/내 버전/)).toBeNull();
  });

  it("본문은 글자 그대로 보여 주고 HTML로 해석하지 않는다", () => {
    useItems([makeItem({ title: "<b>굵게</b>", body: "<img src=x onerror=alert(1)>" })]);
    const { container } = render(<VaultList />);
    expect(screen.getByText("<b>굵게</b>")).toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("b")).toBeNull();
  });

  it("비회원이면 파란 안내 상자와 로그인 링크를 보이고 제목 줄은 없다", () => {
    useItems(undefined, { mode: "guest" });
    render(<VaultList />);
    expect(screen.getByText("지금은 이 브라우저에만 저장돼 있어요")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "로그인하고 이어 쓰기" })).toHaveAttribute(
      "href",
      "/login?next=%2Fme%2Fprompts",
    );
    expect(screen.queryByText("계정에 저장됨 · 다른 기기에서도 이어서 볼 수 있어요.")).toBeNull();
    expect(screen.queryByRole("heading", { name: /^내 프롬프트/ })).toBeNull();
    expect(screen.getByRole("link", { name: "새 프롬프트" })).toBeInTheDocument();
  });
});

describe("VaultList 빈 상태", () => {
  it("세 단계와 두 버튼을 보인다", () => {
    useItems([]);
    render(<VaultList />);
    expect(screen.getByText("아직 저장한 프롬프트가 없어요")).toBeInTheDocument();
    expect(screen.getByText("내 상황에 맞게 고치기")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "템플릿 둘러보기" })).toHaveAttribute("href", "/prompts");
    expect(screen.getByRole("link", { name: "직접 써 보기" })).toHaveAttribute("href", "/me/prompts/new");
    expect(screen.queryByText(/내 버전/)).toBeNull();
    expect(screen.queryByRole("search")).toBeNull();
  });
});

describe("VaultList 찾기·정렬", () => {
  it("출처 칩에 개수를 보이고 0개는 비활성이다", () => {
    render(<VaultList />);
    const group = screen.getByRole("group", { name: "출처" });
    expect(within(group).getByRole("button", { name: "전체 3" })).toHaveAttribute("aria-pressed", "true");
    expect(within(group).getByRole("button", { name: "게시판 0" })).toBeDisabled();
    expect(within(group).getByRole("button", { name: "직접 작성 1" })).toBeEnabled();
  });

  it("칩을 누르면 그 출처만 남는다", async () => {
    render(<VaultList />);
    await userEvent.click(screen.getByRole("button", { name: "강의 1" }));
    expect(screen.getByRole("link", { name: "역할 정해 주고" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "회의록 정리" })).toBeNull();
  });

  it("제목·본문에서 찾고, 없으면 안내한다", async () => {
    render(<VaultList />);
    const box = screen.getByRole("searchbox", { name: "내 프롬프트 검색" });
    await userEvent.type(box, "전문가");
    expect(screen.getByRole("link", { name: "역할 정해 주고" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "주간 보고" })).toBeNull();
    await userEvent.clear(box);
    await userEvent.type(box, "zzzz");
    expect(screen.getByText("조건에 맞는 프롬프트가 없어요.")).toBeInTheDocument();
  });

  it("이름순으로 바꾸면 가나다순으로 보인다", async () => {
    render(<VaultList />);
    await userEvent.click(screen.getByRole("combobox", { name: "정렬" }));
    await userEvent.click(screen.getByRole("option", { name: "이름순" }));
    const titles = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(titles).toEqual(["역할 정해 주고", "주간 보고", "회의록 정리"]);
  });

  it("선택한 출처가 비게 되면 전체로 돌아간다", async () => {
    const view = render(<VaultList />);
    await userEvent.click(screen.getByRole("button", { name: "강의 1" }));
    useItems([tpl, own]);
    view.rerender(<VaultList />);
    expect(screen.getByRole("button", { name: "전체 2" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("VaultList 더 보기·복사", () => {
  const many = Array.from({ length: 12 }, (_, i) =>
    makeItem({ id: `m${i}`, title: `프롬프트 ${String(i).padStart(2, "0")}`, updatedAt: `2026-12-0${(i % 9) + 1}T00:00:00Z` }),
  );

  it("8개를 넘으면 더 보기로 이어서 보여 준다", async () => {
    useItems(many);
    render(<VaultList />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(8);
    await userEvent.click(screen.getByRole("button", { name: "4개 더 보기" }));
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(12);
    expect(screen.queryByRole("button", { name: /더 보기/ })).toBeNull();
  });

  it("복사 버튼은 빈칸을 채운 완성본을 복사하고 알린다", async () => {
    useItems([makeItem({ id: "x", title: "메일", body: "[이름]님께 [용건]", blankValues: { 이름: "김" } })]);
    render(<VaultList />);
    await userEvent.click(screen.getByRole("button", { name: "메일 완성본 복사" }));
    expect(copy.copyText).toHaveBeenCalledWith("김님께 [용건]");
    expect(toast.show).toHaveBeenCalledWith("복사했어요");
  });

  it("복사에 실패하면 실패를 알린다", async () => {
    copy.copyText.mockResolvedValueOnce(false);
    render(<VaultList />);
    await userEvent.click(screen.getByRole("button", { name: "회의록 정리 완성본 복사" }));
    expect(toast.show).toHaveBeenCalledWith(expect.stringContaining("복사하지 못했어요"));
  });
});

describe("VaultList 한도", () => {
  it("200개가 차면 새 프롬프트를 막고 안내한다", () => {
    useItems(Array.from({ length: 200 }, (_, i) => makeItem({ id: `i${i}`, title: `p${i}` })));
    render(<VaultList />);
    expect(screen.getByRole("link", { name: "새 프롬프트" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("200개까지 저장할 수 있어요")).toBeInTheDocument();
  });

  it("비회원은 20개에서 막는다", () => {
    useItems(Array.from({ length: 20 }, (_, i) => makeItem({ id: `g${i}`, title: `p${i}` })), { mode: "guest" });
    render(<VaultList />);
    expect(screen.getByText("20개까지 저장할 수 있어요")).toBeInTheDocument();
  });
});

describe("VaultList 저장한 페이지", () => {
  it("강의·가이드 북마크만 카드로 보이고 해제할 수 있다", () => {
    act(() => {
      progressStore.toggleBookmark({ type: "lesson", id: "ls1", href: "/courses/a/b", title: "프롬프트에 역할 주기" });
      progressStore.toggleBookmark({ type: "guide", id: "g1", href: "/guides/x", title: "ChatGPT 처음 시작하기" });
      progressStore.toggleBookmark({ type: "prompt", id: "p1", href: "/prompts/p", title: "옛 템플릿 북마크" });
    });
    render(<VaultList />);
    expect(screen.getByRole("heading", { name: "저장한 페이지2" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "프롬프트에 역할 주기" })).toHaveAttribute("href", "/courses/a/b");
    expect(screen.getByText("AI 도구 가이드")).toBeInTheDocument();
    expect(screen.queryByText("옛 템플릿 북마크")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "ChatGPT 처음 시작하기 저장 해제" }));
    expect(screen.queryByRole("link", { name: "ChatGPT 처음 시작하기" })).toBeNull();
  });

  it("없으면 섹션을 숨긴다", () => {
    render(<VaultList />);
    expect(screen.queryByText(/저장한 페이지/)).toBeNull();
  });
});

describe("VaultList 불러오기 실패·옮기지 못한 항목", () => {
  it("불러오지 못했고 항목이 없으면 빈 상태 대신 오류와 다시 시도를 보인다", async () => {
    useItems([], { error: "불러오지 못했어요" });
    render(<VaultList />);
    expect(screen.getByRole("alert")).toHaveTextContent("목록을 불러오지 못했어요.");
    expect(screen.queryByText("아직 저장한 프롬프트가 없어요")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(holder.vault.refresh).toHaveBeenCalledTimes(1);
  });

  it("옮기지 못한 항목이 있으면 안내와 다시 옮기기 버튼을 보이고, 누르는 동안은 막는다", async () => {
    let release: () => void = () => undefined;
    const retryMerge = vi.fn(() => new Promise<void>((resolve) => (release = resolve)));
    useItems([tpl], { pendingLocal: 2, retryMerge });
    render(<VaultList />);
    expect(screen.getByText("이 브라우저에 아직 계정으로 옮기지 못한 프롬프트가 2개 있어요.")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "다시 옮기기" });
    await userEvent.click(button);
    expect(retryMerge).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    await act(async () => release());
    expect(button).toBeEnabled();
  });

  it("옮길 게 없거나 비회원이면 안내를 숨긴다", () => {
    useItems([tpl], { pendingLocal: 0 });
    const view = render(<VaultList />);
    expect(screen.queryByText(/옮기지 못한/)).toBeNull();
    useItems([tpl], { pendingLocal: 3, mode: "guest" });
    view.rerender(<VaultList />);
    expect(screen.queryByText(/옮기지 못한/)).toBeNull();
  });
});
