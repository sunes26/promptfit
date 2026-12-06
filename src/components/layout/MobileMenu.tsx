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
        className="inline-flex size-11 items-center justify-center rounded-full text-text-primary transition-colors hover:bg-bg-surface"
      >
        {open ? <X size={22} strokeWidth={2} aria-hidden="true" /> : <Menu size={22} strokeWidth={2} aria-hidden="true" />}
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full rounded-b-panel border-b border-border-default bg-bg-page shadow-popover"
      >
        {/* 넓은 화면의 "주 메뉴" nav는 이때 display:none이라 같은 이름의 랜드마크가 겹치지 않는다. */}
        <nav aria-label="주 메뉴">
          <Suspense fallback={<NavLinksView items={items} orientation="vertical" pathname={null} />}>
            <NavLinks items={items} orientation="vertical" onNavigate={() => setOpen(false)} />
          </Suspense>
        </nav>
      </div>
    </>
  );
}
