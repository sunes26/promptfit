import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { PRIVACY } from "@/content-legal/privacy";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: "프롬핏이 모으는 개인정보, 쓰는 목적, 보관 기간, 맡기는 업체와 이용자의 권리를 안내합니다.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalDocument document={PRIVACY} />;
}
