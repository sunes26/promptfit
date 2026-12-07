import { cacheLife } from "next/cache";

/**
 * Google Fonts에서 `text`에 든 글자만 담은 IBM Plex Sans KR(700) TTF를 받아 base64로 돌려준다. 실패하면 null.
 * 'use cache'로 글자 묶음마다 한 번만 받아 OG 이미지를 정적으로 남긴다(문자열이라 직렬화 가능).
 */
async function loadKoreanFontBase64(text: string): Promise<string | null> {
  "use cache";
  cacheLife("max");
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@700&text=${encodeURIComponent(text)}`,
    ).then((r) => (r.ok ? r.text() : ""));
    const src = /src: url\((https:[^)]+)\) format\('(?:truetype|opentype)'\)/.exec(css)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? Buffer.from(await res.arrayBuffer()).toString("base64") : null;
  } catch {
    return null;
  }
}

/** `text`의 글자를 그릴 수 있는 글꼴 데이터. 받지 못하면 null. */
export async function loadKoreanFont(text: string): Promise<ArrayBuffer | null> {
  const b64 = await loadKoreanFontBase64(text);
  if (!b64) return null;
  const buf = Buffer.from(b64, "base64");
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}
