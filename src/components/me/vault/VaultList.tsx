"use client";

import { Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { copyText } from "@/components/content/copy-text";
import { useHydrated, useProgress } from "@/lib/progress";
import { fillBlanks } from "@/lib/vault/blanks";
import { VAULT_LIMITS, type VaultItem } from "@/lib/vault/types";
import { useVault } from "@/lib/vault/use-vault";
import { useNow } from "./use-now";
import { filterVault, sourceCounts, type VaultFilter } from "./filter";
import { SavedPages, savedPagesOf } from "./SavedPages";
import { VaultCard } from "./VaultCard";
import { VaultEmptyState } from "./VaultEmptyState";
import { AccountSyncLine, GuestNotice, LoadError, PendingLocalNotice } from "./VaultNotices";
import { VaultToolbar } from "./VaultToolbar";

const PAGE_SIZE = 8;
const INITIAL_FILTER: VaultFilter = { query: "", source: "all", sort: "updated" };

function NewPromptButton({ full, limit }: { full: boolean; limit: number }) {
  return (
    <div className="flex flex-col items-start gap-1 md:items-end">
      <Button href="/me/prompts/new" variant="primary" disabled={full} leadingIcon={<Plus aria-hidden="true" size={18} />}>
        새 프롬프트
      </Button>
      {full ? <p className="text-label text-text-secondary">{limit}개까지 저장할 수 있어요</p> : null}
    </div>
  );
}

function ListHead({ count, button }: { count: number; button: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h2 className="text-h2 font-bold text-text-primary md:text-h1">
          내 프롬프트<span className="ml-2 text-accent">{count}</span>
        </h2>
        <p className="mt-1 text-body-sm text-text-secondary">
          템플릿·강의·게시판에서 저장한 프롬프트를 내 것으로 고쳐 쓰고, 빈칸만 채워 바로 복사해요.
        </p>
      </div>
      {button}
    </div>
  );
}

function Skeleton() {
  return <div role="status" aria-label="내 프롬프트 불러오는 중" className="min-h-64 rounded-card bg-bg-surface" />;
}

interface GridProps {
  items: readonly VaultItem[];
  now: Date;
  onCopy: (item: VaultItem) => void;
}

/** 카드 격자. 8개를 넘으면 [더 보기]로 8개씩 더 펼친다. */
function VaultGrid({ items, now, onCopy }: GridProps) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const visible = items.slice(0, shown);
  const rest = items.length - visible.length;
  return (
    <>
      <p className="text-caption text-text-secondary md:sr-only">{items.length}개</p>
      <ul className="grid gap-3 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
        {visible.map((item) => (
          <VaultCard key={item.id} item={item} now={now} onCopy={onCopy} />
        ))}
      </ul>
      {rest > 0 ? (
        <Button variant="secondary" className="mx-auto w-full md:w-auto" onClick={() => setShown(shown + PAGE_SIZE)}>
          {`${Math.min(PAGE_SIZE, rest)}개 더 보기`}
        </Button>
      ) : null}
    </>
  );
}

export function VaultList() {
  const vault = useVault();
  const progress = useProgress();
  const progressReady = useHydrated();
  const toast = useToast();
  const [filter, setFilter] = useState<VaultFilter>(INITIAL_FILTER);
  const now = useNow();

  if (!vault.ready) return <Skeleton />;

  if (vault.error && vault.items.length === 0) return <LoadError onRetry={vault.refresh} />;

  const guest = vault.mode === "guest";
  const limit = guest ? VAULT_LIMITS.maxGuestItems : VAULT_LIMITS.maxItems;
  const counts = sourceCounts(vault.items);
  const effective: VaultFilter = counts[filter.source] === 0 ? { ...filter, source: "all" } : filter;
  const matches = filterVault(vault.items, effective);
  const newButton = <NewPromptButton full={vault.items.length >= limit} limit={limit} />;
  const pages = progressReady ? savedPagesOf(progress.bookmarks) : [];

  async function copy(item: VaultItem): Promise<void> {
    const ok = await copyText(fillBlanks(item.body, item.blankValues));
    toast.show(ok ? "복사했어요" : "복사하지 못했어요. 직접 선택해서 복사해 주세요.");
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {guest ? <GuestNotice /> : <AccountSyncLine />}
      {vault.mode === "member" && vault.pendingLocal > 0 ? <PendingLocalNotice count={vault.pendingLocal} onRetry={vault.retryMerge} /> : null}
      {guest ? null : <ListHead count={vault.items.length} button={newButton} />}
      {vault.items.length === 0 ? (
        <>
          {guest ? <div className="flex justify-end">{newButton}</div> : null}
          <VaultEmptyState />
        </>
      ) : (
        <>
          <VaultToolbar filter={effective} counts={counts} onChange={setFilter} trailing={guest ? newButton : undefined} />
          {matches.length === 0 ? (
            <p role="status" className="rounded-card bg-bg-surface px-6 py-10 text-center text-body-sm text-text-secondary">
              조건에 맞는 프롬프트가 없어요.
            </p>
          ) : (
            <VaultGrid key={`${effective.source}|${effective.query}|${effective.sort}`} items={matches} now={now} onCopy={copy} />
          )}
        </>
      )}
      <SavedPages pages={pages} />
    </div>
  );
}
