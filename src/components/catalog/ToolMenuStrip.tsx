import { cn } from "@/components/ui/cn";

export interface ToolMenu {
  name: string;
  badge: string;
  /** true면 파란 배지(무료로 쓸 수 있음) */
  free: boolean;
  text: string;
}

/** 커넥터 화면 위쪽: AI별 커넥터 메뉴 위치와 요금 조건 카드 */
export function ToolMenuStrip({ title, menus }: { title: string; menus: readonly ToolMenu[] }) {
  return (
    <section aria-labelledby="tool-menu-title" className="mt-8">
      <h2 id="tool-menu-title" className="text-body font-bold text-text-primary">
        {title}
      </h2>
      <ul className="mt-3 grid gap-3 md:grid-cols-3">
        {menus.map((m) => (
          <li key={m.name} className="rounded-card border border-border-default bg-bg-card p-4">
            <span
              className={cn(
                "inline-flex rounded-[4px] px-1.5 text-label font-semibold",
                m.free ? "bg-accent-weak text-accent" : "bg-bg-surface text-text-secondary",
              )}
            >
              {m.badge}
            </span>
            <h3 className="mt-2 text-body-sm font-bold text-text-primary">{m.name}</h3>
            <p className="mt-1 text-label text-text-secondary">{m.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
