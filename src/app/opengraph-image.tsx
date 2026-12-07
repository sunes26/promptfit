import { ImageResponse } from "next/og";
import { appIconSvg, svgDataUri } from "@/lib/brand/mark-svg";
import { loadKoreanFont } from "@/lib/seo/og-font";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name} - AI 쓰는 법, 처음부터 차근차근`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const TAGLINE = "AI 쓰는 법, 처음부터 차근차근";
const BRAND_MARK_SRC = svgDataUri(appIconSvg());
const KO_TEXT = `${SITE.name}${TAGLINE}`;

export default async function OpengraphImage() {
  const font = await loadKoreanFont(KO_TEXT);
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
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og(Satori)는 next/image를 못 쓴다 */}
          <img src={BRAND_MARK_SRC} width={96} height={96} alt="" />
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
