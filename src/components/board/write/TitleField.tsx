import { Input } from "@/components/ui/Input";
import { WRITE_TITLE_MAX } from "@/lib/board/write-schema";

interface TitleFieldProps {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}

export function TitleField({ value, error, onChange }: TitleFieldProps) {
  return (
    <Input
      id="write-title"
      name="title"
      label="제목"
      required
      placeholder="제목을 입력하세요"
      autoComplete="off"
      maxLength={WRITE_TITLE_MAX + 40}
      error={error}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-14 text-h4 font-medium"
    />
  );
}
