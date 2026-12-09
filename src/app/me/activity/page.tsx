import type { Metadata } from "next";
import { ActivityPanel } from "@/components/me/activity/ActivityPanel";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "내 활동";
const DESCRIPTION = "게시판에 내가 쓴 글과 댓글을 모아 봐요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false, follow: false },
  ...pageOpenGraph({ path: "/me/activity", title: TITLE, description: DESCRIPTION }),
};

export default function MeActivityPage() {
  return <ActivityPanel />;
}
