import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { afterEach, describe, expect, it, vi } from "vitest";
import { listMdx, CONTENT_ROOT } from "@/lib/content/files";
import {
  ageInDays,
  classifyAge,
  formatVerifiedDate,
  isLessonOlderThanFacts,
  newestDate,
} from "@/lib/content/facts.age";
import {
  extractFactRefs,
  extractFactTokenRefs,
  findUncheckableFactTags,
  validateFactRefs,
} from "@/lib/content/facts.refs";
import { factSchema, factsFileSchema, type Fact } from "@/lib/content/facts.schema";

const FIXTURE = path.join("tests", "fixtures", "content-facts");
const POLICY = { warnAfterDays: 90, reportAfterDays: 150 };
const at = (iso: string) => Date.parse(`${iso}T00:00:00Z`);

function baseFact(over: Record<string, unknown> = {}) {
  return {
    id: "demo.fact",
    kind: "limit",
    label: "예시",
    value: "값이에요",
    tools: ["chatgpt"],
    sourceUrls: ["https://example.com/a", "https://example.com/b"],
    verifiedAt: "2026-12-07",
    confidence: "H",
    owner: "tester",
    ...over,
  };
}

function loadFile(): { policy: typeof POLICY; facts: Fact[] } {
  const raw = fs.readFileSync(path.join(CONTENT_ROOT, "facts", "facts.json"), "utf8");
  return factsFileSchema.parse(JSON.parse(raw));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("facts 스키마", () => {
  it("실제 content/facts/facts.json 이 스키마를 통과하고 id가 겹치지 않는다", () => {
    const file = loadFile();
    expect(file.facts.length).toBeGreaterThan(20);
    expect(new Set(file.facts.map((f) => f.id)).size).toBe(file.facts.length);
  });

  it("실제 데이터: H는 출처 2곳 이상, M은 1곳 이상, 유료 계정 화면은 H가 아니고 note가 있다", () => {
    for (const f of loadFile().facts) {
      if (f.confidence === "H") expect(f.sourceUrls.length, f.id).toBeGreaterThanOrEqual(2);
      if (f.confidence === "M") expect(f.sourceUrls.length, f.id).toBeGreaterThanOrEqual(1);
      if (f.observedPlan === "paid") {
        expect(f.confidence, f.id).not.toBe("H");
        expect(f.note?.trim(), f.id).toBeTruthy();
      }
    }
  });

  it("실제 데이터: 정책 일수는 90/150이고, 1강이 쓸 추천 도구 Fact가 있다", () => {
    const file = loadFile();
    expect(file.policy).toEqual(POLICY);
    const ids = file.facts.map((f) => f.id);
    expect(ids).toEqual(expect.arrayContaining(["tool.recommended", "tool.recommended.reason", "emergency.109"]));
  });

  it("정상 항목을 통과시킨다", () => {
    expect(factSchema.safeParse(baseFact()).success).toBe(true);
  });

  it.each([
    ["H인데 출처가 1곳", { sourceUrls: ["https://example.com/a"] }],
    ["M인데 출처가 없음", { confidence: "M", sourceUrls: [] }],
    ["같은 출처 중복", { sourceUrls: ["https://example.com/a", "https://example.com/a"] }],
    ["value가 공백", { value: "   " }],
    ["달력에 없는 날짜", { verifiedAt: "2026-02-30" }],
    ["날짜 형식 오류", { verifiedAt: "2026/12/07" }],
    ["id 형식 오류(대문자)", { id: "Demo.Fact" }],
    ["알 수 없는 kind", { kind: "other" }],
    ["알 수 없는 confidence", { confidence: "X" }],
    ["도구 목록이 비어 있음", { tools: [] }],
    ["URL 형식 오류", { sourceUrls: ["not a url", "https://example.com/b"] }],
    ["유료 화면인데 H", { observedPlan: "paid", note: "유료 계정" }],
    ["유료 화면인데 note 없음", { observedPlan: "paid", confidence: "M", sourceUrls: ["https://example.com/a"] }],
  ])("거부: %s", (_name, over) => {
    expect(factSchema.safeParse(baseFact(over)).success).toBe(false);
  });

  it("L은 출처가 없어도 데이터에 둘 수 있다", () => {
    expect(factSchema.safeParse(baseFact({ confidence: "L", sourceUrls: [] })).success).toBe(true);
  });

  it("같은 id가 두 번 있으면 거부한다", () => {
    const r = factsFileSchema.safeParse({ policy: POLICY, facts: [baseFact(), baseFact()] });
    expect(r.success).toBe(false);
    expect(JSON.stringify(r.error?.issues)).toContain("중복");
  });

  it("reportAfterDays가 warnAfterDays보다 작으면 거부한다", () => {
    expect(factsFileSchema.safeParse({ policy: { warnAfterDays: 90, reportAfterDays: 30 }, facts: [] }).success).toBe(false);
  });
});

describe("낡음 계산(now 주입)", () => {
  it("확인일 당일은 0일, 하루 뒤는 1일", () => {
    expect(ageInDays("2026-12-07", at("2026-12-07"))).toBe(0);
    expect(ageInDays("2026-12-07", at("2026-12-08"))).toBe(1);
  });

  it("Date와 밀리초 숫자를 모두 받는다", () => {
    expect(ageInDays("2026-12-07", new Date("2027-01-06T10:00:00Z"))).toBe(30);
  });

  it("확인일이 미래면 0일, 형식이 틀리면 NaN", () => {
    expect(ageInDays("2027-01-01", at("2026-12-07"))).toBe(0);
    expect(ageInDays("바보", at("2026-12-07"))).toBeNaN();
  });

  it("정확히 90일은 fresh, 91일부터 warn", () => {
    expect(classifyAge("2026-12-07", at("2027-03-07"), POLICY)).toBe("fresh"); // 90일
    expect(classifyAge("2026-12-07", at("2027-03-08"), POLICY)).toBe("warn"); // 91일
  });

  it("정확히 150일은 warn, 151일부터 report", () => {
    expect(classifyAge("2026-12-07", at("2027-05-06"), POLICY)).toBe("warn"); // 150일
    expect(classifyAge("2026-12-07", at("2027-05-07"), POLICY)).toBe("report"); // 151일
  });

  it("날짜가 깨졌으면 report로 분류해 리포트에 드러낸다", () => {
    expect(classifyAge("깨짐", at("2026-12-07"), POLICY)).toBe("report");
  });

  it("강의 lastVerified가 참조 Fact 최신 확인일보다 앞서면 true, 같거나 뒤면 false", () => {
    expect(isLessonOlderThanFacts("2026-11-01", ["2026-01-10", "2026-12-01"])).toBe(true);
    expect(isLessonOlderThanFacts("2026-12-01", ["2026-01-10", "2026-12-01"])).toBe(false);
    expect(isLessonOlderThanFacts("2026-12-10", ["2026-12-01"])).toBe(false);
    expect(isLessonOlderThanFacts("2026-01-01", [])).toBe(false);
  });

  it("newestDate와 날짜 표시", () => {
    expect(newestDate(["2026-01-10", "2026-12-01", "2026-03-01"])).toBe("2026-12-01");
    expect(newestDate([])).toBeUndefined();
    expect(formatVerifiedDate("2026-12-07")).toBe("2026.12.07");
  });
});

describe("본문 참조 추출·검사", () => {
  it("<Fact id>를 등장 순서대로 뽑고, 다른 속성이 앞에 있어도 찾는다", () => {
    const body = '가 <Fact id="a.b" /> 나 <Fact stamp={false} id="c.d"/> 다 <Fact id="a.b"></Fact>';
    expect(extractFactRefs(body)).toEqual(["a.b", "c.d", "a.b"]);
  });

  it("코드 펜스와 인라인 코드 안의 예시는 세지 않는다", () => {
    const body = '`<Fact id="x" />`\n\n```mdx\n<Fact id="y" />\n```\n\n<Fact id="z" />';
    expect(extractFactRefs(body)).toEqual(["z"]);
  });

  it("id를 리터럴로 쓰지 않은 태그를 찾아낸다", () => {
    expect(findUncheckableFactTags('<Fact id={x} /> <Fact /> <Fact id="ok" />')).toHaveLength(2);
  });

  it("퀴즈 해설의 {{fact:id}} 토큰을 뽑는다", () => {
    expect(extractFactTokenRefs("정답은 {{fact:emergency.109}}예요. {{fact:scam.report-1394}}")).toEqual([
      "emergency.109",
      "scam.report-1394",
    ]);
  });

  it("없는 id와 신뢰도 L을 문제로 돌려준다(중복은 한 번만)", () => {
    const facts = [
      factSchema.parse(baseFact({ id: "ok.one" })),
      factSchema.parse(baseFact({ id: "low.one", confidence: "L", sourceUrls: [] })),
    ];
    const problems = validateFactRefs(["ok.one", "nope", "nope", "low.one"], facts);
    expect(problems.map((p) => [p.id, p.reason])).toEqual([
      ["nope", "unknown"],
      ["low.one", "low-confidence"],
    ]);
  });
});

describe("로더(fixture content)", () => {
  async function load() {
    vi.resetModules();
    vi.stubEnv("CONTENT_DIR", FIXTURE);
    return import("@/lib/content/facts");
  }

  it("getFact·getFacts·getFactPolicy", async () => {
    const m = await load();
    expect(m.getFacts().map((f) => f.id)).toEqual(["demo.fresh", "demo.old", "demo.unverified"]);
    expect(m.getFact("demo.fresh")?.value).toBe("하루 3개까지 올릴 수 있어요.");
    expect(m.getFact("nope")).toBeUndefined();
    expect(m.getFactPolicy()).toEqual(POLICY);
  });

  it("requireFact: 없는 id는 던진다", async () => {
    const m = await load();
    expect(() => m.requireFact("missing.id")).toThrow(/없는 Fact id: missing\.id/);
  });

  it("requireFact: 신뢰도 L은 던진다", async () => {
    const m = await load();
    expect(() => m.requireFact("demo.unverified")).toThrow(/신뢰도 L/);
  });

  it("resolveFactTokens: 값으로 바꾸고, 없는 id는 던진다", async () => {
    const m = await load();
    expect(m.resolveFactTokens("해설: {{fact:demo.fresh}} 끝")).toBe("해설: 하루 3개까지 올릴 수 있어요. 끝");
    expect(m.resolveFactTokens("토큰 없음")).toBe("토큰 없음");
    expect(() => m.resolveFactTokens("{{fact:missing.id}}")).toThrow(/없는 Fact id/);
  });

  it("facts.json 형식이 틀리면 로드가 실패한다", async () => {
    vi.resetModules();
    vi.stubEnv("CONTENT_DIR", path.join("tests", "fixtures", "content-facts-broken"));
    const m = await import("@/lib/content/facts");
    expect(() => m.getFacts()).toThrow();
  });
});

describe("실제 콘텐츠 검사", () => {
  const facts = loadFile().facts;
  const files = listMdx("courses");

  it("모든 강의 본문의 <Fact> 참조가 존재하고 신뢰도 L이 아니다", () => {
    const problems = files.flatMap((rel) => {
      const body = matter(fs.readFileSync(path.join(CONTENT_ROOT, `${rel}`), "utf8")).content;
      return validateFactRefs(extractFactRefs(body), facts).map((p) => `${rel}: ${p.message}`);
    });
    expect(problems).toEqual([]);
  });

  it("<Fact>는 id를 문자열로 직접 쓴다", () => {
    const bad = files.flatMap((rel) => {
      const body = matter(fs.readFileSync(path.join(CONTENT_ROOT, `${rel}`), "utf8")).content;
      return findUncheckableFactTags(body).map((t) => `${rel}: ${t}`);
    });
    expect(bad).toEqual([]);
  });

  it("퀴즈 해설의 {{fact:}} 토큰이 존재하고 신뢰도 L이 아니다", () => {
    const problems = files.flatMap((rel) => {
      const { data } = matter(fs.readFileSync(path.join(CONTENT_ROOT, `${rel}`), "utf8"));
      const quiz = Array.isArray(data.quiz) ? (data.quiz as { explanation?: unknown }[]) : [];
      return quiz.flatMap((q) =>
        typeof q.explanation === "string"
          ? validateFactRefs(extractFactTokenRefs(q.explanation), facts).map((p) => `${rel}: ${p.message}`)
          : [],
      );
    });
    expect(problems).toEqual([]);
  });

  it("경고(통과): 강의 lastVerified가 참조 Fact 최신 확인일보다 오래됐다", () => {
    const warnings = files.flatMap((rel) => {
      const { data, content } = matter(fs.readFileSync(path.join(CONTENT_ROOT, `${rel}`), "utf8"));
      const dates = extractFactRefs(content).flatMap((id) => facts.find((f) => f.id === id)?.verifiedAt ?? []);
      const lastVerified = data.lastVerified instanceof Date ? data.lastVerified.toISOString().slice(0, 10) : String(data.lastVerified);
      return isLessonOlderThanFacts(lastVerified, dates) ? [`${rel}: lastVerified ${lastVerified}`] : [];
    });
    if (warnings.length > 0) console.warn(`[facts] 강의 확인일이 Fact보다 오래됨:\n${warnings.join("\n")}`);
    expect(Array.isArray(warnings)).toBe(true);
  });
});

describe("facts-report 스크립트", () => {
  function run(args: string[]) {
    return execFileSync(process.execPath, [path.join("scripts", "facts-report.mjs"), ...args], { encoding: "utf8" });
  }

  it("fixture: 150일 넘은 Fact, 오래된 강의, 잘못된 참조를 JSON으로 낸다", () => {
    const r = JSON.parse(run(["--json", `--content=${FIXTURE}`, "--now=2026-12-07"]));
    expect(r.staleFacts.map((f: { id: string }) => f.id)).toEqual(["demo.old"]);
    expect(r.olderLessons).toEqual([
      { lesson: "courses/demo/02-older.mdx", lastVerified: "2026-11-01", newestFactDate: "2026-12-01" },
    ]);
    expect(r.badRefs).toEqual([
      { lesson: "courses/demo/03-bad.mdx", id: "missing.id", reason: "unknown" },
      { lesson: "courses/demo/03-bad.mdx", id: "demo.unverified", reason: "low-confidence" },
    ]);
  });

  it("스크립트와 TS 규칙이 같은 결론을 낸다(경계 일수 포함)", () => {
    const file = JSON.parse(fs.readFileSync(path.join(FIXTURE, "facts", "facts.json"), "utf8"));
    for (const now of ["2026-12-07", "2027-04-30", "2027-05-01", "2027-05-31"]) {
      const r = JSON.parse(run(["--json", `--content=${FIXTURE}`, `--now=${now}`]));
      const expected = file.facts
        .filter((f: { verifiedAt: string }) => classifyAge(f.verifiedAt, at(now), POLICY) === "report")
        .map((f: { id: string }) => f.id)
        .sort();
      expect(r.staleFacts.map((f: { id: string }) => f.id).sort(), now).toEqual(expected);
    }
  });

  it("종료 코드 0, 표 출력에 항목이 보인다", () => {
    const out = run([`--content=${FIXTURE}`, "--now=2026-12-07"]);
    expect(out).toContain("demo.old");
    expect(out).toContain("02-older.mdx");
    expect(out).toContain("missing.id");
  });

  it("실제 콘텐츠: 오늘 기준 150일 초과 Fact가 없다는 것을 확인일로 검증한다", () => {
    const r = JSON.parse(run(["--json", "--now=2026-12-08"]));
    expect(r.totalFacts).toBe(loadFile().facts.length);
    expect(r.staleFacts).toEqual([]);
    expect(r.badRefs).toEqual([]);
  });

  it("알 수 없는 옵션이면 실패한다", () => {
    expect(() => execFileSync(process.execPath, [path.join("scripts", "facts-report.mjs"), "--nope"], { stdio: "pipe" })).toThrow();
  });
});
