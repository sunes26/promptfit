import type { Metadata } from "next";
import { Container } from "@/components/layout/Container";
import { DiagnosticForm } from "@/components/learn/DiagnosticForm";
import { getPublicDiagnostic } from "@/lib/content/diagnostic.server";
import { breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "내 수준 알아보기";
const DESCRIPTION =
  "5문항으로 AI 초급 코스의 어느 강부터 시작하면 좋을지 알아봐요. 점수를 매기지 않고 추천 시작 강만 알려 줘요. 로그인 없이 2분이면 돼요.";
const PATH = "/courses/diagnostic";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  ...pageOpenGraph({ path: PATH, title: TITLE, description: DESCRIPTION }),
};

export default function DiagnosticPage() {
  const { questions } = getPublicDiagnostic();
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "홈", path: "/" },
          { name: "학습 코스", path: "/courses" },
          { name: TITLE, path: PATH },
        ])}
      />
      <Container className="pb-16 pt-5 md:pb-[72px]">
        <header className="flex max-w-[700px] flex-col gap-3 pb-7">
          <p className="text-body-sm font-bold text-teal-strong">레벨 진단</p>
          <h1 className="text-h2 font-bold text-text-primary md:text-h1">{TITLE}</h1>
          <p className="text-body text-text-secondary">
            시험이 아니에요. 점수를 매기지 않고, 어느 강부터 시작하면 좋을지만 알려 드려요. 5문항이고 약 2분 걸려요.
            모르면 &quot;잘 모르겠어요&quot;를 골라도 돼요. 로그인은 필요 없고, 결과는 이 기기에만 저장돼요.
          </p>
        </header>
        <div className="max-w-[700px]">
          <DiagnosticForm questions={questions} />
        </div>
      </Container>
    </>
  );
}
