"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { formatDotDate, primaryProvider, providerLabel, type Account } from "@/lib/me/account";
import { AccountProvider, useMeAccount } from "./AccountProvider";
import { MeStats } from "./MeStats";
import { MeTabs } from "./MeTabs";

/** 닉네임 첫 글자. 이모지처럼 두 칸짜리 글자도 깨지지 않게 코드 포인트 기준으로 자른다. */
export function avatarInitial(nickname: string): string {
  return Array.from(nickname.trim())[0] ?? "?";
}

function joinedLine(account: Account): string {
  const joined = formatDotDate(account.joinedAt);
  const provider = primaryProvider(account);
  const parts = [
    joined ? `${joined} 가입` : null,
    provider ? `${providerLabel(provider)} 계정으로 로그인 중` : null,
  ].filter((p): p is string => p !== null);
  return parts.join(" · ");
}

function ProfileHead({ account }: { account: Account }) {
  return (
    <div className="flex items-center gap-4 md:gap-6">
      <span
        aria-hidden="true"
        className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-accent-weak text-[1.75rem] font-black text-accent-strong md:size-[88px] md:text-[2.25rem]"
      >
        {avatarInitial(account.nickname)}
      </span>
      <div className="min-w-0">
        <h1 className="break-words text-h3 font-bold text-text-primary md:text-h2">{account.nickname}</h1>
        <p className="mt-1 text-caption text-text-secondary">{joinedLine(account)}</p>
      </div>
    </div>
  );
}

const GUEST_HEADS = {
  "/me/prompts": { title: "내 프롬프트", description: "저장한 프롬프트를 고쳐 쓰고, 빈칸만 채워 바로 복사해요." },
  "/me/activity": { title: "내 활동", description: "게시판에 내가 쓴 글과 댓글을 모아 봐요." },
  "/me/settings": { title: "설정", description: "닉네임, 로그인 정보, 내 학습 기록을 관리해요." },
} as const;

const LEARN_HEAD = {
  title: "내 학습",
  description: "이어서 배울 강의와 받은 배지를 모아 봤어요.",
};

function guestHeadFor(pathname: string | null) {
  const path = (pathname ?? "").replace(/\/+$/, "");
  return GUEST_HEADS[path as keyof typeof GUEST_HEADS] ?? LEARN_HEAD;
}

function GuestHead({ title, description }: { title: string; description: string }) {
  return (
    <div className="min-w-0">
      <h1 className="text-h2 font-bold text-text-primary md:text-h1">{title}</h1>
      <p className="mt-1 text-body-sm text-text-secondary md:mt-2.5 md:text-body">{description}</p>
    </div>
  );
}

/** /me/prompts/<id>: 프로필·탭 없이 빵부스러기로 시작하는 상세 화면. */
export function isVaultDetailPath(pathname: string | null): boolean {
  return /^\/me\/prompts\/[^/]+\/?$/.test(pathname ?? "");
}

function MeHeader() {
  const { state } = useMeAccount();
  const pathname = usePathname();

  if (isVaultDetailPath(pathname)) return null;

  if (state.status === "member") {
    return (
      <>
        <header className="flex flex-col gap-5 pb-5 md:gap-6 md:pb-8">
          <ProfileHead account={state.account} />
          <MeStats />
        </header>
        <div className="pb-6 md:pb-8">
          <MeTabs />
        </div>
      </>
    );
  }

  const head = guestHeadFor(pathname);
  const isLearnHead = head === LEARN_HEAD;
  // 학습·내 프롬프트에서는 두 탭으로 오갈 수 있다(활동·설정은 회원 전용이라 탭 없이 안내만).
  const showTabs = isLearnHead || head === GUEST_HEADS["/me/prompts"];

  // 불러오는 동안에도 비로그인과 같은 머리글을 두어, 정적으로 내려온 첫 화면이 움직이지 않게 한다.
  return (
    <>
      <header className="flex flex-col gap-3 pb-4 md:flex-row md:items-center md:gap-10 md:pb-8">
        <div className="min-w-0 flex-1">
          <GuestHead {...head} />
        </div>
        {isLearnHead ? <MeStats /> : null}
      </header>
      {showTabs ? (
        <div className="pb-6 md:pb-8">
          <MeTabs guest />
        </div>
      ) : null}
    </>
  );
}

/** /me 아래 모든 화면의 머리글(프로필·요약·탭). 로그인하지 않았으면 '내 학습' 머리글과 학습·내 프롬프트 두 탭만 보인다. */
export function MeShell({ children }: { children: ReactNode }) {
  return (
    <AccountProvider>
      <MeHeader />
      {children}
    </AccountProvider>
  );
}
