// 측정 라우트 정의 (모든 스크립트 공용)
const ALL = [
  { key: "home", path: "/", core: true },
  { key: "courses-beginner", path: "/courses/beginner" },
  { key: "lesson-first-chat", path: "/courses/beginner/first-chat", core: true },
  { key: "guide-prompt-basics", path: "/guides/basics/prompt-basics" },
  { key: "prompts", path: "/prompts" },
  { key: "prompt-apology-email", path: "/prompts/apology-email" },
  { key: "skills", path: "/skills" },
  { key: "mcp", path: "/mcp" },
  { key: "news", path: "/news", core: true },
  { key: "news-week", path: "/news/2026-12-1w" },
  { key: "news-item-1", path: "/news/2026-12-1w/1", core: true },
  { key: "board", path: "/board", core: true },
  { key: "board-post", path: "/board/1", note: "DB 비어 있어 글 없음(404)" },
  { key: "login", path: "/login" },
  { key: "search", path: "/search" },
];
export const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const resultsDir = (root, label) => `${root}/audit-results/${label}`;
// SKIP_ROUTES=board,board-post 처럼 환경변수로 라우트를 제외(예: DB 읽기 최소화)
export const ROUTES = ALL.filter((r) => !(process.env.SKIP_ROUTES || "").split(",").includes(r.key));
