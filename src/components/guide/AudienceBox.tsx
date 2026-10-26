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
    <dl className="rounded-card border border-border-default bg-bg-surface px-5 py-4 text-body-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex gap-4 py-1.5 sm:gap-6">
          <dt className="w-24 shrink-0 font-semibold text-text-primary">{row.label}</dt>
          <dd className="text-text-primary">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
