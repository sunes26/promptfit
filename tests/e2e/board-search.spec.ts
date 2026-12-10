import { expect, test } from "@playwright/test";

// 게시판 검색: 검색 칸 → /board?q= 주소로 이동 → 결과/빈 결과 → 검색 지우기. 주소만으로도 같은 화면을 공유할 수 있다.
test("게시판 검색: 결과 목록, 빈 결과, 검색 지우기", async ({ page }) => {
  await page.goto("/board");
  const box = page.getByRole("searchbox", { name: "게시글 검색어" });
  await expect(box).toBeEnabled();
  await box.fill("프롬프트");
  await box.press("Enter");

  await expect(page).toHaveURL(/\/board\?q=%ED%94%84%EB%A1%AC%ED%94%84%ED%8A%B8$/);
  await expect(page.getByText(/‘프롬프트’ 검색 결과 \d+개/)).toBeVisible();
  await expect(page.getByRole("searchbox", { name: "게시글 검색어" })).toHaveValue("프롬프트");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  // 주소로 바로 들어와도 같은 결과(공유 가능). 결과 없는 낱말은 검색용 빈 화면.
  await page.goto("/board?q=" + encodeURIComponent("존재하지않는낱말xyz"));
  await expect(page.getByText("‘존재하지않는낱말xyz’에 맞는 글이 없어요.")).toBeVisible();
  await page.getByRole("link", { name: "검색 지우고 전체 글 보기" }).click();
  await expect(page).toHaveURL(/\/board$/);
  await expect(page.getByRole("searchbox", { name: "게시글 검색어" })).toHaveValue("");
});
