import { expect, test, type Page } from "@playwright/test";

const GUIDE = "/guides/chatgpt/meeting-notes-action-items";
const GUIDE_TITLE = "ChatGPT로 회의록 정리하고 할 일 뽑기";
const SECTION = "3. 결과를 표로 받아 공유하기";

declare global {
  interface Window {
    __copied?: string;
  }
}

/** 테스트마다 다른 가짜 IP로 보내서 요청 제한(메모리)이 서로 섞이지 않게 한다. */
async function useFreshIp(page: Page): Promise<void> {
  const n = (): number => Math.floor(Math.random() * 250) + 1;
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `10.${n()}.${n()}.${n()}` });
}

/** 클립보드 대신 마지막으로 복사한 글을 window.__copied에 남긴다. */
async function stubClipboard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: (text: string): Promise<void> => {
          window.__copied = text;
          return Promise.resolve();
        },
      },
    });
  });
}

function isMobile(page: Page): boolean {
  return (page.viewportSize()?.width ?? 1440) < 1024;
}

test.beforeEach(async ({ page }) => {
  await useFreshIp(page);
});

test("(a) 가이드: 목차로 이동 → 정보가 틀렸어요 → 제보 보내기 → 고마워요", async ({ page }) => {
  await page.goto(GUIDE);
  await expect(page.getByRole("heading", { level: 1, name: GUIDE_TITLE })).toBeVisible();

  if (isMobile(page)) {
    await page.getByRole("button", { name: /^목차/ }).click();
    const sheet = page.getByRole("dialog", { name: "이 글의 목차" });
    await expect(sheet).toBeVisible();
    await sheet.getByRole("link", { name: SECTION }).click();
    await expect(sheet).toBeHidden();
  } else {
    await page.getByRole("navigation", { name: "이 글의 목차" }).getByRole("link", { name: SECTION }).click();
  }

  const heading = page.getByRole("heading", { level: 2, name: SECTION });
  await expect(heading).toBeInViewport();
  // 고정 머리줄(과 모바일 목차 막대)에 가려지지 않는다.
  await expect
    .poll(async () => (await heading.boundingBox())?.y ?? 0)
    .toBeGreaterThanOrEqual(isMobile(page) ? 104 : 68);
  if (isMobile(page)) {
    await expect(page.getByRole("button", { name: /^목차/ })).toContainText(SECTION);
  } else {
    const toc = page.getByRole("navigation", { name: "이 글의 목차" });
    await expect(toc.getByRole("link", { name: SECTION })).toHaveAttribute("aria-current", "location");
  }

  const trigger = page.getByRole("button", { name: "정보가 틀렸어요" });
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "정보 오류 제보" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(GUIDE_TITLE)).toBeVisible();

  // 아무것도 고르지 않고 보내면 고치는 방법을 알려 준다.
  await dialog.getByRole("button", { name: "제보 보내기" }).click();
  await expect(dialog.getByText("어떤 문제인지 하나를 골라 주세요.")).toBeVisible();

  await dialog.getByRole("radio", { name: /화면이 바뀜/ }).check();
  await dialog.getByRole("textbox", { name: /설명/ }).fill("1단계에 [텍스트 복사] 메뉴가 안 보여요.");
  await expect(dialog.getByText(/^\d+\/500$/)).toHaveText(/^[1-9]\d*\/500$/);

  const response = page.waitForResponse((r) => r.url().endsWith("/api/error-reports"));
  await dialog.getByRole("button", { name: "제보 보내기" }).click();
  expect((await response).status()).toBe(202);

  const done = dialog.getByRole("heading", { name: "고마워요. 확인 후 고칠게요." });
  await expect(done).toBeVisible();
  await expect(done).toBeFocused();
  await dialog.getByRole("button", { name: "닫기" }).first().click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("(b) 템플릿: 목록 보기 → Claude로 거르기 → 서랍 → 빈칸 채우기 → 복사", async ({ page }) => {
  await stubClipboard(page);
  await page.goto("/prompts");

  await page.getByRole("group", { name: "보기 방식" }).getByRole("button", { name: "목록" }).click();
  await expect(page.getByRole("button", { name: "목록" })).toHaveAttribute("aria-pressed", "true");

  // 도구(Claude)와 분류(메일)를 함께 걸면 사과 메일 하나만 남는다.
  if (isMobile(page)) {
    await page.getByRole("button", { name: /^필터/ }).click();
    const sheet = page.getByRole("dialog", { name: "필터" });
    await sheet.getByRole("checkbox", { name: "Claude" }).check();
    await sheet.getByRole("button", { name: /^메일/ }).click();
    await sheet.getByRole("button", { name: /결과 \d+개 보기/ }).click();
    await expect(sheet).toBeHidden();
  } else {
    const filters = page.getByRole("complementary", { name: "필터" });
    await filters.getByRole("checkbox", { name: "Claude" }).check();
    await filters.getByRole("button", { name: /^메일/ }).click();
  }
  const status = page.getByRole("status").filter({ hasText: /^템플릿/ });
  await expect(status).toHaveText("템플릿 3개");
  await expect(page.getByRole("link", { name: "엑셀 수식 만들기" })).toHaveCount(0);

  await page.getByRole("link", { name: "업무 사과 메일" }).click();
  await expect(page).toHaveURL(/\/prompts\?p=apology-email$/);
  const drawer = page.getByRole("dialog", { name: "업무 사과 메일" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link", { name: /새 페이지로 열기/ })).toHaveAttribute("href", "/prompts/apology-email");

  await drawer.getByRole("textbox", { name: /받는 사람/ }).fill("거래처 박 과장님");
  await drawer.getByRole("textbox", { name: /^상황/ }).fill("납품이 이틀 늦어짐");

  const preview = drawer.getByRole("region", { name: "미리보기" });
  await expect(preview.locator("mark", { hasText: "거래처 박 과장님" })).toBeVisible();
  await expect(preview.locator("mark", { hasText: "납품이 이틀 늦어짐" })).toBeVisible();
  await expect(preview).toContainText("[다시 보내는 날짜]");

  await preview.getByRole("button", { name: "복사" }).click();
  await expect(preview.getByRole("button", { name: "복사됨" })).toBeVisible();
  const copied = await page.evaluate(() => window.__copied ?? "");
  expect(copied).toContain("거래처 박 과장님께 보낼 사과 메일을 써 줘.");
  expect(copied).toContain("상황: 납품이 이틀 늦어짐");
  expect(copied).toContain("[다시 보내는 날짜]");
  await expect(drawer.getByText("빈칸 3개가 남아 있어요.", { exact: false })).toBeVisible();
  // 입력한 값은 주소에 남지 않는다.
  expect(page.url()).not.toContain("%EB%B0%95");

  // 서랍은 화면을 어둡게 하지 않는다
  await expect(page.getByTestId("overlay-backdrop")).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/\/prompts$/);

  // 넓은 화면: 서랍이 열린 채로 다른 카드를 누르면 내용만 바뀌고, 닫으면 바로 목록으로 돌아간다
  if (!isMobile(page)) {
    await page.getByRole("group", { name: "보기 방식" }).getByRole("button", { name: "카드" }).click();
    await page.getByRole("complementary", { name: "필터" }).getByRole("checkbox", { name: "Claude" }).uncheck();
    await page.getByRole("group", { name: "분류로 거르기" }).getByRole("button", { name: /^전체/ }).click();
    await page.getByRole("link", { name: "엑셀 수식 만들기" }).click();
    await expect(page.getByRole("dialog", { name: "엑셀 수식 만들기" })).toBeVisible();
    await page.getByRole("link", { name: "업무 사과 메일" }).click();
    await expect(page.getByRole("dialog", { name: "업무 사과 메일" })).toBeVisible();
    await expect(page).toHaveURL(/\/prompts\?p=apology-email$/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL(/\/prompts$/);
  }
});

test("(c) 검색: 회의룩 → 혹시 회의록 → 결과", async ({ page }) => {
  await page.goto("/search");
  const input = page.getByRole("searchbox");
  await expect(input).toBeFocused();
  await input.fill("회의룩");
  await expect(page).toHaveURL(/\/search\?q=%ED%9A%8C%EC%9D%98%EB%A3%A9$/);

  const suggestion = page.getByRole("link", { name: "회의록", exact: true }).first();
  await expect(page.getByText("을 찾으셨나요?")).toBeVisible();
  await suggestion.click();

  await expect(input).toHaveValue("회의록");
  await expect(page.getByRole("heading", { level: 2, name: /검색어 '회의록'/ })).toBeVisible();
  await expect(page.getByText("을 찾으셨나요?")).toHaveCount(0);
  const results = page.locator("[data-result]");
  await expect(results.first()).toBeVisible();
  await expect(results.first().locator("mark").first()).toHaveText(/회의/);
});

test("(d) 북마크: 가이드 저장 → 마이페이지에 보임 → 해제", async ({ page }) => {
  await page.goto(GUIDE);
  const save = page.getByRole("button", { name: `저장 ${GUIDE_TITLE}` });
  await expect(save).toHaveAttribute("aria-pressed", "false");
  await save.click();
  await expect(page.getByRole("button", { name: `저장됨 ${GUIDE_TITLE}` })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("북마크에 저장했어요")).toBeVisible();

  // 강의·가이드 북마크는 내 학습의 '내 프롬프트' 탭 아래 '저장한 페이지'에 모인다.
  await page.goto("/me");
  await page.getByRole("navigation", { name: "내 정보" }).getByRole("link", { name: /내 프롬프트/ }).click();
  await expect(page).toHaveURL(/\/me\/prompts$/);
  const savedPages = page.getByRole("region", { name: /저장한 페이지/ });
  const item = savedPages.getByRole("link", { name: GUIDE_TITLE });
  await expect(item).toBeVisible();
  await expect(item).toHaveAttribute("href", GUIDE);

  await savedPages.getByRole("button", { name: `${GUIDE_TITLE} 저장 해제` }).click();
  await expect(item).toHaveCount(0);
  // 저장한 페이지가 하나도 없으면 묶음을 그리지 않는다.
  await expect(savedPages).toHaveCount(0);
});
