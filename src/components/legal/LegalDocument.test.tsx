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

  it("버전·시행일은 v4(2026-12-18, 공고 2026-12-10 — 7일 사전 공지)", () => {
    expect(PRIVACY.version).toBe("v4 · 시행 2026-12-18 (공고 2026-12-10)");
  });

  it("v4: 게시판 이미지·학습 기록·비회원 구독이 수집·보관·위탁 표와 이력에 모두 있다", () => {
    const { container } = render(<LegalDocument document={PRIVACY} />);
    const text = (id: string) => container.querySelector(`#${id}`)?.parentElement?.textContent ?? "";
    for (const k of ["학습 기록", "뉴스 브리핑 구독(비회원)", "글에 올린 이미지 파일"]) expect(text("items")).toContain(k);
    for (const k of ["게시판 첨부 이미지", "학습 기록", "비회원 뉴스 브리핑 구독 정보"]) expect(text("retention")).toContain(k);
    for (const k of ["첨부 이미지", "학습 기록", "비회원 구독 이메일"]) expect(text("processors")).toContain(k);
    expect(text("board")).toContain("EXIF");
    expect(text("newsletter")).toContain("7일");
    expect(text("newsletter")).toContain("탈퇴해도 비회원 구독은 그대로 남으며");
    expect(text("history")).toContain("v4");
    expect(text("scope")).not.toContain("학습 진도, 북마크, 이용자가 고른 AI 도구 같은 선택값은 이 기기의 브라우저 저장공간에만");
    expect(text("items")).not.toContain("처음에는 모두 꺼짐");
    expect(text("inbox")).not.toContain("데이터베이스에는 저장하지 않습니다");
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
