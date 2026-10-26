import type { LegalBlock, LegalDocumentData } from "@/content-legal/types";
import { LEGAL_VERSION } from "@/content-legal/types";

interface LegalDocumentProps {
  readonly document: LegalDocumentData;
}

function Block({ block }: { readonly block: LegalBlock }) {
  if (block.type === "p") {
    return <p className="mt-3 text-text-secondary">{block.text}</p>;
  }
  if (block.type === "ul") {
    return (
      <ul className="mt-3 list-disc space-y-1 pl-6 text-text-secondary">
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

/** 개인정보처리방침·이용약관이 함께 쓰는 문서 레이아웃. 서버 컴포넌트. */
export function LegalDocument({ document }: LegalDocumentProps) {
  return (
    <div className="mx-auto w-full max-w-prose px-4 py-10 sm:px-6 sm:py-16">
      <article>
        <header className="border-b border-border-default pb-8">
          <h1 className="text-h2 font-bold text-text-primary sm:text-h1">{document.title}</h1>
          <p className="mt-3 text-caption text-text-tertiary">{LEGAL_VERSION}</p>
          <p className="mt-5 text-body text-text-secondary">{document.intro}</p>
        </header>

        <nav aria-label="목차" className="mt-8 rounded-card border border-border-default bg-bg-surface px-5 py-4">
          <h2 className="text-body font-semibold">목차</h2>
          <ol className="mt-2 list-decimal pl-6">
            {document.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="link inline-flex min-h-11 items-center">
                  {section.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className="mt-10 space-y-10">
          {document.sections.map((section, index) => (
            <section key={section.id} aria-labelledby={section.id}>
              <h2 id={section.id} className="text-h4 font-semibold text-text-primary">
                {index + 1}. {section.title}
              </h2>
              {section.blocks.map((block, blockIndex) => (
                <Block key={`${section.id}-${blockIndex}`} block={block} />
              ))}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
