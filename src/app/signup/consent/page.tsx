import type { Metadata } from "next";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { ConsentForm } from "@/components/auth/ConsentForm";
import { Container } from "@/components/layout/Container";
import { safeNextPath } from "@/lib/auth/rules";
import { resolveAnonymousClient } from "@/lib/board/action-context";
import { loginHref } from "@/lib/board/login-href";
import { reportError } from "@/lib/monitoring";

export const metadata: Metadata = {
  title: "가입 동의",
  description: "카카오·구글 로그인을 마친 뒤, 이용 동의를 확인하고 가입을 마무리해요.",
  alternates: { canonical: "/signup/consent" },
  robots: { index: false, follow: false },
};

/** 로그인 여부(쿠키)를 읽어 요청마다 그리므로 막혀도 되는 경로로 둔다. */
export const instant = false;

/** 로그인은 했지만 동의 기록이 없는 계정(카카오·구글 첫 로그인)이 동의하고 가입을 마치는 곳. */
export default async function SignupConsentPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  await io();
  const raw = (await searchParams).next;
  const next = safeNextPath(Array.isArray(raw) ? raw[0] : raw);

  const supabase = await resolveAnonymousClient();
  if (supabase) {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) redirect(loginHref(`/signup/consent?next=${encodeURIComponent(next)}`));
    const status = await supabase.rpc("my_consent_status");
    if (status.error) reportError(status.error, { where: "signup/consent" });
    else if (status.data === true) redirect(next);
  }

  return (
    <Container className="pb-20 pt-12 md:pt-20">
      <div className="mx-auto w-full max-w-[368px]">
        <h1 className="mb-3 text-h1 font-bold text-text-primary">가입을 마무리해 주세요</h1>
        <p className="mb-6 text-body text-text-secondary">
          카카오·구글 로그인은 끝났어요. 아래 내용에 동의하면 가입이 완료돼요.
        </p>
        <ConsentForm next={next} />
      </div>
    </Container>
  );
}
