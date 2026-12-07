import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CatalogCardData } from "@/lib/catalog/view";
import { CatalogDrawer, findCardTrigger } from "./CatalogDrawer";

const base: CatalogCardData = {
  slug: "humanizer",
  name: "AI 말투 지우기",
  subtitle: "humanizer",
  category: "글쓰기",
  description: "AI가 쓴 티가 나는 글을 자연스럽게 고쳐요.",
  example: "이 글이 딱딱해. 자연스럽게 고쳐 줘",
  origin: "community",
  sourceLabel: "blader/humanizer · ★ 6.1만",
  license: "MIT",
  tags: [
    { label: "Claude 앱", dot: "bg-tool-claude" },
    { label: "Claude Code", dot: "bg-tool-claude" },
    { label: "다른 AI", dot: "bg-tool-etc" },
  ],
  href: "https://github.com/blader/humanizer",
  external: true,
  installPrompt: "이 스킬을 설치해 줘: https://github.com/blader/humanizer",
  level: "beginner",
  details: {
    forWho: "AI로 쓴 영어 글을 자연스럽게 다듬고 싶은 분",
    can: ["AI 말투 26가지를 찾아 고쳐요."],
    steps: ["다듬을 글을 붙여 넣어요.", "고친 글을 받아요."],
    result: "AI 말투를 고친 최종 글",
    before: ["영어 글 기준이에요."],
    firstPrompt: "/humanizer\n[다듬을 글 붙여 넣기]",
    firstHint: "첫 줄에 /humanizer를 써요.",
    check: "최종 수정본이 나오면 잘 된 거예요.",
    updated: "2026-09-28",
  },
  detailsUrl: "/api/catalog/skills/humanizer",
  searchText: "",
  staleMonths: null,
  similar: [
    {
      slug: "prompt-master",
      name: "프롬프트 대신 쓰기",
      subtitle: "prompt-master",
      description: "프롬프트를 써 줘요.",
    },
  ],
  support: null,
  icon: null,
  facets: { platform: ["claude-app", "claude-code", "other"], origin: ["community"] },
  stars: 60662,
  order: 0,
};

