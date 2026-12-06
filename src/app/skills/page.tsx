import type { Metadata } from "next";
import { CatalogPage } from "@/components/catalog/CatalogPage";
import { getSkillCatalog } from "@/lib/catalog";

const DESCRIPTION =
  "AI에게 일 잘하는 방법을 적어 둔 설명서, 스킬 모음. GitHub에서 많이 쓰는 스킬을 무엇을 하는지와 설치하는 곳까지 정리했어요.";

export const metadata: Metadata = {
  title: "스킬",
  description: DESCRIPTION,
  alternates: { canonical: "/skills" },
  openGraph: { type: "website", title: "스킬 모음", description: DESCRIPTION, url: "/skills" },
};

export default function SkillsPage() {
  const catalog = getSkillCatalog();
  return (
    <CatalogPage
      title="스킬"
      path="/skills"
      intro="스킬은 AI에게 일 잘하는 방법을 적어 둔 설명서예요. GitHub에 사람들이 올려 둔 쓸 만한 스킬을 골라, 무엇을 하는지와 설치하는 법을 모았어요."
      catalog={catalog}
      stripTitle="많이 쓰는 스킬 모음"
      browser={{
        search: { id: "skill-q", label: "스킬 찾기", placeholder: "예: 이력서, 디자인, SEO" },
        copy: { exampleLabel: "이럴 때 써요", actionLabel: "설치 방법", tagsLabel: "쓸 수 있는 곳" },
        detailLabel: "스킬",
        groups: [
          {
            id: "platform",
            label: "쓸 수 있는 곳",
            options: [
              { value: "claude-app", label: "Claude 앱" },
              { value: "claude-code", label: "Claude Code" },
              { value: "other", label: "다른 AI" },
            ],
          },
          {
            id: "category",
            label: "분야",
            options: catalog.categories.map((c) => ({ value: c, label: c })),
          },
        ],
        sorts: [
          { value: "popular", label: "추천 순" },
          { value: "stars", label: "별 많은 순" },
          { value: "name", label: "가나다순" },
        ],
      }}
      nextStep={{
        title: "처음 써 보기: 엑셀 표",
        text: "Claude 앱에 기본으로 들어 있어요. 파일 만들기 기능을 켜고 '가계부를 엑셀로 만들어 줘'라고 부탁해 보세요.",
        href: "/guides/basics/skills",
        label: "스킬 쓰는 법 보기",
      }}
      requestText="원하는 스킬이 없나요?"
    />
  );
}
