const TIPS = [
  "제목에 도구 이름과 증상을 함께 적어 주세요",
  "프롬프트는 프롬프트 블록으로 감싸면 복사하기 편해요",
];

export function WriteSideGuide() {
  return (
    <aside aria-labelledby="write-side-guide" className="hidden rounded-xl bg-bg-surface p-5 lg:block">
      <h2 id="write-side-guide" className="text-caption font-bold text-text-primary">
        작성 가이드
      </h2>
      <ul className="mt-2.5 flex flex-col gap-2 text-caption leading-[1.5] text-text-secondary">
        {TIPS.map((tip) => (
          <li key={tip}>· {tip}</li>
        ))}
      </ul>
    </aside>
  );
}
