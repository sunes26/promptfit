import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";
import { Container } from "@/components/layout/Container";

export const metadata: Metadata = {
  title: "로그인",
  description: "카카오·구글 계정이나 이메일로 프롬핏에 로그인해요.",
  alternates: { canonical: "/login" },
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[368px]">
        <h1 className="mb-6 text-h1 font-bold text-text-primary">로그인</h1>
        <LoginForm />
      </div>
    </Container>
  );
}
