import { expect, test, type Page, type Route } from "@playwright/test";
import { decideWrite, type StoredProgress } from "../../src/lib/progress/sync-rules";
import type { ProgressState } from "../../src/lib/progress/types";
import { FIRST_LESSON, lessonPath } from "./helpers/beginner-content";

/*
 * 로그인 전 기록 → 로그인 → 계정에 합쳐져 유지되는지(브라우저 쪽 흐름).
 *
 * 실제 Supabase·운영 DB에 쓰지 않는다. 가짜 Supabase 주소로 빌드한 서버에서만 돈다:
 *   NEXT_PUBLIC_SUPABASE_URL=https://e2e-fake.supabase.co NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<아무 20자 이상>
 *   E2E_FAKE_SUPABASE_URL=https://e2e-fake.supabase.co pnpm build && pnpm test:e2e progress-sync
 * 브라우저가 부르는 Supabase 인증(/auth/v1/user)과 /api/progress는 page.route가 가로채 메모리 가짜 서버로 답한다
 * (충돌 규칙은 라우트와 같은 sync-rules.ts). 라우트·DB 규칙은 단위·통합 테스트와 롤백 시험이 맡는다.
 */

const FAKE_SUPABASE = process.env.E2E_FAKE_SUPABASE_URL;
const PROGRESS_KEY = "promptfit:progress:v1";
const USER_ID = "00000000-0000-4000-8000-0000000e2e01";
const OTHER_DEVICE_LESSON = "other-device-lesson";
const T0 = "2026-12-01T01:00:00.000Z";

test.skip(!FAKE_SUPABASE, "가짜 Supabase 주소로 빌드한 서버에서만 돈다(E2E_FAKE_SUPABASE_URL)");

function b64url(text: string): string {
  return Buffer.from(text, "utf8").toString("base64url");
}

function sessionCookieValue(): string {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const jwt = [
    b64url(JSON.stringify({ alg: "HS256", typ: "JWT" })),
    b64url(JSON.stringify({ sub: USER_ID, role: "authenticated", aud: "authenticated", exp })),
    "e2e",
  ].join(".");
  return `base64-${b64url(
    JSON.stringify({
      access_token: jwt,
      token_type: "bearer",
      expires_in: 3600,
      expires_at: exp,
      refresh_token: "e2e-refresh",
      user: { id: USER_ID, aud: "authenticated", role: "authenticated", user_metadata: { nickname: "테스트" } },
    }),
  )}`;
}

interface FakeProgressServer {
  stored: StoredProgress | null;
  puts: number;
}

function otherDeviceState(): ProgressState {
  return {
    version: 1,
    lessons: { [OTHER_DEVICE_LESSON]: { lessonId: OTHER_DEVICE_LESSON, courseId: "beginner", tabsSeen: ["concept"], completedAt: T0 } },
    lastPosition: {},
    badges: {},
    waitlist: [],
    bookmarks: [],
    activeDays: ["2026-12-01"],
  };
}

async function fakeBackends(page: Page, server: FakeProgressServer): Promise<void> {
  const supabaseHost = new URL(FAKE_SUPABASE as string).origin;
  await page.route(`${supabaseHost}/**`, (route: Route) => {
    if (new URL(route.request().url()).pathname === "/auth/v1/user") {
      return route.fulfill({ json: { id: USER_ID, aud: "authenticated", role: "authenticated", user_metadata: { nickname: "테스트" } } });
    }
    // 운영자 확인(admin_whoami) 등은 "아님"으로 답한다.
    return route.fulfill({ status: 200, json: null });
  });
  await page.route("**/api/progress", async (route: Route) => {
    const req = route.request();
    if (req.method() === "GET") {
      return route.fulfill({ json: { success: true, data: { state: server.stored?.state ?? null, revision: server.stored?.revision ?? null } } });
    }
    const body = req.postDataJSON() as { state: ProgressState; baseRevision: number | null; mode: "sync" | "replace" };
    server.puts += 1;
    const decision = decideWrite(server.stored, body);
    server.stored = { state: decision.state, revision: (server.stored?.revision ?? 0) + 1 };
    return route.fulfill({ json: { success: true, data: server.stored } });
  });
}

async function localLessons(page: Page): Promise<string[]> {
  return page.evaluate((key) => {
    const raw = window.localStorage.getItem(key);
    return raw ? Object.keys((JSON.parse(raw) as { lessons: Record<string, unknown> }).lessons) : [];
  }, PROGRESS_KEY);
}

test("로그인 전 학습 기록이 로그인 뒤 계정 기록과 합쳐져 유지된다", async ({ page, context, baseURL }) => {
  const server: FakeProgressServer = { stored: { state: otherDeviceState(), revision: 1 }, puts: 0 };
  await fakeBackends(page, server);

  // 1) 로그인 전: 강의를 열면 이 브라우저에 기록된다. /me는 "이 브라우저에만" 안내.
  await page.goto(lessonPath(FIRST_LESSON));
  await expect.poll(() => localLessons(page)).toContain(FIRST_LESSON.id);
  await page.goto("/me");
  await expect(page.getByRole("status").filter({ hasText: "이 브라우저에만 저장돼요." })).toBeVisible();
  expect(server.puts).toBe(0);

  // 2) 로그인(세션 쿠키) → /me: 계정 기록과 합쳐진다.
  await context.addCookies([{ name: "sb-e2e-fake-auth-token", value: sessionCookieValue(), url: baseURL as string }]);
  await page.goto("/me");
  await expect(page.getByText("계정에 저장됨", { exact: false })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => localLessons(page)).toEqual(expect.arrayContaining([FIRST_LESSON.id, OTHER_DEVICE_LESSON]));
  expect(Object.keys(server.stored?.state.lessons ?? {})).toEqual(expect.arrayContaining([FIRST_LESSON.id, OTHER_DEVICE_LESSON]));
  expect(server.puts).toBe(1);

  // 3) 새 기기(이 브라우저 기록 없음)에서 로그인해도 기록이 남아 있다.
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.getByText("계정에 저장됨", { exact: false })).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => localLessons(page)).toEqual(expect.arrayContaining([FIRST_LESSON.id, OTHER_DEVICE_LESSON]));
  expect(server.puts).toBe(1);
});
