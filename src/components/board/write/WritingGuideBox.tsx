/** Figma '질문 틀' 박스. 질문 분류가 아니어도 같은 안내를 보여 준다. */
export function WritingGuideBox() {
  return (
    <section aria-labelledby="write-question-guide" className="mx-3 mb-3 rounded-[10px] bg-bg-surface px-4 py-3.5 text-caption text-text-secondary md:mx-5 md:mb-5">
      <h2 id="write-question-guide" className="font-bold">
        질문이라면 이 순서로 적으면 답이 빨리 달려요
      </h2>
      <ol className="mt-1.5 flex flex-col gap-1">
        <li>1. 쓰고 있는 AI 도구와 버전</li>
        <li>2. 보낸 프롬프트 (그대로 붙여넣기)</li>
        <li>3. 기대한 결과와 실제로 나온 결과</li>
      </ol>
      <p className="mt-3 border-t border-border-strong pt-3">
        개인정보(이름·연락처·주소)와 API 키·비밀번호는 쓰지 말고, 프롬프트를 붙여넣을 때도 지워 주세요.
      </p>
    </section>
  );
}
