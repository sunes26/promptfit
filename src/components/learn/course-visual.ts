import type { Level } from "@/lib/content/schema";
import { IMAGES, type SiteImage } from "@/lib/images";

/** 코스 카드·상세·추천에 쓰는 레벨별 그림(4안 시안 31:51). */
const COURSE_IMAGE: Readonly<Record<Level, SiteImage>> = {
  초급: IMAGES.chatBubbles,
  중급: IMAGES.checklist,
  고급: IMAGES.bannerStairs,
  전문가: IMAGES.bannerStairs,
};

export function courseImage(level: Level): SiteImage {
  return COURSE_IMAGE[level];
}

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const FINAL_CONSONANTS = 28;

/** 마지막 글자 받침에 맞춘 목적격 조사. 한글이 아니면 "를". */
export function objectParticle(word: string): "을" | "를" {
  const code = word.trim().charCodeAt(word.trim().length - 1);
  if (Number.isNaN(code) || code < HANGUL_START || code > HANGUL_END) return "를";
  return (code - HANGUL_START) % FINAL_CONSONANTS === 0 ? "를" : "을";
}
