import { Select, type SelectOption } from "@/components/ui/Select";
import { BOARD_CATEGORIES } from "@/lib/board/categories";

interface CategoryFieldProps {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

const CATEGORY_OPTIONS: readonly SelectOption[] = BOARD_CATEGORIES.map((category) => ({
  value: category.id,
  label: category.label,
}));

export function CategoryField({ value, error, onChange }: CategoryFieldProps) {
  return (
    <Select
      id="write-category"
      name="category"
      label="분류"
      required
      error={error}
      options={CATEGORY_OPTIONS}
      placeholder="분류를 선택하세요"
      value={value}
      onValueChange={onChange}
    />
  );
}
