import Link from "next/link";
import { SITE } from "@/lib/site";
import { cn } from "@/components/ui/cn";

interface LogoProps {
  className?: string;
}

export function Logo({ className }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label={`${SITE.name} 홈`}
      className={cn("inline-flex min-h-11 items-center gap-2", className)}
    >
      <span
        aria-hidden="true"
        className="inline-flex size-7 items-center justify-center rounded-control bg-accent"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M3.5 4.5 7 8l-3.5 3.5"
            stroke="#fff"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M9 11.5h3.5" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      </span>
      <span className="text-h4 font-bold tracking-tight text-text-primary">{SITE.name}</span>
    </Link>
  );
}
