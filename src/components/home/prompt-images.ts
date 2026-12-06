import { IMAGES, type ImageKey, type SiteImage } from "@/lib/images";

/** 홈에서 맨 앞에 보여 줄 템플릿(시안의 사과 메일·엑셀 수식·회의록 순서). */
export const FEATURED_PROMPTS = ["apology-email", "excel-formula", "meeting-minutes"] as const;

/** 시안 사진이 맞는 템플릿. 나머지는 일러스트를 돌려 쓴다. */
const PHOTO_BY_SLUG: Readonly<Record<string, ImageKey>> = {
  "apology-email": "photoOfficeHeadset",
  "excel-formula": "photoOfficeLaptop",
  "meeting-minutes": "photoTeamMeeting",
};

const FALLBACK: readonly ImageKey[] = ["chatBubbles", "checklist", "questionBubble", "mascotPencil"];

export function promptImageKey(slug: string): ImageKey {
  const photo = PHOTO_BY_SLUG[slug];
  if (photo) return photo;
  const hash = [...slug].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return FALLBACK[hash % FALLBACK.length] ?? "chatBubbles";
}

export function promptImage(slug: string): SiteImage {
  return IMAGES[promptImageKey(slug)];
}

/** featured 슬러그를 앞으로 옮긴 새 배열을 돌려준다(원본은 그대로). */
export function featureFirst<T extends { slug: string }>(items: readonly T[], featured: readonly string[]): T[] {
  const rank = (slug: string): number => {
    const i = featured.indexOf(slug);
    return i === -1 ? featured.length : i;
  };
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => rank(a.item.slug) - rank(b.item.slug) || a.index - b.index)
    .map(({ item }) => item);
}
