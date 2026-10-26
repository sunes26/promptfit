"use client";

import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { PromptFilters, type PromptFiltersProps } from "./PromptFilters";

export interface MobileFilterSheetProps extends Omit<PromptFiltersProps, "idPrefix"> {
  open: boolean;
  onClose: () => void;
  resultCount: number;
}

/** 모바일 필터 시트: 같은 필터 + "결과 N개 보기". */
export function MobileFilterSheet({ open, onClose, resultCount, ...filters }: MobileFilterSheetProps) {
  return (
    <BottomSheet open={open} onClose={onClose} title="필터">
      <PromptFilters idPrefix="sheet" {...filters} />
      <div className="sticky bottom-0 -mx-5 mt-4 border-t border-border-default bg-bg-card px-5 pt-3">
        <Button onClick={onClose} className="w-full">
          결과 {resultCount}개 보기
        </Button>
      </div>
    </BottomSheet>
  );
}
