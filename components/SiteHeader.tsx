import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SiteSearch } from "@/components/SiteSearch";
import { MobileMenu, NavLinks } from "@/components/MobileMenu";

const NAV = [
  { href: "/jurisdictions/", label: "Jurisdictions" },
  { href: "/requirements/", label: "Requirements" },
  { href: "/manual/", label: "Model manual" },
  { href: "/programs/", label: "Programs" },
  { href: "/details/", label: "Design library" },
  { href: "/resources/", label: "Resources" },
];

export function SiteHeader() {
  return (
    <header data-pagefind-ignore="all" className="masthead sticky top-0 z-40 border-b">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-3 sm:gap-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2 text-ink hover:opacity-80">
          <BrandMark className="h-7 w-7 shrink-0" />
          <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight max-[479px]:sr-only">Stormwater Atlas</span>
        </Link>
        <div className="hidden min-w-0 flex-1 md:block">
          <SiteSearch />
        </div>
        <NavLinks items={NAV} />
        <div className="ml-auto flex items-center gap-1 lg:ml-0">
          <Link href="/search/" aria-label="Search" className="flex h-10 w-10 items-center justify-center rounded-md text-fg-secondary hover:bg-surface-muted md:hidden">
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
              <circle cx="9" cy="9" r="6" />
              <path d="m14 14 4 4" strokeLinecap="round" />
            </svg>
          </Link>
          <MobileMenu items={NAV} />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function BrandMark({ className }: { className?: string }) {
  // Same art as app/icon.svg (the favicon); ids are prefixed so they stay unique in the page.
  const drop = "M32 7C32 7 13 27.5 13 39.5C13 50 21.5 57 32 57S51 50 51 39.5C51 27.5 32 7 32 7Z";
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden className={className}>
      <defs>
        <linearGradient id="swa-mark-fill" x1="18" y1="8" x2="46" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#67e8f9" />
          <stop offset="1" stopColor="#0e8fb0" />
        </linearGradient>
        <clipPath id="swa-mark-clip">
          <path d={drop} />
        </clipPath>
      </defs>
      <rect width="64" height="64" rx="14" fill="#0a1f33" />
      <rect x=".75" y=".75" width="62.5" height="62.5" rx="13.25" stroke="#2b5577" strokeWidth="1.5" />
      <path d={drop} fill="url(#swa-mark-fill)" />
      <g clipPath="url(#swa-mark-clip)">
        <path d="M8 42c5 0 7-4 12-4s7 4 12 4 7-4 12-4 7 4 12 4v20H8Z" fill="#0a1f33" opacity=".35" />
        <path d="M8 42c5 0 7-4 12-4s7 4 12 4 7-4 12-4 7 4 12 4" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
