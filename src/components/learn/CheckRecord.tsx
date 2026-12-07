"use client";

import { track } from "@/lib/analytics";
import { progressStore, useProgress, type CheckPatch } from "@/lib/progress";
import { Checkbox } from "@/components/ui/Checkbox";
import { useLessonContext } from "./LessonContext";

export const CHECK_ITEMS: readonly { key: keyof CheckPatch; label: string }[] = [
  { key: "verified", label: "확인할 것 1개를 직접 해 봤어요" },
  { key: "safeToUpload", label: "올려도 되는 자료였는지 확인했어요 (남의 정보·회사·학교 자료면 규정을 봤어요)" },
  { key: "saved", label: "결과를 저장했어요 (복사해 메모에 붙여 넣기도 좋아요)" },
];

/** `<Check>` 아래에 자동으로 붙는 3줄 체크. 체크 상태는 이 기기의 진도에 저장되고, 완료 조건에는 넣지 않는다. */
export function CheckRecord() {
  const ctx = useLessonContext();
  const state = useProgress();
  const saved = ctx ? state.lessons[ctx.lesson.id]?.check : undefined;

  function toggle(key: keyof CheckPatch, value: boolean) {
    if (!ctx) return;
    progressStore.saveCheck(ctx.courseId, ctx.lesson.id, { [key]: value });
    if (value) track("check3_saved", { lesson_id: ctx.lesson.id, item: key });
  }

  return (
    <fieldset className="mt-6 rounded-card border border-border-default bg-bg-card px-5 py-4">
      <legend className="px-1 text-label font-bold text-accent-strong">확인 3분 기록</legend>
      <div className="flex flex-col">
        {CHECK_ITEMS.map(({ key, label }) => (
          <Checkbox
            key={key}
            label={label}
            checked={saved?.[key] === true}
            disabled={!ctx}
            onChange={(e) => toggle(key, e.currentTarget.checked)}
          />
        ))}
      </div>
      <p className="mt-2 text-caption text-text-secondary">
        체크는 이 기기에만 저장돼요. 다 하지 않아도 다음으로 넘어갈 수 있어요.
      </p>
    </fieldset>
  );
}
