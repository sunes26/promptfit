import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { ConfirmPanel } from "@/components/newsletter/ConfirmPanel";

export const metadata: Metadata = {
  title: "뉴스 브리핑 구독 확인",
  description: "프롬핏 뉴스 브리핑 구독을 확인해요.",
  alternates: { canonical: "/newsletter/confirm" },
  robots: { index: false, follow: false },
};

/** 시안: Figma '알림 메일 · 시안' 157:607 '페이지 · 뉴스 브리핑 구독 확인'. */
export default function NewsletterConfirmPage() {
  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[440px]">
        <Suspense fallback={null}>
          <ConfirmPanel />
        </Suspense>
      </div>
    </Container>
  );
}
