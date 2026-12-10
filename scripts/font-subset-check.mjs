// 사용법: node scripts/font-subset-check.mjs
// src/app/fonts/PretendardSubset.woff2에 없는 글자가 사이트 글(content·src)에 쓰였는지 검사한다(파일을 읽기만 한다).
// 원본 글꼴에는 있는데 서브셋에 없는 글자가 있으면 코드 포인트와 쓰인 파일을 찍고 종료 코드 1로 끝난다(원본에도 없는 글자는 참고로만 찍는다). 고치려면 `pnpm font:subset`을 다시 실행한다.
// 글자 모으는 규칙은 build-font-subset.mjs와 같은 font-chars.mjs(SOURCES·FIXED_CHARS)를 쓴다. 새 의존성 없음.
// 동적 서브셋(layout.tsx의 pretendardvariable-dynamic-subset.css)은 안전망일 뿐 추가 요청을 만들기 때문에 예외로 치지 않는다.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { collectFiles, SOURCES } from "./font-chars.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FONT_FILE = path.join(ROOT, "src/app/fonts/PretendardSubset.woff2");
// 서브셋의 원본(build-font-subset.mjs와 같은 파일). 원본에도 없는 글자(이모지·한자 등)는 서브셋으로 고칠 수 없어 실패로 치지 않는다.
const SOURCE_FONT_FILE = path.join(ROOT, "node_modules/pretendard/dist/web/variable/woff2/PretendardVariable.woff2");

// WOFF2 표 디렉터리의 알려진 태그(인덱스 0~62).
const KNOWN_TAGS = (
  "cmap head hhea hmtx maxp name OS/2 post cvt fpgm glyf loca prep CFF VORG EBDT EBLC gasp hdmx kern LTSH PCLT VDMX vhea vmtx " +
  "BASE GDEF GPOS GSUB EBSC JSTF MATH CBDT CBLC COLR CPAL SVG sbix acnt avar bdat bloc bsln cvar fdsc feat fmtx fvar gvar hsty " +
  "just lcar mort morx opbd prop trak Zapf Silf Glat Gloc Feat Sill"
).split(" ");

/** 화면에 그려질 글자인지(제어문자·서식문자·줄/문단 구분자 제외). 일반 공백 U+0020은 FIXED_CHARS에 있어 검사 대상이다. */
export function isVisible(ch) {
  return !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(ch);
}

function readBase128(buf, pos) {
  let value = 0;
  for (let i = 0; i < 5; i += 1) {
    const byte = buf[pos + i];
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return { value, next: pos + i + 1 };
  }
  throw new Error("WOFF2: UIntBase128 형식이 잘못됐어요");
}

/** WOFF2 파일에서 cmap 표(변환되지 않은 원본 바이트)를 꺼낸다. */
function extractCmap(woff2) {
  if (woff2.toString("latin1", 0, 4) !== "wOF2") throw new Error("WOFF2 파일이 아니에요");
  const numTables = woff2.readUInt16BE(12);
  const compressedSize = woff2.readUInt32BE(20);
  let pos = 48;
  const tables = [];
  for (let i = 0; i < numTables; i += 1) {
    const flags = woff2[pos];
    pos += 1;
    const tagIndex = flags & 0x3f;
    const version = flags >> 6;
    let tag;
    if (tagIndex === 63) {
      tag = woff2.toString("latin1", pos, pos + 4);
      pos += 4;
    } else {
      tag = KNOWN_TAGS[tagIndex];
    }
    const orig = readBase128(woff2, pos);
    pos = orig.next;
    // glyf·loca는 version 0이 변환, 나머지 표는 version 0이 변환 없음.
    const transformed = tag === "glyf" || tag === "loca" ? version === 0 : version !== 0;
    let length = orig.value;
    if (transformed) {
      const t = readBase128(woff2, pos);
      pos = t.next;
      length = t.value;
    }
    tables.push({ tag, length });
  }
  const data = zlib.brotliDecompressSync(woff2.subarray(pos, pos + compressedSize));
  let offset = 0;
  for (const table of tables) {
    if (table.tag === "cmap") return data.subarray(offset, offset + table.length);
    offset += table.length;
  }
  throw new Error("글꼴에 cmap 표가 없어요");
}

/** cmap 하위 표(형식 4·12)에서 코드 포인트 집합을 읽는다. */
function readSubtable(cmap, offset, into) {
  const format = cmap.readUInt16BE(offset);
  if (format === 4) {
    const segX2 = cmap.readUInt16BE(offset + 6);
    const segCount = segX2 / 2;
    const endBase = offset + 14;
    const startBase = endBase + segX2 + 2;
    const deltaBase = startBase + segX2;
    const rangeBase = deltaBase + segX2;
    for (let i = 0; i < segCount; i += 1) {
      const end = cmap.readUInt16BE(endBase + i * 2);
      const start = cmap.readUInt16BE(startBase + i * 2);
      if (start === 0xffff) continue;
      const delta = cmap.readInt16BE(deltaBase + i * 2);
      const rangeOffset = cmap.readUInt16BE(rangeBase + i * 2);
      for (let cp = start; cp <= end; cp += 1) {
        let glyph;
        if (rangeOffset === 0) {
          glyph = (cp + delta) & 0xffff;
        } else {
          const at = rangeBase + i * 2 + rangeOffset + (cp - start) * 2;
          const raw = cmap.readUInt16BE(at);
          glyph = raw === 0 ? 0 : (raw + delta) & 0xffff;
        }
        if (glyph !== 0) into.add(cp);
      }
    }
  } else if (format === 12) {
    const groups = cmap.readUInt32BE(offset + 12);
    for (let i = 0; i < groups; i += 1) {
      const base = offset + 16 + i * 12;
      const start = cmap.readUInt32BE(base);
      const end = cmap.readUInt32BE(base + 4);
      const glyph = cmap.readUInt32BE(base + 8);
      if (glyph === 0) continue;
      for (let cp = start; cp <= end; cp += 1) into.add(cp);
    }
  }
}

