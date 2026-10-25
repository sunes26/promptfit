import Link from "next/link";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/Button";

export interface CourseRow {
  order: number;
  title: string;
  minutes: number;
  quizCount: number;
  href: string;
}

interface Props {
  rows: readonly CourseRow[];
  total: number;
  summary: string;
  meta: string;
}

export function CourseSection({ rows, total, summary, meta }: Props) {
  return (
    <section aria-labelledby="course-title" className="border-t border-border-default py-12 md:py-16">
      <Container className="grid gap-8 md:grid-cols-[2fr_3fr] md:gap-14">
        <div>
          <h2 id="course-title" className="text-h2 font-bold">
            초급 코스
            <br />
            {total}강으로 기초 다지기
          </h2>
          <p className="mt-4 text-body-sm text-text-secondary">{summary}</p>
          <p className="mt-4 text-caption font-semibold">{meta}</p>
          <Button href="/courses/beginner" variant="secondary" className="mt-6">
            초급 코스 자세히 보기
          </Button>
        </div>
        <div>
          <table className="w-full text-left text-body-sm">
            <caption className="sr-only">초급 코스 앞 {rows.length}강</caption>
            <thead>
              <tr className="text-caption text-text-tertiary">
                <th scope="col" className="w-10 py-2 font-normal">
                  강
                </th>
                <th scope="col" className="py-2 font-normal">
                  제목
                </th>
                <th scope="col" className="w-14 py-2 font-normal">
                  시간
                </th>
                <th scope="col" className="w-16 py-2 font-normal">
                  퀴즈
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.order} className="border-t border-border-default">
                  <td className="py-3 text-text-secondary">{r.order}</td>
                  <td className="py-1">
                    <Link href={r.href} className="inline-flex min-h-11 items-center hover:text-accent">
                      {r.title}
                    </Link>
                  </td>
                  <td className="py-3 text-text-secondary">{r.minutes}분</td>
                  <td className="py-3 text-text-secondary">{r.quizCount}문항</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Link href="/courses/beginner" className="link mt-3 inline-flex min-h-11 items-center text-caption">
            전체 {total}강 보기
          </Link>
        </div>
      </Container>
    </section>
  );
}
