import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import config from "../../next.config";
import { buildMergedRedirects, findMergedLessons } from "@/lib/content/merged-redirects";

const FIXTURE = path.join(process.cwd(), "tests", "fixtures", "content-merged");
const BROKEN = path.join(process.cwd(), "tests", "fixtures", "content-merged-broken");

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("합쳐진 강의 영구 이동(308)", () => {
  it("mergedInto 강의를 찾는다", () => {
    expect(findMergedLessons(FIXTURE)).toEqual([
      { course: "gamma", slug: "role-and-purpose", mergedInto: "be-specific" },
    ]);
  });

  it("옛 강의 주소와 한 페이지 보기 주소를 새 강의로 permanent(308) 이동시킨다", () => {
    expect(buildMergedRedirects(FIXTURE)).toEqual([
      { source: "/courses/gamma/role-and-purpose", destination: "/courses/gamma/be-specific", permanent: true },
      { source: "/courses/gamma/role-and-purpose/all", destination: "/courses/gamma/be-specific/all", permanent: true },
    ]);
  });

  it("대상 강의가 같은 코스에 없으면 빌드가 멈춘다(오타로 주소가 사라지지 않게)", () => {
    expect(() => buildMergedRedirects(BROKEN)).toThrow(/대상 강의가 같은 코스에 없어요/);
  });

  it("실제 콘텐츠: 초급 role-and-purpose 가 be-specific 으로 합쳐져 이동 규칙 2개가 있다", () => {
    expect(buildMergedRedirects(path.join(process.cwd(), "content"))).toEqual([
      { source: "/courses/beginner/role-and-purpose", destination: "/courses/beginner/be-specific", permanent: true },
      {
        source: "/courses/beginner/role-and-purpose/all",
        destination: "/courses/beginner/be-specific/all",
        permanent: true,
      },
    ]);
  });

  it("next.config의 redirects()가 이 규칙을 내보낸다", async () => {
    vi.stubEnv("CONTENT_DIR", FIXTURE);
    const rules = (await config.redirects?.()) ?? [];
    expect(rules).toContainEqual({
      source: "/courses/gamma/role-and-purpose",
      destination: "/courses/gamma/be-specific",
      permanent: true,
    });
  });

  it("합쳐진 강의는 getLessons·강의 목록에서 빠진다", async () => {
    vi.resetModules();
    vi.stubEnv("CONTENT_DIR", FIXTURE);
    const { getLessons } = await import("@/lib/content");
    expect(getLessons("gamma").map((l) => l.slug)).toEqual(["be-specific", "card", "optional-one"]);
  });
});
