// 사용법: pnpm img:webp incoming/<slug> public/img/guides/<slug>
// 입력 폴더의 png·jpg를 가로 1600px 이하 webp로 바꾸고, 300KB를 넘으면 품질을 낮춰 다시 만든다.
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const MAX_WIDTH = 1600;
const MAX_BYTES = 300 * 1024;
const QUALITIES = [82, 72, 62, 52];

async function convert(input, output) {
  for (const quality of QUALITIES) {
    const buffer = await sharp(input)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    if (buffer.length <= MAX_BYTES || quality === QUALITIES.at(-1)) {
      fs.writeFileSync(output, buffer);
      const { width, height } = await sharp(buffer).metadata();
      return { bytes: buffer.length, width, height, quality };
    }
  }
  throw new Error(`변환 실패: ${input}`);
}

async function main() {
  const [inDir, outDir] = process.argv.slice(2);
  if (!inDir || !outDir) {
    process.stderr.write("사용법: pnpm img:webp <입력 폴더> <출력 폴더>\n");
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const files = fs.readdirSync(inDir).filter((f) => /\.(png|jpe?g)$/i.test(f));
  if (files.length === 0) {
    process.stderr.write(`이미지가 없어요: ${inDir}\n`);
    process.exit(1);
  }
  let failed = false;
  for (const file of files) {
    const output = path.join(outDir, file.replace(/\.(png|jpe?g)$/i, ".webp"));
    const r = await convert(path.join(inDir, file), output);
    const over = r.bytes > MAX_BYTES;
    failed ||= over;
    process.stdout.write(
      `${over ? "넘음" : "완료"} ${output}  ${r.width}x${r.height}  ${Math.round(r.bytes / 1024)}KB  q${r.quality}\n`,
    );
  }
  if (failed) process.exit(2);
}

main();
