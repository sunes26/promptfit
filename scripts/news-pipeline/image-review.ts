// 이미지 검토 시트: 에디터가 후보 이미지가 소식 내용을 보여 주는지 눈으로 훑는 정적 HTML을 만든다.
// 순수 함수(네트워크·파일 접근 없음). 이미지는 원본 hotlink로만 표시하고 내려받지 않는다.
import type { WeeklyReport } from "./runner";

/** 후보 한 건당 보여 주는 이미지·영상 링크 상한(탐지 상한과 같다) */
export const MAX_REVIEW_IMAGES = 5;
export const MAX_REVIEW_VIDEOS = 5;

type Row = WeeklyReport["shortlist"][number];
type Excluded = WeeklyReport["excludedForImage"][number];

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** 텍스트·속성값 공용 이스케이프. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPES[ch] ?? ch);
}

/** http/https 절대 URL만 통과시키고, 파서가 정규화한 문자열을 돌려준다. 그 밖(javascript:, data:, 상대 URL 등)은 null. */
export function safeHttpUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

const e = escapeHtml;

const CRITERIA =
  "7.2 판정 기준: 차트·제품 화면·시연·관련 사진 = OK / 제목 표지·로고·그라데이션·무관한 스톡·공용 템플릿 = NG";

const STYLE = `
body{font:14px/1.5 system-ui,-apple-system,"Malgun Gothic",sans-serif;margin:0;padding:16px;background:#f5f5f4;color:#1c1917}
h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 8px}
.meta{color:#57534e;margin:0 0 8px}
.criteria{background:#fef9c3;border:1px solid #facc15;padding:8px 12px;border-radius:6px;font-weight:600;margin:8px 0 16px}
.card{background:#fff;border:1px solid #d6d3d1;border-radius:8px;padding:12px;margin:0 0 12px}
.card.needs-image{border:2px solid #dc2626}
.head{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}
.title{font-weight:700;font-size:15px}
.badge{display:inline-block;font-size:12px;padding:0 6px;border-radius:4px;background:#e7e5e4}
.badge.warn{background:#dc2626;color:#fff;font-weight:700}
.badge.new{background:#dbeafe}.badge.manual{background:#dcfce7}
.status{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:#44403c}
.imgs{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.imgs img{max-width:280px;max-height:200px;object-fit:contain;border:1px solid #d6d3d1;background:#fafaf9}
.videos{margin:8px 0 0;padding-left:18px}
.hint{color:#b91c1c;font-weight:600;margin:6px 0 0}
table{border-collapse:collapse;width:100%;background:#fff}
th,td{border:1px solid #d6d3d1;padding:4px 8px;text-align:left;vertical-align:top}
.empty{color:#57534e}
`;

function badges(r: Row): string {
  const list: string[] = [];
  if (r.isNewTech) list.push('<span class="badge new">신기술</span>');
  if (r.manual) list.push('<span class="badge manual">수동</span>');
  if (r.candidate.important === true) list.push('<span class="badge">중요 표시</span>');
  if (r.needsImageSearch === true) list.push('<span class="badge warn">이미지 찾기 필요</span>');
  return list.join(" ");
}

function imageBlock(r: Row): string {
  const urls = (r.imageProbe?.urls ?? [])
    .map(safeHttpUrl)
    .filter((u): u is string => u !== null)
    .slice(0, MAX_REVIEW_IMAGES);
  return urls.length === 0
    ? ""
    : `<div class="imgs">${urls
        .map((u) => `<a href="${e(u)}" target="_blank" rel="noopener noreferrer"><img loading="lazy" referrerpolicy="no-referrer" src="${e(u)}" alt="후보 이미지"></a>`)
        .join("")}</div>`;
}

function videoBlock(r: Row): string {
  const urls = (r.imageProbe?.videoUrls ?? [])
    .map(safeHttpUrl)
    .filter((u): u is string => u !== null)
    .slice(0, MAX_REVIEW_VIDEOS);
  if (urls.length === 0) return "";
  const items = urls
    .map((u) => `<li><a href="${e(u)}" target="_blank" rel="noopener noreferrer">${e(u)}</a></li>`)
    .join("");
  return `<ul class="videos">${items}</ul>`;
}

function card(r: Row): string {
  const probe = r.imageProbe;
  const url = safeHttpUrl(r.candidate.url);
  const link = url ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">원문 열기</a>` : '<span class="empty">원문 링크 없음</span>';
  const hint =
    r.needsImageSearch === true
      ? `<p class="hint">${probe?.status === "video-only" ? "영상 한 장면을 캡처해 imageUrl로 쓰거나 다른 이미지를 찾으세요." : "원문 관련 이미지를 찾아 imageUrl에 적어야 합니다."}</p>`
      : "";
  return [
    `<section class="card${r.needsImageSearch === true ? " needs-image" : ""}">`,
    `<div class="head"><span>#${r.rank}</span><span class="badge">${e(String(r.score.total))}점</span>`,
    `<span class="title">${e(r.candidate.title)}</span></div>`,
    `<div class="meta">${e(r.candidate.source)} · ${e(r.group === "unknown" ? "미분류" : r.group)} ${badges(r)}</div>`,
    probe
      ? `<div class="status">imageProbe: ${e(probe.status)} - ${e(probe.reason)}</div>`
      : '<div class="status">imageProbe: 탐지 안 함</div>',
    hint,
    imageBlock(r),
    videoBlock(r),
    `<div class="meta">${link}</div>`,
    "</section>",
  ].join("");
}

function excludedTable(list: readonly Excluded[]): string {
  if (list.length === 0) return '<p class="empty">제외된 후보 없음</p>';
  const rows = list
    .map((x) => {
      const url = safeHttpUrl(x.url);
      const link = url ? `<a href="${e(url)}" target="_blank" rel="noopener noreferrer">링크</a>` : "";
      return `<tr><td>#${x.rank}</td><td>${e(x.title)}</td><td>${e(x.reason)}</td><td>${e(x.detail ?? "")}</td><td>${link}</td></tr>`;
    })
    .join("");
  return `<table><thead><tr><th>순위</th><th>제목</th><th>사유</th><th>상세</th><th>원문</th></tr></thead><tbody>${rows}</tbody></table>`;
}

/** 보고서(weeklyReportSchema로 파싱된 값)를 자체 완결 HTML 문자열로 만든다. 스크립트·외부 CSS 없음. */
export function renderImageReview(report: WeeklyReport): string {
  const cards =
    report.shortlist.length === 0 ? '<p class="empty">후보가 없습니다.</p>' : report.shortlist.map(card).join("");
  return [
    "<!doctype html>",
    '<html lang="ko"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width,initial-scale=1">',
    '<meta name="referrer" content="no-referrer">',
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src http: https:; style-src 'unsafe-inline'">`,
    `<title>${e(report.weekKey)} 이미지 검토 시트</title>`,
    `<style>${STYLE}</style></head><body>`,
    `<h1>${e(report.weekKey)} 이미지 검토 시트</h1>`,
    `<p class="meta">기간 ${e(report.period.start)} ~ ${e(report.period.end)} · 생성 ${e(report.generatedAt)} · 이미지 필터 ${e(report.imageFilter)} · 후보 ${report.shortlist.length}건 · 제외 ${report.excludedForImage.length}건</p>`,
    `<p class="criteria">${e(CRITERIA)}</p>`,
    "<h2>후보 목록</h2>",
    cards,
    "<h2>이미지 없음으로 제외된 후보</h2>",
    excludedTable(report.excludedForImage),
    "</body></html>",
    "",
  ].join("\n");
}
