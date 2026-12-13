"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Small-screen menu; closes on navigation, Escape, or a click outside. */
export function MobileMenu({ items }: { items: Array<{ href: string; label: string }> }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const path = usePathname();
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [path]);
  useEffect(() => {
    const close = (e: Event) => {
      const d = ref.current;
      if (!d?.open) return;
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !d.contains(e.target as Node)) d.open = false;
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  return (
    <details ref={ref} className="relative lg:hidden">
      <summary aria-label="Menu" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-[10px] border border-edge text-fg-secondary hover:bg-surface-muted [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
        </svg>
      </summary>
      <nav aria-label="Main" className="absolute right-0 top-12 w-64 rounded-xl border border-edge bg-surface py-2 shadow-[0_8px_24px_rgba(16,42,67,0.12)]">
        {items.map((n) => (
          <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) ? "page" : undefined} className="block px-4 py-3 text-sm font-medium text-foreground hover:bg-surface-muted aria-[current=page]:text-water-link">
            {n.label}
          </Link>
        ))}
      </nav>
    </details>
  );
}

/** Wide-screen links, marking the current section. */
export function NavLinks({ items }: { items: Array<{ href: string; label: string }> }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
      {items.map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={path.startsWith(n.href) ? "page" : undefined}
          className="whitespace-nowrap rounded-lg px-3 py-2 text-[15px] font-medium text-fg-secondary hover:text-ink aria-[current=page]:font-bold aria-[current=page]:text-ink"
        >
          {n.label}
        </Link>
      ))}
    </nav>
  );
}
