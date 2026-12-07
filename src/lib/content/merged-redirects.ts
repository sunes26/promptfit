import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";

/*
 * 합쳐서 사라진 강의(mergedInto)의 옛 주소를 새 강의로 영구 이동(308)시키는 규칙을 만든다.
 * next.config.ts가 불러 쓰기 때문에 서버 전용 모듈(server-only)·별칭(@/)·zod에 기대지 않고
 * fs·path·gray-matter만 쓴다. 형식 검사는 콘텐츠 로더(schema.ts)가 따로 한다.
 */

export interface MergedRedirect {
  source: string;
  destination: string;
  permanent: true;
}

interface MergedLessonRef {
  course: string;
  slug: string;
  mergedInto: string;
}

const defaultRoot = (): string =>
  path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.CONTENT_DIR ?? "content");

function listLessonFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(/*turbopackIgnore: true*/ dir, { withFileTypes: true }).flatMap((e) => {
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) return listLessonFiles(abs);
    return e.name.endsWith(".mdx") && !e.name.startsWith("_") ? [abs] : [];
  });
}

const str = (v: unknown): string | undefined => (typeof v === "string" && v.length > 0 ? v : undefined);

/** content/courses 아래 모든 강의의 course·slug·mergedInto(있는 것만)를 읽는다. */
function readLessons(root: string): { course: string; slug: string; mergedInto?: string; file: string }[] {
  return listLessonFiles(path.join(root, "courses")).flatMap((file) => {
    const data = matter(fs.readFileSync(/*turbopackIgnore: true*/ file, "utf8")).data as Record<
      string,
      unknown
    >;
    const course = str(data.course);
    const slug = str(data.slug);
    return course && slug ? [{ course, slug, mergedInto: str(data.mergedInto), file }] : [];
  });
}

/** 합쳐진 강의 목록. 대상 강의가 같은 코스에 없거나 그 대상도 합쳐진 강의면 오류를 던진다(빌드 단계에서 잡힌다). */
export function findMergedLessons(root: string = defaultRoot()): MergedLessonRef[] {
  const lessons = readLessons(root);
  const key = (course: string, slug: string): string => `${course}/${slug}`;
  const byKey = new Map(lessons.map((l) => [key(l.course, l.slug), l]));
  return lessons.flatMap((l) => {
    if (!l.mergedInto) return [];
    const where = `${l.course}/${l.slug}`;
    if (l.mergedInto === l.slug) throw new Error(`mergedInto가 자기 자신이에요: ${where}`);
    const target = byKey.get(key(l.course, l.mergedInto));
    if (!target) throw new Error(`mergedInto 대상 강의가 같은 코스에 없어요: ${where} → ${l.mergedInto}`);
    if (target.mergedInto) {
      throw new Error(
        `mergedInto 대상이 다시 합쳐진 강의예요(최종 강의로 직접 연결하세요): ${where} → ${l.mergedInto}`,
      );
    }
    return [{ course: l.course, slug: l.slug, mergedInto: l.mergedInto }];
  });
}

/** 옛 강의 주소와 "한 페이지로 보기" 주소를 새 강의로 보내는 308 규칙. */
export function buildMergedRedirects(root: string = defaultRoot()): MergedRedirect[] {
  return findMergedLessons(root).flatMap((m) => {
    const from = `/courses/${m.course}/${m.slug}`;
    const to = `/courses/${m.course}/${m.mergedInto}`;
    return [
      { source: from, destination: to, permanent: true as const },
      { source: `${from}/all`, destination: `${to}/all`, permanent: true as const },
    ];
  });
}
