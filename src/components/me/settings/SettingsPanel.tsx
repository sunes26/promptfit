"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { hasPasswordLogin, primaryProvider, providerLabel, type Account } from "@/lib/me/account";
import { progressStore } from "@/lib/progress";
import { AccountPlaceholder, LoginRequired } from "../LoginRequired";
import { useMeAccount } from "../AccountProvider";
import { ResetProgress } from "../ResetProgress";
import { downloadProgress } from "./export-progress";
import { NicknameForm } from "./NicknameForm";
import { NotificationsCard } from "./NotificationsCard";
import { PasswordForm } from "./PasswordForm";
import { WithdrawCard } from "./WithdrawCard";

function Card({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const headingId = `settings-${id}`;
  return (
    <section aria-labelledby={headingId} className="rounded-card border border-border-default bg-bg-card p-5 md:p-6">
      <h2 id={headingId} className="mb-5 text-h3 font-bold text-text-primary">
        {title}
      </h2>
      {children}
    </section>
  );
}

function EmailRow({ email, provider }: { email: string | null; provider: string | null }) {
  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-label font-bold text-text-primary">이메일</p>
      <div className="flex min-h-12 items-center justify-between gap-3 rounded-control border border-border-default bg-bg-surface px-4">
        <span className="min-w-0 break-all text-body-sm text-text-secondary">{email ?? "이메일 정보가 없어요"}</span>
        {provider ? (
          <span className="shrink-0 rounded-full bg-bg-card px-2.5 py-1 text-caption font-bold text-text-primary">
            {providerLabel(provider)}
          </span>
        ) : null}
      </div>
      <p className="text-caption text-text-secondary">로그인에 쓰는 계정이라 여기서 바꿀 수 없어요.</p>
    </div>
  );
}

function DataRow({ title, description, action }: { title: string; description: string; action: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:justify-between">
      <div className="min-w-0">
        <p className="text-body-sm font-bold text-text-primary">{title}</p>
        <p className="mt-0.5 text-caption text-text-secondary">{description}</p>
      </div>
      {action}
    </div>
  );
}

function AccountCard({ account, onChanged }: { account: Account; onChanged: (c: Pick<Account, "nickname" | "nicknameChangedAt">) => void }) {
  return (
    <Card id="account" title="계정">
      <div className="flex flex-col gap-5">
        <NicknameForm key={account.nickname} account={account} onChanged={onChanged} />
        <EmailRow email={account.email} provider={primaryProvider(account)} />
        {hasPasswordLogin(account) ? (
          <div className="flex flex-col gap-1.5">
            <p className="text-label font-bold text-text-primary">비밀번호</p>
            <PasswordForm />
          </div>
        ) : null}
      </div>
    </Card>
  );
}

function DataCard() {
  return (
    <Card id="data" title="내 데이터">
      <div className="flex flex-col gap-5">
        <DataRow
          title="학습 기록 내려받기"
          description="진도·북마크·퀴즈 기록을 파일로 저장해요."
          action={
            <Button variant="secondary" onClick={() => downloadProgress(progressStore.getSnapshot())}>
              내려받기
            </Button>
          }
        />
        <div className="border-t border-border-default pt-5">
          <ResetProgress />
        </div>
      </div>
    </Card>
  );
}

/** 설정: 계정, 알림, 내 데이터, 회원 탈퇴. */
export function SettingsPanel() {
  const { state, patch } = useMeAccount();

  if (state.status === "loading") return <AccountPlaceholder label="설정" />;
  if (state.status === "guest") return <LoginRequired what="설정" />;

  const { account } = state;
  return (
    <div className="flex flex-col gap-5">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <AccountCard account={account} onChanged={patch} />
        <div className="flex flex-col gap-5">
          <NotificationsCard userId={account.id} />
          <DataCard />
        </div>
      </div>
      <WithdrawCard />
    </div>
  );
}
