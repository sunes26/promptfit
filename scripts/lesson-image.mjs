#!/usr/bin/env node
/**
 * 강의 그림 변환기: PNG/JPG/GIF → WebP (가로 최대 1600px, 300KB 이하).
 * 사용법: node scripts/lesson-image.mjs <입력 파일> <출력 .webp 경로> [가로 최대 px]
 * 출력: {"out": 경로, "width": n, "height": n, "bytes": n} 한 줄(JSON)
 * GIF는 애니메이션을 유지한다. 300KB를 넘으면 품질·가로를 줄여 다시 시도한다.
 */
import { mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";
import sharp from "sharp";

const MAX_BYTES = 300 * 1024;
const [input, output, maxArg] = process.argv.slice(2);
if (!input || !output || !output.endsWith(".webp")) {
  console.error("사용법: node scripts/lesson-image.mjs <입력> <출력.webp> [가로최대]");
  process.exit(1);
}

const animated = input.toLowerCase().endsWith(".gif");
let maxWidth = Math.min(Number(maxArg) || 1600, 1600);
let quality = 82;
mkdirSync(dirname(output), { recursive: true });

for (let attempt = 0; attempt < 8; attempt += 1) {
  const info = await sharp(input, { animated })
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality, effort: 5 })
    .toFile(output);
  const bytes = statSync(output).size;
  if (bytes <= MAX_BYTES) {
    const height = animated && info.pageHeight ? info.pageHeight : info.height;
    process.stdout.write(`${JSON.stringify({ out: output, width: info.width, height, bytes })}\n`);
    process.exit(0);
  }
  quality = Math.max(40, quality - 10);
  if (quality === 40) maxWidth = Math.round(maxWidth * 0.8);
}
console.error(`300KB 이하로 줄이지 못했어요: ${output}`);
process.exit(2);
