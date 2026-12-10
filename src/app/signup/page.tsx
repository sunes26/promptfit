import type { Metadata } from "next";
import { ClosedNotice, SIGNUP_CLOSED } from "@/components/site/ClosedNotice";
import { getSiteSettings } from "@/lib/site-settings-server";
import { SignupForm } from "@/components/auth/SignupForm";
import { Container } from "@/components/layout/Container";

export const metadata: Metadata = {
  title: "회원가입",
  description: "카카오·구글 계정이나 이메일로 프롬핏에 가입해요. 가입하지 않아도 강의와 가이드는 모두 볼 수 있어요.",
  alternates: { canonical: "/signup" },
  robots: { index: false, follow: false },
};

export default async function SignupPage() {
  const { features } = await getSiteSettings();
  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[368px]">
        <h1 className="mb-6 text-h1 font-bold text-text-primary">회원가입</h1>
        {features.signup ? <SignupForm /> : <ClosedNotice {...SIGNUP_CLOSED} />}
      </div>
    </Container>
  );
}
