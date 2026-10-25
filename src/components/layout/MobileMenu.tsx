"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { NavLinks, NavLinksView, type NavItem } from "./NavLinks";

interface MobileMenuProps {
  items: readonly NavItem[];
}

export function MobileMenu({ items }: MobileMenuProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex size-11 items-center justify-center rounded-control text-text-primary"
      >
        {open ? <X size={22} strokeWidth={1.75} /> : <Menu size={22} strokeWidth={1.75} />}
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full border-b border-border-default bg-bg-page shadow-popover"
      >
        <Suspense
          fallback={<NavLinksView items={items} orientation="vertical" pathname={null} />}
        >
          <NavLinks items={items} orientation="vertical" onNavigate={() => setOpen(false)} />
        </Suspense>
      </div>
    </>
  );
}
