import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { CatalogCardData } from "@/lib/catalog/view";
import { CatalogDrawer } from "./CatalogDrawer";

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
    expect(dialog).toHaveTextContent("blader/humanizer · ★ 6.1만 · MIT 라이선스 · 9월 28일 업데이트");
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

  it("renders nothing without an item", () => {
    const { container } = render(
      <CatalogDrawer item={null} open={false} onClose={vi.fn()} kindLabel="스킬" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
