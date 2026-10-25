// 사용법: node scripts/shot.mjs <url> <outPrefix> [width] [segmentHeight]
// 전체 페이지를 segmentHeight 높이 조각으로 나눠 저장한다(<outPrefix>-0.png …).
import { chromium } from "@playwright/test";
const [url, prefix, width = "1440", seg = "1600"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
await page.goto(url, { waitUntil: "networkidle" });
const height = await page.evaluate(() => document.documentElement.scrollHeight);
const n = Math.ceil(height / Number(seg));
for (let i = 0; i < n; i++) {
  const y = i * Number(seg);
  await page.screenshot({ path: `${prefix}-${i}.png`, fullPage: true, clip: { x: 0, y, width: Number(width), height: Math.min(Number(seg), height - y) } });
}
console.log(`${n} segments, height ${height}`);
await browser.close();
