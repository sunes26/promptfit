"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useAccount, type UseAccountResult } from "@/lib/me/useAccount";

const AccountContext = createContext<UseAccountResult | null>(null);

/** /me 아래 화면이 같은 계정 정보를 한 번만 읽어 나눠 쓰게 한다. */
export function AccountProvider({ children }: { children: ReactNode }) {
  const value = useAccount();
  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}

export function useMeAccount(): UseAccountResult {
  const value = useContext(AccountContext);
  if (!value) throw new Error("useMeAccount는 AccountProvider 안에서만 쓸 수 있어요.");
  return value;
}
