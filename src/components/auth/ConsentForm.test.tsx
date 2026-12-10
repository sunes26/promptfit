import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const replace = vi.fn();
const refresh = vi.fn();
const rpc = vi.fn();
const signOut = vi.fn();

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh, push: vi.fn() }) }));
vi.mock("@/lib/supabase/client", () => ({ createSupabaseBrowserClient: () => ({ rpc, auth: { signOut } }) }));

import { ConsentForm } from "./ConsentForm";

beforeEach(() => {
  replace.mockReset();
  refresh.mockReset();
  rpc.mockReset().mockResolvedValue({ error: null });
  signOut.mockReset().mockResolvedValue({ error: null });
});
afterEach(cleanup);

const submit = () => screen.getByRole("button", { name: "동의하고 시작하기" });

describe("ConsentForm", () => {
  it("필수 3개를 모두 체크하기 전에는 시작할 수 없다", () => {
    render(<ConsentForm next="/board" />);
    expect(submit()).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /만 14세 이상/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /이용약관 동의/ }));
    expect(submit()).toBeDisabled();
    fireEvent.click(screen.getByRole("checkbox", { name: /개인정보 수집/ }));
    expect(submit()).toBeEnabled();
  });

  it("전체 동의로 모두 체크하고, 제출하면 record_consent 를 부른 뒤 next 로 간다", async () => {
    render(<ConsentForm next="/board/write" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "전체 동의" }));
    fireEvent.click(submit());
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/board/write"));
    expect(rpc).toHaveBeenCalledWith("record_consent", {
      p_over14: true,
      p_terms: true,
      p_privacy: true,
      p_marketing: true,
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("마케팅을 체크하지 않으면 false 로 보낸다", async () => {
    render(<ConsentForm next="/" />);
    for (const name of [/만 14세 이상/, /이용약관 동의/, /개인정보 수집/]) {
      fireEvent.click(screen.getByRole("checkbox", { name }));
    }
    fireEvent.click(submit());
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    expect(rpc.mock.calls[0]?.[1]).toMatchObject({ p_marketing: false });
  });

  it("저장에 실패하면 한국어 오류를 보여 주고 이동하지 않는다", async () => {
    rpc.mockResolvedValue({ error: { message: "boom" } });
    render(<ConsentForm next="/" />);
    fireEvent.click(screen.getByRole("checkbox", { name: "전체 동의" }));
    fireEvent.click(submit());
    expect(await screen.findByText(/동의를 저장하지 못했어요/)).toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it("취소하면 로그아웃하고 홈으로 간다", async () => {
    render(<ConsentForm next="/board" />);
    fireEvent.click(screen.getByRole("button", { name: "취소하고 나가기" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
    expect(signOut).toHaveBeenCalledTimes(1);
    expect(rpc).not.toHaveBeenCalled();
  });
});
