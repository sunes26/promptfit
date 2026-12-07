import type { Metadata } from "next";
import { SITE } from "@/lib/site";

export interface OgImage {
  url: string;
  width: number;
  height: number;
  alt: string;
}

/** 루트 app/opengraph-image가 만드는 공용 공유 이미지(1200x630). */
export const DEFAULT_OG_IMAGE: Readonly<OgImage> = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: SITE.title,
};

export interface PageOpenGraphInput {
  /** 쪽 주소(예: /prompts). metadataBase 기준으로 절대 주소가 된다. */
  path: string;
  title: string;
  description: string;
  type?: "website" | "article";
  /** YYYY-MM-DD. 글(article)일 때만 의미가 있다. */
  modifiedTime?: string;
  /**
   * 생략하면 공용 이미지. 배열이면 그 이미지들.
   * null이면 images를 넣지 않아, 같은 폴더의 opengraph-image 파일이 쓰이게 한다.
   */
  images?: readonly OgImage[] | null;
}

export interface PageOpenGraph {
  openGraph: NonNullable<Metadata["openGraph"]> & { images?: OgImage[] };
  twitter: NonNullable<Metadata["twitter"]> & { images?: OgImage[] };
}

function resolveImages(images: PageOpenGraphInput["images"]): OgImage[] | undefined {
  if (images === null) return undefined;
  return (images ?? [DEFAULT_OG_IMAGE]).map((image) => ({ ...image }));
}

/**
 * 쪽마다 openGraph·twitter를 한꺼번에 만든다.
 * Next는 쪽의 openGraph를 부모 것과 합치지 않고 통째로 바꾸므로, 이미지를 빼먹으면 공유 미리보기가 사라진다.
 * 그래서 모든 쪽이 이 함수를 거쳐 항상 이미지를 넣는다.
 */
export function pageOpenGraph(input: PageOpenGraphInput): PageOpenGraph {
  const images = resolveImages(input.images);
  const { path, title, description, type = "website", modifiedTime } = input;
  return {
    openGraph: {
      type,
      url: path,
      title,
      description,
      siteName: SITE.name,
      locale: SITE.locale,
      ...(type === "article" && modifiedTime ? { modifiedTime } : {}),
      ...(images ? { images } : {}),
    } as PageOpenGraph["openGraph"],
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(images ? { images: resolveImages(input.images) } : {}),
    } as PageOpenGraph["twitter"],
  };
}
