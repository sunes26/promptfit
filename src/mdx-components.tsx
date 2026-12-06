import Link from "next/link";
import type { MDXComponents } from "mdx/types";
import type { ComponentPropsWithoutRef } from "react";
import { Callout } from "@/components/content/Callout";
import { Chat, ChatDemo } from "@/components/content/ChatDemo";
import { Step, Steps } from "@/components/content/Steps";
import { Concept, Example, Practice } from "@/components/learn/LessonSections";
import { Figure } from "@/components/content/Figure";
import { PromptBlock } from "@/components/content/PromptBlock";
import { asPromptParagraph } from "@/components/content/prompt-text";

function isExternal(href: string): boolean {
  return /^https?:\/\//.test(href);
}

function MdxLink({ href = "", children, ...rest }: ComponentPropsWithoutRef<"a">) {
  if (isExternal(href)) {
    return (
      <a {...rest} href={href} target="_blank" rel="noopener noreferrer" className="link">
        {children}
      </a>
    );
  }
  if (href.startsWith("/")) {
    return (
      <Link href={href} className="link">
        {children}
      </Link>
    );
  }
  return (
    <a {...rest} href={href} className="link">
      {children}
    </a>
  );
}

function MdxImage({ src, alt, width, height }: ComponentPropsWithoutRef<"img">) {
  if (typeof src !== "string") return null;
  return (
    <Figure
      src={src}
      alt={alt ?? ""}
      width={Number(width) || 720}
      height={Number(height) || 405}
      caption={undefined}
    />
  );
}

const components: MDXComponents = {
  h2: (props) => (
    <h2
      {...props}
      className="mb-4 mt-12 scroll-mt-24 text-h3 font-bold text-text-primary first:mt-0 md:mb-[22px] md:text-[24px] md:leading-[1.3]"
    />
  ),
  h3: (props) => <h3 {...props} className="mb-3 mt-9 scroll-mt-24 text-h4 font-bold text-text-primary" />,
  p: asPromptParagraph((props: ComponentPropsWithoutRef<"p">) => (
    <p {...props} className="my-4 text-body text-text-primary md:text-body-lg" />
  )),
  ul: (props) => (
    <ul {...props} className="my-4 list-disc space-y-2 pl-6 text-body marker:text-accent md:text-body-lg" />
  ),
  ol: (props) => (
    <ol
      {...props}
      className="my-4 list-decimal space-y-2 pl-6 text-body marker:font-bold marker:text-accent-strong md:text-body-lg"
    />
  ),
  li: (props) => <li {...props} className="pl-1" />,
  a: MdxLink,
  strong: (props) => <strong {...props} className="font-semibold" />,
  mark: (props) => <mark {...props} className="hl" />,
  hr: (props) => <hr {...props} className="my-10 border-0 border-t border-border-default" />,
  blockquote: (props) => (
    <blockquote
      {...props}
      className="my-6 border-l-4 border-border-strong pl-5 text-body text-text-secondary [&>p]:my-2"
    />
  ),
  code: (props) => (
    <code
      {...props}
      className="rounded-control bg-bg-surface px-1.5 py-0.5 font-mono text-body-sm [pre_&]:bg-transparent [pre_&]:p-0"
    />
  ),
  pre: (props) => (
    <pre
      {...props}
      className="my-6 overflow-x-auto rounded-card border border-border-default bg-bg-surface p-4 text-body-sm"
    />
  ),
  table: (props) => (
    <div className="my-6 overflow-x-auto rounded-card border border-border-default bg-bg-card">
      <table {...props} className="w-full border-collapse text-body-sm" />
    </div>
  ),
  thead: (props) => <thead {...props} className="bg-bg-surface" />,
  th: (props) => (
    <th
      {...props}
      className="border-b border-r border-border-default px-4 py-3 text-left font-bold last:border-r-0"
    />
  ),
  td: (props) => (
    <td
      {...props}
      className="border-b border-r border-border-default px-4 py-3 align-top last:border-r-0 [tr:last-child_&]:border-b-0"
    />
  ),
  img: MdxImage,
  PromptBlock,
  Callout,
  Figure,
  ChatDemo,
  Chat,
  Steps,
  Step,
  Concept,
  Example,
  Practice,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