/** woff2 파일 바이트에서 글꼴이 글리프를 가진 코드 포인트 집합(Set<number>)을 돌려준다. */
export function readCoverage(woff2Bytes) {
  const cmap = extractCmap(Buffer.from(woff2Bytes));
  const covered = new Set();
  const count = cmap.readUInt16BE(2);
  for (let i = 0; i < count; i += 1) {
    const platform = cmap.readUInt16BE(4 + i * 8);
    const encoding = cmap.readUInt16BE(6 + i * 8);
    const offset = cmap.readUInt32BE(8 + i * 8);
    const unicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (unicode) readSubtable(cmap, offset, covered);
  }
  return covered;
}

/**
 * 파일별 글 {file, text}에서 coverage(Set<number>)에 없는 글자를 찾는다.
 * @returns {{ch: string, code: number, files: string[]}[]} 코드 순서. files는 처음 나온 최대 `maxFiles`개.
 */
export function findMissing(entries, coverage, maxFiles = 3) {
  const missing = new Map();
  for (const { file, text } of entries) {
    for (const ch of text) {
      const code = ch.codePointAt(0);
      if (coverage.has(code) || !isVisible(ch)) continue;
      const hit = missing.get(code) ?? { ch, code, files: [] };
      if (hit.files.length < maxFiles && !hit.files.includes(file)) hit.files.push(file);
      missing.set(code, hit);
    }
  }
  return [...missing.values()].sort((a, b) => a.code - b.code);
}

/** build-font-subset.mjs와 같은 폴더·확장자(SOURCES)에서 {file, text}를 읽는다. */
export function readSourceEntries(root = ROOT) {
  const entries = [];
  for (const { dir, exts } of SOURCES) {
    for (const file of collectFiles(path.join(root, dir), exts)) {
      entries.push({ file: path.relative(root, file).split(path.sep).join("/"), text: fs.readFileSync(file, "utf8") });
    }
  }
  return entries;
}

/**
 * 부족한 글자를 원본 글꼴 기준으로 나눈다.
 * fixable: 원본에는 있는데 서브셋에 빠진 글자(pnpm font:subset으로 고칠 수 있음, 실패로 친다).
 * notInSource: 원본에도 없는 글자(대체 글꼴로 그려진다, 참고로만 알린다).
 * @param {{ch: string, code: number, files: string[]}[]} missing
 * @param {Set<number>} sourceCoverage
 */
export function splitBySource(missing, sourceCoverage) {
  return {
    fixable: missing.filter((m) => sourceCoverage.has(m.code)),
    notInSource: missing.filter((m) => !sourceCoverage.has(m.code)),
  };
}

/** 저장소 현재 상태를 검사해 {fixable, notInSource}를 돌려준다. */
export function checkRepo(root = ROOT, fontFile = FONT_FILE, sourceFontFile = SOURCE_FONT_FILE) {
  const coverage = readCoverage(fs.readFileSync(fontFile));
  const sourceCoverage = readCoverage(fs.readFileSync(sourceFontFile));
  return splitBySource(findMissing(readSourceEntries(root), coverage), sourceCoverage);
}

function formatLines(missing) {
  return missing.map(({ ch, code, files }) => {
    const hex = `U+${code.toString(16).toUpperCase().padStart(4, "0")}`;
    return `  ${ch}  ${hex}  ${files.join(", ")}`;
  });
}

export function formatReport(missing) {
  if (missing.length === 0) return "폰트 서브셋에 빠진 글자가 없어요.";
  return [`폰트 서브셋에 없는 글자 ${missing.length}개 (pnpm font:subset으로 다시 만들어 주세요):`, ...formatLines(missing)].join("\n");
}

/** 원본 글꼴에도 없는 글자 안내(실패 아님). */
export function formatNotInSource(missing) {
  if (missing.length === 0) return "";
  return [`참고: Pretendard 원본에도 없어 대체 글꼴로 그려지는 글자 ${missing.length}개:`, ...formatLines(missing)].join("\n");
}

function main() {
  const { fixable, notInSource } = checkRepo();
  const note = formatNotInSource(notInSource);
  if (note) process.stdout.write(`${note}\n`);
  const report = formatReport(fixable);
  if (fixable.length > 0) {
    process.stderr.write(`${report}\n`);
    process.exit(1);
  }
  process.stdout.write(`${report}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
