"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/monitoring";

const buttonStyle = {
  display: "inline-flex",
  alignItems: "center",
  minHeight: 48,
  padding: "0 24px",
  borderRadius: 12,
  fontSize: 15,
  fontWeight: 700,
  textDecoration: "none",
  cursor: "pointer",
} as const;

/** 루트 레이아웃 자체가 실패했을 때의 마지막 화면. 전역 스타일이 없으므로 인라인 스타일만 쓴다. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportError(error, { where: "app/global-error" });
  }, [error]);

  return (
    <html lang="ko">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", color: "#111827" }}>
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            textAlign: "center",
          }}
        >
          <title>잠시 문제가 생겼어요 | 프롬핏</title>
          <h1 style={{ fontSize: 24, margin: 0 }}>잠시 문제가 생겼어요</h1>
          <p style={{ marginTop: 16, lineHeight: 1.7, color: "#4b5563" }}>
            화면을 불러오지 못했어요. 잠시 뒤에 다시 시도해 보세요.
          </p>
          <div style={{ marginTop: 24, display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => retry()}
              style={{ ...buttonStyle, border: "1px solid transparent", background: "#2563eb", color: "#fff" }}
            >
              다시 시도
            </button>
            {/* 루트 레이아웃이 깨진 상태라 클라이언트 라우터 대신 전체 새로고침으로 이동한다. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a href="/" style={{ ...buttonStyle, border: "1px solid #d1d5db", background: "#fff", color: "#111827" }}>
              홈으로 가기
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
