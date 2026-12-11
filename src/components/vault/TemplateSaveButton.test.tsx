import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast";
import { vaultStore } from "@/lib/vault/vault-store";
import { TemplateSaveButton } from "./TemplateSaveButton";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/" }));
vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));
vi.mock("@/app/me/prompts/actions", () => ({
  listVaultAction: vi.fn(),
  createVaultItemAction: vi.fn(),
  updateVaultItemAction: vi.fn(),
  deleteVaultItemAction: vi.fn(),
}));

const variables = [
  { key: "who", label: "받는 사람" },
  { key: "when", label: "날짜" },
];

beforeEach(() => {
  window.localStorage.clear();
  vaultStore.resetForTest();
});
afterEach(cleanup);

describe("TemplateSaveButton", () => {
  it("템플릿 원문과 입력한 빈칸 값을 보관함 항목으로 저장한다", async () => {
    render(
      <ToastProvider>
        <TemplateSaveButton
          promptId="p-1"
          slug="apology"
          title="사과 메일"
          template="{{who}}께 보낼 메일. {{when}}"
          variables={variables}
          values={{ who: "박 팀장님" }}
          surface="light"
        />
      </ToastProvider>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    const [saved] = JSON.parse(window.localStorage.getItem("promptfit:vault:v1") ?? "[]");
    expect(saved).toMatchObject({
      title: "사과 메일",
      body: "[받는 사람]께 보낼 메일. [날짜]",
      originalBody: "[받는 사람]께 보낼 메일. [날짜]",
      sourceType: "template",
      sourceRef: "p-1",
      sourceHref: "/prompts/apology",
      blankValues: { "받는 사람": "박 팀장님" },
    });
  });

  it("값이 없으면 빈칸 값 없이 저장한다", async () => {
    render(
      <ToastProvider>
        <TemplateSaveButton promptId="p-2" slug="x" title="x" template="{{who}}" variables={variables} surface="light" />
      </ToastProvider>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    const [saved] = JSON.parse(window.localStorage.getItem("promptfit:vault:v1") ?? "[]");
    expect(saved.blankValues).toEqual({});
  });
});
