/** 주소의 [id]를 글 번호로 바꾼다. 숫자 1~6자리만 받고(01 같은 중복 주소와 소수·음수·공백은 거른다) 아니면 undefined. */
const POST_ID_PATTERN = /^\d{1,6}$/;

export function parseBoardPostId(raw: string): number | undefined {
  if (!POST_ID_PATTERN.test(raw)) return undefined;
  const id = Number(raw);
  // 0과 앞자리 0("007")은 정규형(String(id))이 아니라서 중복 URL이 되므로 거른다.
  return id > 0 && String(id) === raw ? id : undefined;
}
