/**
 * 검색어 동의어 사전. 검색 시점에 검색어에 덧붙여 쓴다(인덱스는 그대로).
 * aliases 중 하나라도 검색어(공백 제거, 소문자)에 들어 있으면 add 낱말을 검색어에 보탠다.
 */
export interface SynonymGroup {
  aliases: readonly string[];
  add: readonly string[];
}

export const SYNONYM_GROUPS: readonly SynonymGroup[] = [
  { aliases: ["gpt", "지피티", "챗지피티", "챗gpt", "openai", "오픈ai"], add: ["chatgpt"] },
  { aliases: ["클로드", "claude", "앤트로픽", "anthropic"], add: ["claude", "클로드"] },
  { aliases: ["제미나이", "gemini", "제미니", "구글ai", "바드"], add: ["gemini", "제미나이"] },
  { aliases: ["엑셀", "excel", "스프레드시트", "시트"], add: ["엑셀", "수식"] },
  { aliases: ["함수", "수식", "formula", "vlookup", "브이룩업"], add: ["수식", "엑셀"] },
  { aliases: ["이메일", "email", "e-mail", "메일", "편지"], add: ["메일"] },
  { aliases: ["죄송", "사죄", "사과", "미안"], add: ["사과", "메일"] },
  { aliases: ["회의록", "미팅", "회의", "meeting", "minutes", "회의노트"], add: ["회의록", "회의"] },
  { aliases: ["리포트", "report", "보고서", "한장요약", "1쪽", "한쪽", "한페이지"], add: ["보고서", "요약"] },
  { aliases: ["딥리서치", "리서치", "research", "조사"], add: ["리서치", "보고서"] },
  { aliases: ["프로젝트", "project", "자료모아"], add: ["프로젝트"] },
  {
    aliases: ["ppt", "피피티", "파워포인트", "powerpoint", "발표자료", "슬라이드"],
    add: ["슬라이드", "발표"],
  },
  { aliases: ["매크로", "macro", "vba"], add: ["매크로", "엑셀"] },
  { aliases: ["그림", "이미지", "image", "사진", "일러스트"], add: ["이미지"] },
  { aliases: ["자막", "subtitle", "srt"], add: ["자막", "영상"] },
  { aliases: ["인스타", "instagram", "해시태그", "캡션"], add: ["인스타그램", "캡션"] },
  { aliases: ["맞춤법", "띄어쓰기", "교정", "퇴고"], add: ["맞춤법", "다듬기"] },
  { aliases: ["첨삭", "영작", "문법"], add: ["첨삭"] },
  { aliases: ["주간보고", "업무일지", "일지", "주보"], add: ["주간", "보고"] },
  { aliases: ["자소서", "커버레터"], add: ["자기소개서"] },
  { aliases: ["코드리뷰"], add: ["검토"] },
  { aliases: ["부고", "조문", "조의", "축의", "청첩"], add: ["경조사"] },
  { aliases: ["쇼츠", "릴스", "숏폼"], add: ["세로", "영상"] },
  { aliases: ["스프레드시트"], add: ["구글", "시트"] },
  { aliases: ["지출", "절약", "용돈기입"], add: ["가계부"] },
  { aliases: ["처음", "입문", "초보", "시작", "기초", "가입", "회원가입"], add: ["초급", "가입", "첫"] },
  // 한글 음역 → 카탈로그(content/catalog)에 있는 영문 이름
  { aliases: ["깃허브"], add: ["github"] },
  { aliases: ["슬랙"], add: ["slack"] },
  { aliases: ["노션"], add: ["notion"] },
  { aliases: ["피그마"], add: ["figma"] },
  { aliases: ["구글"], add: ["google"] },
  { aliases: ["유튜브"], add: ["youtube"] },
  { aliases: ["스트라이프"], add: ["stripe"] },
  { aliases: ["수파베이스"], add: ["supabase"] },
  { aliases: ["클라우드플레어"], add: ["cloudflare"] },
  { aliases: ["블렌더"], add: ["blender"] },
  { aliases: ["질문법", "잘묻", "물어보는", "프롬프트작성", "프롬프트잘"], add: ["질문", "구체적"] },
];

/** 검색 결과에 영향을 주지 않는 자리 채움 낱말(검색어 끝의 군더더기). */
const FILLER = new Set([
  "방법",
  "하는법",
  "하는",
  "알려줘",
  "알려주세요",
  "어떻게",
  "하나요",
  "해줘",
  "쓰는법",
  "법",
  "뭐야",
  "추천",
]);

function compact(text: string): string {
  return text.toLowerCase().replace(/\s+/g, "");
}

/** 검색어의 군더더기 낱말을 빼고 공백을 정리한다. 다 빼면 원래 검색어를 돌려준다. */
export function stripFiller(query: string): string {
  const words = query.trim().split(/\s+/).filter(Boolean);
  const kept = words.filter((w) => !FILLER.has(w.toLowerCase()));
  return (kept.length > 0 ? kept : words).join(" ");
}

/** 검색어에 동의어를 덧붙인 새 문자열. 덧붙일 것이 없으면 정리한 검색어 그대로. */
export function expandQuery(query: string): string {
  const base = stripFiller(query.normalize("NFC"));
  const flat = compact(base);
  const extra: string[] = [];
  for (const group of SYNONYM_GROUPS) {
    if (group.aliases.some((a) => flat.includes(compact(a)))) {
      for (const term of group.add) {
        if (!extra.includes(term) && !flat.includes(term)) extra.push(term);
      }
    }
  }
  return extra.length > 0 ? `${base} ${extra.join(" ")}` : base;
}
