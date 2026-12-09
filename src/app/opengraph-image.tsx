import { ImageResponse } from "next/og";
import { BRAND_BLUE, markSvg, svgDataUri } from "@/lib/brand/mark-svg";
import { loadKoreanFont } from "@/lib/seo/og-font";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name} - 처음 쓰는 사람을 위한 AI 사용법`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TAGLINE = "처음 쓰는 사람을 위한 AI 사용법";
const DOMAIN = "promptfit.dev";
const MARK_SRC = svgDataUri(markSvg("#ffffff"));
const KO_TEXT = `${SITE.name}${TAGLINE}${DOMAIN}`;

/** 공유 이미지(1200x630): 파란 바탕 + 흰 마크·워드마크·태그라인. Figma '브랜드 / 로고' OG 시안. */
export default async function OpengraphImage() {
  const font = await loadKoreanFont(KO_TEXT);
  const name = font ? SITE.name : SITE.nameEn;
  const tagline = font ? TAGLINE : "Learn AI from scratch";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: BRAND_BLUE,
          padding: "170px 84px 0 80px",
          fontFamily: font ? "PlexKR" : "sans-serif",
          fontWeight: 700,
          color: "#ffffff",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og(Satori)는 next/image를 못 쓴다 */}
          <img src={MARK_SRC} width={180} height={180} alt="" />
          <div style={{ marginLeft: 8, fontSize: 94, letterSpacing: -3, lineHeight: 1 }}>{name}</div>
        </div>
        <div style={{ marginTop: 56, fontSize: 40, lineHeight: 1.2 }}>{tagline}</div>
        <div style={{ position: "absolute", left: 84, bottom: 58, fontSize: 26, color: "#d9e6ff" }}>{DOMAIN}</div>
      </div>
    ),
    {
      ...size,
      fonts: font ? [{ name: "PlexKR", data: font, weight: 700, style: "normal" }] : undefined,
    },
  );
}
