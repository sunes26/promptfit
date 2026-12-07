/**
 * 오타 도움말용 순수 함수.
 * 한글은 음절을 초성·중성·종성(자모)으로 풀어 비교하고, 영문은 소문자 글자 단위로 비교한다.
 * 거리는 인접한 두 글자를 맞바꾼 경우(chatgtp ↔ chatgpt)를 1로 세는 편집 거리다.
 */

const HANGUL_BASE = 0xac00;
const HANGUL_LAST = 0xd7a3;
const JUNG_COUNT = 21;
const JONG_COUNT = 28;

const CHO: readonly string[] = Array.from("ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ");
const JUNG: readonly string[] = Array.from("ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ");
const JONG: readonly string[] = ["", ...Array.from("ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ")];

/** 음절 하나를 자모 낱개로 푼다. 한글 음절이 아니면 소문자로 그대로 돌려준다. */
function decomposeChar(char: string): string[] {
  const code = char.codePointAt(0) ?? 0;
  if (code < HANGUL_BASE || code > HANGUL_LAST) return [char.toLowerCase()];
  const offset = code - HANGUL_BASE;
  const cho = Math.floor(offset / (JUNG_COUNT * JONG_COUNT));
  const jung = Math.floor((offset % (JUNG_COUNT * JONG_COUNT)) / JONG_COUNT);
  const jong = offset % JONG_COUNT;
  const units = [CHO[cho] ?? "", JUNG[jung] ?? ""];
  const tail = JONG[jong];
  if (tail) units.push(tail);
  return units;
}

/** 공백·기호를 빼고 자모/영문 단위 배열로 만든다. */
export function toUnits(text: string): string[] {
  return Array.from(text.normalize("NFC"))
    .filter((c) => /[\p{L}\p{N}]/u.test(c))
    .flatMap(decomposeChar);
}

/** 자모·영문 단위 편집 거리(삽입·삭제·교체·인접 교환 각 1). */
export function editDistance(a: string, b: string): number {
  const x = toUnits(a);
  const y = toUnits(b);
  const rows = x.length + 1;
  const cols = y.length + 1;
  const d: number[][] = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: cols }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      let best = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && x[i - 1] === y[j - 2] && x[i - 2] === y[j - 1]) {
        best = Math.min(best, d[i - 2][j - 2] + 1);
      }
      d[i][j] = best;
    }
  }
  return d[rows - 1][cols - 1];
}

/** 단위 길이에 따라 허용하는 최대 거리. 짧은 낱말은 1, 길수록 조금 더 넉넉하게. */
export function maxDistanceFor(length: number): number {
  if (length <= 4) return 1;
  return Math.min(3, Math.max(1, Math.floor(length / 3)));
}

const BORING = /^[\p{N}\p{P}\p{S}\s]*$/u;

/** 제목 문장에서 낱말 후보를 뽑는다(2자 이상, 숫자·기호만인 것 제외). */
export function wordsOf(text: string): string[] {
  return text
    .split(/[\s·,:;/()「」'"“”‘’\[\]\-–—]+/u)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ""))
    .filter((w) => Array.from(w).length >= 2 && !BORING.test(w));
}

/** 제목 낱말 끝의 조사(프로젝트로 → 프로젝트). 이·가는 이름(제미나이)과 헷갈려 빼지 않는다. */
const PARTICLE = /(으로|에서|에게|로|을|를|은|는|와|과|의|에|도)$/u;

function withStem(word: string): string[] {
  const stem = word.replace(PARTICLE, "");
  return stem !== word && Array.from(stem).length >= 2 ? [word, stem] : [word];
}

export interface VocabularyInput {
  titles: readonly string[];
  tools: readonly string[];
  extra?: readonly string[];
}

/** 제목 낱말 + 도구 이름 + 자주 쓰는 말을 중복 없이 모은다(대소문자는 첫 표기를 유지). */
export function buildVocabulary({ titles, tools, extra = [] }: VocabularyInput): string[] {
  const seen = new Map<string, string>();
  const add = (term: string): void => {
    const key = term.toLowerCase();
    if (!seen.has(key)) seen.set(key, term);
  };
  extra.forEach(add);
  tools.forEach(add);
  titles.flatMap(wordsOf).flatMap(withStem).forEach(add);
  return [...seen.values()];
}

export const COMMON_TERMS: readonly string[] = [
  "회의록",
  "요약",
  "엑셀",
  "수식",
  "메일",
  "프롬프트",
  "보고서",
  "사과",
  "리서치",
  "질문",
  "가이드",
  "템플릿",
  // 도구 이름의 한글 표기. 사전에 없으면 비슷한 낱말(예: 블로그)로 잘못 추천된다.
  "클로드",
  "제미나이",
  "지피티",
  "챗지피티",
  "초급",
  "ChatGPT",
  "Claude",
  "Gemini",
];

interface Scored {
  term: string;
  distance: number;
}

function isKnownForm(word: string, term: string): boolean {
  if (word === term) return true;
  return Array.from(term).length >= 2 && word.includes(term);
}

function nearest(word: string, vocabulary: readonly string[]): Scored[] {
  const units = toUnits(word);
  if (units.length === 0) return [];
  const allowed = maxDistanceFor(units.length);
  const lowered = word.toLowerCase();
  // 사전 낱말을 품고 있으면(회의록을 ⊃ 회의록, 이메일 ⊃ 메일) 조사·합성어일 뿐 오타가 아니다.
  if (vocabulary.some((term) => isKnownForm(lowered, term.toLowerCase()))) return [];
  const out: Scored[] = [];
  for (const term of vocabulary) {
    const distance = editDistance(word, term);
    if (distance >= 1 && distance <= allowed && distance < units.length) out.push({ term, distance });
  }
  return out;
}

/**
 * 검색어와 가장 비슷한 낱말을 최대 `max`개 고른다.
 * 검색어의 낱말이 이미 사전에 있으면(= 오타가 아니면) 그 낱말은 건너뛴다.
 */
export function suggestTerms(query: string, vocabulary: readonly string[], max = 3): string[] {
  const words = query.trim().split(/\s+/).filter(Boolean);
  // 한 글자 낱말(한·할·일…)은 관형사·조사 같은 흔한 말이라 오타로 보지 않는다("보고서 한 장으로"가 "하나"로 추천되던 문제).
  const candidates = words.filter((w) => Array.from(w).length >= 2).flatMap((w) => nearest(w, vocabulary));
  const joined = words.length > 1 ? nearest(words.join(""), vocabulary) : [];
  const best = new Map<string, number>();
  for (const { term, distance } of [...candidates, ...joined]) {
    const key = term.toLowerCase();
    const prev = best.get(key);
    if (prev === undefined || distance < prev) best.set(key, distance);
  }
  const byKey = new Map(vocabulary.map((t) => [t.toLowerCase(), t]));
  return [...best.entries()]
    .sort((p, q) => p[1] - q[1])
    .slice(0, max)
    .map(([key]) => byKey.get(key) ?? key);
}
