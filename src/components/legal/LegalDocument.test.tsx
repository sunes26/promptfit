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

  it("버전·시행일은 v2 시행일(2026-12-17) 뒤의 v3(2026-12-18)", () => {
    expect(PRIVACY.version).toBe("v3 · 시행 2026-12-18 (공고 2026-12-10)");
  });

  it("알림 메일 발송 업체(Resend)가 위탁·국외 이전 표에 있고 '예정' 자리표시가 없다", () => {
    const { container } = render(<LegalDocument document={PRIVACY} />);
    const text = container.querySelector("#processors")?.parentElement?.textContent ?? "";
    expect(text).toContain("Plus Five Five, Inc. (Resend)");
    expect(text).not.toContain("메일 발송 서비스(예정)");
    expect(container.querySelector("#retention")?.parentElement?.textContent).toContain("알림 메일 발송 기록");
  });

  it("보관 기간 표에 운영자 권한 변경 이력이 있고 자동 파기가 현행화되어 있다", () => {
    const { container } = render(<LegalDocument document={PRIVACY} />);
    const text = container.querySelector("#retention")?.parentElement?.textContent ?? "";
    expect(text).toContain("운영자 권한 변경 이력");
    expect(text).toContain("매일 1회 자동으로 파기");
    expect(text).not.toContain("준비 중");
    expect(container.querySelector("#history")?.parentElement?.textContent).toContain("보관 항목 보완");
  });

  it("보호책임자·국외 이전 내역·권익침해 구제방법 절이 있다", () => {
    const { container } = render(<LegalDocument document={PRIVACY} />);
    const text = (id: string) => container.querySelector(`#${id}`)?.parentElement?.textContent ?? "";
    expect(text("officer")).toContain("개인정보 보호책임자");
    expect(text("officer")).toContain(LEGAL_CONTACT_EMAIL);
    for (const k of ["이전 국가", "이전 일시와 방법", "받는 자의 연락처", "보유·이용 기간", "거부 방법과 결과"]) {
      expect(text("processors")).toContain(k);
    }
    for (const k of ["1833-6972", "privacy.kisa.or.kr", "국번 없이 1301", "ecrm.police.go.kr"]) {
      expect(text("remedy")).toContain(k);
    }
  });
});
