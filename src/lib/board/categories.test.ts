import { describe, expect, it } from "vitest";
import { BOARD_CATEGORIES, BOARD_CATEGORY_IDS, BOARD_SORTS, BOARD_SORT_IDS, isBoardCategoryId, isBoardSort } from "./categories";
import { boardCategoryIdSchema, boardSortSchema } from "./schema";

describe("게시판 분류·정렬 목록", () => {
  it("라벨 목록과 id 목록이 같은 순서다", () => {
    expect(BOARD_CATEGORIES.map((c) => c.id)).toEqual([...BOARD_CATEGORY_IDS]);
    expect(BOARD_SORTS.map((s) => s.id)).toEqual([...BOARD_SORT_IDS]);
  });

  it("zod 스키마와 가드가 같은 값을 받아들인다", () => {
    for (const id of [...BOARD_CATEGORY_IDS, "notice", "", "all", 3, undefined]) {
      expect(isBoardCategoryId(id)).toBe(boardCategoryIdSchema.safeParse(id).success);
    }
    for (const id of [...BOARD_SORT_IDS, "oldest", "", 3, undefined]) {
      expect(isBoardSort(id)).toBe(boardSortSchema.safeParse(id).success);
    }
  });
});
