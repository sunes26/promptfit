import type { Metadata } from "next";
import { SettingsPanel } from "@/components/me/settings/SettingsPanel";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "설정";
const DESCRIPTION = "닉네임, 로그인 정보, 내 학습 기록을 관리해요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  ...pageOpenGraph({ path: "/me/settings", title: TITLE, description: DESCRIPTION }),
};

export default function MeSettingsPage() {
  return <SettingsPanel />;
}
