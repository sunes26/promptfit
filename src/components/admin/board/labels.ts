import type { ContentStatus } from "@/lib/admin/types";
import { BOARD_CATEGORIES } from "@/lib/board/schema";

export const STATUS_LABEL: Record<ContentStatus, string> = {
  visible: "공개",
  hidden: "숨김",
  deleted: "삭제",
};

export const STATUS_TONE: Record<ContentStatus, "success" | "neutral" | "danger"> = {
  visible: "success",
  hidden: "neutral",
  deleted: "danger",
};

export function categoryLabel(id: string): string {
  if (id === "notice") return "공지";
  return BOARD_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
