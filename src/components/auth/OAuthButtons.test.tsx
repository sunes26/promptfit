import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";

vi.mock("@/lib/supabase/env", () => ({
  readSupabaseEnv: () => ({ url: "https://example.supabase.co", publishableKey: "x".repeat(24) }),
}));
vi.mock("@/lib/supabase/client", () => ({ createSupabaseBrowserClient: () => ({ auth: {} }) }));

import { OAuthButtons, resetProviderSettingsCache } from "./OAuthButtons";

const settings = (external: Record<string, boolean>) =>
  Promise.resolve({ ok: true, json: () => Promise.resolve({ external }) } as Response);

beforeEach(() => resetProviderSettingsCache());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("OAuthButtons 공개 설정 요청", () => {
  it("StrictMode 이중 실행에도 settings는 한 번만 요청한다", async () => {
    const fetchMock = vi.fn(() => settings({ kakao: true, google: false }));
    vi.stubGlobal("fetch", fetchMock);
    render(
      <StrictMode>
        <OAuthButtons verb="계속하기" onError={() => undefined} />
      </StrictMode>,
    );
    await waitFor(() => expect(screen.getByRole("button", { name: /구글로 계속하기/ })).toBeDisabled());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("다른 곳에서 다시 마운트해도(로그인→가입) 캐시를 쓴다", async () => {
    const fetchMock = vi.fn(() => settings({ kakao: true, google: true }));
    vi.stubGlobal("fetch", fetchMock);
    const first = render(<OAuthButtons verb="계속하기" onError={() => undefined} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    first.unmount();
    render(<OAuthButtons verb="시작하기" onError={() => undefined} />);
    expect(screen.getByRole("button", { name: "카카오로 시작하기" })).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("꺼 둔 로그인 방법은 (준비 중)으로 막고, 켠 것은 누를 수 있다", async () => {
    vi.stubGlobal("fetch", vi.fn(() => settings({ kakao: false, google: true })));
    render(<OAuthButtons verb="계속하기" onError={() => undefined} />);
    await waitFor(() => expect(screen.getByRole("button", { name: /카카오로 계속하기/ })).toBeDisabled());
    expect(screen.getByText("(준비 중)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "구글로 계속하기" })).toBeEnabled();
  });

  it("실패는 캐시에 남지 않아 다음 마운트에서 다시 시도하고, 그동안 모두 눌러 볼 수 있다", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockImplementationOnce(() => settings({ kakao: false, google: true }));
    vi.stubGlobal("fetch", fetchMock);
    const first = render(<OAuthButtons verb="계속하기" onError={() => undefined} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByRole("button", { name: "카카오로 계속하기" })).toBeEnabled();
    first.unmount();

    render(<OAuthButtons verb="계속하기" onError={() => undefined} />);
    await waitFor(() => expect(screen.getByRole("button", { name: /카카오로 계속하기/ })).toBeDisabled());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("HTTP 오류(ok=false)도 캐시하지 않는다", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500, json: () => Promise.resolve({}) } as Response)
      .mockImplementationOnce(() => settings({ kakao: true, google: true }));
    vi.stubGlobal("fetch", fetchMock);
    const first = render(<OAuthButtons verb="계속하기" onError={() => undefined} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 0));
    first.unmount();
    render(<OAuthButtons verb="계속하기" onError={() => undefined} />);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
