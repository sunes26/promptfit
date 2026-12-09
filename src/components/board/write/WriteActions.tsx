import { Button } from "@/components/ui/Button";

interface WriteActionsProps {
  onSaveDraft: () => void;
  /** 서버에 등록하는 중이면 중복 제출을 막는다 */
  pending?: boolean;
  /** 서버에 저장할 수 없는 환경이면 등록을 막는다(임시저장은 가능) */
  submitDisabled?: boolean;
}

export function WriteActions({ onSaveDraft, pending = false, submitDisabled = false }: WriteActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button href="/board" variant="secondary" className="order-last w-full md:order-none md:w-auto">
        취소
      </Button>
      <span aria-hidden="true" className="hidden flex-1 md:block" />
      <Button type="button" variant="secondary" onClick={onSaveDraft} disabled={pending}>
        임시저장
      </Button>
      <Button type="submit" variant="dark" className="flex-1 md:flex-none" disabled={pending || submitDisabled}>
        {pending ? "등록하는 중…" : "등록"}
      </Button>
    </div>
  );
}
