import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  readEnv: vi.fn(),
  getSessionUser: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("@/lib/supabase/env", () => ({ readSupabaseEnv: mocks.readEnv }));
vi.mock("@/lib/board/action-context", () => ({ getSessionUser: mocks.getSessionUser }));
vi.mock("@/lib/site-settings-server", async () => {
  const { DEFAULT_SETTINGS } = await import("@/lib/site-settings");
  return { getSiteSettings: async () => DEFAULT_SETTINGS };
});
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/app/board/actions", () => ({ createPostAction: vi.fn() }));

import BoardWritePage from "./page";

beforeEach(() => {
  vi.clearAllMocks();
});

const ENV = { url: "https://x.supabase.co", publishableKey: "k".repeat(30) };

describe("/board/write 로그인 가드", () => {
  it("설정이 있고 로그인하지 않았으면 /login?next=/board/write 로 보낸다", async () => {
    mocks.readEnv.mockReturnValue(ENV);
    mocks.getSessionUser.mockResolvedValue(null);
    await expect(BoardWritePage()).rejects.toThrow("NEXT_REDIRECT:/login?next=/board/write");
  });

  it("로그인했으면 등록할 수 있는 폼을 보여 준다", async () => {
    mocks.readEnv.mockReturnValue(ENV);
    mocks.getSessionUser.mockResolvedValue({ id: "u1" });
    render(await BoardWritePage());
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "등록" })).toBeEnabled();
    expect(screen.queryByText(/글을 저장할 수 없어요/)).not.toBeInTheDocument();
  });

  it("설정이 없으면 가드 없이 폼만 보여 주고 등록은 막는다", async () => {
    mocks.readEnv.mockReturnValue(null);
    render(await BoardWritePage());
    expect(mocks.getSessionUser).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(screen.getByText(/글을 저장할 수 없어요/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "등록" })).toBeDisabled();
  });
});
