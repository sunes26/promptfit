// 사용법: node scripts/facts-report.mjs [--json] [--now=YYYY-MM-DD] [--content=<폴더>]
// 낡은 사실 리포트. 빌드를 막지 않는다(종료 코드 0). 파일을 못 읽는 등 스크립트 오류만 1.
//  1) 확인일이 reportAfterDays(기본 150일)를 넘은 Fact
//  2) 강의 lastVerified가 본문이 부르는 Fact의 최신 확인일보다 오래된 강의(design §7-3, 결정 8)
//  3) 본문이 부르는데 없거나 신뢰도 L인 Fact id (참고용. 테스트가 실패로 막는다)
// 판단 규칙은 src/lib/content/facts.age.ts·facts.refs.ts 와 같다. 둘이 어긋나지 않는지 tests/unit/facts.test.ts 가 비교한다.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";

const DAY_MS = 86_400_000;

function parseArgs(argv) {
  const opts = { json: false, now: undefined, content: process.env.CONTENT_DIR ?? "content" };
  for (const a of argv) {
    if (a === "--json") opts.json = true;
    else if (a.startsWith("--now=")) opts.now = a.slice("--now=".length);
    else if (a.startsWith("--content=")) opts.content = a.slice("--content=".length);
    else throw new Error(`알 수 없는 옵션: ${a}`);
  }
  return opts;
}

export function ageInDays(verifiedAt, nowMs) {
  const start = Date.parse(`${verifiedAt}T00:00:00Z`);
  if (Number.isNaN(start)) return Number.NaN;
  return Math.max(0, Math.floor((nowMs - start) / DAY_MS));
}

function stripCode(body) {
  return body.replace(/```[\s\S]*?```/g, "").replace(/~~~[\s\S]*?~~~/g, "").replace(/`[^`\n]*`/g, "");
}

export function extractFactRefs(body) {
  const ids = [];
  for (const m of stripCode(body).matchAll(/<Fact\b([^>]*)>/g)) {
    const id = /\bid="([^"]+)"/.exec(m[1])?.[1];
    if (id) ids.push(id);
  }
  return ids;
}

function listMdx(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return listMdx(p);
      return e.name.endsWith(".mdx") && !e.name.startsWith("_") ? [p] : [];
    })
    .sort();
}

function isoOf(v) {
  return v instanceof Date ? v.toISOString().slice(0, 10) : String(v);
}

export function buildReport({ contentDir, nowMs }) {
  const factsPath = path.join(contentDir, "facts", "facts.json");
  const { policy, facts } = JSON.parse(fs.readFileSync(factsPath, "utf8"));
  const byId = new Map(facts.map((f) => [f.id, f]));

  const staleFacts = facts
    .map((f) => ({ id: f.id, verifiedAt: f.verifiedAt, confidence: f.confidence, days: ageInDays(f.verifiedAt, nowMs) }))
    .filter((f) => Number.isNaN(f.days) || f.days > policy.reportAfterDays)
    .sort((a, b) => b.days - a.days || a.id.localeCompare(b.id));

  const olderLessons = [];
  const badRefs = [];
  for (const file of listMdx(path.join(contentDir, "courses"))) {
    const rel = path.relative(contentDir, file).split(path.sep).join("/");
    const { data, content } = matter(fs.readFileSync(file, "utf8"));
    const refs = [...new Set(extractFactRefs(content))];
    if (refs.length === 0) continue;
    const dates = [];
    for (const id of refs) {
      const f = byId.get(id);
      if (!f) badRefs.push({ lesson: rel, id, reason: "unknown" });
      else {
        if (f.confidence === "L") badRefs.push({ lesson: rel, id, reason: "low-confidence" });
        dates.push(f.verifiedAt);
      }
    }
    const newest = dates.reduce((max, d) => (max === undefined || d > max ? d : max), undefined);
    const lastVerified = isoOf(data.lastVerified);
    if (newest !== undefined && lastVerified < newest) {
      olderLessons.push({ lesson: rel, lastVerified, newestFactDate: newest });
    }
  }

  return {
    now: new Date(nowMs).toISOString().slice(0, 10),
    policy,
    totalFacts: facts.length,
    staleFacts,
    olderLessons,
    badRefs,
  };
}

function printTable(report) {
  const out = [];
  out.push(`기준일 ${report.now} · Fact ${report.totalFacts}개 · ${report.policy.reportAfterDays}일 초과 기준`);
  out.push("");
  out.push(`[1] 확인일이 ${report.policy.reportAfterDays}일을 넘은 Fact: ${report.staleFacts.length}개`);
  for (const f of report.staleFacts) out.push(`  - ${f.id}  확인일 ${f.verifiedAt}  (${Number.isNaN(f.days) ? "날짜 오류" : `${f.days}일`}, ${f.confidence})`);
  out.push("");
  out.push(`[2] 강의 lastVerified가 참조 Fact 최신 확인일보다 오래된 강의: ${report.olderLessons.length}개`);
  for (const l of report.olderLessons) out.push(`  - ${l.lesson}  lastVerified ${l.lastVerified} < Fact 최신 ${l.newestFactDate}`);
  out.push("");
  out.push(`[3] 없는 id / 신뢰도 L 참조: ${report.badRefs.length}개`);
  for (const b of report.badRefs) out.push(`  - ${b.lesson}  ${b.id}  (${b.reason === "unknown" ? "없는 id" : "신뢰도 L"})`);
  return out.join("\n");
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.now !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(opts.now)) throw new Error("--now는 YYYY-MM-DD 형식이에요");
  // 리포트 스크립트는 서버 프리렌더와 무관하다. 현재 시각을 직접 읽어도 된다.
  const nowMs = opts.now ? Date.parse(`${opts.now}T00:00:00Z`) : Date.now();
  const report = buildReport({ contentDir: path.resolve(opts.content), nowMs });
  console.log(opts.json ? JSON.stringify(report, null, 2) : printTable(report));
}

// 테스트가 buildReport를 import 해도 main이 돌지 않도록, 직접 실행했을 때만 실행한다.
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  try {
    main();
  } catch (e) {
    console.error(`facts:report 실패: ${e instanceof Error ? e.message : String(e)}`);
    process.exit(1);
  }
}
