"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

/** 사이드바 하단 '로그아웃'. 브라우저 세션을 끊고 사이트 첫 화면으로 보낸다. */
export function AdminLogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onClick(): Promise<void> {
    setBusy(true);
    try {
      const { createSupabaseBrowserClient } = await import("@/lib/supabase/client");
      await createSupabaseBrowserClient().auth.signOut();
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className="text-caption text-text-inverse/70 underline-offset-2 hover:text-text-inverse hover:underline disabled:opacity-60"
    >
      {busy ? "로그아웃 중…" : "로그아웃"}
    </button>
  );
}
