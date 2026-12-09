import { Breadcrumb } from "@/components/ui/Breadcrumb";

const CRUMBS = [{ label: "홈", href: "/" }, { label: "게시판", href: "/board" }, { label: "글쓰기" }];

export function WritePageHead() {
  return (
    <header className="pb-2">
      <Breadcrumb items={CRUMBS} />
      <h1 className="mt-2 text-[1.75rem] font-bold leading-[1.3] tracking-[-0.02em] text-text-primary md:text-[1.75rem]">
        글쓰기
      </h1>
    </header>
  );
}
