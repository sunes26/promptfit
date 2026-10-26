// 사용법: pnpm img:webp incoming/<slug> public/img/guides/<slug>
// 입력 폴더 바로 아래의 png·jpg(하위 폴더는 보지 않음)를 가로 1600px 이하 webp로 바꾸고,
// 300KB를 넘으면 품질을 낮춰 다시 만든다. 사진의 회전 정보(EXIF)를 반영한다.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const MAX_WIDTH = 1600;
const MAX_BYTES = 300 * 1024;
const QUALITIES = [82, 72, 62, 52];

async function convert(input, output) {
  let result;
  for (const quality of QUALITIES) {
    const buffer = await sharp(input)
      .rotate()
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    result = { buffer, quality };
    if (buffer.length <= MAX_BYTES) break;
  }
  fs.writeFileSync(output, result.buffer);
  const { width, height } = await sharp(result.buffer).metadata();
  return { bytes: result.buffer.length, width, height, quality: result.quality };
}

function outputName(file) {
  return file.replace(/\.(png|jpe?g)$/i, ".webp");
}

async function main() {
  const [inDir, outDir] = process.argv.slice(2);
  if (!inDir || !outDir) {
    process.stderr.write("사용법: pnpm img:webp <입력 폴더> <출력 폴더>\n");
    process.exit(1);
  }
  const files = fs.readdirSync(inDir).filter((f) => /\.(png|jpe?g)$/i.test(f));
  if (files.length === 0) {
    process.stderr.write(`이미지가 없어요: ${inDir}\n`);
    process.exit(1);
  }
  const names = files.map(outputName);
  const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
  if (duplicates.length > 0) {
    process.stderr.write(`같은 이름으로 바뀌는 파일이 있어요(예: a.png와 a.jpg): ${[...new Set(duplicates)].join(", ")}\n`);
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  let failed = false;
  for (const file of files) {
    const output = path.join(outDir, outputName(file));
    try {
      const r = await convert(path.join(inDir, file), output);
      const over = r.bytes > MAX_BYTES;
      failed ||= over;
      process.stdout.write(
        `${over ? "넘음" : "완료"} ${output}  ${r.width}x${r.height}  ${Math.round(r.bytes / 1024)}KB  q${r.quality}\n`,
      );
    } catch (error) {
      failed = true;
      process.stderr.write(`실패 ${file}: ${error instanceof Error ? error.message : String(error)}\n`);
    }
  }
  if (failed) process.exit(2);
}

main().catch((error) => {
  process.stderr.write(`변환을 멈췄어요: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
