import type { Metadata } from "next";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import { getConnectorCatalog } from "@/lib/catalog";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const DESCRIPTION =
  "지메일·노션·슬랙 같은 서비스를 ChatGPT·Claude·Gemini에 잇는 공식 커넥터 모음. AI마다 되는 곳과 무료 여부, 연결하는 순서를 정리했어요.";

const TITLE = "커넥터 모음";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/connectors" },
  ...pageOpenGraph({ path: "/connectors", title: TITLE, description: DESCRIPTION }),
};

/** "2026-10-26" → "2026년 10월 26일" */
function koreanDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}년 ${m}월 ${d}일`;
}

export default function ConnectorsPage() {
  const catalog = getConnectorCatalog();
  return (
    <CatalogPage
      title="커넥터"
      path="/connectors"
      intro={
        "커넥터는 AI 앱 설정에서 몇 번만 눌러 지메일·노션 같은 서비스를 잇는 공식 연결 기능이에요.\n따로 설치할 것 없이 바로 쓸 수 있어요."
      }
      catalog={catalog}
      stripTitle="AI별 커넥터 메뉴"
      strip={null}
      browser={{
        search: { id: "connector-q", label: "커넥터 찾기", placeholder: "예: Gmail, Notion" },
        copy: { exampleLabel: "이렇게 시켜요", actionLabel: "연결 방법", tagsLabel: "쓸 수 있는 AI" },
        detailLabel: "커넥터",
        detailNote: `${koreanDate(catalog.lastVerified)} 공식 안내 기준`,
        groups: [
          {
            id: "ai",
            label: "쓸 수 있는 AI",
            options: [
              { value: "claude", label: "Claude" },
              { value: "chatgpt", label: "ChatGPT" },
              { value: "gemini", label: "Gemini" },
            ],
          },
          {
            id: "category",
            label: "분야",
            options: catalog.categories.map((c) => ({ value: c, label: c })),
          },
        ],
        sorts: [
          { value: "popular", label: "많이 쓰는 순" },
          { value: "name", label: "가나다순" },
        ],
      }}
      nextStep={{
        title: "처음 연결해 보기: Gmail",
        text: "Claude와 Gemini는 무료 요금제에서도 바로 연결돼요. 가이드를 보며 따라 해 보세요.",
        href: "/guides/basics/connectors",
        label: "커넥터 연결 따라 하기",
      }}
      requestText="찾는 커넥터가 없나요?"
    />
  );
}
