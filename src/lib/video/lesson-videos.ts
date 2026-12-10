/**
 * 강의 영상(유튜브 비공개 링크 영상) 목록. 키는 `코스슬러그/강의슬러그`, 값은 유튜브 영상 ID(11자).
 * 영상을 올린 뒤 여기에 한 줄씩 채우면 해당 강의의 「오늘 할 일」 탭 맨 위에 영상이 나온다.
 * 값이 없는 강의는 아무것도 그리지 않는다. 강의 원고(mdx)의 `videoId`가 있으면 그쪽이 우선한다.
 */
export const LESSON_VIDEOS: Readonly<Record<string, string>> = {
  "advanced/agent-design-sheet": "uHY9Lppe1G0",
  "advanced/automation-parts": "KcXcgbuIeqo",
  "advanced/connector-mcp-checklist": "3H_VswB9QiI",
  "advanced/finish-and-test": "-kgsAMTWDjo",
  "advanced/first-automation-connect": "dfEfBfzyPfU",
  "advanced/first-page-prd": "CAEdJhEEoA8",
  "advanced/folder-delegate": "3dXV6e9A24k",
  "advanced/keys-permissions-limits": "XL8BRB5B2w0",
  "advanced/publish-site": "m6DtyCXyfBg",
  "advanced/read-request-response": "hHyjM4_PviE",
  "advanced/ready-check": "Nwas4gy70v4",
  "advanced/rechoose-card": "ML88Z9dJ1Po",
  "advanced/run-and-maintain": "ud72z8gh7Us",
  "advanced/sheets-script-apply": "gcK7RTjYkdI",
  "advanced/sheets-script-read": "UQAfK52NhIQ",
  "advanced/three-levels": "fwnlbT8mf6k",
  "advanced/verify-after-delegating": "udPbbU9sz5k",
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
