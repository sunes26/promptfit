import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { pageOpenGraph } from "@/lib/seo/open-graph";
import { TERMS } from "@/content-legal/terms";

const TITLE = "이용약관";
const DESCRIPTION =
  "프롬핏 서비스 이용에 필요한 약속: 서비스 내용, 회원의 의무, 콘텐츠 저작권, 커뮤니티 규칙, 면책.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/terms" },
  ...pageOpenGraph({ path: "/terms", title: TITLE, description: DESCRIPTION }),
};

export default function TermsPage() {
  return <LegalDocument document={TERMS} numbering="article" />;
}
