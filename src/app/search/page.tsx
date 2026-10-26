import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { SearchFallback } from "@/components/search/SearchFallback";
import { SearchPage } from "@/components/search/SearchPage";

export const metadata: Metadata = {
  title: "검색",
  description: "프롬핏의 강의, 가이드, 프롬프트 템플릿을 한 번에 찾아요.",
  alternates: { canonical: "/search" },
  robots: { index: false, follow: true },
};

export default function SearchRoute() {
  return (
    <div className="py-8 md:py-12">
      <Container>
        <h1 className="text-h1 font-bold text-text-primary">검색</h1>
        <Suspense fallback={<SearchFallback />}>
          <SearchPage />
        </Suspense>
      </Container>
    </div>
  );
}
