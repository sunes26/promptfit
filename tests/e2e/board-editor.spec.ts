import { expect, test } from "@playwright/test";

// Supabase 설정이 없는 환경에서는 글쓰기 화면이 로그인 없이 열린다(등록만 막힘). 툴바는 화면에서 그대로 동작한다.
test("글쓰기 툴바: 굵게·목록·링크·프롬프트 블록이 선택한 글자에 서식을 넣는다", async ({ page }) => {
  await page.goto("/board/write");
  test.skip(!page.url().includes("/board/write"), "로그인이 필요한 환경");
  const body = page.locator("#write-body");
  const select = (from: number, to: number) =>
    body.evaluate((el: HTMLTextAreaElement, range) => el.setSelectionRange(range[0], range[1]), [from, to]);
  const press = (name: string) => page.getByRole("button", { name: `${name} 서식 넣기` }).click();

  await body.fill("굵은 글");
  await select(0, 2);
  await press("굵게");
  await expect(body).toHaveValue("**굵은** 글");

  await body.fill("하나");
  await select(0, 2);
  await press("목록");
  await expect(body).toHaveValue("- 하나");

  await body.fill("문서");
  await select(0, 2);
  await press("링크");
  await expect(body).toHaveValue("[문서](https://)");

  await body.fill("요청");
  await select(0, 2);
  await press("프롬프트 블록");
  await expect(body).toHaveValue("```\n요청\n```");

  await body.fill("**중요** 안내");
  await page.getByRole("button", { name: "미리보기", exact: true }).click();
  const preview = page.getByRole("region", { name: "미리보기" });
  await expect(preview.locator("strong")).toHaveText("중요");
  await expect(body).toBeHidden();
  await page.getByRole("button", { name: "쓰기", exact: true }).click();
  await expect(body).toHaveValue("**중요** 안내");
});
