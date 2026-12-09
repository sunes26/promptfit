// 사용: node clsshots.mjs <복사본폴더> <라벨> <포트>
// 라우트×시나리오(A 새 방문자 / B 안전카드 2장 완료 / C 11·12·13 완료) 첫 화면 스크린샷 3단계 + layout-shift 상세 + 배너/알림 DOM 점검. 스로틀 없음.
import { createRequire } from "node:module"; import fs from "node:fs"; import path from "node:path";
import { ROUTES, CHROME } from "./routes.mjs";
const [copy, label, port] = process.argv.slice(2);
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "audit-results", "cls", label); const shotDir = path.join(outDir, "shots");
fs.mkdirSync(shotDir, { recursive: true });
const { chromium } = createRequire(path.resolve(copy) + "/package.json")("@playwright/test");
const done = (ids) => JSON.stringify({ version: 1, lessons: Object.fromEntries(ids.map((id) => [id, { lessonId: id, courseId: "beginner", tabsSeen: [], completedAt: "2026-12-01T00:00:00.000Z" }])), lastPosition: {}, badges: {}, waitlist: [], bookmarks: [] });
const SCEN = { A: null, B: done(["beginner-12", "beginner-13"]), C: done(["beginner-11", "beginner-12", "beginner-13"]) };
const init = () => {
  window.__m = { cls: 0, shifts: [] };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) { if (!e.hadRecentInput) window.__m.cls += e.value; window.__m.shifts.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).map((s) => (s.node ? s.node.nodeName.toLowerCase() + (typeof s.node.className === "string" && s.node.className ? "." + s.node.className.trim().split(/\s+/).slice(0, 2).join(".") : "") : "?") + " y" + Math.round(s.previousRect.y) + "->" + Math.round(s.currentRect.y) + " h" + Math.round(s.previousRect.height) + "->" + Math.round(s.currentRect.height)) }); } }).observe({ type: "layout-shift", buffered: true });
};
const probe = () => {
  const q = (s) => [...document.querySelectorAll(s)];
  const info = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return { tag: el.tagName.toLowerCase(), attrs: [...el.attributes].map((a) => a.name).filter((n) => n.startsWith("data-") || n === "role" || n === "aria-label").join(","), pos: cs.position, y: Math.round(r.y), h: Math.round(r.height), w: Math.round(r.width), text: (el.textContent || "").trim().slice(0, 30) }; };
  const fixed = q("body *").filter((el) => getComputedStyle(el).position === "fixed").map(info);
  const notes = q("[data-safety-gate],[data-prerequisite-note],[role=note]").map(info);
  const ln = document.querySelector("[data-lesson-notices]"); const lessonNotices = ln ? { ...info(ln), innerH: Math.round(ln.firstElementChild.getBoundingClientRect().height), kids: ln.firstElementChild.children.length, cs: (() => { const c = getComputedStyle(ln.firstElementChild); return { bg: c.backgroundColor, pad: c.padding, shadow: c.boxShadow }; })() } : null;
  const bar = [...document.querySelectorAll("body *")].filter((el) => getComputedStyle(el).position === "fixed" && el.getBoundingClientRect().bottom >= innerHeight - 1 && el.getBoundingClientRect().height > 30 && !el.hasAttribute("data-lesson-notices")).map((el) => ({ tag: el.tagName.toLowerCase(), h: Math.round(el.getBoundingClientRect().height), top: Math.round(el.getBoundingClientRect().top) }));
  const header = document.querySelector("article header");
  // 흐름 안에 높이 0인 빈 래퍼(아티클 안 직계 자식 중 자식 없고 높이 0 + 마진)가 있나
  const art = document.querySelector("article");
  const gaps = art ? [...art.querySelectorAll(":scope > div > *")].slice(0, 4).map((el) => ({ tag: el.tagName.toLowerCase(), h: Math.round(el.getBoundingClientRect().height), mb: getComputedStyle(el).marginBottom, mt: getComputedStyle(el).marginTop, kids: el.children.length })) : [];
  return { lessonNotices, bottomBars: bar, headerY: header ? Math.round(header.getBoundingClientRect().y) : null, notes, fixed, articleChildren: gaps, bodyScrollH: document.documentElement.scrollHeight };
};
const browser = await chromium.launch({ executablePath: CHROME, headless: true });
const out = {};
for (const r of ROUTES) for (const [sc, store] of Object.entries(SCEN)) {
  const key = `${r.key}.${sc}`;
  // ① JS 비활성(서버 HTML만): 시나리오 무관 → A에서만
  if (sc === "A") {
    const c0 = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true, javaScriptEnabled: false });
    const p0 = await c0.newPage(); await p0.goto(`http://localhost:${port}${r.path}`, { waitUntil: "load" });
    await p0.screenshot({ path: path.join(shotDir, `${r.key}.1-nojs.png`) }); await c0.close();
  }
  const ctx = await browser.newContext({ viewport: { width: 412, height: 823 }, deviceScaleFactor: 1.75, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.addInitScript(init);
  if (store) await page.addInitScript((s) => { try { localStorage.setItem("promptfit:progress:v1", s); } catch {} }, store);
  let early = null;
  page.once("load", async () => { try { await page.screenshot({ path: path.join(shotDir, `${r.key}.${sc}.2-load.png`) }); early = await page.evaluate(() => JSON.parse(JSON.stringify(window.__m))); } catch {} });
  await page.goto(`http://localhost:${port}${r.path}`, { waitUntil: "load" });
  await page.waitForLoadState("networkidle"); await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(shotDir, `${r.key}.${sc}.3-stable.png`) });
  const m = await page.evaluate(() => JSON.parse(JSON.stringify(window.__m)));
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(shotDir, `${r.key}.${sc}.4-scrolled-end.png`) }); await page.evaluate(() => window.scrollTo(0, 0));
  const dom = await page.evaluate(probe);
  out[key] = { clsAtLoadShot: early ? +early.cls.toFixed(4) : null, cls: +m.shifts.reduce((a, s) => a + s.v, 0).toFixed(4), shifts: m.shifts, dom };
  console.log(key.padEnd(26), "CLS", out[key].cls, "notes", dom.notes.length, "fixed", dom.fixed.length, "headerY", dom.headerY, m.shifts.map((s) => s.v + "@" + s.t).join(","));
  await ctx.close();
}
await browser.close();
fs.writeFileSync(path.join(outDir, "clsshots.json"), JSON.stringify(out, null, 1));
