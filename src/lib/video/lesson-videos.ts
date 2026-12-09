/**
 * 강의 영상(유튜브 비공개 링크 영상) 목록. 키는 `코스슬러그/강의슬러그`, 값은 유튜브 영상 ID(11자).
 * 영상을 올린 뒤 여기에 한 줄씩 채우면 해당 강의의 「오늘 할 일」 탭 맨 위에 영상이 나온다.
 * 값이 없는 강의는 아무것도 그리지 않는다. 강의 원고(mdx)의 `videoId`가 있으면 그쪽이 우선한다.
 */
export const LESSON_VIDEOS: Readonly<Record<string, string>> = {
  "advanced/automation-parts": "KcXcgbuIeqo",
  "advanced/finish-and-test": "-kgsAMTWDjo",
  "advanced/first-automation-connect": "dfEfBfzyPfU",
  "advanced/keys-permissions-limits": "XL8BRB5B2w0",
  "advanced/read-request-response": "hHyjM4_PviE",
  "advanced/ready-check": "Nwas4gy70v4",
  "advanced/three-levels": "fwnlbT8mf6k",
  "beginner/choose-tool-signup": "Pyoint9wUZo",
  "beginner/first-chat": "FKDnrKpmsBs",
};

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function isYoutubeId(value: string | undefined): value is string {
  return typeof value === "string" && YOUTUBE_ID.test(value);
}

export function lessonVideoId(courseSlug: string, lessonSlug: string, frontmatterId?: string): string | null {
  if (isYoutubeId(frontmatterId)) return frontmatterId;
  const mapped = LESSON_VIDEOS[`${courseSlug}/${lessonSlug}`];
  return isYoutubeId(mapped) ? mapped : null;
}
