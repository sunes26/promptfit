import type { Metadata } from "next";
import { ResetRequestForm } from "@/components/auth/ResetRequestForm";
import { Container } from "@/components/layout/Container";

export const metadata: Metadata = {
  title: "비밀번호 다시 만들기",
  description: "가입한 이메일로 비밀번호를 다시 만드는 링크를 받아요.",
  alternates: { canonical: "/login/reset" },
  robots: { index: false, follow: false },
};

export default function ResetRequestPage() {
  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[368px]">
        <ResetRequestForm />
      </div>
    </Container>
  );
}
