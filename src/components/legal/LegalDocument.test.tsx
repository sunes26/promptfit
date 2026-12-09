import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LegalDocument } from "./LegalDocument";
import { PRIVACY } from "@/content-legal/privacy";
import { TERMS } from "@/content-legal/terms";
import { LEGAL_CONTACT_EMAIL } from "@/content-legal/types";

vi.mock("./LegalToc", () => ({ LegalToc: () => null }));

describe("법적 문서의 문의 이메일", () => {
  it("개인정보처리방침 문의 항목에 mailto 링크와 기존 문의하기 안내가 함께 있다", () => {
    const { container } = render(<LegalDocument document={PRIVACY} />);
    const section = container.querySelector("#contact")?.parentElement;
    const link = section?.querySelector(`a[href="mailto:${LEGAL_CONTACT_EMAIL}"]`);
    expect(link?.textContent).toBe(LEGAL_CONTACT_EMAIL);
    expect(section?.textContent).toContain("/contact");
    expect(section?.textContent).toContain("'개인정보' 종류");
  });

  it("이용약관에도 같은 mailto 링크가 있고 자리표시 문구는 남지 않는다", () => {
    const { container } = render(<LegalDocument document={TERMS} numbering="article" />);
    expect(container.querySelector(`a[href="mailto:${LEGAL_CONTACT_EMAIL}"]`)).not.toBeNull();
    expect(JSON.stringify(PRIVACY) + JSON.stringify(TERMS)).not.toMatch(/확정 후/);
  });

  it("개정 이력 버전·시행일은 그대로(v2)", () => {
    expect(PRIVACY.version).toBe("v2 · 시행 2026-12-16 (공고 2026-12-09)");
  });
});
