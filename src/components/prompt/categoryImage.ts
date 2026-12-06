import { IMAGES, type SiteImage } from "@/lib/images";

/**
 * 템플릿 분류별 카드 그림. 실제 분류 이름(content/prompts의 category)에 맞춘다.
 * 없는 분류는 말풍선 그림으로 대신한다.
 */
const CATEGORY_IMAGE: Readonly<Record<string, SiteImage>> = {
  메일: IMAGES.photoOfficeHeadset,
  "엑셀·데이터": IMAGES.photoOfficeLaptop,
  업무: IMAGES.photoTeamMeeting,
  "글쓰기·SNS": IMAGES.mascotPencil,
  공부: IMAGES.mascotReader,
  개발: IMAGES.mascotRobot,
  일상: IMAGES.checklist,
};

export function categoryImage(category: string): SiteImage {
  return CATEGORY_IMAGE[category] ?? IMAGES.chatBubbles;
}

/** 사진은 꽉 채우고, 일러스트(정사각·4:3)는 옅은 바탕 위에 잘리지 않게 놓는다. */
export function isPhoto(image: SiteImage): boolean {
  return image.src.includes("/photo-");
}
