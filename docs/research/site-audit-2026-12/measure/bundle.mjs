// 사용: node bundle.mjs <복사본폴더> <라벨> <포트>
// 라우트 HTML이 참조하는 script src의 gzip/brotli 합, 공통 청크, 상위 청크, Supabase 문자열 grep.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { ROUTES } from "./routes.mjs";

const [copy, label, port] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "audit-results", label);
fs.mkdirSync(outDir, { recursive: true });
const next = path.join(path.resolve(copy), ".next");
const gz = (b) => zlib.gzipSync(b, { level: 9 }).length;
const br = (b) => zlib.brotliCompressSync(b, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } }).length; // next 서버는 br 미사용 가능성 → 참고치
const cache = new Map();
function chunkInfo(urlPath) {
  const clean = urlPath.split("?")[0];
  if (cache.has(clean)) return cache.get(clean);
  const f = path.join(next, clean.replace(/^\/_next\//, ""));
  let info = null;
  if (fs.existsSync(f)) {
    const b = fs.readFileSync(f);
    const s = b.toString("utf8");
    info = {
      url: clean, raw: b.length, gzip: gz(b), brotli: br(b),
      supabase: /@supabase|GoTrue|createBrowserClient|supabase\.co|PostgrestClient|supabase-js/i.test(s),
      markers: ["react-dom", "scheduler", "GoTrue", "postgrest", "realtime", "createBrowserClient", "supabase.co", "zod", "next/dist", "Hydration", "IntersectionObserver", "mdx"].filter((m) => s.includes(m)),
    };
  }
  cache.set(clean, info);
  return info;
}

const perRoute = {};
for (const r of ROUTES) {
  const res = await fetch(`http://localhost:${port}${r.path}`, { headers: { "accept-encoding": "identity" } });
  const html = await res.text();
  const srcs = [...new Set([...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]))].filter((s) => s.includes("/_next/static/"));
  const preloadJs = [...new Set([...html.matchAll(/<link[^>]+rel="(?:preload|modulepreload)"[^>]+href="([^"]+\.js[^"]*)"/g)].map((m) => m[1]))];
  const list = srcs.map((s) => chunkInfo(s)).filter(Boolean);
  perRoute[r.key] = {
    path: r.path, status: res.status, htmlBytes: Buffer.byteLength(html),
    scripts: list.length, rawJs: list.reduce((a, c) => a + c.raw, 0),
    gzipJs: list.reduce((a, c) => a + c.gzip, 0), brotliJs: list.reduce((a, c) => a + c.brotli, 0),
    supabaseChunks: list.filter((c) => c.supabase).map((c) => ({ url: c.url, raw: c.raw, gzip: c.gzip })),
    chunkUrls: list.map((c) => c.url), preloadJsCount: preloadJs.length,
  };
}
const ok = Object.values(perRoute).filter((r) => r.status === 200);
const common = ok.length ? ok[0].chunkUrls.filter((u) => ok.every((r) => r.chunkUrls.includes(u))) : [];
const commonInfo = common.map((u) => chunkInfo(u));
// 전체 청크
const all = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith(".js")) all.push(chunkInfo("/_next/" + path.relative(next, p).replaceAll("\\", "/")));
  }
})(path.join(next, "static", "chunks"));
all.sort((a, b) => b.gzip - a.gzip);
const supabaseAll = all.filter((c) => c.supabase).map((c) => ({ url: c.url, raw: c.raw, gzip: c.gzip, inCommon: common.includes(c.url) }));
fs.writeFileSync(path.join(outDir, "bundle.json"), JSON.stringify({ perRoute, common: commonInfo, top15: all.slice(0, 15), supabaseAll, totalChunks: all.length }, null, 1));
console.log("route first-load JS (gzip KB)");
for (const [k, v] of Object.entries(perRoute)) console.log(k.padEnd(22), v.status, v.scripts, "scripts", (v.rawJs / 1024).toFixed(0), "raw", (v.gzipJs / 1024).toFixed(0), "gzip");
console.log("common:", commonInfo.length, "chunks", (commonInfo.reduce((a, c) => a + c.gzip, 0) / 1024).toFixed(0), "KB gz");
console.log("supabase chunks:", JSON.stringify(supabaseAll));
