// "Speech P" 브랜드 아이콘을 한 번에 다시 만든다: node scripts/build-brand-icons.mjs (npm run icons:build)
// 도형의 원본은 docs/brand/logo-exploration/speech-p/svg/mark.svg 이다.
// (같은 도형이 src/lib/brand/mark-svg.ts, src/components/layout/BrandMark.tsx 에도 있다. 고치면 함께 맞춘다.)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FAVICON_SVG = join(ROOT, "docs/brand/logo-exploration/speech-p/svg/favicon.svg");
const BLUE = "#2f6bf2";

const MASK_SHAPES =
  '<rect width="100" height="100" fill="#000"/>' +
  '<g fill="#fff" transform="translate(-2 -1)">' +
  '<rect x="24" y="14" width="18" height="58" rx="9"/>' +
  '<rect x="33" y="14" width="22" height="25"/>' +
  '<circle cx="55" cy="39" r="25"/>' +
  '<path d="M24 56 V82 C24 88 29 89 33 85 L46 70 V56 Z"/>' +
  "</g>" +
  '<g transform="translate(-2 -1)"><rect x="51" y="27" width="8" height="24" rx="4" fill="#000"/></g>';

/** 파란 바탕 + 흰 마크. radius 0이면 모서리가 각진 꽉 찬 정사각형(iOS·maskable용). */
function iconSvg({ radius, translate, scale }) {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    `<rect width="100" height="100" rx="${radius}" fill="${BLUE}"/>` +
    `<g fill="#fff" transform="translate(${translate} ${translate}) scale(${scale})">` +
    `<defs><mask id="m">${MASK_SHAPES}</mask></defs>` +
    '<rect width="100" height="100" mask="url(#m)"/></g></svg>'
  );
}

const png = (svg, size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png().toBuffer();

/** PNG 이미지를 담는 ICO 컨테이너(ICONDIR 6바이트 + 이미지마다 ICONDIRENTRY 16바이트). */
function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette colours
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bit count
    entry.writeUInt32LE(data.length, 8); // bytes in resource
    entry.writeUInt32LE(offset, 12); // image offset
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function write(relPath, data) {
  const target = join(ROOT, relPath);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, data);
  console.log(`${relPath}  ${data.length} bytes`);
}

const favicon = await readFile(FAVICON_SVG, "utf8");
const icoImages = await Promise.all(
  [16, 32, 48].map(async (size) => ({ size, data: await png(favicon, size) })),
);
await write("src/app/favicon.ico", packIco(icoImages));

const rounded = iconSvg({ radius: 22, translate: 14, scale: 0.72 }); // app-icon-blue.svg
const fullBleed = iconSvg({ radius: 0, translate: 14, scale: 0.72 });
const maskable = iconSvg({ radius: 0, translate: 20, scale: 0.6 }); // 80% 안전 영역 안

await write("src/app/apple-icon.png", await png(fullBleed, 180));
await write("public/icons/icon-192.png", await png(rounded, 192));
await write("public/icons/icon-512.png", await png(rounded, 512));
await write("public/icons/icon-maskable-512.png", await png(maskable, 512));
