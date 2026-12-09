// 사용: node fontshift.mjs <복사본폴더> <라벨> <포트> [reps=3]
// 느린 4G + CPU 4x 에서 폰트 교체(font-display:swap)로 인한 layout shift 정량화.
// 변형: cold(캐시 비움) / warm(폰트·CSS 캐시됨) / blocked(woff2 요청 차단=교체 없음).
import { createRequire } from "node:module";
import fs from "node:fs"; import path from "node:path";
import { CHROME } from "./routes.mjs";
const [copy, label, port, repsArg] = process.argv.slice(2);
const reps = Number(repsArg || 3);
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "audit-results", label); fs.mkdirSync(outDir, { recursive: true });
const { chromium } = createRequire(path.resolve(copy) + "/package.json")("@playwright/test");
const PATHS = ["/", "/courses/beginner/first-chat", "/news/2026-12-1w", "/login", "/prompts"];
const init = () => {
  window.__m = { cls: 0, shifts: [], fonts: [], lcp: null };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) window.__m.cls += e.value; window.__m.shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).slice(0, 3).map((s) => (s.node ? s.node.nodeName.toLowerCase() + (typeof s.node.className === "string" && s.node.className ? "." + s.node.className.trim().split(/\s+/).slice(0, 2).join(".") : "") : "?") + " " + [s.previousRect.y, s.previousRect.height].map(Math.round).join("->") + "/" + [s.currentRect.y, s.currentRect.height].map(Math.round).join("->")) }); } }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => { const e = l.getEntries().at(-1); window.__m.lcp = Math.round(e.startTime); }).observe({ type: "largest-contentful-paint", buffered: true });
  document.addEventListener("DOMContentLoaded", () => document.fonts.addEventListener("loadingdone", (ev) => window.__m.fonts.push({ t: Math.round(performance.now()), n: ev.fontfaces.length })));
};
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const out = {};
for (const p of PATHS) {
  out[p] = {};
  for (const variant of ["cold", "warm", "blocked"]) {
    const runs = [];
    for (let i = 0; i < reps; i++) {
      const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable"); await cdp.send("Network.clearBrowserCache");
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      if (variant === "blocked") await page.route(/\.woff2(\?|$)/, (r) => r.abort());
      await page.addInitScript(init);
      const url = `http://localhost:${port}${p}`;
      if (variant === "warm") { await page.goto(url, { waitUntil: "networkidle" }); await page.waitForTimeout(500); await page.goto("about:blank"); }
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForTimeout(2500);
      runs.push(await page.evaluate(() => JSON.parse(JSON.stringify(window.__m))));
      await ctx.close();
    }
    out[p][variant] = runs;
    const cls = runs.map((r) => +r.cls.toFixed(3));
    console.log(p.padEnd(32), variant.padEnd(8), "CLS", cls.join("/"), "LCP", runs.map((r) => r.lcp).join("/"), "fontDone", runs.map((r) => (r.fonts[0] ? r.fonts[0].t : "-")).join("/"), "shifts", runs[0].shifts.length);
  }
}
await browser.close();
fs.writeFileSync(path.join(outDir, "fontshift.json"), JSON.stringify(out, null, 1));
