import { ImageResponse } from "next/og";
import type { CatalogCardData } from "@/lib/catalog/view";
import { BRAND_BLUE, appIconSvg, svgDataUri } from "@/lib/brand/mark-svg";
import { loadKoreanFont } from "./og-font";
import { SITE } from "@/lib/site";

export const ITEM_OG_SIZE = { width: 1200, height: 630 } as const;
export const ITEM_OG_CONTENT_TYPE = "image/png";

const BRAND_MARK_SRC = svgDataUri(appIconSvg());

export type ItemOgKind = "스킬" | "MCP";

/** 영문 글꼴만으로 그릴 때(한글 글꼴을 못 받았을 때) 쓰는 종류 이름 */
const KIND_FALLBACK: Record<ItemOgKind, string> = { 스킬: "Skill", MCP: "MCP" };

/** 이름 길이에 맞춰 줄이는 글자 크기. 긴 이름도 세 줄 안에 들어오게 한다. */
export function itemNameFontSize(name: string): number {
  if (name.length <= 12) return 96;
  if (name.length <= 22) return 76;
  return 60;
}

/** 이미지에 들어가는 한글을 전부 모은 글자 묶음(글꼴 조각을 받을 때 쓴다). */
export function itemOgText(kind: ItemOgKind, item: Pick<CatalogCardData, "name" | "category">): string {
  return `${SITE.name}${kind}${item.name}${item.category}`;
}

interface Labels {
  brand: string;
  kind: string;
  name: string;
  category: string | null;
}

function pickLabels(kind: ItemOgKind, item: CatalogCardData, hasFont: boolean): Labels {
  if (hasFont) return { brand: SITE.name, kind, name: item.name, category: item.category };
  return { brand: SITE.nameEn, kind: KIND_FALLBACK[kind], name: item.subtitle || item.slug, category: null };
}

/** 스킬·MCP 항목 하나의 공유 이미지(1200x630). 한글 글꼴을 못 받으면 영문 이름으로 대신 그린다. */
export async function renderItemOgImage(kind: ItemOgKind, item: CatalogCardData): Promise<ImageResponse> {
  const font = await loadKoreanFont(itemOgText(kind, item));
  const { brand, kind: kindLabel, name, category } = pickLabels(kind, item, font !== null);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#ffffff",
          padding: "72px 96px",
          fontFamily: font ? "PlexKR" : "sans-serif",
          fontWeight: 700,
          color: "#15171c",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og(Satori)는 next/image를 못 쓴다 */}
          <img src={BRAND_MARK_SRC} width={64} height={64} alt="" />
          <div style={{ marginLeft: 20, fontSize: 40, letterSpacing: -1 }}>{brand}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 36, color: "#4a4f5c" }}>
            <div
              style={{
                display: "flex",
                padding: "6px 22px",
                borderRadius: 999,
                background: "#ffe45c",
                color: "#15171c",
              }}
            >
              {kindLabel}
            </div>
            {category ? <div style={{ display: "flex", marginLeft: 20 }}>{category}</div> : null}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontSize: itemNameFontSize(name),
              lineHeight: 1.2,
              letterSpacing: -2,
            }}
          >
            {name}
          </div>
        </div>
        <div style={{ display: "flex", width: 240, height: 14, background: BRAND_BLUE }} />
      </div>
    ),
    {
      ...ITEM_OG_SIZE,
      fonts: font ? [{ name: "PlexKR", data: font, weight: 700, style: "normal" }] : undefined,
    },
  );
}
