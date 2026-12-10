/**
 * 게시판 첨부 이미지의 공용 규칙(브라우저·서버 모두 쓴다. 서버 전용 코드는 넣지 않는다).
 * 파일은 비공개 버킷에 있고, 화면은 같은 출처의 /api/board/images/<id>.<ext> 로만 받는다.
 */
export type BoardImageExt = "jpg" | "png" | "webp" | "gif";

export const BOARD_IMAGE_EXTS: readonly BoardImageExt[] = ["jpg", "png", "webp", "gif"];
/** Vercel 함수 요청 본문 한도(4.5MB) 안에 들도록 4MB로 둔다(버킷 한도 5MB보다 작다). */
export const BOARD_IMAGE_MAX_BYTES = 4 * 1024 * 1024;
/** 글 하나에 넣을 수 있는 사진 수(DB 트리거의 글당 붙임 한도와 같다). */
export const BOARD_IMAGE_MAX_PER_POST = 10;
export const BOARD_IMAGE_URL_PREFIX = "/api/board/images/";
/** 이미지 줄을 넣을 때 쓰는 자리 표시 설명. 이 글자 그대로면 화면에 캡션을 달지 않는다. */
export const BOARD_IMAGE_DEFAULT_ALT = "사진 설명";
export const BOARD_IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export const BOARD_IMAGE_MIME: Readonly<Record<BoardImageExt, string>> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const EXTS = "(?:jpg|png|webp|gif)";
const FILE_NAME = new RegExp(`^(${UUID})\\.(jpg|png|webp|gif)$`);
const URL_PREFIX_PATTERN = "/api/board/images/";

export interface BoardImageFile {
  readonly id: string;
  readonly ext: BoardImageExt;
}

/** `<uuid>.<ext>` 형태만 통과한다(경로 조작·대문자·다른 확장자는 null). */
export function parseBoardImageFileName(name: string): BoardImageFile | null {
  const match = FILE_NAME.exec(name);
  return match ? { id: match[1], ext: match[2] as BoardImageExt } : null;
}

export function boardImageUrl(id: string, ext: BoardImageExt): string {
  return `${BOARD_IMAGE_URL_PREFIX}${id}.${ext}`;
}

/** 본문 한 줄이 통째로 `![설명](/api/board/images/<id>.<ext>)`일 때 그 주소와 설명. */
const IMAGE_LINE = new RegExp(`^!\\[([^\\]\\n]*)\\]\\((${URL_PREFIX_PATTERN}${UUID}\\.${EXTS})\\)$`);

export function parseImageLine(line: string): { readonly alt: string; readonly src: string } | null {
  const match = IMAGE_LINE.exec(line.trim());
  return match ? { alt: match[1], src: match[2] } : null;
}

/** 본문 속 서로 다른 첨부 이미지 수(DB 트리거가 글에 붙이는 기준과 같게, 주소가 나온 곳이면 어디든 센다). */
export function countBodyImages(body: string): number {
  const found = body.matchAll(new RegExp(`${URL_PREFIX_PATTERN}(${UUID})\\.${EXTS}`, "g"));
  return new Set(Array.from(found, (m) => m[1])).size;
}

function startsWith(bytes: Uint8Array, signature: readonly number[], offset = 0): boolean {
  return signature.every((value, index) => bytes[offset + index] === value);
}

/** 앞쪽 바이트(매직 바이트)로 형식을 판별한다. 브라우저가 알려 준 MIME·파일 이름은 믿지 않는다. */
export function detectImageExt(bytes: Uint8Array): BoardImageExt | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
  // GIF87a / GIF89a
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38]) && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) return "gif";
  // RIFF????WEBP
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "webp";
  return null;
}

export const BOARD_IMAGE_MESSAGES = {
  tooMany: `사진은 글 하나에 ${BOARD_IMAGE_MAX_PER_POST}장까지 넣을 수 있어요.`,
  tooBig: "사진은 한 장에 4MB까지 올릴 수 있어요.",
  shrinkFailed: "사진을 4MB 아래로 줄이지 못했어요. 더 작은 사진을 골라 주세요.",
  badType: "jpg, png, webp, gif 사진만 올릴 수 있어요.",
  unreadable: "사진을 읽을 수 없어요. 다른 파일로 다시 시도해 주세요.",
  noFile: "올릴 사진을 찾지 못했어요.",
  origin: "잘못된 요청이에요. 이 사이트에서 다시 시도해 주세요.",
  login: "로그인한 뒤에 사진을 올릴 수 있어요.",
  forbidden:
    "지금은 사진을 올릴 수 없어요. 메일 인증을 마쳤는지, 글쓰기 제한이 없는지, 아직 글에 넣지 않은 사진이 너무 많지 않은지 확인해 주세요.",
  limited: "사진을 너무 많이 올렸어요. 잠시 뒤에 다시 시도해 주세요.",
  unavailable: "지금은 사진을 올릴 수 없어요. 잠시 뒤에 다시 시도해 주세요.",
  failed: "사진을 올리지 못했어요. 잠시 뒤에 다시 시도해 주세요.",
  network: "연결에 문제가 있어 사진을 올리지 못했어요.",
} as const;
