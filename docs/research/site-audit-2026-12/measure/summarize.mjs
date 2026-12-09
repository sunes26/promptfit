// 사용: node summarize.mjs <복사본폴더(미사용)> <라벨>
// audit-results/<라벨>/lh/*.json -> lh-summary.json + lh-tables.md
import fs from "node:fs";
import path from "node:path";
import { ROUTES } from "./routes.mjs";
const [, label] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const dir = path.join(root, "audit-results", label, "lh");
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
const kb = (b) => (b == null ? "-" : (b / 1024).toFixed(0));
const sec = (ms) => (ms == null ? "-" : (ms / 1000).toFixed(2));
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".json"));
function parse(f) {
  const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const a = j.audits;
  const reqs = (a["network-requests"]?.details?.items || []).filter((x) => x.url && !x.url.startsWith("data:"));
  const script = reqs.filter((x) => x.resourceType === "Script");
  return {
    file: f, score: Math.round((j.categories.performance.score ?? 0) * 100),
    lcp: a["largest-contentful-paint"].numericValue, tbt: a["total-blocking-time"].numericValue, cls: a["cumulative-layout-shift"].numericValue,
    fcp: a["first-contentful-paint"].numericValue, si: a["speed-index"].numericValue, tti: a["interactive"]?.numericValue,
    bytes: a["total-byte-weight"].numericValue, requests: reqs.length,
    jsTransfer: script.reduce((s, x) => s + (x.transferSize || 0), 0), jsResource: script.reduce((s, x) => s + (x.resourceSize || 0), 0),
    imgTransfer: reqs.filter((x) => x.resourceType === "Image").reduce((s, x) => s + (x.transferSize || 0), 0),
    fontTransfer: reqs.filter((x) => x.resourceType === "Font").reduce((s, x) => s + (x.transferSize || 0), 0),
    fontCount: reqs.filter((x) => x.resourceType === "Font").length,
    lcpEl: a["largest-contentful-paint-element"]?.details?.items?.[0]?.items?.[0]?.node,
    lcpBreakdown: (a["largest-contentful-paint-element"]?.details?.items || []).slice(1).flatMap((t) => t.items || []).map((i) => `${i.phase || i.label}:${Math.round(i.timing ?? i.percent ?? 0)}`),
    unusedJs: (a["unused-javascript"]?.details?.items || []).slice(0, 5).map((i) => ({ url: i.url.replace(/^https?:\/\/[^/]+/, ""), total: i.totalBytes, wasted: i.wastedBytes })),
    unusedJsTotal: a["unused-javascript"]?.details?.overallSavingsBytes ?? 0,
    respImg: (a["uses-responsive-images"]?.details?.items || []).slice(0, 5).map((i) => ({ url: i.url.replace(/^https?:\/\/[^/]+/, ""), wasted: i.wastedBytes })),
    modernImg: (a["modern-image-formats"]?.details?.items || []).slice(0, 5).map((i) => ({ url: i.url.replace(/^https?:\/\/[^/]+/, ""), wasted: i.wastedBytes })),
    fontDisplay: (a["font-display"]?.details?.items || []).slice(0, 5).map((i) => ({ url: i.url.replace(/^https?:\/\/[^/]+/, ""), wasted: i.wastedMs })),
    fontDisplayScore: a["font-display"]?.score,
    layoutShifts: (a["layout-shifts"]?.details?.items || []).slice(0, 5).map((i) => ({ node: i.node?.selector || i.node?.nodeLabel, score: i.score })),
    thirdParty: (a["third-party-summary"]?.details?.items || []).slice(0, 5).map((i) => ({ entity: i.entity?.text || i.entity, transfer: i.transferSize, blocking: i.blockingTime })),
    renderBlocking: (a["render-blocking-resources"]?.details?.items || []).slice(0, 5).map((i) => ({ url: i.url.replace(/^https?:\/\/[^/]+/, ""), wasted: i.wastedMs, bytes: i.totalBytes })),
    bootup: (a["bootup-time"]?.details?.items || []).slice(0, 3).map((i) => ({ url: i.url.replace(/^https?:\/\/[^/]+/, ""), scripting: Math.round(i.scripting), total: Math.round(i.total) })),
    env: { ua: j.environment?.hostUserAgent, benchmark: j.environment?.benchmarkIndex, lh: j.lighthouseVersion, throttling: j.configSettings?.throttlingMethod, form: j.configSettings?.formFactor, cpuSlow: j.configSettings?.throttling?.cpuSlowdownMultiplier, rtt: j.configSettings?.throttling?.rttMs, kbps: j.configSettings?.throttling?.throughputKbps },
  };
}
const parsed = files.map(parse);
const summary = {};
for (const r of ROUTES) {
  for (const form of ["mobile", "desktop"]) {
    const runs = parsed.filter((p) => p.file.startsWith(`${r.key}.${form}.`));
    if (!runs.length) continue;
    const m = (k) => med(runs.map((x) => x[k]));
    const rep = [...runs].sort((x, y) => Math.abs(x.score - m("score")) - Math.abs(y.score - m("score")))[0];
    summary[`${r.key}.${form}`] = { n: runs.length, scores: runs.map((x) => x.score), score: m("score"), lcp: m("lcp"), tbt: m("tbt"), cls: m("cls"), fcp: m("fcp"), si: m("si"), bytes: m("bytes"), requests: m("requests"), jsTransfer: m("jsTransfer"), jsResource: m("jsResource"), imgTransfer: m("imgTransfer"), fontTransfer: m("fontTransfer"), fontCount: m("fontCount"), rep };
  }
}
fs.writeFileSync(path.join(root, "audit-results", label, "lh-summary.json"), JSON.stringify(summary, null, 1));
let md = "";
for (const form of ["mobile", "desktop"]) {
  md += `\n### Lighthouse ${form === "mobile" ? "모바일(기본 프리셋, 중앙값)" : "데스크톱(1회)"}\n\n| 라우트 | n | 점수(개별) | LCP s | TBT ms | CLS | FCP s | SI s | 전송 KB | 요청 | JS 전송/해제 KB | 이미지 KB | 폰트 요청/KB |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
  for (const r of ROUTES) {
    const s = summary[`${r.key}.${form}`]; if (!s) continue;
    md += `| ${r.path} | ${s.n} | ${s.score} (${s.scores.join("/")}) | ${sec(s.lcp)} | ${Math.round(s.tbt)} | ${s.cls.toFixed(3)} | ${sec(s.fcp)} | ${sec(s.si)} | ${kb(s.bytes)} | ${s.requests} | ${kb(s.jsTransfer)}/${kb(s.jsResource)} | ${kb(s.imgTransfer)} | ${s.fontCount}/${kb(s.fontTransfer)} |\n`;
  }
}
md += `\n### 모바일 대표 실행(중앙 점수에 가장 가까운 실행)의 감사 상세\n`;
for (const r of ROUTES) {
  const s = summary[`${r.key}.mobile`]; if (!s) continue; const x = s.rep;
  md += `\n**${r.path}**\n- LCP 요소: ${x.lcpEl ? `\`${x.lcpEl.selector}\` (${(x.lcpEl.snippet || "").slice(0, 110).replace(/\n/g, " ")})` : "-"}\n`;
  md += `- unused-javascript(총 절감 ${kb(x.unusedJsTotal)} KB): ${x.unusedJs.map((i) => `${i.url.split("/").pop().slice(0, 28)} ${kb(i.wasted)}/${kb(i.total)}KB`).join(", ") || "-"}\n`;
  md += `- uses-responsive-images: ${x.respImg.map((i) => `${i.url.slice(0, 60)} -${kb(i.wasted)}KB`).join(", ") || "통과/없음"}\n`;
  md += `- modern-image-formats: ${x.modernImg.map((i) => `${i.url.slice(0, 60)} -${kb(i.wasted)}KB`).join(", ") || "통과/없음"}\n`;
  md += `- font-display: ${x.fontDisplay.length ? x.fontDisplay.map((i) => `${i.url.split("/").pop()} ${Math.round(i.wasted)}ms`).join(", ") : "통과/없음"}\n`;
  md += `- layout-shifts: ${x.layoutShifts.map((i) => `${i.node} ${Number(i.score).toFixed(3)}`).join(", ") || "없음"}\n`;
  md += `- third-party: ${x.thirdParty.map((i) => `${i.entity} ${kb(i.transfer)}KB/blk ${Math.round(i.blocking || 0)}ms`).join(", ") || "없음"}\n`;
  md += `- render-blocking: ${x.renderBlocking.map((i) => `${i.url.split("/").pop()} ${Math.round(i.wasted)}ms/${kb(i.bytes)}KB`).join(", ") || "없음"}\n`;
  md += `- bootup 상위: ${x.bootup.map((i) => `${i.url.split("/").pop().slice(0, 28)} script ${i.scripting}ms`).join(", ") || "-"}\n`;
}
const e = parsed[0]?.env;
md += `\n측정 환경(Lighthouse): v${e?.lh}, ${e?.ua}, benchmarkIndex ${e?.benchmark}, 모바일 throttling=${e?.throttling}(CPU x${e?.cpuSlow}, RTT ${e?.rtt}ms, ${e?.kbps}Kbps)\n`;
fs.writeFileSync(path.join(root, "audit-results", label, "lh-tables.md"), md);
console.log(md.slice(0, 6000));
