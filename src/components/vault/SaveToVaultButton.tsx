"use client";

import { BookmarkPlus, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { cn } from "@/components/ui/cn";
import { useToast } from "@/components/ui/Toast";
import { useHydrated } from "@/lib/progress";
import { GUEST_LIMIT_MESSAGE, VAULT_MESSAGES, type VaultCreateInput } from "@/lib/vault/types";
import { useVault } from "@/lib/vault/use-vault";

export const GUEST_NOTICE_KEY = "promptfit:vault:guest-notice";
export const GUEST_FIRST_DETAIL = "로그인하면 기기를 바꿔도 이어서 쓸 수 있어요";
const SEE_IT = "보러 가기";

export interface SaveToVaultButtonProps {
  /** 누를 때(그리고 저장됨 여부를 볼 때) 저장할 값을 만든다 */
  input: () => VaultCreateInput;
  /** light: 밝은 바탕, dark: 어두운 프롬프트 상자 안 */
  surface: "light" | "dark";
  /** long: "보관함에 저장", short: "저장" */
  label?: "long" | "short";
  /** 아이콘만 보이는 정사각 버튼(이름은 화면 읽기 프로그램에만 읽힌다) */
  iconOnly?: boolean;
  className?: string;
}

/** 비회원이 처음 저장할 때만 true. 안내를 보여 줬다고 기록한다. */
function takeFirstGuestNotice(): boolean {
  try {
    if (window.localStorage.getItem(GUEST_NOTICE_KEY) !== null) return false;
    window.localStorage.setItem(GUEST_NOTICE_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

function tone(surface: SaveToVaultButtonProps["surface"], saved: boolean): string {
  if (surface === "dark") return "border border-text-inverse/15 bg-text-inverse/[0.08] text-text-inverse hover:bg-text-inverse/15";
  return saved
    ? "border border-teal-weak bg-teal-weak text-teal-strong"
    : "border border-border-strong bg-bg-card text-text-primary hover:bg-bg-surface";
}

/** 보관함에 저장하는 버튼. 저장/저장됨 두 상태이고, 저장된 뒤에 누르면 그 항목으로 이동한다. */
export function SaveToVaultButton({ input, surface, label = "long", iconOnly = false, className }: SaveToVaultButtonProps) {
  const toast = useToast();
  const router = useRouter();
  const vault = useVault();
  const hydrated = useHydrated();
  const busy = useRef(false);

  const draft = input();
  const existing = hydrated && vault.ready && draft.sourceRef !== null ? vault.findBySource(draft.sourceType, draft.sourceRef) : null;
  const saved = existing !== null;

  async function onClick(): Promise<void> {
    if (existing) {
      router.push(`/me/prompts/${existing.id}`);
      return;
    }
    if (busy.current) return;
    busy.current = true;
    try {
      const res = await vault.create(input());
      if (!res.ok) {
        const message = res.code === "limit" ? (vault.mode === "guest" ? GUEST_LIMIT_MESSAGE : VAULT_MESSAGES.limit) : res.message;
        toast.show(message, res.code === "limit" ? { action: { label: SEE_IT, href: "/me/prompts" } } : undefined);
        return;
      }
      const { item, created } = res.data;
      if (!created) {
        router.push(`/me/prompts/${item.id}`);
        return;
      }
      const guest = vault.mode === "guest";
      toast.show(guest ? "이 브라우저에 저장했어요" : "보관함에 저장했어요", {
        action: { label: SEE_IT, href: `/me/prompts/${item.id}` },
        ...(guest && takeFirstGuestNotice() ? { detail: GUEST_FIRST_DETAIL } : {}),
      });
    } finally {
      busy.current = false;
    }
  }

  const text = saved ? "저장됨" : label === "long" ? "보관함에 저장" : "저장";
  const Icon = saved ? Check : BookmarkPlus;
  return (
    <button
      type="button"
      onClick={() => void onClick()}
      data-saved={saved ? "true" : "false"}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-control text-body-sm font-semibold transition-colors",
        iconOnly ? "size-11" : "px-4",
        tone(surface, saved),
        className,
      )}
    >
      <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
      <span className={cn(iconOnly && "sr-only")}>{text}</span>
    </button>
  );
}
