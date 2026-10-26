import type { Metadata } from "next";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import { getMcpCatalog } from "@/lib/catalog";

const DESCRIPTION =
  "AI에 다른 프로그램을 끼워 쓰게 해 주는 MCP 서버 모음. GitHub에 공개된 MCP 서버 중 많이 쓰는 것을 골라, 무엇을 시킬 수 있는지와 설치하는 법을 정리했어요.";

export const metadata: Metadata = {
  title: "MCP",
  description: DESCRIPTION,
  alternates: { canonical: "/mcp" },
  openGraph: { type: "website", title: "MCP 서버 모음", description: DESCRIPTION, url: "/mcp" },
};

export default function McpPage() {
  return (
    <CatalogPage
      title="MCP"
      path="/mcp"
      intro="MCP 서버는 AI에 다른 프로그램을 끼워 쓰게 해 주는 연결 프로그램이에요. GitHub에 공개된 MCP 서버 중 많이 쓰는 것을 골라, 무엇을 시킬 수 있는지와 설치하는 법을 모았어요."
      catalog={getMcpCatalog()}
      help={[
        "지메일·노션처럼 AI 앱 설정에서 바로 켜는 커넥터는 MCP 서버와 달라서 여기서는 다루지 않아요(AI 도구 가이드의 커넥터 글에서 볼 수 있어요). 카드의 설치 문장을 Claude Code에 붙여 넣으면 MCP 서버를 알아서 설치해 줘요.",
        "믿을 수 있는 곳에서 만든 MCP 서버만 연결하세요. 연결하면 AI가 그 프로그램으로 내 파일이나 계정의 자료를 읽고 고칠 수 있어요.",
      ]}
      stripTitle="많이 쓰는 MCP 모음"
      browser={{
        search: { id: "mcp-q", label: "MCP 찾기", placeholder: "예: GitHub, 브라우저" },
        copy: { exampleLabel: "이렇게 시켜요", actionLabel: "설치 방법", tagsLabel: "쓸 수 있는 AI" },
        detailLabel: "MCP",
        groups: [
          {
            id: "ai",
            label: "쓸 수 있는 AI",
            options: [
              { value: "claude", label: "Claude" },
              { value: "chatgpt", label: "ChatGPT" },
            ],
          },
          {
            id: "connection",
            label: "연결 방식",
            options: [
              { value: "remote", label: "주소로 직접 추가" },
              { value: "local", label: "내 컴퓨터에 설치" },
            ],
          },
          {
            id: "origin",
            label: "만든 곳",
            options: [
              { value: "official", label: "공식 (만든 회사·MCP 팀)" },
              { value: "community", label: "GitHub 커뮤니티" },
            ],
          },
        ],
        sorts: [
          { value: "popular", label: "많이 쓰는 순" },
          { value: "stars", label: "별 많은 순" },
          { value: "name", label: "가나다순" },
        ],
      }}
      nextStep={{
        title: "처음이라면: MCP가 무엇인지부터",
        text: "MCP가 무엇이고 첫 연결은 어떻게 하는지, 안전하게 쓰는 법까지 가이드에 정리해 뒀어요.",
        href: "/guides/basics/mcp",
        label: "MCP 가이드 보기",
      }}
      requestText="찾는 MCP 서버가 없나요?"
    />
  );
}
