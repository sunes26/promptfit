// 사용: node report.mjs <복사본폴더(미사용)> <라벨> — bundle/headers/network/fontshift JSON -> <라벨>/tables-extra.md
import fs from "node:fs"; import path from "node:path";
import { ROUTES } from "./routes.mjs";
const [, label] = process.argv.slice(2);
const dir = path.join(path.resolve(import.meta.dirname, ".."), "audit-results", label);
const rd = (f) => (fs.existsSync(path.join(dir, f)) ? JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) : null);
const kb = (b) => (b / 1024).toFixed(1);
let md = "";
const b = rd("bundle.json");
if (b) {
  md += "\n### 라우트별 첫 로드 JS (HTML의 script src 합, 청크 파일을 로컬에서 압축해 계산)\n\n| 라우트 | HTTP | script 수 | 해제 KB | gzip KB(서버 실제 전송≈) | brotli q5 KB(참고) |\n|---|---|---|---|---|---|\n";
  for (const r of ROUTES) { const v = b.perRoute[r.key]; if (v) md += `| ${r.path} | ${v.status} | ${v.scripts} | ${kb(v.rawJs)} | ${kb(v.gzipJs)} | ${kb(v.brotliJs)} |\n`; }
  md += `\n### 모든 페이지가 로드하는 공통 청크 (${b.common.length}개, gzip 합 ${kb(b.common.reduce((a, c) => a + c.gzip, 0))} KB)\n\n| 청크 | 해제 KB | gzip KB | 내용 단서 |\n|---|---|---|---|\n`;
  for (const c of b.common) md += `| ${c.url.split("/").pop()} | ${kb(c.raw)} | ${kb(c.gzip)} | ${c.supabase ? "**Supabase 클라이언트**; " : ""}${c.markers.join(", ")} |\n`;
  md += `\n### 전체 청크 상위 15 (총 ${b.totalChunks}개)\n\n| 청크 | 해제 KB | gzip KB | 공통? | 내용 단서 |\n|---|---|---|---|---|\n`;
  const cs = new Set(b.common.map((c) => c.url));
  for (const c of b.top15) md += `| ${c.url.split("/").pop()} | ${kb(c.raw)} | ${kb(c.gzip)} | ${cs.has(c.url) ? "공통" : "-"} | ${c.supabase ? "**Supabase**; " : ""}${c.markers.join(", ")} |\n`;
}
const h = rd("headers.json");
if (h) {
  md += "\n### 응답 헤더 (curl, Accept-Encoding: br,gzip, 로컬 `next start`, TTFB=워밍 후 5회 중앙값)\n\n| 경로 | 상태 | TTFB ms | 전송/원본 B | Content-Encoding | Cache-Control | x-nextjs-prerender / postponed | X-Robots-Tag | robots 메타 |\n|---|---|---|---|---|---|---|---|---|\n";
  for (const v of Object.values(h)) md += `| ${v.path} | ${v.status} | ${v.ttfbMs} | ${v.sizeTransferred}/${v.sizeRaw} | ${v.contentEncoding} | ${v.cacheControl || "-"} | ${v.xNextjsPrerender ?? "-"} / ${v.xNextjsPostponed ?? "-"} | ${v.xRobotsTag ?? "-"} | ${(v.robotsMeta || "-").replace(/<meta name="robots" content="|"\/>/g, "")} |\n`;
  const any = Object.values(h).find((v) => v.contentType?.includes("html"));
  md += `\n보안 헤더(전 HTML 공통): HSTS=${any.hsts}, X-Content-Type-Options=${any.xcto}, X-Frame-Options=${any.xfo}, Referrer-Policy=${any.refpol}, Permissions-Policy=${any.permpol}, CSP=${any.csp ? "있음" : "없음"}\n`;
}
const n = rd("network.json");
if (n) {
  md += "\n### 브라우저 요청 수집 (Playwright + 시스템 Chrome, 모바일 412x823 DPR1.75, 스로틀링 없음, 캐시 비운 첫 방문)\n\n| 라우트 | 로드 중 요청 | 로드 전송 KB | 스크롤 후 추가 요청 | 추가 KB | 폰트 요청 | 이미지 요청 | 외부 도메인 | 중복 URL | CLS(로드/스크롤후) | LCP(ms,요소) |\n|---|---|---|---|---|---|---|---|---|---|---|\n";
  for (const [k, r] of Object.entries(n)) {
    const q = r.requests.filter((x) => x.phase !== "reload"), ld = q.filter((x) => x.phase === "load"), sc = q.filter((x) => x.phase === "scroll");
    const s = (a) => a.reduce((t, x) => t + (x.enc || 0), 0) / 1024;
    const d = {}; q.forEach((x) => (d[x.rel] = (d[x.rel] || 0) + 1));
    md += `| ${r.path} | ${ld.length} | ${s(ld).toFixed(0)} | ${sc.length} | ${s(sc).toFixed(0)} | ${q.filter((x) => x.type === "Font").length} | ${q.filter((x) => x.type === "Image").length} | ${q.filter((x) => x.external).length} | ${Object.values(d).filter((c) => c > 1).length} | ${r.clsLoad}/${r.clsAfterScroll} | ${r.metrics.load.lcp?.t}, ${r.metrics.load.lcp?.tag} |\n`;
  }
}
const f = rd("fontshift.json");
if (f) {
  md += "\n### 폰트 교체 layout shift 실험 (Slow 4G 1.6Mbps/150ms + CPU 4x, 3회; cold=캐시 비움 / warm=폰트 캐시됨 / blocked=woff2 차단=교체 없음)\n\n| 경로 | 변형 | CLS(3회) | LCP ms(3회) | 폰트 로딩 완료 ms |\n|---|---|---|---|---|\n";
  for (const [p, vs] of Object.entries(f)) for (const [v, runs] of Object.entries(vs)) md += `| ${p} | ${v} | ${runs.map((r) => r.cls.toFixed(3)).join("/")} | ${runs.map((r) => r.lcp).join("/")} | ${runs.map((r) => r.fonts[0]?.t ?? "-").join("/")} |\n`;
}
fs.writeFileSync(path.join(dir, "tables-extra.md"), md);
console.log(md.length, "chars");
