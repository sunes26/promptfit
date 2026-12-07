// 글꼴 부분 집합에 넣을 글자를 모은다(파일을 읽기만 하고 아무것도 쓰지 않는다).
import fs from "node:fs";
import path from "node:path";

/** 항상 넣는 글자: 출력 가능한 ASCII, 한글 호환 자모, 자주 쓰는 문장부호·기호. */
function range(from, to) {
  return Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i)).join("");
}

export const FIXED_CHARS =
  range(0x20, 0x7e) + // 출력 가능한 ASCII
  range(0x3131, 0x318e) + // 한글 호환 자모(ㄱ~ㆎ)
  range(0x2460, 0x2473) + // ①~⑳
  "\u00a0·•→←↑↓↗※★☆✓✔✕×÷±≈≠≤≥…—–“”‘’「」『』〈〉《》【】°℃₩©®™";

/** 폴더별로 읽을 확장자. null이면 모든 파일을 읽는다. */
export const SOURCES = [
  { dir: "content", exts: null },
  { dir: "src", exts: new Set([".ts", ".tsx", ".mdx", ".md", ".json", ".css"]) },
];

/**
 * 글꼴에 남길 굵기 범위(가변 축 wght). 사이트는 400(기본)~900(font-black)만 쓴다.
 * 더 가는 굵기(font-light 등)를 쓰기 시작하면 이 범위를 넓히고 다시 만든다. tests/unit/font-weights.test.ts가 지킨다.
 */
export const FONT_WEIGHT_RANGE = [400, 900];

const SKIP_DIRS = new Set(["node_modules", ".next", ".git"]);

function* walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return; // 없는 폴더는 건너뛴다
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(full);
    } else if (entry.isFile()) {
      yield full;
    }
  }
}

/** dir 아래에서 확장자 집합에 맞는 파일 경로를 모두 모은다. */
export function collectFiles(dir, exts) {
  return [...walk(dir)].filter((file) => isWanted(file, exts));
}

function isWanted(file, exts) {
  return exts === null || exts.has(path.extname(file).toLowerCase());
}

/** 글자가 화면에 그려질 수 있는지(제어문자·공백류 제외, 일반 공백 U+0020은 FIXED에 있음). */
function isVisible(ch) {
  return !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(ch);
}

/**
 * root 아래 content·src의 모든 글자 + 고정 글자를 코드 순서로 정렬해 한 문자열로 돌려준다.
 * @param {string} root 저장소 루트
 * @param {readonly {dir: string, exts: Set<string> | null}[]} sources
 */
export function collectChars(root, sources = SOURCES) {
  const found = new Set(FIXED_CHARS);
  for (const { dir, exts } of sources) {
    for (const file of walk(path.join(root, dir))) {
      if (!isWanted(file, exts)) continue;
      for (const ch of fs.readFileSync(file, "utf8")) {
        if (isVisible(ch)) found.add(ch);
      }
    }
  }
  return [...found].sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).join("");
}
