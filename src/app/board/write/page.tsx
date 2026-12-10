import type { Metadata } from "next";
import { io } from "next/cache";
import { BOARD_CLOSED, ClosedNotice } from "@/components/site/ClosedNotice";
import { getSiteSettings } from "@/lib/site-settings-server";
import { redirect } from "next/navigation";
import { WriteBanNotice } from "@/components/board/WriteBanNotice";
import { Container } from "@/components/layout/Container";
import { WriteForm } from "@/components/board/write/WriteForm";
import { WritePageHead } from "@/components/board/write/WritePageHead";
import { WriteSideGuide } from "@/components/board/write/WriteSideGuide";
import { getSessionUser } from "@/lib/board/action-context";
import { BOARD_WRITE_PATH } from "@/lib/board/constants";
import { getWriteBan } from "@/lib/board/write-ban-status";
import { pageOpenGraph } from "@/lib/seo/open-graph";
import { readSupabaseEnv } from "@/lib/supabase/env";

const PATH = BOARD_WRITE_PATH;
const LOGIN_PATH = `/login?next=${BOARD_WRITE_PATH}`;
const TITLE = "글쓰기 | 게시판";
const DESCRIPTION = "프롬핏 게시판에 질문이나 프롬프트를 남기는 글쓰기 화면입니다.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  robots: { index: false },
  alternates: { canonical: PATH },
  ...pageOpenGraph({ path: PATH, title: TITLE, description: DESCRIPTION }),
};

/**
 * 글쓰기는 로그인한 사람만. Supabase가 설정돼 있는데 로그인하지 않았으면 로그인으로 보내고,
 * 설정이 없으면(개발·미설정) 가드 없이 폼만 보여 주되 등록은 막는다.
 */
/** 로그인 여부(쿠키)를 읽어 요청마다 그리므로 막혀도 되는 경로로 둔다. */
export const instant = false;

export default async function BoardWritePage() {
  // 로그인 확인이 Date.now를 쓰므로 프리렌더에 들어가지 않게 요청 시점까지 기다린다.
  await io();
  const backendReady = readSupabaseEnv() !== null;
  if (backendReady && !(await getSessionUser())) redirect(LOGIN_PATH);
  const { features } = await getSiteSettings();
  const ban = backendReady ? await getWriteBan() : null;

  return (
    <Container as="div" className="pb-16 pt-8 md:pb-20 md:pt-11">
      <div className="grid gap-9 lg:grid-cols-[minmax(0,1fr)_296px]">
        <div className="flex min-w-0 flex-col gap-5">
          <WritePageHead />
          {ban ? (
            <WriteBanNotice ban={ban} place="write" />
          ) : features.board_write ? (
            <WriteForm canSubmit={backendReady} />
          ) : (
            <ClosedNotice {...BOARD_CLOSED} />
          )}
        </div>
        <WriteSideGuide />
      </div>
    </Container>
  );
}