describe("CatalogDrawer", () => {
  it("opens as a dialog with the skill details", () => {
    render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    const dialog = screen.getByRole("dialog", { name: "AI 말투 지우기" });
    expect(dialog).toHaveTextContent("스킬 · 글쓰기");
    expect(dialog).toHaveTextContent("blader/humanizer · ★ 6.1만 · 라이선스: MIT · 9월 28일 업데이트");
    expect(dialog).toHaveTextContent("이 스킬을 설치해 줘: https://github.com/blader/humanizer");
    expect(screen.getByRole("button", { name: "설치 문장 복사" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /GitHub에서 보기/ })).toHaveAttribute("href", base.href);
  });

  it("shows what it can do, what to know first, and a first request to copy", () => {
    render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    expect(screen.getByRole("heading", { name: "할 수 있는 일" })).toBeInTheDocument();
    expect(screen.getByText("AI 말투 26가지를 찾아 고쳐요.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "쓰기 전에 알아 둘 것" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "설치한 뒤 처음 해 보기" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "첫 부탁 복사" })).toBeInTheDocument();
    expect(screen.getByText("AI로 쓴 영어 글을 자연스럽게 다듬고 싶은 분")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "이렇게 써요" })).toBeInTheDocument();
    expect(screen.getByText("AI 말투를 고친 최종 글")).toBeInTheDocument();
    expect(screen.queryByText("초보자")).toBeNull();
    expect(screen.getByText("최종 수정본이 나오면 잘 된 거예요.")).toBeInTheDocument();
  });

  it("switches to a similar skill when one is picked", () => {
    const onSelect = vi.fn();
    render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" onSelect={onSelect} />);
    screen.getByRole("button", { name: /프롬프트 대신 쓰기/ }).click();
    expect(onSelect).toHaveBeenCalledWith("prompt-master");
  });

  it("hides the notice box when there is nothing to know first", () => {
    render(
      <CatalogDrawer
        item={{ ...base, details: { ...base.details!, before: [] } }}
        open
        onClose={vi.fn()}
        kindLabel="스킬"
      />,
    );
    expect(screen.queryByRole("heading", { name: "쓰기 전에 알아 둘 것" })).toBeNull();
  });

  it("shows only the install sections for platforms the skill supports", () => {
    render(
      <CatalogDrawer
        item={{ ...base, facets: { platform: ["claude-code"] }, license: null }}
        open
        onClose={vi.fn()}
        kindLabel="스킬"
      />,
    );
    expect(screen.getByRole("heading", { name: "Claude Code" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Claude 앱" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "다른 AI" })).toBeNull();
    expect(screen.getByRole("dialog")).not.toHaveTextContent("라이선스");
  });

  it("shows per-AI connect steps for a connector", () => {
    const gmail: CatalogCardData = {
      ...base,
      slug: "gmail",
      name: "Gmail",
      subtitle: "Google",
      category: "메일·일정",
      origin: "official",
      sourceLabel: "",
      license: null,
      tags: [],
      href: "/guides/basics/connectors",
      external: false,
      installPrompt: null,
      level: null,
      details: null,
      detailsUrl: null,
      icon: "/img/connectors/gmail.svg",
      facets: { ai: ["claude", "gemini"], category: ["메일·일정"] },
      support: [
        { tool: "claude", status: "free", label: "가능", app: null, note: "무료 요금제에서도 돼요." },
        { tool: "chatgpt", status: "no", label: "없음", app: null, note: null },
        { tool: "gemini", status: "free", label: "가능", app: "Google Workspace", note: null },
      ],
    };
    render(
      <CatalogDrawer
        item={gmail}
        open
        onClose={vi.fn()}
        kindLabel="커넥터"
        detailNote="2026년 10월 26일 공식 안내 기준"
      />,
    );
    expect(screen.getByRole("dialog").querySelector('img[src="/img/connectors/gmail.svg"]')).not.toBeNull();
    expect(screen.getByRole("heading", { name: "AI별로 연결하기" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Claude" })).toBeInTheDocument();
    expect(screen.getByText(/사용자 지정 → 커넥터 → '탐색'에서 Gmail/)).toBeInTheDocument();
    expect(screen.getByText(/맞춤설정 → 커넥터에서 Google Workspace/)).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "ChatGPT" })).toBeNull();
    expect(screen.getByText(/ChatGPT에는 공식 커넥터가 없어요/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Claude에서 연결하러 가기/ })).toHaveAttribute(
      "href",
      "https://claude.ai/customize/connectors",
    );
    expect(screen.getByRole("link", { name: /Gemini에서 연결하러 가기/ })).toHaveAttribute(
      "href",
      "https://gemini.google.com/apps",
    );
    expect(screen.queryByRole("link", { name: /ChatGPT에서 연결하러 가기/ })).toBeNull();
    expect(screen.getByText("2026년 10월 26일 공식 안내 기준")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /커넥터 연결 가이드 보기/ })).toHaveAttribute(
      "href",
      "/guides/basics/connectors",
    );
  });

  it("explains a repo with no license", () => {
    render(<CatalogDrawer item={{ ...base, license: "없음" }} open onClose={vi.fn()} kindLabel="스킬" />);
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("라이선스 없음");
    expect(dialog).not.toHaveTextContent("없음 라이선스");
    expect(dialog).not.toHaveTextContent("라이선스: 없음");
    expect(screen.getByRole("heading", { name: "라이선스가 없는 저장소예요" })).toBeInTheDocument();
  });

  it("asks to check an unclear license", () => {
    render(<CatalogDrawer item={{ ...base, license: "미확인" }} open onClose={vi.fn()} kindLabel="스킬" />);
    expect(screen.getByRole("dialog")).toHaveTextContent("라이선스 확인 필요");
    expect(screen.getByRole("heading", { name: "라이선스를 직접 확인하세요" })).toBeInTheDocument();
  });

  it("shows no license notice for a standard license", () => {
    render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    expect(screen.getByRole("dialog")).toHaveTextContent("라이선스: MIT");
    expect(screen.queryByRole("heading", { name: /라이선스/ })).toBeNull();
  });

  it("warns when there have been no updates for months", () => {
    render(
      <CatalogDrawer
        item={{ ...base, staleMonths: 13, details: { ...base.details!, updated: "2025-10-17" } }}
        open
        onClose={vi.fn()}
        kindLabel="스킬"
      />,
    );
    expect(screen.getByRole("heading", { name: "13개월 넘게 업데이트가 없어요" })).toBeInTheDocument();
    expect(screen.getByText(/마지막 업데이트는 2025년 10월 17일이에요/)).toBeInTheDocument();
  });

  it("shows no stale notice when staleMonths is null", () => {
    render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    expect(screen.queryByText(/개월 넘게 업데이트가 없어요/)).toBeNull();
  });

  describe("lazy details", () => {
    const pending: CatalogCardData = {
      ...base,
      details: null,
    };
    const pageHref = (slug: string) => `/skills/${slug}`;

    it("shows a loading line and the parts that need no details", () => {
      render(<CatalogDrawer item={pending} open onClose={vi.fn()} kindLabel="스킬" pageHref={pageHref} />);
      const dialog = screen.getByRole("dialog", { name: "AI 말투 지우기" });
      expect(screen.getByText("자세한 내용을 불러오는 중이에요.")).toHaveAttribute("role", "status");
      expect(dialog).toHaveTextContent(base.description);
      expect(dialog).toHaveTextContent(`“${base.example}”`);
      expect(dialog).toHaveTextContent("blader/humanizer · ★ 6.1만 · 라이선스: MIT");
      expect(dialog).not.toHaveTextContent("업데이트");
      expect(screen.getByRole("heading", { name: "설치하기" })).toBeInTheDocument();
      expect(screen.getByRole("list", { name: "쓸 수 있는 곳" })).toBeInTheDocument();
      expect(screen.queryByRole("heading", { name: "할 수 있는 일" })).toBeNull();
      expect(screen.queryByRole("heading", { name: "설치한 뒤 처음 해 보기" })).toBeNull();
    });

    it("offers the item page instead of the loaded details when the fetch failed", () => {
      render(
        <CatalogDrawer
          item={pending}
          open
          onClose={vi.fn()}
          kindLabel="스킬"
          pageHref={pageHref}
          detailsError
        />,
      );
      expect(screen.getByText(/자세한 내용을 불러오지 못했어요\./)).toHaveAttribute("role", "status");
      expect(screen.getByRole("link", { name: "페이지에서 열어 보기" })).toHaveAttribute(
        "href",
        "/skills/humanizer",
      );
    });

    it("links to the item page right above the GitHub button", () => {
      render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" pageHref={pageHref} />);
      const link = screen.getByRole("link", { name: "이 스킬 페이지로 보기" });
      expect(link).toHaveAttribute("href", "/skills/humanizer");
      const github = screen.getByRole("link", { name: /GitHub에서 보기/ });
      expect(link.compareDocumentPosition(github) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("has no page link without pageHref or for connectors", () => {
      render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
      expect(screen.queryByRole("link", { name: /페이지로 보기/ })).toBeNull();
    });
  });

  it("writes a license with a parenthetical in the same form", () => {
    render(
      <CatalogDrawer
        item={{ ...base, license: "Apache 2.0(스킬마다 다름)" }}
        open
        onClose={vi.fn()}
        kindLabel="스킬"
      />,
    );
    expect(screen.getByRole("dialog")).toHaveTextContent("라이선스: Apache 2.0(스킬마다 다름)");
  });

  it("keeps every section heading at level 3 inside the drawer", () => {
    render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    const titles = [
      "할 수 있는 일",
      "이렇게 써요",
      "쓰기 전에 알아 둘 것",
      "설치한 뒤 처음 해 보기",
      "설치하기",
    ];
    for (const name of titles) {
      expect(screen.getByRole("heading", { name })).toHaveProperty("tagName", "H3");
    }
  });

  describe("on a phone", () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      document.body.style.overflow = "";
    });

    function stubNarrow(matches: boolean): void {
      vi.stubGlobal(
        "matchMedia",
        vi.fn((query: string) => ({
          matches: matches && query === "(max-width: 559px)",
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        })),
      );
    }

    it("is modal: dims the page, locks scroll and sets aria-modal", () => {
      stubNarrow(true);
      render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
      expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
      expect(screen.getByTestId("overlay-backdrop")).toBeInTheDocument();
      expect(document.body.style.overflow).toBe("hidden");
    });

    it("stays non-modal on wider screens", () => {
      stubNarrow(false);
      render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
      expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-modal");
      expect(screen.queryByTestId("overlay-backdrop")).toBeNull();
      expect(document.body.style.overflow).not.toBe("hidden");
    });
  });

  it("scrolls the drawer back to the top when the item changes", () => {
    const other: CatalogCardData = { ...base, slug: "prompt-master", name: "프롬프트 대신 쓰기" };
    const { rerender } = render(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    const scroller = screen.getByText(base.description).closest("div.overflow-y-auto") as HTMLElement;
    scroller.scrollTop = 300;
    rerender(<CatalogDrawer item={base} open onClose={vi.fn()} kindLabel="스킬" />);
    expect(scroller.scrollTop).toBe(300);
    rerender(<CatalogDrawer item={other} open onClose={vi.fn()} kindLabel="스킬" />);
    expect(scroller.scrollTop).toBe(0);
  });

  it("renders nothing without an item", () => {
    const { container } = render(
      <CatalogDrawer item={null} open={false} onClose={vi.fn()} kindLabel="스킬" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});

describe("CatalogDrawer focus restore", () => {
  const second: CatalogCardData = { ...base, slug: "prompt-master", name: "프롬프트 대신 쓰기" };

  function Harness() {
    const [slug, setSlug] = useState<string | null>(null);
    const items = [base, second];
    const current = items.find((i) => i.slug === slug) ?? null;
    return (
      <>
        {items.map((i) => (
          <article key={i.slug} data-catalog-card="">
            <a
              href={`/skills/${i.slug}`}
              data-catalog-slug={i.slug}
              onClick={(e) => {
                e.preventDefault();
                setSlug(i.slug);
              }}
            >
              {i.name}
            </a>
          </article>
        ))}
        <CatalogDrawer item={current} open={slug !== null} onClose={() => setSlug(null)} kindLabel="스킬" />
      </>
    );
  }

  it("returns focus to the card of the item shown when closing, not the first card opened", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("link", { name: "AI 말투 지우기" }));
    await user.click(screen.getByRole("link", { name: "프롬프트 대신 쓰기" }));
    await user.click(screen.getByRole("button", { name: "닫기" }));
    expect(screen.getByRole("link", { name: "프롬프트 대신 쓰기" })).toHaveFocus();
  });

  it("finds the card trigger by slug, and nothing for an unknown slug", () => {
    render(<Harness />);
    expect(findCardTrigger("prompt-master")).toHaveAttribute("href", "/skills/prompt-master");
    expect(findCardTrigger("nope")).toBeNull();
  });
});
