import type { Metadata } from "next";
import { NewPasswordForm } from "@/components/auth/NewPasswordForm";
import { Container } from "@/components/layout/Container";

export const metadata: Metadata = {
  title: "새 비밀번호 정하기",
  description: "재설정 링크로 돌아와 새 비밀번호를 정해요.",
  alternates: { canonical: "/login/reset/new" },
  robots: { index: false, follow: false },
};

export default function NewPasswordPage() {
  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[368px]">
        <NewPasswordForm />
      </div>
    </Container>
  );
}
