"use client";

import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/Switch";
import {
  DEFAULT_PREFS,
  NOTIFICATION_ITEMS,
  consentResultLine,
  toPrefs,
  withPref,
  type NotificationKey,
  type NotificationPrefs,
} from "@/lib/me/notifications";
import { loadBrowserClient } from "@/lib/me/useAccount";

type Load = { status: "loading" } | { status: "unavailable" } | { status: "ready"; prefs: NotificationPrefs };

/** 알림 설정. 켜고 끄는 즉시 저장하고, 저장에 실패하면 되돌린다. */
export function NotificationsCard({ userId }: { userId: string }) {
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<NotificationKey | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadBrowserClient()
      // 알림 설정은 본인만 읽도록 함수로 연다(0027).
      .then((supabase) => supabase.rpc("my_profile_settings"))
      .then(({ data, error: e }) => {
        if (cancelled) return;
        const row = Array.isArray(data) ? data[0] : null;
        setLoad(e ? { status: "unavailable" } : { status: "ready", prefs: toPrefs(row as Parameters<typeof toPrefs>[0]) });
      })
      .catch(() => !cancelled && setLoad({ status: "unavailable" }));
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const toggle = async (key: NotificationKey, column: string, title: string, next: boolean): Promise<void> => {
    if (load.status !== "ready") return;
    const before = load.prefs;
    setLoad({ status: "ready", prefs: withPref(before, key, next) });
    setBusyKey(key);
    setError(null);
    setSaved(null);
    try {
      const supabase = await loadBrowserClient();
      const { error: e } = await supabase.from("profiles").update({ [column]: next }).eq("id", userId);
      if (e) throw e;
      setSaved(consentResultLine(key, title, next));
    } catch {
      setLoad({ status: "ready", prefs: before });
      setError("설정을 저장하지 못했어요. 잠시 뒤에 다시 시도해 주세요.");
    } finally {
      setBusyKey(null);
    }
  };

  const prefs = load.status === "ready" ? load.prefs : DEFAULT_PREFS;
  return (
    <section aria-labelledby="settings-notifications" className="rounded-card border border-border-default bg-bg-card p-5 md:p-6">
      <div className="mb-2 flex items-center gap-2">
        <h2 id="settings-notifications" className="text-h3 font-bold text-text-primary">
          알림
        </h2>
        <span className="rounded-full bg-accent-weak px-2 py-0.5 text-caption font-bold text-accent-strong">발송 준비 중</span>
      </div>
      <p className="mb-1 text-body-sm text-text-secondary">
        받을 알림을 미리 골라 두세요. 발송이 시작되면 이 설정대로 보내 드려요.
      </p>
      {load.status === "unavailable" ? (
        <p className="py-3 text-body-sm text-text-secondary">알림 설정은 곧 열려요. 조금만 기다려 주세요.</p>
      ) : (
        <ul aria-busy={load.status === "loading"}>
          {NOTIFICATION_ITEMS.map((item) => (
            <li
              key={item.key}
              className="flex items-center justify-between gap-4 border-b border-border-default py-3 last:border-b-0"
            >
              <div className="min-w-0">
                <p className="text-body-sm font-bold text-text-primary">{item.title}</p>
                <p className="mt-0.5 text-caption text-text-secondary">{item.description}</p>
              </div>
              <Switch
                label={item.title}
                checked={prefs[item.key]}
                disabled={load.status !== "ready" || busyKey === item.key}
                onChange={(next) => void toggle(item.key, item.column, item.title, next)}
              />
            </li>
          ))}
        </ul>
      )}
      <p role="status" className="min-h-5 pt-2 text-caption font-medium text-text-primary">
        {saved ?? ""}
      </p>
      <p role="alert" className="text-caption text-pen-red">
        {error ?? ""}
      </p>
      <p className="pt-2 text-caption text-text-secondary">메일 수신 동의는 여기서 언제든 철회할 수 있어요.</p>
    </section>
  );
}
