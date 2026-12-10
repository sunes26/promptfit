import type { Metadata } from "next";
import { Suspense } from "react";
import { Container } from "@/components/layout/Container";
import { UnsubscribePanel } from "@/components/unsubscribe/UnsubscribePanel";

export const metadata: Metadata = {
  title: "메일 수신 거부",
  description: "프롬핏 알림 메일을 그만 받도록 설정해요.",
  alternates: { canonical: "/unsubscribe" },
  robots: { index: false, follow: false },
};

/** 시안: Figma '알림 메일 · 시안' 152:546의 '페이지 · 수신 거부'. */
export default function UnsubscribePage() {
  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[440px]">
        <Suspense fallback={null}>
          <UnsubscribePanel />
        </Suspense>
      </div>
    </Container>
  );
}
