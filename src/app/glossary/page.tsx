import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { lessonLabel } from "@/components/learn/lesson-label";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { getCourse, getLessons } from "@/lib/content";
import { getGlossaryTerms, getGlossaryVerifiedAt } from "@/lib/content/glossary";
import { absoluteUrl, breadcrumbJsonLd, JsonLd } from "@/lib/seo/jsonld";
import { pageOpenGraph } from "@/lib/seo/open-graph";

const TITLE = "AI 용어 풀이";
const DESCRIPTION =
  "프롬프트, 환각, 토큰처럼 AI 강의에서 만나는 말을 쉬운 말로 먼저 풀고 전문 용어를 뒤에 붙여 알려 드려요.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/glossary" },
  ...pageOpenGraph({ path: "/glossary", title: TITLE, description: DESCRIPTION }),
};

interface FirstLessonLink {
  href: string;
  text: string;
}

/** 처음 나오는 강의 링크. 원고가 아직 없는 강이면 undefined(링크 없이 풀이만 보인다). */
function firstLessonLinks(): Map<string, FirstLessonLink> {
  const links = new Map<string, FirstLessonLink>();
  for (const lesson of getLessons()) {
    const course = getCourse(lesson.course);
    if (!course) continue;
    const link = { href: `/courses/${lesson.course}/${lesson.slug}`, text: `${course.level} ${lessonLabel(lesson)} · ${lesson.title}` };
    links.set(lesson.id, link);
    for (const legacy of lesson.legacyIds) if (!links.has(legacy)) links.set(legacy, link);
  }
  return links;
}

export default function GlossaryPage() {
  const terms = getGlossaryTerms();
  const links = firstLessonLinks();

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "홈", path: "/" },
            { name: TITLE, path: "/glossary" },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "DefinedTermSet",
            name: TITLE,
            inLanguage: "ko",
            hasDefinedTerm: terms.map((t) => ({
              "@type": "DefinedTerm",
              name: t.term,
              alternateName: t.plain,
              description: t.body,
              url: absoluteUrl(`/glossary#${t.id}`),
            })),
          },
        ]}
      />
      <Container className="py-8 md:py-12">
        <Breadcrumb items={[{ label: "홈", href: "/" }, { label: TITLE }]} />
        <div className="mt-8 max-w-[760px]">
          <h1 className="text-h2 font-bold text-text-primary md:text-h1">{TITLE}</h1>
          <p className="mt-3 text-body-lg text-text-secondary">
            쉬운 말을 먼저 쓰고, 전문 용어는 뒤에 붙였어요. 강의에서 점선이 그어진 말을 누르면 같은 풀이를 볼 수 있어요.
          </p>
          <p className="mt-1 text-caption text-text-secondary">마지막 점검 {getGlossaryVerifiedAt()}</p>
          <dl className="mt-10 flex flex-col gap-4">
            {terms.map((t) => {
              const link = links.get(t.firstLesson);
              return (
                <div
                  key={t.id}
                  id={t.id}
                  className="scroll-mt-24 rounded-card border border-border-default bg-bg-card px-5 py-5"
                >
                  <dt className="text-body-lg font-bold text-text-primary">
                    {t.plain}
                    <span className="ml-2 text-body-sm font-medium text-teal-strong">{t.term}</span>
                  </dt>
                  <dd className="m-0 mt-2 text-body leading-[1.7] text-text-primary">{t.body}</dd>
                  {link ? (
                    <dd className="m-0 mt-3 text-body-sm text-text-secondary">
                      처음 나오는 곳:{" "}
                      <Link href={link.href} className="link">
                        {link.text}
                      </Link>
                    </dd>
                  ) : null}
                </div>
              );
            })}
          </dl>
        </div>
      </Container>
    </>
  );
}
