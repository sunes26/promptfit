/**
 * 게시판 저장소 오류를 서버 로그에만 남기는 한 곳. 화면과 사용자에게는 이 내용을 넘기지 않는다.
 */
export function logBoardRepositoryError(operation: string, error: unknown): void {
  const detail = error instanceof Error ? error.message : JSON.stringify(error);
  console.error(`[board] ${operation} 실패: ${detail}`);
}
