import { expect, test } from "@playwright/test";
import { escapeRegExp } from "./helpers/beginner-content";

test("합쳐진 강의 옛 주소는 새 강의로 308 이동한다", async ({ request }) => {
  const res = await request.get("/courses/beginner/role-and-purpose", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toMatch(/\/courses\/beginner\/be-specific$/);
});

test("합쳐진 강의의 한 페이지 보기 주소도 308 이동한다", async ({ request }) => {
  const res = await request.get("/courses/beginner/role-and-purpose/all", { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()["location"]).toMatch(/\/courses\/beginner\/be-specific\/all$/);
});

for (const [slug, title] of [
  ["intermediate", "중급 코스"],
  ["advanced", "고급 코스"],
] as const) {
  test(`/courses/${slug}: 열린 코스 페이지가 200으로 뜬다`, async ({ page }) => {
    const response = await page.goto(`/courses/${slug}`);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(escapeRegExp(title)) })).toBeVisible();
  });
}
