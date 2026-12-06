import { IMAGES, type SiteImage } from "@/lib/images";
import type { GuideGroupId } from "@/lib/content/guide-groups";

/**
 * 가이드 묶음마다 쓰는 장식 사진(4안 시안 33:33·33:134·33:227).
 * 내용과 상관없는 분위기 그림이라 alt는 비워 둔다.
 */
export const GUIDE_GROUP_IMAGE: Record<GuideGroupId, SiteImage> = {
  chatgpt: IMAGES.photoOfficeHeadset,
  claude: IMAGES.photoOfficeLaptop,
  gemini: IMAGES.photoTeamMeeting,
  basics: IMAGES.mascotReader,
  etc: IMAGES.mascotTelescope,
};

/** 사진은 잘라서 채우고, 마스코트 그림은 잘리지 않게 바탕 위에 둔다. */
export function isPhoto(group: GuideGroupId): boolean {
  return group === "chatgpt" || group === "claude" || group === "gemini";
}

/** 01, 02 … 두 자리 순번 */
export function padOrder(index: number): string {
  return String(index + 1).padStart(2, "0");
}
