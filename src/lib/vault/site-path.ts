/*
 * 보관함이 링크로 쓰는 값의 형식 검사. zod가 없는 곳(브라우저 저장소·화면)에서도 쓰도록 순수 함수로 둔다.
 * DB(0037의 source_href 제약)와 같은 규칙이다.
 */

/**
 * 사이트 안 경로인지. '/'로 시작하고 둘째 글자가 '/'·'\'가 아니며, 공백·제어 문자가 없다.
 * 브라우저는 주소의 탭·줄바꿈을 지우므로 "/\t/evil.com"이 "//evil.com"(바깥 주소)이 되는 것을 막는다.
 */
export function isSitePath(href: string): boolean {
  return /^\/[^/\\\s]/.test(href) && !/[\s\u0000-\u001f\u007f]/.test(href);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 보관함 항목 id(UUID)인지. 브라우저 저장소에서 읽은 id로 주소를 만들기 전에 본다. */
export function isUuid(value: string): boolean {
  return UUID.test(value);
}
