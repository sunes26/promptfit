import { expect, test } from "@playwright/test";

/** 동적 경로마다 "목록에 없는 주소"를 하나씩 둔다. 첫 요청부터 404여야 하고, 화면에는 없는 주소 안내가 보여야 한다. */
const UNKNOWN_PATHS = [
  "/skills/nope",
  "/mcp/nope",
  "/prompts/nope",
  "/guides/claude/nope",
  "/courses/beginner/nope",
] as const;

for (const path of UNKNOWN_PATHS) {
  test(`${path}: 첫 요청이 404이고 없는 주소 안내가 보인다`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "찾는 페이지가 없어요" })).toBeVisible();
    await expect(page.getByRole("link", { name: "홈으로 가기" })).toBeVisible();
  });
}
