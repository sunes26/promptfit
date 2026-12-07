import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  checkLifeVersion,
  checkPlacement,
  checkSavePoints,
  checkStuck,
  checkV2Lesson,
  extractSavePointIds,
} from "@/lib/content/v2-checks";
import { checkLessonSections } from "@/lib/content/schema";

const FIXTURE = path.join("tests", "fixtures", "content-v2");

async function load(dir: string) {
  vi.resetModules();
  vi.stubEnv("CONTENT_DIR", dir);
  const files = await import("@/lib/content/files");
  const schema = await import("@/lib/content/schema");
  return { files, schema, content: await import("@/lib/content") };
}

afterEach(() => vi.unstubAllEnvs());

describe("v2 픽스처 강의(content-v2)", () => {
  it("v2 강의와 카드가 스키마·본문 검사를 통과한다", async () => {
    const { files, schema } = await load(FIXTURE);
    const lessons = files.listMdx("courses").map((rel) => files.readContent(rel, schema.lessonSchema));
    expect(lessons.map((l) => l.meta.slug)).toEqual(["v2-sample", "v2-card"]);
    for (const l of lessons) {
      expect(l.meta.layout).toBe("v2");
      expect(checkV2Lesson(l.body, l.meta), l.rel).toEqual([]);
    }
  });

  it("공개 강의 메타에 v2 필드가 그대로 실린다(정답은 빠진다)", async () => {
    const { content } = await load(FIXTURE);
    const sample = content.getLesson("v2demo", "v2-sample");
    expect(sample).toMatchObject({
      layout: "v2",
      readMinutes: 6,
      practiceMinutes: 12,
      needsPaid: "optional",
      lifeVersion: true,
      savePoints: [{ id: "after-prompt", label: "첫 질문까지" }],
    });
    expect(JSON.stringify(sample?.quiz)).not.toContain("answerId");
    const card = content.getLesson("v2demo", "v2-card");
    expect(card).toMatchObject({ isCard: true, safetyCard: true });
  });
});

describe("checkLessonSections (v2)", () => {
  const ok = "<Today>\na\n</Today>\n<Practice>\nb\n</Practice>\n<Check>\nc\n</Check>";

  it("Today → Practice → Check 순서면 통과한다", () => {
    expect(checkLessonSections(ok, "v2")).toEqual([]);
  });

  it("순서가 바뀌거나 빠지면 막는다", () => {
    expect(checkLessonSections("<Practice>\n</Practice>\n<Today>\n</Today>\n<Check>\n</Check>", "v2")).not.toEqual([]);
    expect(checkLessonSections("<Today>\n</Today>\n<Practice>\n</Practice>", "v2")).not.toEqual([]);
  });

  it("<More>·<Stuck>은 한 번까지, 카드는 최소 구조만", () => {
    expect(checkLessonSections(`${ok}\n<More>\n</More>\n<More>\n</More>`, "v2").join()).toContain("<More>는 한 번까지만");
    expect(checkLessonSections(`${ok}\n<More>\n</More>`, "v2", { isCard: true }).join()).toContain("카드는");
    expect(checkLessonSections(`${ok}\n<More>\n</More>`, "v2")).toEqual([]);
  });

  it("닫는 태그가 없으면 막는다", () => {
    expect(checkLessonSections("<Today>\n<Practice>\n</Practice>\n<Check>\n</Check>", "v2").join()).toContain("</Today>");
  });
});

describe("v2 부품 사용 규칙", () => {
  it("SavePoint id가 프런트매터와 1:1이어야 한다", () => {
    const body = '<SavePoint id="a" />\n<SavePoint id="b" />';
    expect(extractSavePointIds(body)).toEqual(["a", "b"]);
    expect(checkSavePoints(body, [{ id: "a" }, { id: "b" }])).toEqual([]);
    expect(checkSavePoints(body, [{ id: "a" }]).join()).toContain('id="b" />가 프런트매터');
    expect(checkSavePoints('<SavePoint id="a" />', [{ id: "a" }, { id: "c" }]).join()).toContain('"c"가 본문');
    expect(checkSavePoints('<SavePoint id="a" />\n<SavePoint id="a" />', [{ id: "a" }]).join()).toContain("두 번");
  });

  it("lifeVersion과 <Variant who=life>가 일치해야 한다", () => {
    expect(checkLifeVersion('<Variant who="life">x</Variant>', true)).toEqual([]);
    expect(checkLifeVersion("x", true)).not.toEqual([]);
    expect(checkLifeVersion('<Variant who="life">x</Variant>', false)).not.toEqual([]);
    expect(checkLifeVersion('<Variant who="work">x</Variant>', false)).toEqual([]);
  });

  it("<Stuck>과 <StuckLink />는 함께 있어야 한다", () => {
    expect(checkStuck("<Stuck>\nx\n</Stuck>\n<StuckLink />")).toEqual([]);
    expect(checkStuck("<Stuck>\nx\n</Stuck>")).not.toEqual([]);
    expect(checkStuck("<StuckLink />")).not.toEqual([]);
    expect(checkStuck("없음")).toEqual([]);
  });

  it("개념·예시·점검은 <More> 안, 저장 지점·생활 버전·막힘 링크는 <Practice> 안에서만", () => {
    const good =
      '<Today>\n<More>\n<Concept>\nx\n</Concept>\n</More>\n</Today>\n<Practice>\n<SavePoint id="a" />\n<StuckLink />\n</Practice>';
    expect(checkPlacement(good)).toEqual([]);
    expect(checkPlacement("<Today>\n<Concept>\nx\n</Concept>\n</Today>\n<More>\n</More>").join()).toContain("<Concept>");
    expect(checkPlacement('<Today>\n<SavePoint id="a" />\n</Today>\n<Practice>\n</Practice>').join()).toContain("<SavePoint>");
  });
});
