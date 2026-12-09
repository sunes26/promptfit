const LESSON_PATH = /^\/courses\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/;

/** `/courses/<course>/<lesson>` → 수정할 MDX 파일(추정). 모르는 경로는 null. */
export function guessLessonFile(path: string): string | null {
  const clean = path.split(/[?#]/)[0] ?? "";
  const match = LESSON_PATH.exec(clean);
  if (!match) return null;
  return `content/courses/${match[1]}/${match[2]}.mdx`;
}

/** 사이트 안 경로만 링크로 쓴다(`//` 로 시작하는 외부 주소 차단). */
export function isSitePath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !path.includes("\\");
}

/** 목록용 한 줄 요약: 줄바꿈을 공백으로 접고 길면 자른다. */
export function excerpt(text: string, max = 60): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}
