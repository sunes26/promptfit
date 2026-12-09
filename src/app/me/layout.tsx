import type { ReactNode } from "react";
import { Container } from "@/components/layout/Container";
import { MeShell } from "@/components/me/MeShell";

/** 내 학습·활동·설정이 같은 머리글(프로필·요약·탭)을 나눠 쓴다. 정적 껍데기이고 계정 정보는 브라우저에서 채운다. */
export default function MeLayout({ children }: { children: ReactNode }) {
  return (
    <Container className="pb-16 pt-3 md:pb-[72px] md:pt-7">
      <MeShell>{children}</MeShell>
    </Container>
  );
}
