export interface AudienceBoxProps {
  who: string;
  prepare: string;
  time: string;
}

export function AudienceBox({ who, prepare, time }: AudienceBoxProps) {
  const rows = [
    { label: "이런 분께", value: who },
    { label: "준비물", value: prepare },
    { label: "걸리는 시간", value: time },
  ];
  return (
    <dl className="grid gap-3 rounded-card bg-bg-surface px-4 py-4 text-body-sm sm:grid-cols-3 sm:gap-6 md:px-6 md:py-5">
      {rows.map((row) => (
        <div key={row.label} className="flex gap-4 sm:flex-col sm:gap-1">
          <dt className="w-20 shrink-0 text-caption font-bold text-text-secondary sm:w-auto">{row.label}</dt>
          <dd className="font-medium text-text-primary">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
