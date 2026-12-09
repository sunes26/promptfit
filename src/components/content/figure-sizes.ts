/** 본문 그림이 실제로 차지하는 가로(글 폭 760px, 좁은 화면은 화면 폭 - 좌우 여백)를 브라우저에 알려 알맞은 크기만 받게 한다. */
export function figureSizes(width: number): string {
  return `(max-width: 760px) calc(100vw - 2rem), ${Math.min(width, 760)}px`;
}

/** 확대해서 보여 주는 그림은 원본 가로 그대로 받아야 확대해도 글씨가 또렷하다. */
export function zoomSizes(width: number): string {
  return `${width}px`;
}
