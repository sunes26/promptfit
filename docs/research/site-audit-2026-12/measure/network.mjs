// 사용: node network.mjs <복사본폴더> <라벨> <포트> [only=key,key]
// Playwright(시스템 Chrome)로 모바일 뷰포트에서 요청 전체·폰트·이미지·CLS(layout-shift 출처)·LCP 요소 수집. 스로틀링 없음(로컬).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { ROUTES, CHROME } from "./routes.mjs";

const [copy, label, port, onlyArg] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "audit-results", label);
fs.mkdirSync(outDir, { recursive: true });
const require = createRequire(path.resolve(copy) + "/package.json");
const { chromium } = require("@playwright/test");
const NET_ROUTES = ["home", "lesson-first-chat", "news", "news-week", "news-item-1", "board", "prompts", "login"];
const only = onlyArg ? onlyArg.split(",") : NET_ROUTES;

const initScript = () => {
  window.__m = { cls: 0, shifts: [], lcp: null, fcp: null, fontEvents: [], longTasks: [] };
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) {
      if (!e.hadRecentInput) window.__m.cls += e.value;
      window.__m.shifts.push({
        value: +e.value.toFixed(5), t: +e.startTime.toFixed(0), recent: e.hadRecentInput,
        sources: (e.sources || []).map((s) => ({
          node: s.node ? `${s.node.nodeName.toLowerCase()}${s.node.id ? "#" + s.node.id : ""}${s.node.className && typeof s.node.className === "string" ? "." + s.node.className.trim().split(/\s+/).slice(0, 3).join(".") : ""}` : "(removed)",
          text: s.node && s.node.textContent ? s.node.textContent.trim().slice(0, 30) : "",
          prev: [s.previousRect.x, s.previousRect.y, s.previousRect.width, s.previousRect.height].map(Math.round),
          cur: [s.currentRect.x, s.currentRect.y, s.currentRect.width, s.currentRect.height].map(Math.round),
        })),
      });
    }
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => {
    const e = l.getEntries().at(-1);
    window.__m.lcp = {
      t: Math.round(e.startTime), size: e.size, url: e.url, tag: e.element ? e.element.tagName.toLowerCase() : null,
      cls: e.element ? String(e.element.className).slice(0, 80) : null, text: e.element ? (e.element.textContent || "").trim().slice(0, 40) : null,
    };
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === "first-contentful-paint") window.__m.fcp = Math.round(e.startTime); }).observe({ type: "paint", buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.longTasks.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: "longtask", buffered: true });
  document.addEventListener("DOMContentLoaded", () => {
    document.fonts.addEventListener("loadingdone", (ev) => window.__m.fontEvents.push({ t: Math.round(performance.now()), faces: ev.fontfaces.map((f) => f.family + " " + f.unicodeRange.slice(0, 40)) }));
  });
};

const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const result = {};
for (const r of ROUTES.filter((x) => only.includes(x.key))) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(initScript);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  const reqs = new Map();
  let phase = "load";
  cdp.on("Network.requestWillBeSent", (e) => { reqs.set(e.requestId, { id: e.requestId, url: e.request.url, type: e.type, priority: e.request.initialPriority, phase, initiator: e.initiator.type, t: e.timestamp, enc: 0, data: 0 }); });
  cdp.on("Network.responseReceived", (e) => { const q = reqs.get(e.requestId); if (q) Object.assign(q, { status: e.response.status, mime: e.response.mimeType, fromDisk: e.response.fromDiskCache, fromSW: e.response.fromServiceWorker, cc: e.response.headers["cache-control"] || e.response.headers["Cache-Control"], ce: e.response.headers["content-encoding"] || null }); });
  cdp.on("Network.dataReceived", (e) => { const q = reqs.get(e.requestId); if (q) q.data += e.dataLength; });
  cdp.on("Network.loadingFinished", (e) => { const q = reqs.get(e.requestId); if (q) q.enc = e.encodedDataLength; });
  const url = `http://localhost:${port}${r.path}`;
  const resp = await page.goto(url, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  const m1 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__m)));
  // 끝까지 스크롤해 지연 로딩 이미지 확인
  phase = "scroll";
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 600) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(120); }
  await page.waitForTimeout(1500);
  const m2 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__m)));
  const dom = await page.evaluate(() => ({
    imgs: [...document.images].map((i) => ({ src: i.currentSrc.replace(location.origin, ""), nw: i.naturalWidth, nh: i.naturalHeight, cw: i.clientWidth, ch: i.clientHeight, loading: i.loading, fetchpriority: i.getAttribute("fetchpriority"), srcset: i.srcset ? i.srcset.split(",").length : 0 })),
    fonts: [...document.fonts].filter((f) => f.status !== "unloaded").map((f) => ({ family: f.family, status: f.status, range: f.unicodeRange.slice(0, 30), display: f.display })),
    fontFacesTotal: document.fonts.size,
    preloads: [...document.querySelectorAll('link[rel="preload"],link[rel="modulepreload"]')].map((l) => l.as + " " + l.getAttribute("href")),
    thirdPartyScripts: [...document.scripts].map((s) => s.src).filter((s) => s && !s.startsWith(location.origin)),
    docHeight: document.documentElement.scrollHeight,
  }));
  phase = "reload";
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  await cdp.detach();
  const all = [...reqs.values()];
  const origin = `http://localhost:${port}`;
  const rows = all.map((q) => ({ ...q, rel: q.url.startsWith(origin) ? q.url.slice(origin.length) : q.url, external: !q.url.startsWith(origin) && !q.url.startsWith("data:") }));
  result[r.key] = { path: r.path, status: resp.status(), clsLoad: +m1.cls.toFixed(4), clsAfterScroll: +m2.cls.toFixed(4), metrics: { load: m1, afterScroll: m2 }, dom, requests: rows };
  const n = (ph) => rows.filter((x) => x.phase === ph);
  const sum = (a) => a.reduce((s, x) => s + (x.enc || 0), 0);
  console.log(r.key.padEnd(20), "load:", n("load").length, "req", (sum(n("load")) / 1024).toFixed(0), "KB | scroll +", n("scroll").length, "req", (sum(n("scroll")) / 1024).toFixed(0), "KB | CLS", result[r.key].clsLoad, "->", result[r.key].clsAfterScroll, "| ext", rows.filter((x) => x.external).length);
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(outDir, "network.json"), JSON.stringify(result, null, 1));
