// 사용: node cookietest.mjs <복사본폴더> <라벨> <포트>
// 가짜 쿠키(sb-test-auth-token)가 있을 때/없을 때 헤더가 supabase 청크를 지연 로드하는지. supabase.co 요청은 브라우저에서 즉시 abort하고 시도만 기록.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
import { CHROME } from "./routes.mjs";
const [copy, label, port] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const { chromium } = createRequire(path.resolve(copy) + "/package.json")("@playwright/test");
const next = path.join(path.resolve(copy), ".next");
const isSb = (u) => { try { const f = path.join(next, new URL(u).pathname.replace(/^\/_next\//, "")); return /GoTrue|createBrowserClient|@supabase|supabase-js/.test(fs.readFileSync(f, "utf8")); } catch { return false; } };
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const out = {};
for (const p of ["/", "/news/2026-12-1w", "/login", "/signup"]) for (const cookie of [false, true]) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, isMobile: true });
  if (cookie) await ctx.addCookies([{ name: "sb-test-auth-token", value: "fake", url: `http://localhost:${port}` }]);
  const page = await ctx.newPage();
  const ext = [];
  await page.route(/supabase\.co/, (r) => { ext.push(r.request().method() + " " + r.request().url().replace(/\?.*/, "")); r.abort(); });
  const js = [];
  page.on("response", (r) => { if (r.url().endsWith(".js")) js.push(r.url()); });
  await page.goto(`http://localhost:${port}${p}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  const sb = [...new Set(js.filter(isSb))].map((u) => u.split("/").pop());
  out[`${p} cookie=${cookie}`] = { supabaseChunksLoaded: sb, supabaseRequestsAbortedInBrowser: ext };
  console.log(p.padEnd(20), "cookie=" + cookie, "sbChunks", sb.join(",") || "-", "| supabase.co attempts(aborted):", ext.length ? ext.join(" ; ") : "-");
  await ctx.close();
}
await browser.close();
fs.mkdirSync(path.join(root, "audit-results", label), { recursive: true });
fs.writeFileSync(path.join(root, "audit-results", label, "cookietest.json"), JSON.stringify(out, null, 1));
