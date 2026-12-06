import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { TERMS } from "@/content-legal/terms";

export const metadata: Metadata = {
  title: "이용약관",
  description: "프롬핏 서비스 이용에 필요한 약속: 서비스 내용, 회원의 의무, 콘텐츠 저작권, 커뮤니티 규칙, 면책.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalDocument document={TERMS} numbering="article" />;
}
