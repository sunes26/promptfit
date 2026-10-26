import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name} - AI 쓰는 법, 처음부터 차근차근`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TAGLINE = "AI 쓰는 법, 처음부터 차근차근";
const KO_TEXT = `${SITE.name}${TAGLINE}`;

/**
 * Google Fonts CSS에서 글자 조각 TTF를 내려받아 base64로 돌려준다. 실패하면 null.
 * 'use cache'로 빌드 때 한 번만 받아 OG 이미지를 정적으로 남긴다(문자열이라 직렬화 가능).
 */
async function loadKoreanFontBase64(): Promise<string | null> {
  "use cache";
  cacheLife("max");
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@700&text=${encodeURIComponent(KO_TEXT)}`,
    ).then((r) => (r.ok ? r.text() : ""));
    const src = /src: url\((https:[^)]+)\) format\('(?:truetype|opentype)'\)/.exec(css)?.[1];
    if (!src) return null;
    const res = await fetch(src);
    return res.ok ? Buffer.from(await res.arrayBuffer()).toString("base64") : null;
  } catch {
    return null;
  }
}

async function loadKoreanFont(): Promise<ArrayBuffer | null> {
  const b64 = await loadKoreanFontBase64();
  if (!b64) return null;
  const buf = Buffer.from(b64, "base64");
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
}

export default async function OpengraphImage() {
  const font = await loadKoreanFont();
  const name = font ? SITE.name : SITE.nameEn;
  const tagline = font ? TAGLINE : "Learn AI step by step";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          background: "#ffffff",
          padding: "0 96px",
          fontFamily: font ? "PlexKR" : "sans-serif",
          fontWeight: 700,
          color: "#15171c",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 14,
              background: "#2147D3",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 48,
            }}
          >
            {">_"}
          </div>
          <div style={{ marginLeft: 28, fontSize: 72, letterSpacing: -2 }}>{name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div style={{ fontSize: 64, lineHeight: 1.25, letterSpacing: -1.5 }}>{tagline}</div>
          <div style={{ width: 360, height: 20, marginTop: 8, background: "#ffe45c", display: "flex" }} />
        </div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "PlexKR", data: font, weight: 700, style: "normal" }] : undefined,
    },
  );
}
