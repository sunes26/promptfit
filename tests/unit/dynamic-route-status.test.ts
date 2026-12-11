import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const APP_DIR = join(process.cwd(), "src", "app");

/** src/app 아래 page.tsx 중 주소에 [동적 조각]이 들어간 것만 모은다. */
function dynamicPages(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return dynamicPages(full);
    const isPage = entry.name === "page.tsx";
    return isPage && /\[[^\]]+\]/.test(relative(APP_DIR, full)) ? [full] : [];
  });
}

/**
 * 로그인 쿠키·DB를 읽어 요청마다 그리는 동적 페이지. ensureStatic은 "완전 정적" 경로 전용이라 쓸 수 없다.
 * 페이지 안의 notFound()는 셸이 먼저 200으로 나간 뒤라 상태 코드를 못 바꾸므로, src/proxy.ts가 렌더 전에 404를 낸다
 * (아래 마지막 검사가 Proxy가 이 경로를 맡고 있는지 확인한다).
 */
const PROXY_GUARDED: Record<string, string> = {
  "board/[id]/page.tsx": "/board/:path*",
  "board/[id]/edit/page.tsx": "/board/:path*",
};

/**
 * 본인만 보는 화면. 서버는 내용도 id도 읽지 않는 껍데기만 보내고, 브라우저가 보관함에서 찾아 채운다
 * (없는 id는 화면 안의 "찾을 수 없어요"). 검색에 나오지 않게 noindex로 둔다(아래 검사).
 */
const CLIENT_RESOLVED: readonly string[] = ["me/prompts/[id]/page.tsx"];

const ALL_PAGES = dynamicPages(APP_DIR).map((file) => ({
  dir: dirname(file),
  route: relative(APP_DIR, file).split(sep).join("/"),
  source: readFileSync(file, "utf8"),
}));

const PAGES = ALL_PAGES;
const SERVER_PAGES = ALL_PAGES.filter((p) => !CLIENT_RESOLVED.includes(p.route));
const STATIC_PAGES = SERVER_PAGES.filter((p) => !(p.route in PROXY_GUARDED));
const CLIENT_PAGES = ALL_PAGES.filter((p) => CLIENT_RESOLVED.includes(p.route));

describe("동적 페이지의 첫 요청 상태 코드", () => {
  // 목록을 손으로 적어 두면 새 동적 페이지가 검사에서 빠진다. 파일 시스템에서 찾은 것이 곧 검사 대상이다.
  it("동적 페이지를 파일 시스템에서 찾는다", () => {
    const routes = PAGES.map((p) => p.route);
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.every((r) => /\[[^\]]+\]/.test(r))).toBe(true);
    expect(new Set(routes).size).toBe(routes.length);
  });

  // 부분 미리 가져오기가 켜져 있으면 목록에 없는 주소는 껍데기를 먼저 200으로 보낸다.
  // ensureStatic = "navigation"이면 완성된 결과(notFound 포함)를 기다렸다가 보내서 첫 요청도 404가 된다.
  it.each(STATIC_PAGES)("$route는 목록에 없는 주소도 완성된 결과를 기다려 보낸다", ({ source }) => {
    expect(source).toMatch(/^export const ensureStatic = "navigation";$/m);
  });

  it.each(STATIC_PAGES)("$route는 미리 만들 주소를 generateStaticParams로 알려 준다", ({ source }) => {
    expect(source).toMatch(/export function generateStaticParams\(/);
  });

  // loading.tsx를 두면 첫 HTML의 <main>이 껍데기로 바뀌고 진짜 내용은 숨겨진 조각에 담겨, 스크립트 없이는 내용이 안 보인다.
  // 그래서 주소 데이터 검증은 instant = false(막혀도 되는 경로)로 끈다.
  // 설명: node_modules/next/dist/docs/messages/instant-shell-url-data.md ("Allow blocking route")
  it.each(PAGES)("$route는 instant = false로 껍데기 검증을 끈다", ({ source }) => {
    expect(source).toMatch(/^export const instant = false;$/m);
  });

  it.each(PAGES)("$route 폴더에는 loading.tsx를 두지 않는다", ({ dir }) => {
    expect(existsSync(join(dir, "loading.tsx"))).toBe(false);
  });

  it("공용 로딩 껍데기 폴더(_loading)를 남기지 않는다", () => {
    expect(existsSync(join(APP_DIR, "_loading"))).toBe(false);
  });

  // 목록에 없는 주소의 404 HTML에 기본 제목이나 깨진 og:image가 실리지 않도록 메타데이터에서도 notFound를 부른다.
  it.each(CLIENT_PAGES)("$route는 브라우저에서 채우는 본인 화면이라 검색에서 뺀다", ({ source }) => {
    expect(source).toMatch(/robots: \{ index: false, follow: false \}/);
    expect(source).not.toMatch(/generateMetadata/);
  });

  it.each(SERVER_PAGES)(
    "$route의 generateMetadata는 모르는 주소에서 빈 메타데이터를 돌려주지 않는다",
    ({ source }) => {
      const meta = source.slice(source.indexOf("export async function generateMetadata"));
      const body = meta.slice(0, meta.indexOf("export default"));
      expect(body).not.toMatch(/:\s*\{\}|return \{\};/);
      // 강의 페이지는 resolveLesson이 모르는 주소에서 notFound()를 던진다.
      expect(body).toMatch(/notFound\(\)|resolveLesson\(/);
    },
  );

  it.each(Object.entries(PROXY_GUARDED))("%s는 src/proxy.ts가 404를 맡는다", (_route, matcher) => {
    const proxy = readFileSync(join(process.cwd(), "src", "proxy.ts"), "utf8");
    expect(proxy).toMatch(/matcher: \[[^\]]*\]/);
    expect(proxy).toContain(`"${matcher}"`);
    expect(proxy).toMatch(/NextResponse\.rewrite\(/);
  });
});
