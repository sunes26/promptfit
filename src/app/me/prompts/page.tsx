import type { Metadata } from "next";
import { VaultList } from "@/components/me/vault/VaultList";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "내 프롬프트";
const DESCRIPTION = "저장한 프롬프트를 고쳐 쓰고, 빈칸만 채워 바로 복사해요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  ...pageOpenGraph({ path: "/me/prompts", title: TITLE, description: DESCRIPTION }),
};

/** 정적 껍데기. 보관함 내용은 브라우저에서만 채운다. */
export default function MePromptsPage() {
  return <VaultList />;
}
