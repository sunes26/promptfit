export type SaveStatusKind =
  | "idle"
  | "draft-saved"
  | "draft-empty"
  | "draft-unavailable"
  | "draft-restored";

const MESSAGES: Record<Exclude<SaveStatusKind, "idle">, string> = {
  "draft-saved": "초안을 이 브라우저에만 저장했어요. 다른 기기에서는 볼 수 없고, 브라우저 데이터를 지우면 사라져요.",
  "draft-empty": "저장할 내용이 아직 없어요. 제목이나 내용을 적은 뒤 눌러 주세요.",
  "draft-unavailable": "이 브라우저에서는 초안을 저장할 수 없어요. 내용을 따로 복사해 두세요.",
  "draft-restored": "이 브라우저에 저장해 둔 초안을 불러왔어요.",
};

const WARNING: ReadonlySet<SaveStatusKind> = new Set(["draft-unavailable", "draft-empty"]);

/** 항상 렌더링해 두는 라이브 리전이라, 내용이 바뀌면 스크린리더가 읽어 준다. */
export function SaveStatus({ kind }: { kind: SaveStatusKind }) {
  const message = kind === "idle" ? null : MESSAGES[kind];
  return (
    <div role="status" aria-live="polite" data-testid="save-status">
      {message ? (
        <p
          className={
            WARNING.has(kind)
              ? "rounded-[10px] bg-warning-weak px-4 py-3 text-caption text-warning-strong"
              : "rounded-[10px] bg-bg-surface px-4 py-3 text-caption text-text-secondary"
          }
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
