import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { boardPostPath } from "@/lib/board/constants";

interface EditPageHeadProps {
  postId: number;
}

export function EditPageHead({ postId }: EditPageHeadProps) {
  const crumbs = [
    { label: "홈", href: "/" },
    { label: "게시판", href: "/board" },
    { label: "게시글", href: boardPostPath(postId) },
    { label: "글 수정" },
  ];
  return (
    <header className="pb-2">
      <Breadcrumb items={crumbs} />
      <h1 className="mt-2 text-[1.75rem] font-bold leading-[1.3] tracking-[-0.02em] text-text-primary">글 수정</h1>
    </header>
  );
}
