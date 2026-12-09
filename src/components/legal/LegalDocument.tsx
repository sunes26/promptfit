import type { LegalBlock, LegalDocumentData } from "@/content-legal/types";
import { Container } from "@/components/layout/Container";
import { LegalToc } from "./LegalToc";

function Block({ block }: { readonly block: LegalBlock }) {
  if (block.type === "p") {
    return <p className="mt-4 text-body leading-[1.85] text-text-primary">{block.text}</p>;
  }
  if (block.type === "contact") {
    return (
      <p className="mt-4 text-body leading-[1.85] text-text-primary">
        {block.label}{" "}
        <a href={`mailto:${block.email}`} className="link font-semibold">
          {block.email}
        </a>
      </p>
    );
  }
  if (block.type === "ul") {
    return (
      <ul className="mt-4 list-disc space-y-1 pl-6 text-body leading-[1.85] text-text-primary">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <div
      className="mt-4 overflow-x-auto rounded-card border border-border-default"
      role="region"
      aria-label={block.caption}
      tabIndex={0}
    >
      <table className="w-full min-w-[560px] border-collapse text-left text-body-sm">
        <caption className="sr-only">{block.caption}</caption>
        <thead className="bg-bg-surface">
          <tr>
            {block.head.map((cell) => (
              <th key={cell} scope="col" className="border-b border-border-default px-4 py-3 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row[0]} className="border-b border-border-default last:border-b-0">
              {row.map((cell, index) => (
                <td
                  key={`${row[0]}-${block.head[index]}`}
                  className={index === 0 ? "px-4 py-3 align-top font-medium" : "px-4 py-3 align-top text-text-secondary"}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export type LegalNumbering = "article" | "none";

interface LegalDocumentProps {
  readonly document: LegalDocumentData;
  /** article=제N조(이용약관), none=번호 없이(개인정보처리방침 시안 34:206) */
  readonly numbering?: LegalNumbering;
}

function headingOf(title: string, index: number, numbering: LegalNumbering): string {
  return numbering === "article" ? `제${index + 1}조 ${title}` : title;
}

/** 개인정보처리방침·이용약관이 함께 쓰는 문서 레이아웃(시안 34:137). 서버 컴포넌트. */
export function LegalDocument({ document, numbering = "none" }: LegalDocumentProps) {
  const toc = document.sections.map((section, index) => ({
    id: section.id,
    label: headingOf(section.title, index, numbering),
  }));
  return (
    <Container className="pb-16 pt-7 md:pb-[72px]">
      <div className="flex items-start gap-16">
        <article className="min-w-0 max-w-prose flex-1">
          <header>
            <h1 className="text-h2 font-bold md:text-h1">{document.title}</h1>
            <p className="mt-4 text-caption text-text-tertiary">{document.version}</p>
            <p className="mt-5 text-body leading-[1.85] text-text-secondary">{document.intro}</p>
          </header>

          <details className="mt-6 rounded-card border border-border-default bg-bg-surface px-5 py-3 lg:hidden">
            <summary className="flex min-h-11 cursor-pointer items-center text-body-sm font-bold">목차</summary>
            <ol className="pb-2">
              {toc.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`} className="link inline-flex min-h-11 items-center text-body-sm">
                    {item.label}
                  </a>
                </li>
              ))}
            </ol>
          </details>

          <div className="mt-8 space-y-8">
            {document.sections.map((section, index) => (
              <section key={section.id} aria-labelledby={section.id}>
                <h2 id={section.id} className="text-h3 font-bold leading-[1.3] md:text-[1.375rem]">
                  {toc[index]?.label ?? section.title}
                </h2>
                {section.blocks.map((block, blockIndex) => (
                  <Block key={`${section.id}-${blockIndex}`} block={block} />
                ))}
              </section>
            ))}
          </div>
        </article>

        <aside className="sticky top-[100px] hidden w-60 shrink-0 lg:block xl:ml-auto">
          <LegalToc sections={toc} />
        </aside>
      </div>
    </Container>
  );
}
