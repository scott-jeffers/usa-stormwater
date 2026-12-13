"use client";

import { usePathname } from "next/navigation";
import { SiteSearch } from "@/components/SiteSearch";

/**
 * The header search box, on wide screens only. The home page already has a
 * large search box, so the header leaves it out there; narrower screens use
 * the search icon instead of a box squeezed down to a few letters.
 */
export function HeaderSearch() {
  const path = usePathname();
  if (path === "/") return <div className="hidden min-w-0 flex-1 xl:block" />;
  return (
    <div className="hidden min-w-0 flex-1 xl:block">
      <SiteSearch />
    </div>
  );
}
