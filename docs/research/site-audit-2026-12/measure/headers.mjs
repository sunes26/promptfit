// 사용: node headers.mjs <복사본폴더(미사용)> <라벨> <포트>
// curl -w 로 TTFB(5회 중앙값, 첫 요청 제외 아님: 1회 워밍 후 5회), 상태, 압축, 크기, 헤더 수집.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ROUTES } from "./routes.mjs";

const [, label, port] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "audit-results", label);
fs.mkdirSync(outDir, { recursive: true });
const curl = (args) => execFileSync("curl", ["-s", ...args], { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const FMT = "%{time_starttransfer} %{time_total} %{http_code} %{size_download}";
const extra = [
  { key: "robots", path: "/robots.txt" }, { key: "sitemap", path: "/sitemap.xml" }, { key: "llms", path: "/llms.txt" },
  { key: "search-index", path: "/search-index.json" }, { key: "og-image", path: "/opengraph-image" },
];
const out = {};
for (const r of [...ROUTES, ...extra]) {
  const url = `http://localhost:${port}${r.path}`;
  curl(["-o", "/dev/null", "-H", "Accept-Encoding: br,gzip", url]); // 워밍
  const ttfb = [], total = [];
  let code, sizeGz;
  for (let i = 0; i < 5; i++) {
    const [a, b, c, d] = curl(["-o", "/dev/null", "-H", "Accept-Encoding: br,gzip", "-w", FMT, url]).trim().split(" ");
    ttfb.push(+a * 1000); total.push(+b * 1000); code = c; sizeGz = +d;
  }
  const rawSize = +curl(["-o", "/dev/null", "-H", "Accept-Encoding: identity", "-w", "%{size_download}", url]);
  const hdr = curl(["-D", "-", "-o", "/dev/null", "-H", "Accept-Encoding: br,gzip", url]);
  const h = {};
  for (const line of hdr.split(/\r?\n/).slice(1)) { const i = line.indexOf(":"); if (i > 0) h[line.slice(0, i).toLowerCase()] = line.slice(i + 1).trim(); }
  const html = ["text/html"].some((t) => (h["content-type"] || "").includes(t)) ? curl(["-H", "Accept-Encoding: identity", url]) : "";
  out[r.key] = {
    path: r.path, status: +code, ttfbMs: +med(ttfb).toFixed(1), ttfbAll: ttfb.map((x) => +x.toFixed(1)), totalMs: +med(total).toFixed(1),
    sizeTransferred: sizeGz, sizeRaw: rawSize, contentEncoding: h["content-encoding"] || "(none)",
    contentType: h["content-type"], cacheControl: h["cache-control"], xNextjsCache: h["x-nextjs-cache"], xNextjsPrerender: h["x-nextjs-prerender"],
    xNextjsPostponed: h["x-nextjs-postponed"], xNextjsStaleTime: h["x-nextjs-stale-time"], xRobotsTag: h["x-robots-tag"], etag: h["etag"],
    hsts: h["strict-transport-security"], xcto: h["x-content-type-options"], xfo: h["x-frame-options"], refpol: h["referrer-policy"], permpol: h["permissions-policy"], csp: h["content-security-policy"],
    link: h["link"] ? h["link"].slice(0, 300) : undefined,
    robotsMeta: html ? (html.match(/<meta[^>]+name="robots"[^>]*>/i) || [null])[0] : undefined,
  };
  console.log(r.key.padEnd(22), code, out[r.key].ttfbMs + "ms", sizeGz + "B", out[r.key].contentEncoding);
}
fs.writeFileSync(path.join(outDir, "headers.json"), JSON.stringify(out, null, 1));
