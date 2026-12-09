// 사용: node lh.mjs <복사본폴더> <라벨 after|before> <포트> [mobileRuns=3] [only=key,key]
// 모바일 기본 프리셋 N회 + 데스크톱 1회. JSON 원본은 <scratchpad>/audit-results/<라벨>/lh/ 에 저장.
import lighthouse from "lighthouse";
import desktopConfig from "lighthouse/core/config/desktop-config.js";
import * as chromeLauncher from "chrome-launcher";
import fs from "node:fs";
import path from "node:path";
import { ROUTES, CHROME } from "./routes.mjs";

const [copy, label, port, mobileRunsArg, onlyArg] = process.argv.slice(2);
const mobileRuns = Number(mobileRunsArg || 3);
const only = onlyArg ? onlyArg.split(",") : null;
const root = path.resolve(import.meta.dirname, "..");
const outDir = path.join(root, "audit-results", label, "lh");
fs.mkdirSync(outDir, { recursive: true });
process.env.CHROME_PATH = CHROME;

async function once(url, form) {
  const chrome = await chromeLauncher.launch({
    chromePath: CHROME,
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
  });
  try {
    const flags = { port: chrome.port, output: "json", onlyCategories: ["performance"], logLevel: "error" };
    const res = await lighthouse(url, flags, form === "desktop" ? desktopConfig : undefined);
    return res.report;
  } finally {
    try { await chrome.kill(); } catch {}
  }
}

for (const r of ROUTES) {
  if (only && !only.includes(r.key)) continue;
  if (r.key === "board-post") continue; // 글 없음
  if (process.env.LH_BOARD_ONCE && r.key === "board") continue; // 별도 1회 실행
  const runs = r.core ? mobileRuns : Math.min(mobileRuns, Number(process.env.LH_NONCORE_RUNS || mobileRuns));
  const jobs = [];
  for (let i = 1; i <= runs; i++) jobs.push(["mobile", i]);
  if (!process.env.LH_NO_DESKTOP) jobs.push(["desktop", 1]);
  for (const [form, i] of jobs) {
    const file = path.join(outDir, `${r.key}.${form}.${i}.json`);
    if (fs.existsSync(file)) continue;
    const t = Date.now();
    try {
      const report = await once(`http://localhost:${port}${r.path}`, form);
      fs.writeFileSync(file, report);
      console.log(`ok ${r.key} ${form} ${i} ${((Date.now() - t) / 1000).toFixed(0)}s`);
    } catch (e) {
      console.log(`FAIL ${r.key} ${form} ${i}: ${String(e.message).slice(0, 200)}`);
    }
  }
}
