import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { pageOpenGraph } from "@/lib/seo/open-graph";
import { PRIVACY } from "@/content-legal/privacy";

const TITLE = "개인정보처리방침";
const DESCRIPTION =
  "프롬핏이 모으는 개인정보, 쓰는 목적, 보관 기간, 맡기는 업체와 이용자의 권리를 안내합니다.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  ...pageOpenGraph({ path: "/privacy", title: TITLE, description: DESCRIPTION }),
};

export default function PrivacyPage() {
  return <LegalDocument document={PRIVACY} />;
}
