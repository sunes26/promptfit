import { Badge } from "@/components/ui/Badge";

export interface ToolMenu {
  name: string;
  badge: string;
  /** true면 틸 무료 배지(무료로 쓸 수 있음) */
  free: boolean;
  text: string;
}

/** 커넥터 화면 위쪽: AI별 커넥터 메뉴 위치와 요금 조건 카드 */
export function ToolMenuStrip({ title, menus }: { title: string; menus: readonly ToolMenu[] }) {
  return (
    <section aria-labelledby="tool-menu-title" className="mt-8">
      <h2 id="tool-menu-title" className="text-h4 font-bold text-text-primary">
        {title}
      </h2>
      <ul className="mt-4 grid gap-4 md:grid-cols-3">
        {menus.map((m) => (
          <li key={m.name} className="rounded-card border border-border-default bg-bg-card p-5 shadow-card">
            <Badge variant={m.free ? "free" : "neutral"}>{m.badge}</Badge>
            <h3 className="mt-3 text-body font-bold text-text-primary">{m.name}</h3>
            <p className="mt-1 text-caption text-text-secondary">{m.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
