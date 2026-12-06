import { Button } from "@/components/ui/Button";

/** 템플릿 요청 폼(코스 페이지 아래)으로 가는 주소. */
export const REQUEST_HREF = "/courses#course-request";

/** 틸 채움 버튼(Button teal). 흰 글자 대비(AA)를 맞추려고 시안의 틸보다 한 단계 진한 teal-strong을 쓴다. */
export function RequestTemplateLink({ className }: { className?: string }) {
  return (
    <Button href={REQUEST_HREF} variant="teal" className={className}>
      템플릿 요청하기
    </Button>
  );
}
